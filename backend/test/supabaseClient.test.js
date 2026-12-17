import test from "node:test";
import assert from "node:assert/strict";
import {
  createRequestSupabaseClient,
  createSupabaseClient,
  createTrustedSupabaseClient,
  checkSupabaseConnection,
  readSupabaseConfig
} from "../src/supabaseClient.js";

const config = {
  SUPABASE_URL: "https://tenderbridge.example.supabase.co",
  SUPABASE_ANON_KEY: "publishable-test-key"
};

test("reports a missing Supabase URL without exposing configuration", () => {
  assert.throws(
    () => readSupabaseConfig({ SUPABASE_ANON_KEY: config.SUPABASE_ANON_KEY }),
    (error) => error.message === "Missing required backend environment variable: SUPABASE_URL"
  );
});

test("reports a missing Supabase anon key", () => {
  assert.throws(
    () => readSupabaseConfig({ SUPABASE_URL: config.SUPABASE_URL }),
    (error) => error.message === "Missing required backend environment variable: SUPABASE_ANON_KEY"
  );
});

test("rejects malformed Supabase URLs without including the value in errors", () => {
  assert.throws(
    () => readSupabaseConfig({ ...config, SUPABASE_URL: "not-a-url" }),
    (error) => error.message === "SUPABASE_URL must be a valid HTTP(S) URL"
  );
});

test("initializes the reusable client with only the anon key", () => {
  let received;
  const expectedClient = {};
  const client = createSupabaseClient(config, (...args) => {
    received = args;
    return expectedClient;
  });

  assert.equal(client, expectedClient);
  assert.equal(received[0], config.SUPABASE_URL);
  assert.equal(received[1], config.SUPABASE_ANON_KEY);
  assert.deepEqual(received[2].auth, {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  });
});

test("creates a request-scoped client that forwards the user's access token", () => {
  let received;
  const expectedClient = {};
  const client = createRequestSupabaseClient("test-user-access-token", config, (...args) => {
    received = args;
    return expectedClient;
  });

  assert.equal(client, expectedClient);
  assert.equal(received[1], config.SUPABASE_ANON_KEY);
  assert.equal(received[2].global.headers.Authorization, "Bearer test-user-access-token");
});

test("requires a user token for a request-scoped client", () => {
  assert.throws(
    () => createRequestSupabaseClient(" ", config, () => {
      throw new Error("client factory should not run");
    }),
    /A user access token is required/
  );
});

test("initializes a trusted backend client only with its dedicated key", () => {
  let received;
  const expectedClient = {};
  const client = createTrustedSupabaseClient({
    SUPABASE_URL: config.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: "test-only-service-role-key"
  }, (...args) => {
    received = args;
    return expectedClient;
  });

  assert.equal(client, expectedClient);
  assert.equal(received[0], config.SUPABASE_URL);
  assert.equal(received[1], "test-only-service-role-key");
  assert.deepEqual(received[2].auth, {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  });
});

test("trusted backend client reports a missing dedicated key without exposing values", () => {
  assert.throws(
    () => createTrustedSupabaseClient({ SUPABASE_URL: config.SUPABASE_URL }),
    (error) => error.message === "Missing required backend environment variable: SUPABASE_SERVICE_ROLE_KEY"
  );
});

test("health check separates Auth from database and accepts expected private-table RLS denials", async () => {
  const result = await checkSupabaseConnection({
    env: config,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      if (path === "/auth/v1/health") return { ok: true };
      const table = path.split("/").at(-1);
      if (["profiles", "businesses", "saved_tenders", "saved_schemes", "tender_match_history"].includes(table)) {
        return { ok: false, json: async () => ({ code: "42501" }) };
      }
      return { ok: true };
    }
  });

  assert.deepEqual(result, {
    status: "connected",
    auth: "connected",
    database: "connected",
    missingTables: [],
    unavailableTables: []
  });
});

test("health check lists tables missing from the PostgREST schema cache", async () => {
  const result = await checkSupabaseConnection({
    env: config,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      if (path === "/auth/v1/health") return { ok: true };
      const table = path.split("/").at(-1);
      return table === "tenders"
        ? { ok: false, json: async () => ({ code: "PGRST205" }) }
        : { ok: true };
    }
  });

  assert.equal(result.auth, "connected");
  assert.equal(result.database, "schema_unavailable");
  assert.equal(result.status, "degraded");
  assert.deepEqual(result.missingTables, ["tenders"]);
});

test("health check reports failed public table permissions separately", async () => {
  const result = await checkSupabaseConnection({
    env: config,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      if (path === "/auth/v1/health") return { ok: true };
      const table = path.split("/").at(-1);
      return table === "tenders"
        ? { ok: false, json: async () => ({ code: "42501" }) }
        : { ok: true };
    }
  });

  assert.equal(result.auth, "connected");
  assert.equal(result.database, "unavailable");
  assert.deepEqual(result.unavailableTables, ["tenders"]);
});
