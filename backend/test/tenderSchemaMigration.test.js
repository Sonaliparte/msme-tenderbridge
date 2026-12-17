import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migrationUrl = new URL(
  "../../supabase/migrations/20261217033000_tender_identity_and_requirements.sql",
  import.meta.url
);
const clauseIdentityMigrationUrl = new URL(
  "../../supabase/migrations/20261217090000_tender_requirement_clause_identity.sql",
  import.meta.url
);
const tenderDocumentsMigrationUrl = new URL(
  "../../supabase/migrations/20261217100000_tender_documents_and_seed_flags.sql",
  import.meta.url
);
const businessProfileMigrationUrl = new URL(
  "../../supabase/migrations/20261217110000_business_profile_details.sql",
  import.meta.url
);
const businessProfileSearchDetailsMigrationUrl = new URL(
  "../../supabase/migrations/20261217153000_business_profile_search_details.sql",
  import.meta.url
);

test("tender identity migration adds required tender metadata and stable uniqueness", async () => {
  const migration = await readFile(migrationUrl, "utf8");

  assert.match(migration, /ADD COLUMN IF NOT EXISTS official_tender_reference TEXT/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS product_category TEXT/);
  assert.match(migration, /relevant_keywords TEXT\[\] NOT NULL DEFAULT ARRAY\[\]::TEXT\[\]/);
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS tenders_source_portal_reference_unique_idx\s+ON public\.tenders \(source_portal, official_tender_reference\)/
  );
  assert.match(migration, /GROUP BY source_portal, official_tender_reference/);
});

test("tender requirement identity is rerunnable and does not change RLS or vectors", async () => {
  const migration = await readFile(migrationUrl, "utf8");

  assert.match(migration, /requirement_key TEXT GENERATED ALWAYS AS/);
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS tender_requirements_tender_requirement_key_unique_idx\s+ON public\.tender_requirements \(tender_id, requirement_key\)/
  );
  assert.match(migration, /GROUP BY tender_id, requirement_key/);
  assert.doesNotMatch(migration, /\b(?:DROP TABLE|DELETE FROM|CREATE POLICY|DROP POLICY)\b/i);
  assert.doesNotMatch(migration, /vector\s*\(\s*2048\s*\)/i);
});

test("clause identity migration adds source context and retains existing requirement rows", async () => {
  const migration = await readFile(clauseIdentityMigrationUrl, "utf8");

  assert.match(migration, /ADD COLUMN IF NOT EXISTS source_document_id TEXT/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS clause_reference TEXT/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS requirement_scope TEXT/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS source_context TEXT/);
  assert.match(migration, /SET source_document_id = tenders\.source_url/);
  assert.match(migration, /requirement_identity_key TEXT GENERATED ALWAYS AS/);
  const identityExpression = migration.match(
    /requirement_identity_key TEXT GENERATED ALWAYS AS \(([\s\S]*?)\) STORED/
  )?.[1];
  assert.ok(identityExpression, "generated requirement identity expression must exist");
  for (const field of [
    "source_document_id",
    "clause_reference",
    "requirement_scope",
    "source_context",
    "requirement_type",
    "description",
    "required_value",
    "unit"
  ]) {
    assert.match(identityExpression, new RegExp(`CASE WHEN ${field} IS NULL THEN '-1:'`));
    assert.match(
      identityExpression,
      new RegExp(`octet_length\\(${field}\\)::TEXT \\|\\| ':' \\|\\| ${field}`)
    );
  }
  assert.match(
    identityExpression,
    /CASE\s+WHEN is_mandatory IS NULL THEN '-1:'\s+WHEN is_mandatory THEN '4:true'\s+ELSE '5:false'/
  );
  assert.equal((identityExpression.match(/\|\| '\|'/g) ?? []).length, 9);
  assert.match(identityExpression, /^\s*md5\(/);
  const functionCalls = Array.from(
    identityExpression.matchAll(/\b([a-z_][a-z0-9_]*)\s*\(/gi),
    (match) => match[1].toLowerCase()
  );
  assert.deepEqual([...new Set(functionCalls)].sort(), ["md5", "octet_length"]);
  assert.doesNotMatch(identityExpression, /\bjsonb_build_array\b/i);
  assert.match(migration, /GROUP BY tender_id, requirement_identity_key/);
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS tender_requirements_tender_identity_key_unique_idx\s+ON public\.tender_requirements \(tender_id, requirement_identity_key\)/
  );
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS tender_requirements_tender_identity_key_unique_idx[\s\S]*DROP INDEX IF EXISTS public\.tender_requirements_tender_requirement_key_unique_idx/
  );
  assert.doesNotMatch(migration, /\bDROP COLUMN\b/i);
  assert.doesNotMatch(migration, /\b(?:DROP TABLE|DELETE FROM|CREATE POLICY|DROP POLICY)\b/i);
});

