import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EmbeddingRepository } from "../src/embeddingRepository.js";

const migrationPath = fileURLToPath(
  new URL("../../supabase/migrations/20261216230000_tenderbridge_database_foundation.sql", import.meta.url)
);
const migration = readFileSync(migrationPath, "utf8");
const businessId = "11111111-1111-4111-8111-111111111111";
const secondBusinessId = "22222222-2222-4222-8222-222222222222";
const tenderId = "33333333-3333-4333-8333-333333333333";
const schemeId = "44444444-4444-4444-8444-444444444444";

function createSupabaseMock({ existingEmbedding = null, rpcData = [] } = {}) {
  const calls = { filters: [], upserts: [], rpc: [] };
  const client = {
    from(table) {
      assert.equal(table, "embeddings");
      const builder = {
        select(columns) {
          calls.select = columns;
          return builder;
        },
        eq(column, value) {
          calls.filters.push([column, value]);
          return builder;
        },
        maybeSingle: async () => ({ data: existingEmbedding, error: null }),
        upsert: async (row, options) => {
          calls.upserts.push({ row, options });
          return { error: null };
        }
      };
      return builder;
    },
    rpc: async (name, args) => {
      calls.rpc.push({ name, args });
      return { data: rpcData, error: null };
    }
  };
  return { client, calls };
}

test("saves the correct entity reference for businesses, tenders, and schemes", async () => {
  const { client, calls } = createSupabaseMock();
  const repository = new EmbeddingRepository(client);
  const vector = Array(2048).fill(0.125);
  const base = { textHash: "same-hash", originalText: "Same text", vector };

  await repository.save({ ...base, entityRef: { type: "business", id: businessId } });
  await repository.save({ ...base, entityRef: { type: "tender", id: tenderId } });
  await repository.save({ ...base, entityRef: { type: "scheme", id: schemeId } });

  assert.deepEqual(calls.upserts.map(({ row }) => [
    row.business_id,
    row.tender_id,
    row.government_scheme_id
  ]), [
    [businessId, null, null],
    [null, tenderId, null],
    [null, null, schemeId]
  ]);
  assert.ok(calls.upserts.every(({ options }) => (
    options.onConflict === "text_hash,model,entity_key"
  )));
});

test("allows identical text to be stored for different businesses", async () => {
  const { client, calls } = createSupabaseMock();
  const repository = new EmbeddingRepository(client);
  const document = {
    textHash: "identical-text-hash",
    originalText: "Industrial pumps",
    vector: Array(2048).fill(0.25)
  };

  await repository.save({ ...document, entityRef: { type: "business", id: businessId } });
  await repository.save({ ...document, entityRef: { type: "business", id: secondBusinessId } });

  assert.equal(calls.upserts.length, 2);
  assert.notEqual(calls.upserts[0].row.business_id, calls.upserts[1].row.business_id);
  assert.equal(calls.upserts[0].row.text_hash, calls.upserts[1].row.text_hash);
});

test("uses entity-scoped uniqueness and removes the old global constraint safely", () => {
  assert.match(
    migration,
    /UNIQUE \(text_hash, model, entity_key\)/
  );
  assert.match(
    migration,
    /DROP CONSTRAINT IF EXISTS embeddings_text_hash_model_key/
  );
  assert.match(
    migration,
    /entity_key TEXT GENERATED ALWAYS AS/
  );
});

test("scopes cached embeddings to the requested entity", async () => {
  const { client, calls } = createSupabaseMock({
    existingEmbedding: { vector: `[${Array(2048).fill("0.5").join(",")}]` }
  });
  const repository = new EmbeddingRepository(client);

  const result = await repository.findByHash(
    "same-hash",
    { type: "business", id: businessId }
  );

  assert.equal(result.vector.length, 2048);
  assert.ok(calls.filters.some(([column, value]) => (
    column === "entity_key" && value === `business:${businessId}`
  )));
});

test("uses the exact cosine RPC through the supplied Supabase client", async () => {
  const expectedRows = [{ tender_id: tenderId, similarity: 0.92 }];
  const { client, calls } = createSupabaseMock({ rpcData: expectedRows });
  const repository = new EmbeddingRepository(client);

  const results = await repository.searchTendersByVector(Array(2048).fill(0.1), 5);

  assert.deepEqual(results, expectedRows);
  assert.equal(calls.rpc[0].name, "search_tenders_by_embedding");
  assert.equal(calls.rpc[0].args.result_limit, 5);
  assert.equal(calls.rpc[0].args.query_embedding.slice(1, -1).split(",").length, 2048);
});

test("requires a Supabase client rather than a raw PostgreSQL pool", () => {
  assert.throws(
    () => new EmbeddingRepository({ query: async () => ({ rows: [] }) }),
    /request-scoped Supabase client is required/
  );
});

