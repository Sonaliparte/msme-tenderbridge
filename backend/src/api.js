import express from "express";
import { readFile } from "node:fs/promises";
import { createAuthMiddleware, getAuthenticatedUserSummary } from "./authMiddleware.js";
import { Param2EmbeddingError } from "./param2EmbeddingService.js";
import { checkSupabaseConnection } from "./supabaseClient.js";

const verifiedTenderSeedUrl = new URL("../data/verified-tenders.json", import.meta.url);
const businessTextFields = new Set([
  "business_name",
  "location",
  "district",
  "state",
  "description",
  "description_mr",
  "description_hi",
  "description_en",
  "industry",
  "monthly_production_capacity_unit"
]);
const businessArrayFields = new Set(["products", "certifications"]);
const businessIntegerFields = new Set(["years_of_experience"]);
const businessNumberFields = new Set(["annual_turnover", "monthly_production_capacity"]);
const businessFields = new Set([
  ...businessTextFields,
  ...businessArrayFields,
  ...businessIntegerFields,
  ...businessNumberFields
]);
const businessSelect = [
  "id",
  "owner_id",
  "business_name",
  "location",
  "district",
  "state",
  "description",
  "description_mr",
  "description_hi",
  "description_en",
  "products",
  "industry",
  "years_of_experience",
  "annual_turnover",
  "certifications",
  "monthly_production_capacity",
  "monthly_production_capacity_unit",
  "created_at",
  "updated_at"
].join(",");
const tenderSelect = "id,title,source_url,issuing_organization,deadline";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createApi({
  embeddingService,
  authenticateRequest = createAuthMiddleware(),
  supabaseHealthCheck = checkSupabaseConnection
}) {
  if (!embeddingService || typeof embeddingService.embed !== "function") {
    throw new TypeError("An embedding service is required");
  }

  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", asyncRoute(async (_request, response) => {
    const supabase = await supabaseHealthCheck();
    return response.json({
      status: supabase.status === "connected" ? "ok" : "degraded",
      server: "ok",
      supabase
    });
  }));
  app.get("/api/demo/tenders", asyncRoute(listDemoTenders));
  app.get("/api/auth/me", authenticateRequest, getAuthenticatedUserSummary);
  app.get("/api/businesses", authenticateRequest, asyncRoute(listBusinesses));
  app.post("/api/businesses", authenticateRequest, asyncRoute(createBusiness));
  app.get("/api/businesses/:businessId", authenticateRequest, asyncRoute(getBusiness));
  app.patch("/api/businesses/:businessId", authenticateRequest, asyncRoute(updateBusiness));
  app.post(
    "/api/embeddings",
    authenticateRequest,
    asyncRoute((request, response) => embedBusinessDescription(request, response, embeddingService))
  );
  app.post(
    "/api/search/tenders",
    authenticateRequest,
    asyncRoute((request, response) => searchTenders(request, response, embeddingService))
  );

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error instanceof Param2EmbeddingError) {
      return response.status(error.statusCode).json({ error: error.message });
    }

    const status = error.statusCode === 400 || error.status === 400 ? 400 : 500;
    return response.status(status).json({
      error: status === 400 ? "Invalid JSON request body" : "Request could not be completed"
    });
  });

  return app;
}

async function listDemoTenders(_request, response) {
  const records = JSON.parse(await readFile(verifiedTenderSeedUrl, "utf8"));
  if (!Array.isArray(records)) {
    throw new TypeError("Verified tender seed must be an array");
  }

  const tenders = records.map((record) => ({
    id: record.official_tender_reference,
    reference: record.official_tender_reference,
    title: record.title,
    buyer: record.issuing_organization ?? record.department ?? null,
    location: record.location ?? record.state ?? null,
    category: record.product_category ?? null,
    description: record.description ?? null,
    deadline: record.deadline ?? null,
    sourcePortal: record.source_portal,
    sourceUrl: record.source_url,
    verificationDate: record.verification_date ?? null,
    verificationStatus: record.source_metadata?.official_document_verified === true
      ? "verified_official_document"
      : "unverified",
    liveStatus: "unverified",
    isDemoData: true
  }));

  return response.json({
    dataSource: "verified_tender_seed",
    isDemoData: true,
    liveStatus: "unverified",
    tenders
  });
}

