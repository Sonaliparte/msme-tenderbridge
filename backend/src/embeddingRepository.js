const MODEL = "param2-embedding";
const VECTOR_DIMENSIONS = 2048;
const ENTITY_COLUMNS = {
  business: "business_id",
  tender: "tender_id",
  scheme: "government_scheme_id"
};

export class EmbeddingRepository {
  constructor(supabaseClient) {
    if (!supabaseClient || typeof supabaseClient.from !== "function" || typeof supabaseClient.rpc !== "function") {
      throw new TypeError("A request-scoped Supabase client is required");
    }
    this.supabase = supabaseClient;
  }

  async findByHash(textHash, entityRef) {
    const entityKey = getEntityKey(entityRef);
    const { data, error } = await this.supabase
      .from("embeddings")
      .select("vector")
      .eq("text_hash", textHash)
      .eq("model", MODEL)
      .eq("entity_key", entityKey)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return { vector: parseVector(data.vector) };
  }

  async save({ textHash, originalText, model = MODEL, vector, entityRef }) {
    const entity = getEntityColumns(entityRef);
    validateVector(vector);
    if (typeof textHash !== "string" || !textHash || typeof originalText !== "string" || !originalText) {
      throw new TypeError("Embedding hash and original text are required");
    }
    if (model !== MODEL) {
      throw new TypeError(`Only ${MODEL} embeddings can be stored`);
    }

    const { error } = await this.supabase
      .from("embeddings")
      .upsert(
        {
          text_hash: textHash,
          original_text: originalText,
          model,
          vector: formatVector(vector),
          ...entity
        },
        { onConflict: "text_hash,model,entity_key" }
      );

    if (error) throw error;
  }

  async searchTendersByVector(vector, limit = 10) {
    validateVector(vector);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new RangeError("Search result limit must be an integer between 1 and 50");
    }

    const { data, error } = await this.supabase.rpc("search_tenders_by_embedding", {
      query_embedding: formatVector(vector),
      result_limit: limit
    });

    if (error) throw error;
    return data ?? [];
  }
}

function getEntityKey(entityRef) {
  const { type, id } = validateEntityRef(entityRef);
  return `${type}:${id}`;
}

function getEntityColumns(entityRef) {
  const { type, id } = validateEntityRef(entityRef);
  return {
    business_id: type === "business" ? id : null,
    tender_id: type === "tender" ? id : null,
    government_scheme_id: type === "scheme" ? id : null
  };
}

function validateEntityRef(entityRef) {
  const keys = entityRef && typeof entityRef === "object" ? Object.keys(entityRef) : [];
  if (
    !entityRef
    || keys.length !== 2
    || !keys.includes("type")
    || !keys.includes("id")
    || !Object.hasOwn(ENTITY_COLUMNS, entityRef.type)
    || typeof entityRef.id !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(entityRef.id)
  ) {
    throw new TypeError("A valid business, tender, or scheme entity reference is required");
  }
  return { type: entityRef.type, id: entityRef.id.toLowerCase() };
}

function validateVector(vector) {
  if (
    !Array.isArray(vector)
    || vector.length !== VECTOR_DIMENSIONS
    || !vector.every((value) => typeof value === "number" && Number.isFinite(value))
  ) {
    throw new TypeError(`Embedding vector must contain exactly ${VECTOR_DIMENSIONS} finite values`);
  }
}

function formatVector(vector) {
  validateVector(vector);
  return `[${vector.join(",")}]`;
}

function parseVector(value) {
  let vector;
  if (Array.isArray(value)) {
    vector = value.map(Number);
  } else if (typeof value === "string" && value.startsWith("[") && value.endsWith("]")) {
    const contents = value.slice(1, -1);
    vector = contents ? contents.split(",").map((component) => Number(component)) : [];
  } else {
    throw new TypeError("Database returned an invalid pgvector value");
  }
  validateVector(vector);
  return vector;
}