test("rejects vectors with invalid dimensions before repository calls", async () => {
  const { client, calls } = createSupabaseMock();
  const repository = new EmbeddingRepository(client);

  await assert.rejects(
    repository.searchTendersByVector(Array(1536).fill(0.1)),
    /exactly 2048 finite values/
  );
  await assert.rejects(
    repository.save({
      textHash: "hash",
      originalText: "text",
      vector: [0.1],
      entityRef: { type: "business", id: businessId }
    }),
    /exactly 2048 finite values/
  );
  assert.equal(calls.rpc.length, 0);
  assert.equal(calls.upserts.length, 0);
});

test("requires exactly one valid entity reference for a save", async () => {
  const { client, calls } = createSupabaseMock();
  const repository = new EmbeddingRepository(client);
  const input = {
    textHash: "hash",
    originalText: "text",
    vector: Array(2048).fill(0.1)
  };

  await assert.rejects(repository.save(input), /entity reference is required/);
  await assert.rejects(
    repository.save({
      ...input,
      entityRef: { type: "business", id: businessId, tenderId }
    }),
    /entity reference is required/
  );
  assert.equal(calls.upserts.length, 0);
});

test("embedding write policies limit authenticated writes to owned businesses", () => {
  for (const [operation, command] of [
    ["insert", "INSERT"],
    ["update", "UPDATE"],
    ["delete", "DELETE"]
  ]) {
    const policyStart = migration.indexOf(`CREATE POLICY embeddings_${operation}_own_business`);
    assert.notEqual(policyStart, -1);
    const policyEnd = migration.indexOf(";", policyStart);
    const policy = migration.slice(policyStart, policyEnd + 1);
    assert.match(policy, new RegExp(`FOR ${command} TO authenticated`));
    assert.match(policy, /business_id IS NOT NULL/);
    assert.match(policy, /tender_id IS NULL/);
    assert.match(policy, /government_scheme_id IS NULL/);
    assert.match(policy, /businesses\.owner_id = \(SELECT auth\.uid\(\)\)/);
  }
});

test("exact tender search RPC is invoker-secured and uses cosine distance", () => {
  const functionStart = migration.indexOf("CREATE OR REPLACE FUNCTION public.search_tenders_by_embedding");
  assert.notEqual(functionStart, -1);
  const functionEnd = migration.indexOf("$function$;", functionStart);
  const searchFunction = migration.slice(functionStart, functionEnd);

  assert.match(searchFunction, /SECURITY INVOKER/);
  assert.doesNotMatch(searchFunction, /SECURITY DEFINER/);
  assert.match(searchFunction, /extensions\.vector_dims\(query_embedding\) <> 2048/);
  assert.match(searchFunction, /OPERATOR\(extensions\.<=>\)/);
  assert.match(searchFunction, /embeddings\.tender_id IS NOT NULL/);
  assert.match(searchFunction, /RETURNS TABLE \(tender_id UUID, similarity DOUBLE PRECISION\)/);
});

test("public embedding read policy excludes business embeddings", () => {
  const policyStart = migration.indexOf("CREATE POLICY embeddings_public_records_read");
  const policyEnd = migration.indexOf(";", policyStart);
  const policy = migration.slice(policyStart, policyEnd + 1);

  assert.match(policy, /business_id IS NULL/);
  assert.match(policy, /tender_id IS NOT NULL OR government_scheme_id IS NOT NULL/);
});

test("all migration RLS policies are recreated behind matching drop guards", () => {
  const creates = [...migration.matchAll(/CREATE POLICY (\w+) ON (public\.\w+)/g)];
  const drops = [...migration.matchAll(/DROP POLICY IF EXISTS (\w+) ON (public\.\w+);/g)];

  assert.equal(creates.length, 25);
  assert.equal(drops.length, creates.length);
  for (const [, policyName, tableName] of creates) {
    assert.match(
      migration,
      new RegExp(`DROP POLICY IF EXISTS ${policyName} ON ${tableName};\\s*CREATE POLICY ${policyName} ON ${tableName}`)
    );
  }
});

test("migration keeps exact 2048-dimensional vectors without approximate indexes", () => {
  assert.match(migration, /vector extensions\.vector\(2048\) NOT NULL/);
  assert.match(migration, /extensions\.vector_dims\(vector\) = 2048/);
  assert.doesNotMatch(migration, /USING\s+(?:hnsw|ivfflat)\b/i);
});

test("migration supports idempotent tender ingestion without deleting duplicate source data", () => {
  assert.match(migration, /GROUP BY source_url\s+HAVING COUNT\(\*\) > 1/);
  assert.match(migration, /CREATE UNIQUE INDEX IF NOT EXISTS tenders_source_url_unique_idx/);
  assert.match(migration, /Duplicate tender source_url values prevent creating/);
});
