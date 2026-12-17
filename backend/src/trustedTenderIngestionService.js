import { EmbeddingRepository } from "./embeddingRepository.js";
import { hashEmbeddingText, Param2EmbeddingService } from "./param2EmbeddingService.js";
import { createTrustedSupabaseClient } from "./supabaseClient.js";

const tenderStringFields = new Set([
  "official_tender_reference",
  "title",
  "description",
  "department",
  "issuing_organization",
  "product_category",
  "location",
  "state",
  "source_portal",
  "source_url",
  "deadline",
  "publication_date",
  "verification_date",
  "status",
  "source_document_id"
]);
const tenderNumberFields = new Set(["estimated_value", "emd_amount"]);
const tenderArrayFields = new Set(["relevant_keywords", "requirements"]);
const tenderFields = new Set([
  ...tenderStringFields,
  ...tenderNumberFields,
  ...tenderArrayFields
]);
const allowedTenderStatuses = new Set(["open", "closed", "cancelled", "unknown"]);

export function createTrustedTenderIngestionService({
  env = process.env,
  clientFactory,
  fetchImpl = globalThis.fetch
} = {}) {
  if (!env.PARAM_API_KEY?.trim()) {
    throw new Error("Missing required backend environment variable: PARAM_API_KEY");
  }
  const supabase = createTrustedSupabaseClient(env, clientFactory);
  const repository = new EmbeddingRepository(supabase);
  const embeddingService = new Param2EmbeddingService({
    apiKey: env.PARAM_API_KEY,
    fetchImpl
  });

  return new TrustedTenderIngestionService({ supabase, repository, embeddingService });
}

class TrustedTenderIngestionService {
  constructor({ supabase, repository, embeddingService }) {
    this.supabase = supabase;
    this.repository = repository;
    this.embeddingService = embeddingService;
  }

  async ingest(tenderInput) {
    const parsed = validateTenderRecord(tenderInput);
    if (parsed.error) throw new TypeError(parsed.error);
    const { requirements, source_document_id, ...tender } = parsed.value;

    const savedTender = await this.saveTender(tender);
    await this.saveRequirements(
      savedTender.id,
      requirements,
      source_document_id ?? tender.source_url
    );

    const embeddingText = `${tender.title}\n${tender.description}`.trim();
    const currentTextHash = hashEmbeddingText(embeddingText);
    const { data: staleEmbeddings, error: staleReadError } = await this.supabase
      .from("embeddings")
      .select("text_hash")
      .eq("tender_id", savedTender.id)
      .eq("model", "param2-embedding")
      .neq("text_hash", currentTextHash);
    if (staleReadError) {
      throw new Error("Unable to check cached tender embeddings");
    }

    if (staleEmbeddings?.length) {
      const { error: deleteError } = await this.supabase
        .from("embeddings")
        .delete()
        .eq("tender_id", savedTender.id)
        .eq("model", "param2-embedding")
        .neq("text_hash", currentTextHash);
      if (deleteError) {
        throw new Error("Unable to refresh the cached tender embedding");
      }
    }

    const vector = await this.embeddingService.embed(embeddingText, {
      repository: this.repository,
      entityRef: { type: "tender", id: savedTender.id }
    });

    return {
      id: savedTender.id,
      source_url: tender.source_url,
      source_portal: tender.source_portal,
      verification_date: tender.verification_date,
      dimensions: vector.length
    };
  }

  async ingestMany(tenderRecords) {
    if (!Array.isArray(tenderRecords)) {
      throw new TypeError("Tender records must be provided as an array");
    }

    const results = [];
    for (const tender of tenderRecords) {
      results.push(await this.ingest(tender));
    }
    return results;
  }

  async saveTender(tender) {
    const { data: existingByUrl, error: lookupError } = await this.supabase
      .from("tenders")
      .select("id, official_tender_reference, source_portal")
      .eq("source_url", tender.source_url)
      .maybeSingle();
    if (lookupError) {
      throw new Error("Unable to check for an existing tender source URL");
    }

    if (existingByUrl) {
      if (
        existingByUrl.source_portal !== tender.source_portal
        || (
          existingByUrl.official_tender_reference
          && existingByUrl.official_tender_reference !== tender.official_tender_reference
        )
      ) {
        throw new Error("Tender source URL is already assigned to a different official tender");
      }

      const { data, error } = await this.supabase
        .from("tenders")
        .update(tender)
        .eq("id", existingByUrl.id)
        .select("id")
        .single();
      if (error || !data?.id) {
        throw new Error("Unable to update the existing official tender record");
      }
      return data;
    }

    const { data, error } = await this.supabase
      .from("tenders")
      .upsert(tender, { onConflict: "source_portal,official_tender_reference" })
      .select("id")
      .single();
    if (error || !data?.id) {
      throw new Error("Unable to save the official tender record");
    }
    return data;
  }

  async saveRequirements(tenderId, requirements, defaultSourceDocumentId) {
    if (requirements.length === 0) return;

    const rows = requirements.map((requirement) => ({
      ...requirement,
      source_document_id: requirement.source_document_id ?? defaultSourceDocumentId,
      tender_id: tenderId
    }));
    const { error } = await this.supabase
      .from("tender_requirements")
      .upsert(rows, { onConflict: "tender_id,requirement_identity_key" });
    if (error) {
      throw new Error("Unable to save tender eligibility requirements");
    }
  }
}

