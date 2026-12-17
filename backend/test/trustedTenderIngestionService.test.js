import test from "node:test";
import assert from "node:assert/strict";
import { createTrustedTenderIngestionService } from "../src/trustedTenderIngestionService.js";

const tenderId = "22222222-2222-4222-8222-222222222222";
const tenderRecord = {
  official_tender_reference: "TEST-REF-123",
  title: "Industrial water pump supply",
  description: "Supply industrial pumps for a water treatment facility.",
  product_category: "Pumping equipment",
  relevant_keywords: ["industrial pump", "water treatment"],
  issuing_organization: "Water Department",
  source_document_id: "bid-document-123",
  source_portal: "Official Tender Portal",
  source_url: "https://tenders.example.test/notice/123",
  publication_date: "2026-12-16T00:00:00.000Z",
  deadline: "2026-12-31T12:00:00.000Z",
  verification_date: "2026-12-17T00:00:00.000Z",
  status: "open",
  source_metadata: {
    source_document_filename: "GeM-Bidding-12345678.pdf",
    document_dated: "07-12-2026",
    extraction_status: "success",
    extraction_completeness: "partial",
    missing_details: ["Buyer specification attachment not included"],
    official_document_verified: true,
    verification_method: "Official source document comparison",
    mse_relaxation: "No"
  },
  requirements: [{
    requirement_type: "turnover",
    description: "Minimum annual turnover as stated in the bid document",
    required_value: "2500000",
    unit: "INR",
    is_mandatory: true,
    clause_reference: "4.2",
    requirement_scope: "financial"
  }]
};
const testEnv = {
  SUPABASE_URL: "https://tenderbridge.example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-trusted-key",
  PARAM_API_KEY: "test-only-param-key"
};

test("trusted ingestion stores source data and reuses the cached tender vector", async () => {
  const database = createSupabaseMock();
  const vectors = Array.from({ length: 2048 }, (_, index) => index / 2048);
  let apiCalls = 0;
  let clientCredentials;
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: (url, key, options) => {
      clientCredentials = { url, key, options };
      return database.client;
    },
    fetchImpl: async (url, options) => {
      apiCalls += 1;
      assert.equal(url, "https://api-3cf4b59f.bharatgen.com/v1/embeddings");
      assert.equal(options.headers.Authorization, "Bearer test-only-param-key");
      assert.deepEqual(JSON.parse(options.body), {
        model: "param2-embedding",
        input: `${tenderRecord.title}\n${tenderRecord.description}`
      });
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [{ embedding: vectors }] })
      };
    }
  });

  const first = await service.ingest(tenderRecord);
  const second = await service.ingest(tenderRecord);

  assert.equal(first.id, tenderId);
  assert.equal(first.dimensions, 2048);
  assert.equal(first.source_url, tenderRecord.source_url);
  assert.equal(first.source_portal, tenderRecord.source_portal);
  assert.equal(first.verification_date, tenderRecord.verification_date);
  assert.equal(second.id, tenderId);
  assert.equal(apiCalls, 1);
  assert.equal(database.tenders.length, 1);
  assert.equal(database.documents.length, 1);
  assert.equal(database.embeddings.length, 1);
  assert.equal(database.tenders[0].official_tender_reference, tenderRecord.official_tender_reference);
  assert.equal(database.tenders[0].product_category, tenderRecord.product_category);
  assert.deepEqual(database.tenders[0].relevant_keywords, tenderRecord.relevant_keywords);
  assert.equal(database.tenders[0].publication_date, tenderRecord.publication_date);
  assert.equal(database.tenders[0].deadline, tenderRecord.deadline);
  assert.equal(database.documents[0].source_document_id, tenderRecord.source_document_id);
  assert.equal(database.documents[0].source_document_filename, "GeM-Bidding-12345678.pdf");
  assert.equal(database.documents[0].extraction_completeness, "partial");
  assert.deepEqual(database.documents[0].missing_details, [
    "Buyer specification attachment not included"
  ]);
  assert.equal(database.documents[0].official_document_verified, true);
  assert.equal(database.documents[0].source_metadata.mse_relaxation, "No");
  assert.equal(Object.hasOwn(database.tenders[0], "source_document_id"), false);
  assert.deepEqual(database.requirements, [{
    ...tenderRecord.requirements[0],
    source_document_id: tenderRecord.source_document_id,
    source_context: null,
    tender_id: tenderId
  }]);
  assert.equal(database.embeddings[0].tender_id, tenderId);
  assert.equal(database.embeddings[0].vector.slice(1, -1).split(",").length, 2048);
  assert.equal(clientCredentials.url, testEnv.SUPABASE_URL);
  assert.equal(clientCredentials.key, testEnv.SUPABASE_SERVICE_ROLE_KEY);
  assert.deepEqual(database.upsertConflicts, [
    ["source_portal,official_tender_reference"],
    ["tender_id,source_document_id"],
    ["tender_id,requirement_identity_key"],
    ["text_hash,model,entity_key"],
    ["tender_id,source_document_id"],
    ["tender_id,requirement_identity_key"]
  ]);
});

