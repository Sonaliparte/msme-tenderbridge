CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

DO $migration$
DECLARE
  vector_schema TEXT;
BEGIN
  SELECT ns.nspname
  INTO vector_schema
  FROM pg_extension AS ext
  JOIN pg_namespace AS ns ON ns.oid = ext.extnamespace
  WHERE ext.extname = 'vector';

  IF vector_schema IS DISTINCT FROM 'extensions' THEN
    EXECUTE 'ALTER EXTENSION vector SET SCHEMA extensions';
  END IF;
END;
$migration$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  location TEXT,
  district TEXT,
  state TEXT,
  description TEXT,
  description_mr TEXT,
  description_hi TEXT,
  description_en TEXT,
  products TEXT[] NOT NULL DEFAULT '{}',
  industry TEXT,
  years_of_experience INTEGER CHECK (years_of_experience IS NULL OR years_of_experience >= 0),
  annual_turnover NUMERIC(18, 2) CHECK (annual_turnover IS NULL OR annual_turnover >= 0),
  certifications TEXT[] NOT NULL DEFAULT '{}',
  monthly_production_capacity NUMERIC(18, 2)
    CHECK (monthly_production_capacity IS NULL OR monthly_production_capacity >= 0),
  monthly_production_capacity_unit TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tenders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  department TEXT,
  issuing_organization TEXT,
  location TEXT,
  state TEXT,
  estimated_value NUMERIC(18, 2) CHECK (estimated_value IS NULL OR estimated_value >= 0),
  emd_amount NUMERIC(18, 2) CHECK (emd_amount IS NULL OR emd_amount >= 0),
  deadline TIMESTAMPTZ,
  source_portal TEXT NOT NULL,
  source_url TEXT NOT NULL,
  publication_date TIMESTAMPTZ,
  verification_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tenders
    GROUP BY source_url
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate tender source_url values prevent creating the ingestion uniqueness index';
  END IF;
END;
$migration$;

CREATE UNIQUE INDEX IF NOT EXISTS tenders_source_url_unique_idx
  ON public.tenders (source_url);

CREATE TABLE IF NOT EXISTS public.tender_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id UUID NOT NULL REFERENCES public.tenders(id) ON DELETE CASCADE,
  requirement_type TEXT NOT NULL,
  description TEXT NOT NULL,
  required_value TEXT,
  unit TEXT,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.government_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_name TEXT NOT NULL,
  description TEXT,
  department TEXT,
  official_source_url TEXT NOT NULL,
  eligibility_information TEXT,
  benefits TEXT,
  application_url TEXT,
  verification_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.scheme_eligibility_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id UUID NOT NULL REFERENCES public.government_schemes(id) ON DELETE CASCADE,
  rule_type TEXT NOT NULL,
  description TEXT NOT NULL,
  required_value TEXT,
  applicable_conditions JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.saved_tenders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tender_id UUID NOT NULL REFERENCES public.tenders(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, tender_id)
);

CREATE TABLE IF NOT EXISTS public.saved_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scheme_id UUID NOT NULL REFERENCES public.government_schemes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, scheme_id)
);

CREATE TABLE IF NOT EXISTS public.tender_match_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  tender_id UUID NOT NULL REFERENCES public.tenders(id) ON DELETE CASCADE,
  similarity_score DOUBLE PRECISION NOT NULL
    CHECK (similarity_score >= -1 AND similarity_score <= 1),
  match_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  eligibility_check_result JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text_hash TEXT NOT NULL,
  original_text TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'param2-embedding',
  vector extensions.vector(2048) NOT NULL,
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  tender_id UUID REFERENCES public.tenders(id) ON DELETE CASCADE,
  government_scheme_id UUID REFERENCES public.government_schemes(id) ON DELETE CASCADE,
  entity_key TEXT GENERATED ALWAYS AS (
    CASE
      WHEN business_id IS NOT NULL THEN 'business:' || business_id::TEXT
      WHEN tender_id IS NOT NULL THEN 'tender:' || tender_id::TEXT
      WHEN government_scheme_id IS NOT NULL THEN 'scheme:' || government_scheme_id::TEXT
      ELSE 'unlinked'
    END
  ) STORED NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT embeddings_text_model_entity_key_unique
    UNIQUE (text_hash, model, entity_key),
  CONSTRAINT embeddings_single_entity_reference
    CHECK (num_nonnulls(business_id, tender_id, government_scheme_id) <= 1),
  CONSTRAINT embeddings_vector_dimension_2048
    CHECK (extensions.vector_dims(vector) = 2048)
);

