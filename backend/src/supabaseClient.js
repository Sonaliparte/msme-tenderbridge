import { createClient } from "@supabase/supabase-js";

const serverAuthOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false
};
const requiredDatabaseTables = [
  "profiles",
  "businesses",
  "tenders",
  "tender_requirements",
  "tender_documents",
  "government_schemes",
  "scheme_eligibility_rules",
  "saved_tenders",
  "saved_schemes",
  "tender_match_history",
  "embeddings"
];
const publicReadTables = new Set([
  "tenders",
  "tender_requirements",
  "tender_documents",
  "government_schemes",
  "scheme_eligibility_rules",
  "embeddings"
]);

export function readSupabaseConfig(env = process.env) {
  const url = readSupabaseUrl(env);
  const anonKey = env.SUPABASE_ANON_KEY?.trim();

  if (!anonKey) {
    throw new Error("Missing required backend environment variable: SUPABASE_ANON_KEY");
  }

  return { url, anonKey };
}

export function createTrustedSupabaseClient(env = process.env, clientFactory = createClient) {
  const url = readSupabaseUrl(env);
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!serviceRoleKey) {
    throw new Error("Missing required backend environment variable: SUPABASE_SERVICE_ROLE_KEY");
  }

  return clientFactory(url, serviceRoleKey, { auth: serverAuthOptions });
}

function readSupabaseUrl(env) {
  const url = env.SUPABASE_URL?.trim();
  if (!url) {
    throw new Error("Missing required backend environment variable: SUPABASE_URL");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("SUPABASE_URL must be a valid HTTP(S) URL");
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error("SUPABASE_URL must be a valid HTTP(S) URL");
  }

  return url;
}

export function createSupabaseClient(env = process.env, clientFactory = createClient) {
  const { url, anonKey } = readSupabaseConfig(env);
  return clientFactory(url, anonKey, { auth: serverAuthOptions });
}

export async function checkSupabaseConnection({
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = 3000
} = {}) {
  if (!env.SUPABASE_URL?.trim() || !env.SUPABASE_ANON_KEY?.trim()) {
    return {
      status: "not_configured",
      auth: "not_checked",
      database: "not_checked",
      missingTables: [],
      unavailableTables: []
    };
  }

  let config;
  try {
    config = readSupabaseConfig(env);
  } catch {
    return {
      status: "unavailable",
      auth: "unavailable",
      database: "unavailable",
      missingTables: [],
      unavailableTables: []
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  timeout.unref?.();

  try {
    const [authResult, tableResults] = await Promise.all([
      fetchImpl(new URL("/auth/v1/health", config.url), {
        method: "GET",
        headers: { apikey: config.anonKey },
        signal: controller.signal
      }).then((response) => ({ ok: response.ok })).catch(() => ({ ok: false })),
      Promise.all(requiredDatabaseTables.map(async (table) => {
        try {
          const response = await fetchImpl(
            new URL(`/rest/v1/${table}?select=id&limit=0`, config.url),
            {
              method: "GET",
              headers: {
                apikey: config.anonKey,
                Authorization: `Bearer ${config.anonKey}`
              },
              signal: controller.signal
            }
          );
          let code = null;
          if (!response.ok) {
            try {
              code = (await response.json())?.code ?? null;
            } catch {
              code = null;
            }
          }
          return { table, ok: response.ok, code };
        } catch {
          return { table, ok: false, code: null };
        }
      }))
    ]);

    const missingTables = tableResults
      .filter(({ code }) => code === "PGRST205")
      .map(({ table }) => table);
    const unavailableTables = tableResults
      .filter(({ table, ok, code }) => (
        !ok
        && code !== "PGRST205"
        && !(code === "42501" && !publicReadTables.has(table))
      ))
      .map(({ table }) => table);
    const publicReadFailures = tableResults.some(({ table, ok }) => (
      publicReadTables.has(table) && !ok
    ));
    const database = missingTables.length
      ? "schema_unavailable"
      : unavailableTables.length || publicReadFailures
        ? "unavailable"
        : "connected";
    const auth = authResult.ok ? "connected" : "unavailable";
    return {
      status: auth === "connected" && database === "connected"
        ? "connected"
        : auth === "connected" && database === "schema_unavailable"
          ? "degraded"
          : "unavailable",
      auth,
      database,
      missingTables,
      unavailableTables
    };
  } catch {
    return {
      status: "unavailable",
      auth: "unavailable",
      database: "unavailable",
      missingTables: [],
      unavailableTables: requiredDatabaseTables
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function createRequestSupabaseClient(
  accessToken,
  env = process.env,
  clientFactory = createClient
) {
  if (typeof accessToken !== "string" || !accessToken.trim()) {
    throw new Error("A user access token is required for a request-scoped Supabase client");
  }

  const { url, anonKey } = readSupabaseConfig(env);
  return clientFactory(url, anonKey, {
    auth: serverAuthOptions,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`
      }
    }
  });
}