test("seed execution marks stored tenders as demo seed data", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);

  await service.ingestMany([tenderRecord], { isDemoSeed: true });

  assert.equal(database.tenders[0].is_demo_seed, true);
  assert.equal(database.documents.length, 1);
});

test("identical requirement wording in different clauses remains distinct", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);
  const requirement = {
    ...tenderRecord.requirements[0],
    source_document_id: undefined,
    clause_reference: "5.1"
  };

  await service.ingest({
    ...tenderRecord,
    requirements: [
      requirement,
      { ...requirement, clause_reference: "5.2" }
    ]
  });

  assert.equal(database.requirements.length, 2);
  assert.deepEqual(
    database.requirements.map(({ clause_reference }) => clause_reference),
    ["5.1", "5.2"]
  );
});

test("ingesting the same source clause repeatedly remains idempotent", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);

  await service.ingest(tenderRecord);
  await service.ingest(tenderRecord);

  assert.equal(database.requirements.length, 1);
  assert.equal(database.requirements[0].source_document_id, "bid-document-123");
});

test("identical requirements from different source documents remain distinct", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);
  const { source_document_id: _sourceDocumentId, ...requirement } = tenderRecord.requirements[0];

  await service.ingest({
    ...tenderRecord,
    requirements: [
      { ...requirement, source_document_id: "document-A" },
      { ...requirement, source_document_id: "document-B" }
    ]
  });

  assert.equal(database.requirements.length, 2);
  assert.deepEqual(
    database.requirements.map(({ source_document_id }) => source_document_id),
    ["document-A", "document-B"]
  );
});

test("missing clause references use a deterministic source-document fallback", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);
  const { clause_reference: _clauseReference, ...requirement } = tenderRecord.requirements[0];
  const { source_document_id: _sourceDocumentId, ...tenderWithoutDocumentId } = tenderRecord;

  const tender = { ...tenderWithoutDocumentId, requirements: [requirement] };
  await service.ingest(tender);
  await service.ingest(tender);

  assert.equal(database.requirements.length, 1);
  assert.equal(database.requirements[0].source_document_id, tenderRecord.source_url);
  assert.equal(database.requirements[0].clause_reference, null);
});

test("distinct source contexts disambiguate identical clauses without references", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);
  const { clause_reference: _clauseReference, ...requirement } = tenderRecord.requirements[0];

  await service.ingest({
    ...tenderRecord,
    requirements: [
      { ...requirement, source_context: "Eligibility / turnover" },
      { ...requirement, source_context: "Eligibility / prior experience" }
    ]
  });

  assert.equal(database.requirements.length, 2);
  assert.deepEqual(
    database.requirements.map(({ source_context }) => source_context),
    ["Eligibility / turnover", "Eligibility / prior experience"]
  );
});

