import express from "express";
import { readFile } from "node:fs/promises";
import { hashEmbeddingText, Param2EmbeddingError, Param2EmbeddingService } from "./param2EmbeddingService.js";
import { createAuthMiddleware, getAuthenticatedUserSummary } from "./authMiddleware.js";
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
  "monthly_production_capacity_unit",
  "business_type",
  "udyam_registration_number",
  "gstin",
  "website",
  "city",
  "pin_code",
  "full_address",
  "business_category",
  "services_offered",
  "annual_turnover_range",
  "employee_count_range"
]);
const businessArrayFields = new Set([
  "products",
  "certifications",
  "product_keywords",
  "custom_certifications"
]);
const businessJsonFields = new Set(["profile_details"]);
const businessIntegerFields = new Set(["years_of_experience", "year_established"]);
const businessNumberFields = new Set(["annual_turnover", "monthly_production_capacity"]);
const businessFields = new Set([
  ...businessTextFields,
  ...businessArrayFields,
  ...businessJsonFields,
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
  "business_type",
  "year_established",
  "udyam_registration_number",
  "gstin",
  "website",
  "city",
  "pin_code",
  "full_address",
  "business_category",
  "services_offered",
  "product_keywords",
  "annual_turnover_range",
  "employee_count_range",
  "custom_certifications",
  "profile_details",
  "created_at",
  "updated_at"
].join(",");
const tenderSelect = [
  "id",
  "title",
  "description",
  "source_url",
  "source_portal",
  "official_tender_reference",
  "issuing_organization",
  "deadline",
  "location",
  "state",
  "product_category",
  "verification_date",
  "status",
  "is_demo_seed"
].join(",");
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createApi({
  embeddingService,
  authenticateRequest = createAuthMiddleware(),
  supabaseHealthCheck = checkSupabaseConnection,
  frontendOrigin = process.env.FRONTEND_ORIGIN
}) {
  if (!embeddingService || typeof embeddingService.embed !== "function") {
    throw new TypeError("An embedding service is required");
  }

  const app = express();
  app.use(createCorsMiddleware(frontendOrigin));
  app.use(express.json({ limit: "1mb" }));
  const demoSearchRateLimit = createFixedWindowRateLimiter();
  const demoTenderVectorCache = new Map();

  app.get("/api/health", asyncRoute(async (_request, response) => {
    const supabase = await supabaseHealthCheck();
    return response.json({
      status: supabase.status === "connected" ? "ok" : "degraded",
      server: "ok",
      supabase
    });
  }));
  app.get("/api/demo/tenders", asyncRoute(listDemoTenders));
  app.post(
    "/api/demo/search",
    asyncRoute((request, response) => searchDemoTenders(
      request,
      response,
      embeddingService,
      demoTenderVectorCache,
      demoSearchRateLimit
    ))
  );
  app.get("/api/auth/me", authenticateRequest, getAuthenticatedUserSummary);
  app.get("/api/businesses", authenticateRequest, asyncRoute(listBusinesses));
  app.post("/api/businesses", authenticateRequest, asyncRoute(createBusiness));
  app.get("/api/businesses/:businessId", authenticateRequest, asyncRoute(getBusiness));
  app.patch("/api/businesses/:businessId", authenticateRequest, asyncRoute(updateBusiness));
  app.get("/api/saved/tenders", authenticateRequest, asyncRoute(listSavedTenders));
  app.post("/api/saved/tenders", authenticateRequest, asyncRoute(saveTender));
  app.delete("/api/saved/tenders", authenticateRequest, asyncRoute(unsaveTender));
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
  const records = await readVerifiedTenderSeed();
  const tenders = records.map(mapDemoTender);

  return response.json({
    dataSource: "verified_tender_seed",
    isDemoData: true,
    liveStatus: "unverified",
    tenders
  });
}

async function searchDemoTenders(
  request,
  response,
  embeddingService,
  vectorCache,
  rateLimit
) {
  const body = request.body;
  if (!isPlainObject(body)) {
    return response.status(400).json({ error: "A JSON request body is required" });
  }
  const allowedFields = new Set(["query", "limit"]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return response.status(400).json({ error: "Request contains unsupported fields" });
  }
  if (typeof body.query !== "string" || !body.query.trim() || body.query.length > 10000) {
    return response.status(400).json({
      error: "query must be a non-empty string of at most 10000 characters"
    });
  }
  const limit = body.limit ?? 5;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return response.status(400).json({ error: "limit must be an integer between 1 and 50" });
  }
  if (!rateLimit(request, response)) return;

  const records = await readVerifiedTenderSeed();
  const queryVector = await embeddingService.embed(body.query.trim());
  const ranked = [];
  for (const [index, record] of records.entries()) {
    const vector = await getDemoTenderVector(record, embeddingService, vectorCache);
    ranked.push({
      record,
      index,
      similarity: Param2EmbeddingService.cosineSimilarity(queryVector, vector)
    });
  }
  ranked.sort((left, right) => right.similarity - left.similarity || left.index - right.index);

  return response.json({
    dataSource: "verified_tender_seed",
    isDemoData: true,
    liveStatus: "unverified",
    relevanceNote: "Cosine similarity is for discovery and is not an eligibility determination.",
    results: ranked.slice(0, limit).map(({ record, similarity }) => ({
      ...mapDemoTender(record),
      similarity,
      matchReasons: buildDemoMatchReasons(body.query.trim(), record)
    }))
  });
}

