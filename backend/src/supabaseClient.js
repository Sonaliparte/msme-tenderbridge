import { createClient } from "@supabase/supabase-js";

const serverAuthOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false
};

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
      database: "not_checked"
    };
  }

  let config;
  try {
    config = readSupabaseConfig(env);
  } catch {
    return {
      status: "unavailable",
      auth: "unavailable",
      database: "unavailable"
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  timeout.unref?.();

  try {
    const [authResponse, databaseResponse] = await Promise.all([
      fetchImpl(new URL("/auth/v1/health", config.url), {
        method: "GET",
        headers: { apikey: config.anonKey },
        signal: controller.signal
      }),
      fetchImpl(new URL("/rest/v1/businesses?select=id&limit=0", config.url), {
        method: "GET",
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`
        },
        signal: controller.signal
      })
    ]);

    let databasePayload = null;
    if (!databaseResponse.ok) {
      try {
        databasePayload = await databaseResponse.json();
      } catch {
        databasePayload = null;
      }
    }

    const auth = authResponse.ok ? "connected" : "unavailable";
    const database = databaseResponse.ok
      ? "connected"
      : databasePayload?.code === "PGRST205"
        ? "schema_unavailable"
        : "unavailable";
    return {
      status: auth === "connected" && database === "connected"
        ? "connected"
        : auth === "connected" && database === "schema_unavailable"
          ? "degraded"
          : "unavailable",
      auth,
      database
    };
  } catch {
    return {
      status: "unavailable",
      auth: "unavailable",
      database: "unavailable"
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