test("ambiguous identical fallback requirements are rejected before database calls", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);
  const {
    clause_reference: _clauseReference,
    ...requirement
  } = tenderRecord.requirements[0];
  requirement.source_context = "Eligibility / turnover";

  await assert.rejects(
    service.ingest({
      ...tenderRecord,
      requirements: [requirement, { ...requirement }]
    }),
    /are ambiguous/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion rejects incomplete source provenance before database calls", async () => {
  const database = createSupabaseMock();
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => {
      assert.fail("Invalid source records must not call Param 2");
    }
  });

  const incompleteTender = { ...tenderRecord };
  delete incompleteTender.verification_date;
  await assert.rejects(
    service.ingest(incompleteTender),
    /verification_date is required/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion requires an official reference before database calls", async () => {
  const database = createSupabaseMock();
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => {
      assert.fail("A missing official reference must not call Param 2");
    }
  });
  const incompleteTender = { ...tenderRecord };
  delete incompleteTender.official_tender_reference;

  await assert.rejects(
    service.ingest(incompleteTender),
    /official_tender_reference is required/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion deduplicates changed source URLs by portal and official reference", async () => {
  const database = createSupabaseMock();
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ embedding: Array(2048).fill(0.25) }] })
    })
  });

  await service.ingest(tenderRecord);
  await service.ingest({
    ...tenderRecord,
    source_url: "https://tenders.example.test/notice/updated"
  });

  assert.equal(database.tenders.length, 1);
  assert.equal(database.tenders[0].source_url, "https://tenders.example.test/notice/updated");
});

test("trusted ingestion rejects a source URL assigned to another tender", async () => {
  const database = createSupabaseMock();
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => {
      assert.fail("Conflicting provenance must be rejected before Param 2");
    }
  });

  database.tenders.push({
    id: tenderId,
    source_url: tenderRecord.source_url,
    source_portal: tenderRecord.source_portal,
    official_tender_reference: "OTHER-REF"
  });

  await assert.rejects(
    service.ingest(tenderRecord),
    /already assigned to a different official tender/
  );
  assert.equal(database.tenders.length, 1);
});

test("trusted ingestion validates all structured requirements before database calls", async () => {
  const database = createSupabaseMock();
  const service = createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => {
      assert.fail("Invalid requirements must not call Param 2");
    }
  });

  await assert.rejects(
    service.ingest({
      ...tenderRecord,
      requirements: [{ requirement_type: "experience", description: "Prior experience" }]
    }),
    /is_mandatory must be a boolean/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion rejects requirements missing mandatory fields before database calls", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);

  await assert.rejects(
    service.ingest({
      ...tenderRecord,
      requirements: [{ requirement_type: "experience", is_mandatory: true }]
    }),
    /requirements\[0\]\.description is required/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion validates source document metadata before database calls", async () => {
  const database = createSupabaseMock();
  const service = createIngestionService(database);

  await assert.rejects(
    service.ingest({
      ...tenderRecord,
      source_metadata: { ...tenderRecord.source_metadata, missing_details: "not-an-array" }
    }),
    /source_metadata\.missing_details must be an array/
  );
  assert.equal(database.calls.length, 0);
});

test("trusted ingestion requires a backend-only service-role key", () => {
  assert.throws(
    () => createTrustedTenderIngestionService({
      env: {
        SUPABASE_URL: testEnv.SUPABASE_URL,
        PARAM_API_KEY: testEnv.PARAM_API_KEY
      },
      clientFactory: () => {
        assert.fail("The client must not be constructed without the trusted key");
      }
    }),
    /Missing required backend environment variable: SUPABASE_SERVICE_ROLE_KEY/
  );
});