async function listBusinesses(request, response) {
  const { data, error } = await request.supabase
    .from("businesses")
    .select(businessSelect)
    .eq("owner_id", request.user.id)
    .order("created_at", { ascending: false });

  if (error) return sendDatabaseError(response, error);
  return response.json({ businesses: data ?? [] });
}

async function createBusiness(request, response) {
  const parsed = validateBusinessPayload(request.body, { requireName: true });
  if (parsed.error) return response.status(400).json({ error: parsed.error });

  const { data, error } = await request.supabase
    .from("businesses")
    .insert({ ...parsed.value, owner_id: request.user.id })
    .select(businessSelect)
    .single();

  if (error) return sendDatabaseError(response, error);
  return response.status(201).json({ business: data });
}

async function getBusiness(request, response) {
  if (!uuidPattern.test(request.params.businessId)) {
    return response.status(400).json({ error: "businessId must be a UUID" });
  }

  const { data, error } = await request.supabase
    .from("businesses")
    .select(businessSelect)
    .eq("id", request.params.businessId)
    .eq("owner_id", request.user.id)
    .maybeSingle();

  if (error) return sendDatabaseError(response, error);
  if (!data) return response.status(404).json({ error: "Business profile not found" });
  return response.json({ business: data });
}

async function updateBusiness(request, response) {
  if (!uuidPattern.test(request.params.businessId)) {
    return response.status(400).json({ error: "businessId must be a UUID" });
  }

  const parsed = validateBusinessPayload(request.body, { requireName: false });
  if (parsed.error) return response.status(400).json({ error: parsed.error });
  if (Object.keys(parsed.value).length === 0) {
    return response.status(400).json({ error: "Provide at least one business field to update" });
  }

  const { data, error } = await request.supabase
    .from("businesses")
    .update(parsed.value)
    .eq("id", request.params.businessId)
    .eq("owner_id", request.user.id)
    .select(businessSelect)
    .maybeSingle();

  if (error) return sendDatabaseError(response, error);
  if (!data) return response.status(404).json({ error: "Business profile not found" });
  return response.json({ business: data });
}

async function embedBusinessDescription(request, response, embeddingService) {
  const body = request.body;
  if (!isPlainObject(body) || !uuidPattern.test(body.businessId ?? "")) {
    return response.status(400).json({ error: "A valid businessId is required" });
  }
  if (typeof body.input !== "string" || !body.input.trim() || body.input.length > 10000) {
    return response.status(400).json({ error: "input must be a non-empty string of at most 10000 characters" });
  }

  const business = await findOwnedBusiness(request, body.businessId, "id,owner_id");
  if (business.error) return sendDatabaseError(response, business.error);
  if (!business.data) return response.status(404).json({ error: "Business profile not found" });

  const vector = await embeddingService.embed(body.input, {
    repository: request.embeddingRepository,
    entityRef: { type: "business", id: business.data.id }
  });

  return response.json({ success: true, dimensions: vector.length });
}

async function searchTenders(request, response, embeddingService) {
  const body = request.body;
  if (!isPlainObject(body)) {
    return response.status(400).json({ error: "A JSON request body is required" });
  }

  const allowedFields = new Set(["businessId", "businessDescription", "limit"]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return response.status(400).json({ error: "Request contains unsupported fields" });
  }
  if (typeof body.businessId !== "string" || !uuidPattern.test(body.businessId)) {
    return response.status(400).json({ error: "A valid businessId is required to scope cached search embeddings" });
  }
  if (
    body.businessDescription !== undefined
    && (typeof body.businessDescription !== "string"
      || !body.businessDescription.trim()
      || body.businessDescription.length > 10000)
  ) {
    return response.status(400).json({
      error: "businessDescription must be a non-empty string of at most 10000 characters"
    });
  }

  const limit = body.limit ?? 10;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return response.status(400).json({ error: "limit must be an integer between 1 and 50" });
  }

  const business = await findOwnedBusiness(request, body.businessId, "id,owner_id,description");
  if (business.error) return sendDatabaseError(response, business.error);
  if (!business.data) return response.status(404).json({ error: "Business profile not found" });

  const description = (body.businessDescription ?? business.data.description)?.trim();
  if (!description) {
    return response.status(400).json({
      error: "Provide businessDescription or save a description on the business profile"
    });
  }

  const vector = await embeddingService.embed(description, {
    repository: request.embeddingRepository,
    entityRef: { type: "business", id: business.data.id }
  });
  const rawMatches = await request.embeddingRepository.searchTendersByVector(vector, limit);
  const rankedMatches = normalizeAndRankMatches(rawMatches ?? []);
  if (!rankedMatches.length) {
    return response.json({
      relevanceNote: "Semantic relevance is not an eligibility determination.",
      results: []
    });
  }

  const tenderIds = rankedMatches.map((match) => match.tenderId);
  const { data: tenders, error: tenderError } = await request.supabase
    .from("tenders")
    .select(tenderSelect)
    .in("id", tenderIds);

  if (tenderError) return sendDatabaseError(response, tenderError);
  const tenderById = new Map((tenders ?? []).map((tender) => [tender.id, tender]));
  const results = rankedMatches.flatMap((match) => {
    const tender = tenderById.get(match.tenderId);
    if (!tender) return [];
    return [{
      tenderId: tender.id,
      title: tender.title,
      organization: tender.issuing_organization,
      sourceUrl: tender.source_url,
      deadline: tender.deadline,
      similarity: match.similarity
    }];
  });

  return response.json({
    relevanceNote: "Semantic relevance is not an eligibility determination.",
    results
  });
}