export function validateTenderRecord(input) {
  if (!isPlainObject(input)) return { error: "A tender record object is required" };

  const unknownField = Object.keys(input).find((field) => !tenderFields.has(field));
  if (unknownField) return { error: `Unsupported tender field: ${unknownField}` };

  const value = {};
  for (const [field, fieldValue] of Object.entries(input)) {
    if (field === "relevant_keywords") {
      if (
        !Array.isArray(fieldValue)
        || !fieldValue.every((keyword) => typeof keyword === "string" && keyword.trim())
      ) {
        return { error: "relevant_keywords must be an array of non-empty strings" };
      }
      value[field] = fieldValue.map((keyword) => keyword.trim());
      continue;
    }

    if (field === "requirements") {
      const parsedRequirements = validateRequirements(fieldValue);
      if (parsedRequirements.error) return parsedRequirements;
      value[field] = parsedRequirements.value;
      continue;
    }

    if (tenderStringFields.has(field)) {
      if (fieldValue !== null && typeof fieldValue !== "string") {
        return { error: `${field} must be a string or null` };
      }
      if (field === "status" && fieldValue === null) {
        return { error: "status must be a non-empty string" };
      }
      if (
        [
          "official_tender_reference",
          "title",
          "description",
          "source_portal",
          "source_url",
          "verification_date"
        ].includes(field)
        && (fieldValue === null || !fieldValue.trim())
      ) {
        return { error: `${field} is required` };
      }
      if (field === "status" && fieldValue !== null && !allowedTenderStatuses.has(fieldValue.trim())) {
        return { error: "status must be open, closed, cancelled, or unknown" };
      }
      if (typeof fieldValue === "string" && fieldValue.length > 20000) {
        return { error: `${field} must not exceed 20000 characters` };
      }
      value[field] = typeof fieldValue === "string" ? fieldValue.trim() : fieldValue;
      continue;
    }

    if (
      fieldValue !== null
      && (typeof fieldValue !== "number" || !Number.isFinite(fieldValue)
        || fieldValue < 0 || fieldValue >= 1e16)
    ) {
      return { error: `${field} must be a non-negative number below 1e16 or null` };
    }
    value[field] = fieldValue;
  }

  for (const field of [
    "official_tender_reference",
    "title",
    "description",
    "source_portal",
    "source_url",
    "verification_date"
  ]) {
    if (!Object.hasOwn(value, field)) return { error: `${field} is required` };
  }
  value.relevant_keywords ??= [];
  value.requirements ??= [];
  if (!Object.hasOwn(value, "status") || !allowedTenderStatuses.has(value.status)) {
    return { error: "status must be open, closed, cancelled, or unknown" };
  }

  try {
    const sourceUrl = new URL(value.source_url);
    if (sourceUrl.protocol !== "https:" && sourceUrl.protocol !== "http:") {
      return { error: "source_url must use HTTP or HTTPS" };
    }
  } catch {
    return { error: "source_url must be a valid HTTP(S) URL" };
  }

  for (const field of ["deadline", "publication_date", "verification_date"]) {
    if (value[field] !== undefined && value[field] !== null && !Number.isFinite(Date.parse(value[field]))) {
      return { error: `${field} must be a valid date-time` };
    }
  }

  const fallbackIdentities = new Set();
  for (const requirement of value.requirements) {
    if (requirement.clause_reference) continue;

    const identity = buildRequirementIdentity(
      requirement,
      requirement.source_document_id ?? value.source_document_id ?? value.source_url
    );
    if (fallbackIdentities.has(identity)) {
      return {
        error: "Repeated requirements without a clause reference or distinct source context are ambiguous"
      };
    }
    fallbackIdentities.add(identity);
  }

  return { value };
}

function validateRequirements(input) {
  if (!Array.isArray(input)) return { error: "requirements must be an array" };

  const allowedFields = new Set([
    "requirement_type",
    "description",
    "required_value",
    "unit",
    "is_mandatory",
    "source_document_id",
    "clause_reference",
    "requirement_scope",
    "source_context"
  ]);
  const requirements = [];

  for (let index = 0; index < input.length; index += 1) {
    const requirement = input[index];
    if (!isPlainObject(requirement)) {
      return { error: `requirements[${index}] must be an object` };
    }

    const unknownField = Object.keys(requirement).find((field) => !allowedFields.has(field));
    if (unknownField) {
      return { error: `Unsupported requirement field: ${unknownField}` };
    }

    for (const field of ["requirement_type", "description"]) {
      if (typeof requirement[field] !== "string" || !requirement[field].trim()) {
        return { error: `requirements[${index}].${field} is required` };
      }
    }
    if (typeof requirement.is_mandatory !== "boolean") {
      return { error: `requirements[${index}].is_mandatory must be a boolean` };
    }
    for (const field of [
      "required_value",
      "unit",
      "source_document_id",
      "clause_reference",
      "requirement_scope",
      "source_context"
    ]) {
      if (requirement[field] !== undefined && requirement[field] !== null && typeof requirement[field] !== "string") {
        return { error: `requirements[${index}].${field} must be a string or null` };
      }
    }

    requirements.push({
      requirement_type: requirement.requirement_type.trim(),
      description: requirement.description.trim(),
      required_value: requirement.required_value?.trim() || null,
      unit: requirement.unit?.trim() || null,
      is_mandatory: requirement.is_mandatory,
      source_document_id: normalizeOptionalString(requirement.source_document_id),
      clause_reference: normalizeOptionalString(requirement.clause_reference),
      requirement_scope: normalizeOptionalString(requirement.requirement_scope),
      source_context: normalizeOptionalString(requirement.source_context)
    });
  }

  return { value: requirements };
}

function normalizeOptionalString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildRequirementIdentity(requirement, sourceDocumentId) {
  return JSON.stringify([
    sourceDocumentId,
    requirement.clause_reference,
    requirement.requirement_scope,
    requirement.source_context,
    requirement.requirement_type,
    requirement.description,
    requirement.required_value,
    requirement.unit,
    requirement.is_mandatory
  ]);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