ALTER TABLE public.embeddings
  ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS tender_id UUID REFERENCES public.tenders(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS government_scheme_id UUID
    REFERENCES public.government_schemes(id) ON DELETE CASCADE;

ALTER TABLE public.embeddings
  ADD COLUMN IF NOT EXISTS entity_key TEXT GENERATED ALWAYS AS (
    CASE
      WHEN business_id IS NOT NULL THEN 'business:' || business_id::TEXT
      WHEN tender_id IS NOT NULL THEN 'tender:' || tender_id::TEXT
      WHEN government_scheme_id IS NOT NULL THEN 'scheme:' || government_scheme_id::TEXT
      ELSE 'unlinked'
    END
  ) STORED NOT NULL;

ALTER TABLE public.embeddings
  DROP CONSTRAINT IF EXISTS embeddings_text_hash_model_key;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.embeddings'::regclass
      AND conname = 'embeddings_text_model_entity_key_unique'
  ) THEN
    ALTER TABLE public.embeddings
      ADD CONSTRAINT embeddings_text_model_entity_key_unique
      UNIQUE (text_hash, model, entity_key);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.embeddings'::regclass
      AND conname = 'embeddings_single_entity_reference'
  ) THEN
    ALTER TABLE public.embeddings
      ADD CONSTRAINT embeddings_single_entity_reference
      CHECK (num_nonnulls(business_id, tender_id, government_scheme_id) <= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.embeddings'::regclass
      AND conname = 'embeddings_vector_dimension_2048'
  ) THEN
    ALTER TABLE public.embeddings
      ADD CONSTRAINT embeddings_vector_dimension_2048
      CHECK (extensions.vector_dims(vector) = 2048);
  END IF;
END;
$migration$;

CREATE OR REPLACE FUNCTION public.tenderbridge_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

DO $migration$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles',
    'businesses',
    'tenders',
    'tender_requirements',
    'government_schemes',
    'scheme_eligibility_rules',
    'tender_match_history',
    'embeddings'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = 'tenderbridge_set_updated_at'
        AND tgrelid = format('public.%I', table_name)::regclass
        AND NOT tgisinternal
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER tenderbridge_set_updated_at BEFORE UPDATE ON public.%I '
        'FOR EACH ROW EXECUTE FUNCTION public.tenderbridge_set_updated_at()',
        table_name
      );
    END IF;
  END LOOP;
END;
$migration$;

CREATE OR REPLACE FUNCTION public.tenderbridge_create_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email;
  RETURN NEW;
END;
$function$;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'tenderbridge_profile_on_auth_user_created'
      AND tgrelid = 'auth.users'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER tenderbridge_profile_on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.tenderbridge_create_profile();
  END IF;
END;
$migration$;

INSERT INTO public.profiles (id, name, email)
SELECT
  users.id,
  NULLIF(users.raw_user_meta_data ->> 'name', ''),
  users.email
FROM auth.users AS users
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS businesses_owner_id_idx
  ON public.businesses (owner_id);
CREATE INDEX IF NOT EXISTS businesses_state_idx
  ON public.businesses (state);
CREATE INDEX IF NOT EXISTS tenders_state_status_deadline_idx
  ON public.tenders (state, status, deadline);