async function findOwnedBusiness(request, businessId, columns) {
  const { data, error } = await request.supabase
    .from("businesses")
    .select(columns)
    .eq("id", businessId)
    .eq("owner_id", request.user.id)
    .maybeSingle();
  return { data, error };
}

function validateBusinessPayload(body, { requireName }) {
  if (!isPlainObject(body)) return { error: "A JSON object is required" };

  const unknownFields = Object.keys(body).filter((field) => !businessFields.has(field));
  if (unknownFields.length) {
    return { error: `Unsupported business field: ${unknownFields[0]}` };
  }
  if (requireName && (typeof body.business_name !== "string" || !body.business_name.trim())) {
    return { error: "business_name is required" };
  }

  const value = {};
  for (const [field, fieldValue] of Object.entries(body)) {
    if (businessTextFields.has(field)) {
      if (fieldValue !== null && typeof fieldValue !== "string") {
        return { error: `${field} must be a string or null` };
      }
      if (field === "business_name" && (fieldValue === null || !fieldValue.trim())) {
        return { error: "business_name must be a non-empty string" };
      }
      if (typeof fieldValue === "string" && fieldValue.length > 10000) {
        return { error: `${field} must not exceed 10000 characters` };
      }
      value[field] = typeof fieldValue === "string" ? fieldValue.trim() : fieldValue;
      continue;
    }

    if (businessArrayFields.has(field)) {
      if (
        !Array.isArray(fieldValue)
        || fieldValue.length > 100
        || fieldValue.some((item) => typeof item !== "string" || !item.trim() || item.length > 200)
      ) {
        return { error: `${field} must be an array of up to 100 non-empty strings (200 characters each)` };
      }
      value[field] = fieldValue.map((item) => item.trim());
      continue;
    }

    if (businessIntegerFields.has(field)) {
      if (
        fieldValue !== null
        && (!Number.isInteger(fieldValue) || fieldValue < 0 || fieldValue > 2147483647)
      ) {
        return { error: `${field} must be a non-negative integer or null` };
      }
      value[field] = fieldValue;
      continue;
    }

    if (businessNumberFields.has(field)) {
      if (
        fieldValue !== null
        && (typeof fieldValue !== "number" || !Number.isFinite(fieldValue)
          || fieldValue < 0 || fieldValue >= 1e16)
      ) {
        return { error: `${field} must be a non-negative number below 1e16 or null` };
      }
      value[field] = fieldValue;
    }
  }

  return { value };
}

function normalizeAndRankMatches(matches) {
  return matches
    .map((match, index) => {
      const similarity = typeof match.similarity === "number"
        ? match.similarity
        : typeof match.similarity === "string" && match.similarity.trim()
          ? Number(match.similarity)
          : Number.NaN;
      if (
        !uuidPattern.test(match.tender_id ?? "")
        || !Number.isFinite(similarity)
        || similarity < -1
        || similarity > 1
      ) {
        throw new Error("Tender search RPC returned an invalid match");
      }
      return { tenderId: match.tender_id, similarity, index };
    })
    .sort((left, right) => right.similarity - left.similarity || left.index - right.index);
}

function sendDatabaseError(response, error) {
  if (error.code === "23505") {
    return response.status(409).json({ error: "A conflicting record already exists" });
  }
  return response.status(500).json({ error: "Database request failed" });
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}