function buildDemoMatchReasons(query, record) {
  const stopWords = new Set([
    "and", "for", "from", "the", "with", "what", "make", "makes",
    "business", "industry", "product", "products", "category", "search",
    "profile", "manufacturing", "services", "service"
  ]);
  const queryTerms = new Set(
    (query.normalize("NFKC").toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [])
      .filter((term) => !stopWords.has(term))
  );
  const evidence = [
    { sourceType: "Product category", text: record.product_category },
    ...(record.relevant_keywords ?? []).map((text) => ({
      sourceType: "Tender keyword",
      text
    })),
    ...(record.requirements ?? []).map((requirement) => ({
      sourceType: "Requirement",
      text: requirement.description
    }))
  ].filter((entry) => typeof entry.text === "string" && entry.text.trim());
  const candidates = evidence.map((entry, index) => {
    const sourceTerms = new Set(
      entry.text.normalize("NFKC").toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []
    );
    return {
      ...entry,
      index,
      matchedTerms: [...queryTerms].filter((term) => sourceTerms.has(term))
    };
  });
  const hasTextOverlap = candidates.some((candidate) => candidate.matchedTerms.length);
  const sourcePriority = new Map([
    ["Product category", 0],
    ["Tender keyword", 1],
    ["Requirement", 2]
  ]);
  const selected = (hasTextOverlap
    ? candidates.filter((candidate) => candidate.matchedTerms.length)
    : candidates
  )
    .sort((left, right) =>
      right.matchedTerms.length - left.matchedTerms.length
      || sourcePriority.get(left.sourceType) - sourcePriority.get(right.sourceType)
      || left.index - right.index
    )
    .slice(0, 4);

  return selected.map(({ sourceType, text, matchedTerms }) => ({
    sourceType,
    text: text.length > 280 ? `${text.slice(0, 277)}...` : text,
    matchedTerms
  }));
}

async function readVerifiedTenderSeed() {
  const records = JSON.parse(await readFile(verifiedTenderSeedUrl, "utf8"));
  if (!Array.isArray(records)) {
    throw new TypeError("Verified tender seed must be an array");
  }
  return records;
}

function mapDemoTender(record) {
  return {
    id: record.official_tender_reference,
    tenderId: record.official_tender_reference,
    reference: record.official_tender_reference,
    title: record.title,
    buyer: record.issuing_organization ?? record.department ?? null,
    organization: record.issuing_organization ?? record.department ?? null,
    location: record.location ?? record.state ?? null,
    category: record.product_category ?? null,
    relevantKeywords: Array.isArray(record.relevant_keywords)
      ? record.relevant_keywords
      : [],
    description: record.description ?? null,
    deadline: record.deadline ?? null,
    sourcePortal: record.source_portal,
    sourceUrl: record.source_url,
    verificationDate: record.verification_date ?? null,
    sourceDocumentFilename: record.source_metadata?.source_document_filename ?? null,
    requirements: Array.isArray(record.requirements) ? record.requirements : [],
    missingDetails: Array.isArray(record.source_metadata?.missing_details)
      ? record.source_metadata.missing_details
      : [],
    verificationStatus: record.source_metadata?.official_document_verified === true
      ? "verified_official_document"
      : "unverified",
    liveStatus: "unverified",
    isDemoData: true
  };
}

