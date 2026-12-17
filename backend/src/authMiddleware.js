import { createRequestSupabaseClient } from "./supabaseClient.js";
import { EmbeddingRepository } from "./embeddingRepository.js";

export function createAuthMiddleware({
  requestClientFactory = createRequestSupabaseClient,
  repositoryFactory = (client) => new EmbeddingRepository(client)
} = {}) {
  return async function authenticateRequest(request, response, next) {
    const authorization = request.get("authorization");
    const match = typeof authorization === "string"
      ? /^Bearer\s+(\S+)$/i.exec(authorization.trim())
      : null;

    if (!match) {
      return response.status(401).json({ error: "Authentication required" });
    }

    let supabase;
    try {
      supabase = requestClientFactory(match[1]);
    } catch {
      return response.status(503).json({ error: "Authentication service is unavailable" });
    }

    let result;
    try {
      result = await supabase.auth.getUser(match[1]);
    } catch {
      return response.status(503).json({ error: "Authentication service is unavailable" });
    }

    const user = result?.data?.user;
    if (result?.error || !user?.id) {
      const status = result?.error?.status;
      if (status === 400 || status === 401 || status === 403 || !result?.error) {
        return response.status(401).json({ error: "Invalid or expired access token" });
      }
      return response.status(503).json({ error: "Authentication service is unavailable" });
    }

    let embeddingRepository;
    try {
      embeddingRepository = repositoryFactory(supabase);
    } catch {
      return response.status(500).json({ error: "Unable to initialize user data access" });
    }

    request.user = user;
    request.supabase = supabase;
    request.embeddingRepository = embeddingRepository;
    return next();
  };
}

export function getAuthenticatedUserSummary(request, response) {
  return response.json({ id: request.user.id });
}