function createSupabaseMock() {
  const tenders = [];
  const documents = [];
  const requirements = [];
  const embeddings = [];
  const calls = [];
  const upsertConflicts = [];

  function from(table) {
    const builder = {
      table,
      action: "select",
      filters: [],
      payload: null,
      conflictOptions: null,
      select() {
        return this;
      },
      eq(column, value) {
        this.filters.push(["eq", column, value]);
        return this;
      },
      neq(column, value) {
        this.filters.push(["neq", column, value]);
        return this;
      },
      insert(payload) {
        this.action = "insert";
        this.payload = payload;
        return this;
      },
      update(payload) {
        this.action = "update";
        this.payload = payload;
        return this;
      },
      delete() {
        this.action = "delete";
        return this;
      },
      upsert(payload, options) {
        this.action = "upsert";
        this.payload = payload;
        this.conflictOptions = options;
        if (options?.onConflict) upsertConflicts.push([options.onConflict]);
        return this;
      },
      maybeSingle() {
        return this.execute(true);
      },
      single() {
        return this.execute(true);
      },
      // oxlint-disable-next-line unicorn/no-thenable -- Supabase query builders are awaitable.
      then(resolve, reject) {
        return this.execute(false).then(resolve, reject);
      },
      execute(single) {
        calls.push({ table: this.table, action: this.action });
        const rows = this.table === "tenders"
          ? tenders
          : this.table === "tender_documents"
            ? documents
            : this.table === "tender_requirements"
              ? requirements
              : embeddings;
        const matches = rows.filter((row) => this.filters.every(([operator, column, value]) => (
          operator === "eq" ? row[column] === value : row[column] !== value
        )));

        if (this.action === "insert") {
          const row = { id: tenderId, ...this.payload };
          rows.push(row);
          return Promise.resolve({ data: row, error: null });
        }
        if (this.action === "update") {
          const row = matches[0];
          if (row) Object.assign(row, this.payload);
          return Promise.resolve({ data: row ?? null, error: null });
        }
        if (this.action === "delete") {
          for (const row of matches) embeddings.splice(embeddings.indexOf(row), 1);
          return Promise.resolve({ data: null, error: null });
        }
        if (this.action === "upsert") {
          if (this.table === "tenders") {
            const row = tenders.find((tender) => (
              tender.source_portal === this.payload.source_portal
              && tender.official_tender_reference === this.payload.official_tender_reference
            ));
            if (row) Object.assign(row, this.payload);
            else tenders.push({ id: tenderId, ...this.payload });
            return Promise.resolve({ data: row ?? tenders.at(-1), error: null });
          }
          if (this.table === "tender_requirements") {
            for (const payload of this.payload) {
              const row = requirements.find((requirement) => (
                requirement.tender_id === payload.tender_id
                && requirement.source_document_id === payload.source_document_id
                && requirement.clause_reference === payload.clause_reference
                && requirement.requirement_scope === payload.requirement_scope
                && requirement.source_context === payload.source_context
                && requirement.requirement_type === payload.requirement_type
                && requirement.description === payload.description
                && requirement.required_value === payload.required_value
                && requirement.unit === payload.unit
                && requirement.is_mandatory === payload.is_mandatory
              ));
              if (row) Object.assign(row, payload);
              else requirements.push({ ...payload });
            }
            return Promise.resolve({ data: null, error: null });
          }
          if (this.table === "tender_documents") {
            const row = documents.find((document) => (
              document.tender_id === this.payload.tender_id
              && document.source_document_id === this.payload.source_document_id
            ));
            if (row) Object.assign(row, this.payload);
            else documents.push({ ...this.payload });
            return Promise.resolve({ data: null, error: null });
          }
          const row = embeddings.find((embedding) => (
            embedding.text_hash === this.payload.text_hash
            && embedding.model === this.payload.model
            && embedding.entity_key === `tender:${this.payload.tender_id}`
          ));
          if (row) Object.assign(row, this.payload);
          else embeddings.push({
            ...this.payload,
            entity_key: `tender:${this.payload.tender_id}`
          });
          return Promise.resolve({ data: null, error: null });
        }
        return Promise.resolve({
          data: single ? (matches[0] ?? null) : matches,
          error: null
        });
      }
    };
    return builder;
  }

  return {
    client: {
      from,
      rpc: async () => ({ data: [], error: null })
    },
    tenders,
    documents,
    requirements,
    embeddings,
    calls,
    upsertConflicts
  };
}

function createIngestionService(database) {
  return createTrustedTenderIngestionService({
    env: testEnv,
    clientFactory: () => database.client,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ embedding: Array(2048).fill(0.25) }] })
    })
  });
}
