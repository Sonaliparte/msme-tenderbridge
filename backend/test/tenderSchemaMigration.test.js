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