function getDemoTenderVector(record, embeddingService, vectorCache) {
  const text = [
    record.title,
    record.description,
    record.product_category,
    ...(record.relevant_keywords ?? [])
  ].filter(Boolean).join("\n");
  const hash = hashEmbeddingText(text);
  const cached = vectorCache.get(hash);
  if (cached) return cached;

  const vectorPromise = embeddingService.embed(text).catch((error) => {
    vectorCache.delete(hash);
    throw error;
  });
  vectorCache.set(hash, vectorPromise);
  return vectorPromise;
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

async function listSavedTenders(request, response) {
  const { data: savedRows, error: savedError } = await request.supabase
    .from("saved_tenders")
    .select("tender_id,created_at")
    .eq("profile_id", request.user.id)
    .order("created_at", { ascending: false });
  if (savedError) return sendDatabaseError(response, savedError);

  const tenderIds = (savedRows ?? []).map((row) => row.tender_id);
  if (tenderIds.length === 0) return response.json({ tenders: [] });

  const { data: tenders, error: tenderError } = await request.supabase
    .from("tenders")
    .select(tenderSelect)
    .in("id", tenderIds);
  if (tenderError) return sendDatabaseError(response, tenderError);

  const tenderById = new Map((tenders ?? []).map((tender) => [tender.id, tender]));
  const results = (savedRows ?? []).flatMap((row) => {
    const tender = tenderById.get(row.tender_id);
    return tender ? [{ ...toTenderResponse(tender), savedAt: row.created_at }] : [];
  });
  return response.json({ tenders: results });
}

async function saveTender(request, response) {
  const parsed = validateTenderIdentity(request.body);
  if (parsed.error) return response.status(400).json({ error: parsed.error });

  const tender = await findTenderByIdentity(request, parsed.value);
  if (tender.error) return sendDatabaseError(response, tender.error);
  if (!tender.data) return response.status(404).json({ error: "Tender is not in the database yet" });

  const { data: existing, error: lookupError } = await request.supabase
    .from("saved_tenders")
    .select("id")
    .eq("profile_id", request.user.id)
    .eq("tender_id", tender.data.id)
    .maybeSingle();
  if (lookupError) return sendDatabaseError(response, lookupError);
  if (existing) return response.json({ saved: true });

  const { error } = await request.supabase
    .from("saved_tenders")
    .insert({ profile_id: request.user.id, tender_id: tender.data.id });
  if (error?.code === "23505") return response.json({ saved: true });
  if (error) return sendDatabaseError(response, error);
  return response.status(201).json({ saved: true });
}

async function unsaveTender(request, response) {
  const parsed = validateTenderIdentity(request.body);
  if (parsed.error) return response.status(400).json({ error: parsed.error });

  const tender = await findTenderByIdentity(request, parsed.value);
  if (tender.error) return sendDatabaseError(response, tender.error);
  if (!tender.data) return response.status(404).json({ error: "Tender is not in the database yet" });

  const { error } = await request.supabase
    .from("saved_tenders")
    .delete()
    .eq("profile_id", request.user.id)
    .eq("tender_id", tender.data.id);
  if (error) return sendDatabaseError(response, error);
  return response.json({ saved: false });
}

async function findTenderByIdentity(request, identity) {
  const { data, error } = await request.supabase
    .from("tenders")
    .select("id")
    .eq("source_portal", identity.source_portal)
    .eq("official_tender_reference", identity.official_tender_reference)
    .maybeSingle();
  return { data, error };
}

function validateTenderIdentity(body) {
  if (!isPlainObject(body)) return { error: "A JSON object is required" };
  const allowedFields = new Set(["source_portal", "official_tender_reference"]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Request contains unsupported fields" };
  }
  for (const field of allowedFields) {
    if (typeof body[field] !== "string" || !body[field].trim() || body[field].length > 500) {
      return { error: `${field} must be a non-empty string of at most 500 characters` };
    }
  }
  return {
    value: {
      source_portal: body.source_portal.trim(),
      official_tender_reference: body.official_tender_reference.trim()
    }
  };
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
    return [{ ...toTenderResponse(tender), similarity: match.similarity }];
  });

  return response.json({
    relevanceNote: "Semantic relevance is not an eligibility determination.",
    results
  });
}

