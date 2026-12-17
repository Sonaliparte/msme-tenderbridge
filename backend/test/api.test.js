import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createApi } from "../src/api.js";
import { createAuthMiddleware } from "../src/authMiddleware.js";
import { Param2EmbeddingService } from "../src/param2EmbeddingService.js";
import { checkSupabaseConnection } from "../src/supabaseClient.js";

const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const otherUserId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const businessId = "11111111-1111-4111-8111-111111111111";
const tenderIdA = "22222222-2222-4222-8222-222222222222";
const tenderIdB = "33333333-3333-4333-8333-333333333333";
const tenderSeedUrl = new URL("../data/verified-tenders.json", import.meta.url);

test("public demo endpoint returns the verified seed and labels live status unverified", async () => {
  const seed = JSON.parse(await readFile(tenderSeedUrl, "utf8"));
  const app = createApi({ embeddingService: { embed: async () => [] } });

  await withServer(app, async (url) => {
    const response = await fetch(`${url}/api/demo/tenders`);
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.dataSource, "verified_tender_seed");
    assert.equal(body.isDemoData, true);
    assert.equal(body.liveStatus, "unverified");
    assert.equal(body.tenders.length, 5);
    assert.deepEqual(
      body.tenders.map((tender) => tender.reference),
      seed.map((record) => record.official_tender_reference)
    );
    for (const [index, tender] of body.tenders.entries()) {
      const source = seed[index];
      assert.equal(tender.title, source.title);
      assert.equal(tender.buyer, source.issuing_organization ?? source.department ?? null);
      assert.equal(tender.deadline, source.deadline);
      assert.equal(tender.sourceUrl, source.source_url);
      assert.equal(tender.verificationDate, source.verification_date);
      assert.equal(tender.liveStatus, "unverified");
      assert.equal(tender.isDemoData, true);
    }
  });
});

test("public demo search embeds a query and ranks only the verified seed with Param2 cosine", async () => {
  const vectorFor = (text) => {
    const vector = Array(2048).fill(0);
    vector[text.toLowerCase().includes("fuel filter") || text.includes("MT STORES") ? 0 : 1] = 1;
    return vector;
  };
  const embeddedTexts = [];
  const app = createApi({
    embeddingService: {
      embed: async (text) => {
        embeddedTexts.push(text);
        return vectorFor(text);
      }
    }
  });

  await withServer(app, async (url) => {
    const response = await jsonRequest(url, "/api/demo/search", "POST", {
      query: "Fuel Filter",
      limit: 3
    });
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.dataSource, "verified_tender_seed");
    assert.equal(body.isDemoData, true);
    assert.equal(body.liveStatus, "unverified");
    assert.equal(body.results.length, 3);
    assert.equal(body.results[0].reference, "GEM/2026/B/8359667");
    assert.equal(body.results[0].similarity, 1);
    assert.equal(body.results[0].requirements.length > 0, true);
    assert.ok(body.results[0].matchReasons.some((reason) => (
      reason.sourceType === "Tender keyword"
      && reason.text === "Fuel Filter"
      && reason.matchedTerms.includes("fuel")
    )));
    assert.equal(embeddedTexts.length, 6);

    const repeated = await jsonRequest(url, "/api/demo/search", "POST", {
      query: "Fuel Filter"
    });
    assert.equal(repeated.status, 200);
    assert.equal(embeddedTexts.length, 7);
  });
});

test("public demo search validates input and rate-limits API use", async () => {
  let embedCalls = 0;
  const app = createApi({
    embeddingService: {
      embed: async () => {
        embedCalls += 1;
        return Array(2048).fill(1);
      }
    }
  });

  await withServer(app, async (url) => {
    const invalid = await jsonRequest(url, "/api/demo/search", "POST", { query: " " });
    assert.equal(invalid.status, 400);
    assert.equal(embedCalls, 0);

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await jsonRequest(url, "/api/demo/search", "POST", {
        query: `query ${attempt}`
      });
      assert.equal(response.status, 200);
    }
    const limited = await jsonRequest(url, "/api/demo/search", "POST", {
      query: "one more"
    });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
    assert.equal(embedCalls, 6 + 7);
  });
});

