import crypto from "node:crypto";

export function hashEmbeddingText(text) {
  return crypto.createHash("sha256").update(text.trim()).digest("hex");
}

export class Param2EmbeddingError extends Error {
  constructor(message, statusCode, httpStatus = null) {
    super(message);
    this.name = "Param2EmbeddingError";
    this.statusCode = statusCode;
    this.httpStatus = httpStatus;
  }
}

export class Param2EmbeddingService {
  constructor({ apiKey, repository, fetchImpl = globalThis.fetch, endpoint = "https://api-3cf4b59f.bharatgen.com/v1/embeddings" }) {
    this.apiKey = apiKey;
    this.repository = repository;
    this.fetchImpl = fetchImpl;
    this.endpoint = endpoint;
  }

  async embed(text, options = {}) {
    if (typeof text !== "string" || !text.trim()) {
      throw new Param2EmbeddingError("Text is required", 400);
    }
    if (!this.apiKey) {
      throw new Param2EmbeddingError("PARAM_API_KEY is not configured", 500);
    }

    const normalized = text.trim();
    const textHash = hashEmbeddingText(normalized);
    const repository = options.repository ?? this.repository;
    if (repository && !options.entityRef) {
      throw new Param2EmbeddingError("An entity reference is required to persist an embedding", 400);
    }

    const cached = await repository?.findByHash(textHash, options.entityRef);
    if (cached?.vector) {
      if (
        !Array.isArray(cached.vector)
        || cached.vector.length !== 2048
        || !cached.vector.every((value) => typeof value === "number" && Number.isFinite(value))
      ) {
        throw new Param2EmbeddingError("Stored Param2 embedding is invalid", 502);
      }
      return cached.vector;
    }

    let response;
    try {
      response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model: "param2-embedding", input: normalized }),
        signal: options.signal
      });
    } catch {
      throw new Param2EmbeddingError("Unable to reach the Param2 embedding API", 502);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Param2EmbeddingError("Param2 returned an invalid response", 502, response.status);
    }

    if (!response.ok) {
      if (response.status === 400) {
        throw new Param2EmbeddingError("Param2 rejected the embedding request", 400, 400);
      }
      if (response.status === 401) {
        throw new Param2EmbeddingError("Param2 authentication failed", 401, 401);
      }
      if (response.status === 403) {
        throw new Param2EmbeddingError("Param2 access is forbidden", 403, 403);
      }
      if (response.status === 429) {
        throw new Param2EmbeddingError("Param2 rate limit exceeded", 429, 429);
      }
      throw new Param2EmbeddingError("Param2 embedding request failed", 502, response.status);
    }

    const vector = payload?.data?.[0]?.embedding;
    if (
      !Array.isArray(vector)
      || vector.length !== 2048
      || !vector.every((value) => typeof value === "number" && Number.isFinite(value))
    ) {
      throw new Param2EmbeddingError("Param2 returned an invalid embedding vector", 502);
    }

    await repository?.save({
      textHash,
      originalText: normalized,
      model: "param2-embedding",
      vector,
      entityRef: options.entityRef
    });
    return vector;
  }

  static cosineSimilarity(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
      throw new Param2EmbeddingError("Cannot compare invalid embedding vectors", 400);
    }
    let dot = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;
    for (let i = 0; i < a.length; i += 1) {
      dot += a[i] * b[i];
      magnitudeA += a[i] * a[i];
      magnitudeB += b[i] * b[i];
    }
    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }
    return dot / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
  }
}
