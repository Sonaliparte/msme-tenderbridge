import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createTrustedTenderIngestionService, validateTenderRecord } from "../src/trustedTenderIngestionService.js";

const defaultDatasetPath = new URL("../data/verified-tenders.json", import.meta.url);
const validStatuses = new Set(["open", "closed", "cancelled", "unknown"]);

export function validateTenderDataset(records) {
  if (!Array.isArray(records)) {
    return { valid: false, errors: ["The tender dataset must be a JSON array"], records: [] };
  }

  const errors = [];
  const normalizedRecords = [];
  const sourceUrls = new Set();
  const tenderIdentities = new Set();

  records.forEach((record, index) => {
    if (!isPlainObject(record)) {
      errors.push(`Record ${index + 1}: a tender record object is required`);
      return;
    }

    const metadataError = validateSourceMetadata(record.source_metadata);
    if (metadataError) {
      errors.push(`Record ${index + 1}: ${metadataError}`);
      return;
    }

    const { source_metadata: sourceMetadata, ...tenderFields } = record;
    const parsed = validateTenderRecord(
      sourceMetadata === undefined
        ? tenderFields
        : { ...tenderFields, source_metadata: sourceMetadata }
    );
    if (parsed.error) {
      errors.push(`Record ${index + 1}: ${parsed.error}`);
      return;
    }

    if (!validStatuses.has(parsed.value.status)) {
      errors.push(`Record ${index + 1}: status must be open, closed, cancelled, or unknown`);
      return;
    }

    if (sourceUrls.has(parsed.value.source_url)) {
      errors.push(`Record ${index + 1}: duplicate source_url`);
      return;
    }
    const identity = `${parsed.value.source_portal}\u0000${parsed.value.official_tender_reference}`;
    if (tenderIdentities.has(identity)) {
      errors.push(`Record ${index + 1}: duplicate source portal and official tender reference`);
      return;
    }

    sourceUrls.add(parsed.value.source_url);
    tenderIdentities.add(identity);
    normalizedRecords.push(parsed.value);
  });

  return { valid: errors.length === 0, errors, records: normalizedRecords };
}

function validateSourceMetadata(metadata) {
  if (metadata === undefined) return null;
  if (!isPlainObject(metadata)) return "source_metadata must be an object";

  for (const field of [
    "source_document_filename",
    "extraction_status",
    "extraction_completeness"
  ]) {
    if (typeof metadata[field] !== "string" || !metadata[field].trim()) {
      return `source_metadata.${field} is required`;
    }
  }
  if (!["success", "partial", "failed"].includes(metadata.extraction_status)) {
    return "source_metadata.extraction_status must be success, partial, or failed";
  }
  if (!["complete", "partial", "incomplete"].includes(metadata.extraction_completeness)) {
    return "source_metadata.extraction_completeness must be complete, partial, or incomplete";
  }
  if (
    metadata.missing_details !== undefined
    && (
      !Array.isArray(metadata.missing_details)
      || !metadata.missing_details.every((detail) => typeof detail === "string" && detail.trim())
    )
  ) {
    return "source_metadata.missing_details must be an array of non-empty strings";
  }
  if (
    metadata.official_document_verified !== undefined
    && typeof metadata.official_document_verified !== "boolean"
  ) {
    return "source_metadata.official_document_verified must be a boolean";
  }
  return null;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function runTenderSeed({
  mode = "dry-run",
  datasetPath = defaultDatasetPath,
  serviceFactory = createTrustedTenderIngestionService,
  env = process.env
} = {}) {
  if (mode !== "dry-run" && mode !== "execute") {
    throw new TypeError("Mode must be dry-run or execute");
  }

  let records;
  try {
    records = JSON.parse(await readFile(datasetPath, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new TypeError("Tender dataset must contain valid JSON");
    }
    throw error;
  }

  const validation = validateTenderDataset(records);
  if (!validation.valid) {
    throw new TypeError(`Tender dataset validation failed: ${validation.errors.join("; ")}`);
  }

  if (mode === "dry-run" || validation.records.length === 0) {
    return {
      mode,
      recordCount: validation.records.length,
      written: false,
      message: mode === "dry-run"
        ? "Dry run passed; no Supabase or Param 2 requests were made"
        : "No records to ingest"
    };
  }

  const ingestionService = serviceFactory({ env });
  const results = await ingestionService.ingestMany(validation.records, {
    isDemoSeed: true
  });
  return {
    mode,
    recordCount: results.length,
    written: true
  };
}

function parseMode(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === "--dry-run")) {
    return "dry-run";
  }
  if (args.length === 1 && args[0] === "--execute") {
    return "execute";
  }
  throw new TypeError("Use either --dry-run or --execute");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runTenderSeed({ mode: parseMode(process.argv.slice(2)) });
    console.log(`${result.message ?? "Ingestion completed"} (${result.recordCount} records)`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