test("health endpoint reports server and Supabase status without configuration details", async () => {
  const app = createApi({
    embeddingService: { embed: async () => [] },
    supabaseHealthCheck: () => checkSupabaseConnection({ env: {} })
  });

  await withServer(app, async (url) => {
    const response = await fetch(`${url}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "degraded",
      server: "ok",
      supabase: {
        status: "not_configured",
        auth: "not_checked",
        database: "not_checked",
        missingTables: [],
        unavailableTables: []
      }
    });
  });
});

test("configured frontend origin is the only one allowed by API CORS", async () => {
  const app = createApi({
    embeddingService: { embed: async () => [] },
    frontendOrigin: "https://demo.example.test"
  });

  await withServer(app, async (url) => {
    const allowed = await fetch(`${url}/api/demo/search`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://demo.example.test",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type"
      }
    });
    assert.equal(allowed.status, 204);
    assert.equal(allowed.headers.get("access-control-allow-origin"), "https://demo.example.test");

    const denied = await fetch(`${url}/api/demo/search`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://untrusted.example.test",
        "Access-Control-Request-Method": "POST"
      }
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get("access-control-allow-origin"), null);
  });
});

test("business APIs require authentication", async () => {
  const auth = createAuthMiddleware({
    requestClientFactory: () => {
      assert.fail("A client must not be constructed without a bearer token");
    }
  });
  const app = createApi({ embeddingService: { embed: async () => [] }, authenticateRequest: auth });

  await withServer(app, async (url) => {
    const response = await fetch(`${url}/api/businesses`);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Authentication required" });
    const savedResponse = await fetch(`${url}/api/saved/tenders`);
    assert.equal(savedResponse.status, 401);
  });
});

test("business create derives ownership and rejects owner spoofing", async () => {
  const database = createDatabase();
  const app = createApi({
    embeddingService: { embed: async () => Array(2048).fill(0) },
    authenticateRequest: testAuth(database.client, {})
  });

  await withServer(app, async (url) => {
    const spoofed = await jsonRequest(url, "/api/businesses", "POST", {
      business_name: "Example Works",
      owner_id: otherUserId
    });
    assert.equal(spoofed.status, 400);
    assert.equal(database.calls.some((call) => call.action === "insert"), false);

    const created = await jsonRequest(url, "/api/businesses", "POST", {
      business_name: "Example Works",
      description: "We build industrial water pumps.",
      business_type: "manufacturer",
      year_established: 2001,
      udyam_registration_number: "UDYAM-MH-12-0000001",
      gstin: "27AAPFU0939F1ZV",
      website: "https://example.test",
      city: "Pune",
      pin_code: "411001",
      full_address: "Industrial Estate, Pune",
      business_category: "Water equipment",
      services_offered: "Pump maintenance",
      product_keywords: ["industrial pumps"],
      annual_turnover_range: "1-5 crore",
      employee_count_range: "10-49",
      custom_certifications: ["Test certification"],
      products: ["Water pumps"],
      certifications: [],
      profile_details: {
        manufacturingSector: "Water management",
        productDetails: [{
          name: "Industrial water pump",
          category: "Centrifugal pump",
          specifications: "Polypropylene casing"
        }]
      }
    });
    assert.equal(created.status, 201);
    const body = await created.json();
    assert.equal(body.business.owner_id, userId);
    assert.deepEqual(body.business.product_keywords, ["industrial pumps"]);
    assert.deepEqual(body.business.profile_details.productDetails[0], {
      name: "Industrial water pump",
      category: "Centrifugal pump",
      specifications: "Polypropylene casing"
    });
    assert.equal(body.business.year_established, 2001);
    assert.equal(database.calls.find((call) => call.action === "insert").payload.owner_id, userId);
    const updated = await jsonRequest(
      url,
      `/api/businesses/${body.business.id}`,
      "PATCH",
      { description: "Updated pump manufacturing description." }
    );
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).business.owner_id, userId);
    assert.ok(database.calls.some((call) => (
      call.action === "update"
      && call.filters.some(([column, value]) => column === "owner_id" && value === userId)
    )));
    const invalidDetails = await jsonRequest(url, "/api/businesses", "POST", {
      business_name: "Example Works",
      profile_details: []
    });
    assert.equal(invalidDetails.status, 400);

    database.businesses.push({
      id: businessId,
      owner_id: otherUserId,
      business_name: "Not owned by this user"
    });
    const foreign = await fetch(`${url}/api/businesses/${businessId}`);
    assert.equal(foreign.status, 404);
  });
});

test("saved tender APIs persist per authenticated user and remain idempotent", async () => {
  const tender = {
    id: tenderIdA,
    title: "Industrial water pump supply",
    description: "Supply of industrial water pumps",
    source_portal: "GeM",
    official_tender_reference: "GEM/2026/B/1234567",
    source_url: "https://gem.gov.in/tender/1234567",
    issuing_organization: "Water Department",
    deadline: "2027-01-15T00:00:00Z",
    status: "unknown",
    is_demo_seed: true
  };
  const database = createDatabase({ tenders: [tender] });
  const app = createApi({
    embeddingService: { embed: async () => Array(2048).fill(0) },
    authenticateRequest: testAuth(database.client, {})
  });
  const identity = {
    source_portal: tender.source_portal,
    official_tender_reference: tender.official_tender_reference
  };

  await withServer(app, async (url) => {
    const spoofed = await jsonRequest(url, "/api/saved/tenders", "POST", {
      ...identity,
      profile_id: otherUserId
    });
    assert.equal(spoofed.status, 400);

    const firstSave = await jsonRequest(url, "/api/saved/tenders", "POST", identity);
    assert.equal(firstSave.status, 201);
    assert.deepEqual(await firstSave.json(), { saved: true });
    assert.equal(database.savedTenders[0].profile_id, userId);

    const duplicateSave = await jsonRequest(url, "/api/saved/tenders", "POST", identity);
    assert.equal(duplicateSave.status, 200);
    assert.equal(database.savedTenders.length, 1);

    const listed = await fetch(`${url}/api/saved/tenders`);
    assert.equal(listed.status, 200);
    const listedBody = await listed.json();
    assert.equal(listedBody.tenders.length, 1);
    assert.equal(listedBody.tenders[0].reference, tender.official_tender_reference);
    assert.equal(listedBody.tenders[0].isDemoData, true);

    const removed = await jsonRequest(url, "/api/saved/tenders", "DELETE", identity);
    assert.equal(removed.status, 200);
    assert.deepEqual(await removed.json(), { saved: false });
    assert.equal(database.savedTenders.length, 0);
  });
});

test("search validates business scope and requires a usable description", async () => {
  const database = createDatabase({
    businesses: [{ id: businessId, owner_id: userId, description: null }]
  });
  let embedCalls = 0;
  const app = createApi({
    embeddingService: {
      embed: async () => {
        embedCalls += 1;
        return Array(2048).fill(0.1);
      }
    },
    authenticateRequest: testAuth(database.client, {
      searchTendersByVector: async () => []
    })
  });

  await withServer(app, async (url) => {
    const invalidId = await jsonRequest(url, "/api/search/tenders", "POST", {
      businessId: "not-a-uuid"
    });
    assert.equal(invalidId.status, 400);

    const missingDescription = await jsonRequest(url, "/api/search/tenders", "POST", {
      businessId
    });
    assert.equal(missingDescription.status, 400);
    assert.equal(embedCalls, 0);
  });
});

test("search reuses cached Param 2 vectors and returns descending tender relevance", async () => {
  const database = createDatabase({
    businesses: [{
      id: businessId,
      owner_id: userId,
      business_name: "Example Works",
      description: "Industrial water pumps"
    }],
    tenders: [
      {
        id: tenderIdA,
        title: "Pump equipment tender",
        source_url: "https://tenders.example.test/a",
        issuing_organization: "Water Department",
        deadline: "2027-01-15T00:00:00Z"
      },
      {
        id: tenderIdB,
        title: "Pump maintenance tender",
        source_url: "https://tenders.example.test/b",
        issuing_organization: "Municipal Corporation",
        deadline: "2027-02-01T00:00:00Z"
      }
    ]
  });
  const cachedVector = Array(2048).fill(0.25);
  const repositoryCalls = { find: [], searches: [] };
  const repository = {
    findByHash: async (hash, entityRef) => {
      repositoryCalls.find.push({ hash, entityRef });
      return { vector: cachedVector };
    },
    searchTendersByVector: async (vector, limit) => {
      repositoryCalls.searches.push({ vector, limit });
      return [
        { tender_id: tenderIdB, similarity: 0.62 },
        { tender_id: tenderIdA, similarity: 0.94 }
      ];
    }
  };
  let apiCalls = 0;
  const embeddingService = new Param2EmbeddingService({
    apiKey: "test-only-key",
    fetchImpl: async () => {
      apiCalls += 1;
      throw new Error("Cached search must not call Param 2");
    }
  });
  const app = createApi({
    embeddingService,
    authenticateRequest: testAuth(database.client, repository)
  });

  await withServer(app, async (url) => {
    const response = await jsonRequest(url, "/api/search/tenders", "POST", {
      businessId,
      businessDescription: "We manufacture industrial water pumps.",
      limit: 5
    });
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(apiCalls, 0);
    assert.equal(repositoryCalls.find.length, 1);
    assert.deepEqual(repositoryCalls.find[0].entityRef, { type: "business", id: businessId });
    assert.equal(repositoryCalls.searches[0].vector.length, 2048);
    assert.equal(repositoryCalls.searches[0].limit, 5);
    assert.deepEqual(body.results.map((match) => match.tenderId), [tenderIdA, tenderIdB]);
    assert.deepEqual(body.results.map((match) => match.similarity), [0.94, 0.62]);
    assert.equal(body.results[0].sourceUrl, "https://tenders.example.test/a");
    assert.equal(body.results[0].organization, "Water Department");
    assert.match(body.relevanceNote, /not an eligibility determination/i);
  });
});

function testAuth(supabase, embeddingRepository) {
  return (request, _response, next) => {
    request.user = { id: userId };
    request.supabase = supabase;
    request.embeddingRepository = embeddingRepository;
    next();
  };
}

function createDatabase({ businesses = [], tenders = [], savedTenders = [] } = {}) {
  const calls = [];

  function from(table) {
    const query = {
      table,
      action: "select",
      filters: [],
      selected: null,
      payload: null,
      inFilter: null,
      isDelete: false,
      select(columns) {
        this.selected = columns;
        return this;
      },
      eq(column, value) {
        this.filters.push([column, value]);
        return this;
      },
      in(column, values) {
        this.inFilter = [column, values];
        return this;
      },
      order() {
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
        this.isDelete = true;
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
        calls.push({
          table: this.table,
          action: this.action,
          filters: [...this.filters],
          payload: this.payload
        });
        const rows = table === "businesses"
          ? businesses
          : table === "saved_tenders"
            ? savedTenders
            : tenders;
        const matches = rows.filter((row) => this.filters.every(
          ([column, value]) => row[column] === value
        ));

        if (this.action === "insert") {
          const row = { id: "99999999-9999-4999-8999-999999999999", ...this.payload };
          rows.push(row);
          return Promise.resolve({ data: row, error: null });
        }
        if (this.action === "update") {
          const row = matches[0];
          if (row) Object.assign(row, this.payload);
          return Promise.resolve({ data: row ?? null, error: null });
        }
        if (this.action === "delete") {
          for (const row of matches) {
            const index = rows.indexOf(row);
            if (index >= 0) rows.splice(index, 1);
          }
          return Promise.resolve({ data: null, error: null });
        }
        if (this.inFilter) {
          const [column, values] = this.inFilter;
          const filtered = rows.filter((row) => values.includes(row[column]));
          return Promise.resolve({ data: filtered, error: null });
        }
        return Promise.resolve({
          data: single ? (matches[0] ?? null) : matches,
          error: null
        });
      }
    };
    return query;
  }

  return { client: { from }, businesses, tenders, savedTenders, calls };
}

async function withServer(app, callback) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  try {
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

function jsonRequest(baseUrl, path, method, body) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}