CREATE INDEX IF NOT EXISTS tender_requirements_tender_id_idx
  ON public.tender_requirements (tender_id);
CREATE INDEX IF NOT EXISTS government_schemes_status_idx
  ON public.government_schemes (status);
CREATE INDEX IF NOT EXISTS scheme_eligibility_rules_scheme_id_idx
  ON public.scheme_eligibility_rules (scheme_id);
CREATE INDEX IF NOT EXISTS saved_tenders_profile_id_idx
  ON public.saved_tenders (profile_id);
CREATE INDEX IF NOT EXISTS saved_schemes_profile_id_idx
  ON public.saved_schemes (profile_id);
CREATE INDEX IF NOT EXISTS tender_match_history_business_match_date_idx
  ON public.tender_match_history (business_id, match_date DESC);
CREATE INDEX IF NOT EXISTS tender_match_history_tender_id_idx
  ON public.tender_match_history (tender_id);
CREATE INDEX IF NOT EXISTS embeddings_business_id_idx
  ON public.embeddings (business_id)
  WHERE business_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS embeddings_tender_id_idx
  ON public.embeddings (tender_id)
  WHERE tender_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS embeddings_government_scheme_id_idx
  ON public.embeddings (government_scheme_id)
  WHERE government_scheme_id IS NOT NULL;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tender_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_tenders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tender_match_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS businesses_select_own ON public.businesses;
CREATE POLICY businesses_select_own ON public.businesses
  FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS businesses_insert_own ON public.businesses;
CREATE POLICY businesses_insert_own ON public.businesses
  FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS businesses_update_own ON public.businesses;
CREATE POLICY businesses_update_own ON public.businesses
  FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS businesses_delete_own ON public.businesses;
CREATE POLICY businesses_delete_own ON public.businesses
  FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tenders_public_read ON public.tenders;
CREATE POLICY tenders_public_read ON public.tenders
  FOR SELECT TO anon, authenticated USING (TRUE);
DROP POLICY IF EXISTS tender_requirements_public_read ON public.tender_requirements;
CREATE POLICY tender_requirements_public_read ON public.tender_requirements
  FOR SELECT TO anon, authenticated USING (TRUE);
DROP POLICY IF EXISTS government_schemes_public_read ON public.government_schemes;
CREATE POLICY government_schemes_public_read ON public.government_schemes
  FOR SELECT TO anon, authenticated USING (TRUE);
DROP POLICY IF EXISTS scheme_eligibility_rules_public_read ON public.scheme_eligibility_rules;
CREATE POLICY scheme_eligibility_rules_public_read ON public.scheme_eligibility_rules
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS saved_tenders_select_own ON public.saved_tenders;
CREATE POLICY saved_tenders_select_own ON public.saved_tenders
  FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS saved_tenders_insert_own ON public.saved_tenders;
CREATE POLICY saved_tenders_insert_own ON public.saved_tenders
  FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS saved_tenders_delete_own ON public.saved_tenders;
CREATE POLICY saved_tenders_delete_own ON public.saved_tenders
  FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS saved_schemes_select_own ON public.saved_schemes;
CREATE POLICY saved_schemes_select_own ON public.saved_schemes
  FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS saved_schemes_insert_own ON public.saved_schemes;
CREATE POLICY saved_schemes_insert_own ON public.saved_schemes
  FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS saved_schemes_delete_own ON public.saved_schemes;
CREATE POLICY saved_schemes_delete_own ON public.saved_schemes
  FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS tender_match_history_select_own ON public.tender_match_history;
