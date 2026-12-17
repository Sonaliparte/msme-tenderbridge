ALTER TABLE public.tenders
  ADD COLUMN IF NOT EXISTS official_tender_reference TEXT,
  ADD COLUMN IF NOT EXISTS product_category TEXT,
  ADD COLUMN IF NOT EXISTS relevant_keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tenders
    WHERE official_tender_reference IS NOT NULL
    GROUP BY source_portal, official_tender_reference
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate source portal and official tender reference pairs prevent creating the tender identity index';
  END IF;
END;
$migration$;

CREATE UNIQUE INDEX IF NOT EXISTS tenders_source_portal_reference_unique_idx
  ON public.tenders (source_portal, official_tender_reference);

ALTER TABLE public.tender_requirements
  ADD COLUMN IF NOT EXISTS requirement_key TEXT GENERATED ALWAYS AS (
    md5(
      octet_length(requirement_type)::TEXT || ':' || requirement_type || '|'
      || octet_length(description)::TEXT || ':' || description || '|'
      || COALESCE(octet_length(required_value)::TEXT || ':' || required_value, '-1:') || '|'
      || COALESCE(octet_length(unit)::TEXT || ':' || unit, '-1:') || '|'
      || CASE WHEN is_mandatory THEN '4:true' ELSE '5:false' END
    )
  ) STORED;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tender_requirements
    GROUP BY tender_id, requirement_key
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate tender requirements prevent creating the tender requirement identity index';
  END IF;
END;
$migration$;

CREATE UNIQUE INDEX IF NOT EXISTS tender_requirements_tender_requirement_key_unique_idx
  ON public.tender_requirements (tender_id, requirement_key);