test("clause identity migration follows the tender identity migration", () => {
  assert.ok(
    clauseIdentityMigrationUrl.pathname.localeCompare(migrationUrl.pathname) > 0
  );
});

test("tender document migration preserves provenance and keeps public data read-only", async () => {
  const migration = await readFile(tenderDocumentsMigrationUrl, "utf8");

  assert.match(migration, /ADD COLUMN IF NOT EXISTS is_demo_seed BOOLEAN NOT NULL DEFAULT FALSE/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS public\.tender_documents/);
  for (const column of [
    "source_document_id",
    "source_url",
    "source_portal",
    "source_document_filename",
    "extraction_status",
    "extraction_completeness",
    "missing_details",
    "official_document_verified",
    "verification_method",
    "source_metadata",
    "verified_at"
  ]) {
    assert.match(migration, new RegExp(`\\b${column}\\b`));
  }
  assert.match(migration, /UNIQUE \(tender_id, source_document_id\)/);
  assert.match(migration, /ALTER TABLE public\.tender_documents ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /DROP POLICY IF EXISTS tender_documents_public_read/);
  assert.match(migration, /GRANT SELECT ON public\.tender_documents TO anon, authenticated/);
  assert.doesNotMatch(migration, /GRANT (?:INSERT|UPDATE|DELETE).*tender_documents/i);
  assert.doesNotMatch(migration, /\b(?:DROP TABLE|DELETE FROM)\b/i);
});

test("tender documents migration follows all existing Supabase migrations", () => {
  assert.ok(
    tenderDocumentsMigrationUrl.pathname.localeCompare(clauseIdentityMigrationUrl.pathname) > 0
  );
});

test("business profile migration adds the fields used by profile persistence", async () => {
  const migration = await readFile(businessProfileMigrationUrl, "utf8");

  for (const column of [
    "business_type",
    "year_established",
    "udyam_registration_number",
    "gstin",
    "website",
    "city",
    "pin_code",
    "full_address",
    "business_category",
    "services_offered",
    "product_keywords",
    "annual_turnover_range",
    "employee_count_range",
    "custom_certifications"
  ]) {
    assert.match(migration, new RegExp(`ADD COLUMN IF NOT EXISTS ${column}\\b`));
  }
  assert.match(migration, /pin_code IS NULL OR pin_code ~ '\^\[0-9\]\{6\}\$'/);
  assert.doesNotMatch(migration, /\b(?:DROP TABLE|DROP COLUMN|DELETE FROM)\b/i);
  assert.ok(
    businessProfileMigrationUrl.pathname.localeCompare(tenderDocumentsMigrationUrl.pathname) > 0
  );
});

test("structured business profile migration adds a non-destructive JSONB details column", async () => {
  const migration = await readFile(businessProfileSearchDetailsMigrationUrl, "utf8");

  assert.match(
    migration,
    /ADD COLUMN IF NOT EXISTS profile_details JSONB NOT NULL DEFAULT '\{\}'::jsonb/i
  );
  assert.doesNotMatch(migration, /\b(?:DROP TABLE|DROP COLUMN|DELETE FROM)\b/i);
  assert.ok(
    businessProfileSearchDetailsMigrationUrl.pathname.localeCompare(
      businessProfileMigrationUrl.pathname
    ) > 0
  );
});
