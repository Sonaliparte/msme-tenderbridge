ALTER TABLE public.tenders
  ADD COLUMN IF NOT EXISTS is_demo_seed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.tender_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id UUID NOT NULL REFERENCES public.tenders(id) ON DELETE CASCADE,
  source_document_id TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_portal TEXT NOT NULL,
  source_document_filename TEXT,
  document_dated TEXT,
  extraction_status TEXT CHECK (
    extraction_status IS NULL
    OR extraction_status IN ('success', 'partial', 'failed')
  ),
  extraction_completeness TEXT CHECK (
    extraction_completeness IS NULL
    OR extraction_completeness IN ('complete', 'partial', 'incomplete')
  ),
  missing_details TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  official_document_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_method TEXT,
  source_metadata JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(source_metadata) = 'object'),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tender_documents_tender_source_document_unique
    UNIQUE (tender_id, source_document_id)
);

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'tenderbridge_set_updated_at'
      AND tgrelid = 'public.tender_documents'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER tenderbridge_set_updated_at
      BEFORE UPDATE ON public.tender_documents
      FOR EACH ROW EXECUTE FUNCTION public.tenderbridge_set_updated_at();
  END IF;
END;
$migration$;

ALTER TABLE public.tender_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tender_documents_public_read ON public.tender_documents;
CREATE POLICY tender_documents_public_read ON public.tender_documents
  FOR SELECT TO anon, authenticated USING (TRUE);

REVOKE ALL ON public.tender_documents FROM anon, authenticated;
GRANT SELECT ON public.tender_documents TO anon, authenticated;
