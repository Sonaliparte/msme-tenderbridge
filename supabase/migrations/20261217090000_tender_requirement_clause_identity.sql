ALTER TABLE public.tender_requirements
  ADD COLUMN IF NOT EXISTS source_document_id TEXT,
  ADD COLUMN IF NOT EXISTS clause_reference TEXT,
  ADD COLUMN IF NOT EXISTS requirement_scope TEXT,
  ADD COLUMN IF NOT EXISTS source_context TEXT;

UPDATE public.tender_requirements AS requirements
SET source_document_id = tenders.source_url
FROM public.tenders AS tenders
WHERE requirements.tender_id = tenders.id
  AND requirements.source_document_id IS NULL;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tender_requirements
    WHERE source_document_id IS NULL
  ) THEN
    RAISE EXCEPTION
      'Tender requirements without a source document cannot be assigned a stable identity';
  END IF;
END;
$migration$;

ALTER TABLE public.tender_requirements
  ALTER COLUMN source_document_id SET NOT NULL;

ALTER TABLE public.tender_requirements
  ADD COLUMN IF NOT EXISTS requirement_identity_key TEXT GENERATED ALWAYS AS (
    md5(
      (CASE WHEN source_document_id IS NULL THEN '-1:' ELSE octet_length(source_document_id)::TEXT || ':' || source_document_id END) || '|'
      || (CASE WHEN clause_reference IS NULL THEN '-1:' ELSE octet_length(clause_reference)::TEXT || ':' || clause_reference END) || '|'
      || (CASE WHEN requirement_scope IS NULL THEN '-1:' ELSE octet_length(requirement_scope)::TEXT || ':' || requirement_scope END) || '|'
      || (CASE WHEN source_context IS NULL THEN '-1:' ELSE octet_length(source_context)::TEXT || ':' || source_context END) || '|'
      || (CASE WHEN requirement_type IS NULL THEN '-1:' ELSE octet_length(requirement_type)::TEXT || ':' || requirement_type END) || '|'
      || (CASE WHEN description IS NULL THEN '-1:' ELSE octet_length(description)::TEXT || ':' || description END) || '|'
      || (CASE WHEN required_value IS NULL THEN '-1:' ELSE octet_length(required_value)::TEXT || ':' || required_value END) || '|'
      || (CASE WHEN unit IS NULL THEN '-1:' ELSE octet_length(unit)::TEXT || ':' || unit END) || '|'
      || CASE
           WHEN is_mandatory IS NULL THEN '-1:'
           WHEN is_mandatory THEN '4:true'
           ELSE '5:false'
         END || '|'
    )
  ) STORED;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tender_requirements
    GROUP BY tender_id, requirement_identity_key
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate source-aware tender requirement identities prevent creating the identity index';
  END IF;
END;
$migration$;

CREATE UNIQUE INDEX IF NOT EXISTS tender_requirements_tender_identity_key_unique_idx
  ON public.tender_requirements (tender_id, requirement_identity_key);

DROP INDEX IF EXISTS public.tender_requirements_tender_requirement_key_unique_idx;