function toTenderResponse(tender) {
  return {
    id: tender.id,
    tenderId: tender.id,
    title: tender.title,
    buyer: tender.issuing_organization,
    organization: tender.issuing_organization,
    reference: tender.official_tender_reference,
    sourcePortal: tender.source_portal,
    sourceUrl: tender.source_url,
    deadline: tender.deadline,
    location: tender.location ?? tender.state,
    category: tender.product_category,
    description: tender.description,
    verificationDate: tender.verification_date,
    liveStatus: tender.status ?? "unknown",
    isDemoData: tender.is_demo_seed === true
  };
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
    if (field === "profile_details") {
      if (!isPlainObject(fieldValue)) {
        return { error: "profile_details must be a JSON object" };
      }
      if (JSON.stringify(fieldValue).length > 50000) {
        return { error: "profile_details must not exceed 50000 characters" };
      }
      value[field] = fieldValue;
      continue;
    }

    if (businessTextFields.has(field)) {
      if (fieldValue !== null && typeof fieldValue !== "string") {
        return { error: `${field} must be a string or null` };
      }
      if (field === "business_name" && (fieldValue === null || !fieldValue.trim())) {
        return { error: "business_name must be a non-empty string" };
      }
      if (field === "pin_code" && fieldValue !== null && !/^\d{6}$/.test(fieldValue)) {
        return { error: "pin_code must contain exactly six digits or be null" };
      }
      if (field === "website" && fieldValue !== null) {
        try {
          const website = new URL(fieldValue);
          if (website.protocol !== "https:" && website.protocol !== "http:") {
            return { error: "website must use HTTP or HTTPS" };
          }
        } catch {
          return { error: "website must be a valid HTTP(S) URL" };
        }
      }
      if (
        field === "gstin"
        && fieldValue !== null
        && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(fieldValue)
      ) {
        return { error: "gstin must be a valid 15-character GSTIN or null" };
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
      if (
        field === "year_established"
        && fieldValue !== null
        && (fieldValue < 1900 || fieldValue > new Date().getFullYear())
      ) {
        return { error: "year_established must be between 1900 and the current year" };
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

function createFixedWindowRateLimiter({ limit = 8, windowMs = 60_000 } = {}) {
  const requestsByIp = new Map();
  return (request, response) => {
    const now = Date.now();
    for (const [ip, bucket] of requestsByIp) {
      if (bucket.resetAt <= now) requestsByIp.delete(ip);
    }

    const ip = request.ip ?? request.socket.remoteAddress ?? "unknown";
    let bucket = requestsByIp.get(ip);
    if (!bucket) {
      if (requestsByIp.size >= 2048) {
        requestsByIp.delete(requestsByIp.keys().next().value);
      }
      bucket = { count: 0, resetAt: now + windowMs };
      requestsByIp.set(ip, bucket);
    }
    if (bucket.count >= limit) {
      response.setHeader("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
      response.status(429).json({ error: "Too many semantic searches. Try again shortly." });
      return false;
    }

    bucket.count += 1;
    return true;
  };
}

function createCorsMiddleware(frontendOrigin) {
  const allowedOrigin = normalizeFrontendOrigin(frontendOrigin);
  return (request, response, next) => {
    const origin = request.get("origin");
    if (!origin || origin !== allowedOrigin) {
      if (origin && request.method === "OPTIONS") return response.sendStatus(403);
      return next();
    }

    response.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    response.setHeader("Vary", "Origin");
    if (request.method === "OPTIONS") return response.sendStatus(204);
    return next();
  };
}

function normalizeFrontendOrigin(frontendOrigin) {
  if (!frontendOrigin?.trim()) return null;
  let url;
  try {
    url = new URL(frontendOrigin.trim());
  } catch {
    throw new TypeError("FRONTEND_ORIGIN must be an HTTP(S) origin");
  }
  if (
    (url.protocol !== "http:" && url.protocol !== "https:")
    || url.pathname !== "/"
    || url.search
    || url.hash
  ) {
    throw new TypeError("FRONTEND_ORIGIN must be an HTTP(S) origin without a path");
  }
  return url.origin;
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