CREATE POLICY tender_match_history_select_own ON public.tender_match_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = tender_match_history.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS tender_match_history_insert_own ON public.tender_match_history;
CREATE POLICY tender_match_history_insert_own ON public.tender_match_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = tender_match_history.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS tender_match_history_update_own ON public.tender_match_history;
CREATE POLICY tender_match_history_update_own ON public.tender_match_history
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = tender_match_history.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = tender_match_history.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS tender_match_history_delete_own ON public.tender_match_history;
CREATE POLICY tender_match_history_delete_own ON public.tender_match_history
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = tender_match_history.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS embeddings_public_records_read ON public.embeddings;
CREATE POLICY embeddings_public_records_read ON public.embeddings
  FOR SELECT TO anon, authenticated
  USING (
    business_id IS NULL
    AND (tender_id IS NOT NULL OR government_scheme_id IS NOT NULL)
  );
DROP POLICY IF EXISTS embeddings_business_owner_read ON public.embeddings;
CREATE POLICY embeddings_business_owner_read ON public.embeddings
  FOR SELECT TO authenticated
  USING (
    business_id IS NOT NULL
    AND tender_id IS NULL
    AND government_scheme_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = embeddings.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS embeddings_insert_own_business ON public.embeddings;
CREATE POLICY embeddings_insert_own_business ON public.embeddings
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id IS NOT NULL
    AND tender_id IS NULL
    AND government_scheme_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = embeddings.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS embeddings_update_own_business ON public.embeddings;
CREATE POLICY embeddings_update_own_business ON public.embeddings
  FOR UPDATE TO authenticated
  USING (
    business_id IS NOT NULL
    AND tender_id IS NULL
    AND government_scheme_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = embeddings.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    business_id IS NOT NULL
    AND tender_id IS NULL
    AND government_scheme_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = embeddings.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS embeddings_delete_own_business ON public.embeddings;
CREATE POLICY embeddings_delete_own_business ON public.embeddings
  FOR DELETE TO authenticated
  USING (
    business_id IS NOT NULL
    AND tender_id IS NULL
    AND government_scheme_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.businesses
      WHERE businesses.id = embeddings.business_id
        AND businesses.owner_id = (SELECT auth.uid())
    )
  );

REVOKE ALL ON public.profiles, public.businesses, public.saved_tenders,
  public.saved_schemes, public.tender_match_history, public.embeddings
  FROM anon, authenticated;
REVOKE ALL ON public.tenders, public.tender_requirements,
  public.government_schemes, public.scheme_eligibility_rules
  FROM anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (name) ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.saved_tenders, public.saved_schemes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tender_match_history TO authenticated;
GRANT SELECT ON public.embeddings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.embeddings TO authenticated;
GRANT SELECT ON public.tenders, public.tender_requirements,
  public.government_schemes, public.scheme_eligibility_rules
  TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_tenders_by_embedding(
  query_embedding extensions.vector,
  result_limit INTEGER DEFAULT 10
)
RETURNS TABLE (tender_id UUID, similarity DOUBLE PRECISION)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
  IF query_embedding IS NULL OR extensions.vector_dims(query_embedding) <> 2048 THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'query_embedding must contain exactly 2048 dimensions';
  END IF;

  IF result_limit IS NULL OR result_limit < 1 OR result_limit > 50 THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'result_limit must be between 1 and 50';
  END IF;

  RETURN QUERY
  WITH candidate_distances AS (
    SELECT
      embeddings.tender_id,
      embeddings.vector OPERATOR(extensions.<=>) query_embedding AS distance
    FROM public.embeddings AS embeddings
    WHERE embeddings.model = 'param2-embedding'
      AND embeddings.tender_id IS NOT NULL
  ),
  best_matches AS (
    SELECT DISTINCT ON (candidate_distances.tender_id)
      candidate_distances.tender_id,
      candidate_distances.distance
    FROM candidate_distances
    ORDER BY candidate_distances.tender_id, candidate_distances.distance
  )
  SELECT
    best_matches.tender_id,
    1 - best_matches.distance AS similarity
  FROM best_matches
  ORDER BY best_matches.distance, best_matches.tender_id
  LIMIT result_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.search_tenders_by_embedding(extensions.vector, INTEGER)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_tenders_by_embedding(extensions.vector, INTEGER)
  TO anon, authenticated;
