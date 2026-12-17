import assert from "node:assert/strict";
import { mkdtemp, rmdir, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { runTenderSeed, validateTenderDataset } from "../scripts/seed-tenders.js";

const validTender = {
  official_tender_reference: "TEST-SEED-REF",
  title: "Official tender title",
  description: "Officially published tender description",
  product_category: "Industrial equipment",
  relevant_keywords: ["pump"],
  requirements: [],
  source_portal: "GeM",
  source_url: "https://example.test/tender/123",
  verification_date: "2026-12-17T00:00:00.000Z",
  status: "unknown"
};

test("dry-run validates the seed without constructing an ingestion service", async () => {
  let serviceFactoryCalls = 0;
  const result = await runTenderSeed({
    mode: "dry-run",
    serviceFactory: () => {
      serviceFactoryCalls += 1;
      assert.fail("Dry-run must not initialize the trusted ingestion service");
    }
  });

  assert.deepEqual(result, {
    mode: "dry-run",
    recordCount: 5,
    written: false,
    message: "Dry run passed; no Supabase or Param 2 requests were made"
  });
  assert.equal(serviceFactoryCalls, 0);
});

test("dry-run validates non-empty records without invoking Supabase or Param 2", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tender-seed-test-"));
  const datasetPath = path.join(directory, "seed.json");

  try {
    await writeFile(datasetPath, JSON.stringify([validTender]));
    const result = await runTenderSeed({
      mode: "dry-run",
      datasetPath,
      serviceFactory: () => assert.fail("Dry-run must not initialize ingestion")
    });

    assert.equal(result.recordCount, 1);
    assert.equal(result.written, false);
  } finally {
    await unlink(datasetPath);
    await rmdir(directory);
  }
});

test("dataset validation rejects duplicate source URLs and invalid status values", () => {
  const result = validateTenderDataset([
    validTender,
    { ...validTender, title: "Duplicate URL" },
    { ...validTender, source_url: "https://example.test/tender/2", status: "pending" }
  ]);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "Record 2: duplicate source_url",
    "Record 3: status must be open, closed, cancelled, or unknown"
  ]);
});

test("dataset validation rejects duplicate official references from the same portal", () => {
  const result = validateTenderDataset([
    validTender,
    { ...validTender, source_url: "https://bidplus.gem.gov.in/showbidDocument/456" }
  ]);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "Record 2: duplicate source portal and official tender reference"
  ]);
});

test("dataset validation rejects incomplete tender provenance", () => {
  const { source_url: omitted, ...incompleteTender } = validTender;
  const result = validateTenderDataset([incompleteTender]);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, ["Record 1: source_url is required"]);
});

test("source metadata is validated and preserved for ingestion", () => {
  const record = {
    ...validTender,
    source_document_id: validTender.source_url,
    source_metadata: {
      source_document_filename: "GeM-Bidding-12345678.pdf",
      extraction_status: "success",
      extraction_completeness: "partial",
      missing_details: ["Buyer specification attachment not included"],
      official_document_verified: true
    }
  };
  const result = validateTenderDataset([record]);

  assert.equal(result.valid, true);
  assert.deepEqual(result.records, [{
    ...validTender,
    source_document_id: validTender.source_url,
    source_metadata: record.source_metadata
  }]);
});

test("dataset validation rejects malformed source metadata", () => {
  const result = validateTenderDataset([{
    ...validTender,
    source_metadata: {
      source_document_filename: "GeM-Bidding-12345678.pdf",
      extraction_status: "success",
      extraction_completeness: "unknown"
    }
  }]);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "Record 1: source_metadata.extraction_completeness must be complete, partial, or incomplete"
  ]);
});

test("execution mode passes validated records to the ingestion service", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tender-seed-test-"));
  const datasetPath = path.join(directory, "seed.json");

  try {
    await writeFile(datasetPath, JSON.stringify([validTender]));
    let receivedRecords;
    let ingestionOptions;
    const result = await runTenderSeed({
      mode: "execute",
      datasetPath,
      serviceFactory: () => ({
        ingestMany: async (records, options) => {
          receivedRecords = records;
          ingestionOptions = options;
          return [{ id: "test-id" }];
        }
      })
    });

    assert.deepEqual(receivedRecords, [validTender]);
    assert.deepEqual(ingestionOptions, { isDemoSeed: true });
    assert.deepEqual(result, { mode: "execute", recordCount: 1, written: true });
  } finally {
    await unlink(datasetPath);
    await rmdir(directory);
  }
});

test("dry-run rejects malformed JSON without initializing ingestion", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tender-seed-test-"));
  const datasetPath = path.join(directory, "seed.json");

  try {
    await writeFile(datasetPath, "{");
    await assert.rejects(
      runTenderSeed({ datasetPath, serviceFactory: () => assert.fail("Must not initialize") }),
      /Tender dataset must contain valid JSON/
    );
  } finally {
    await unlink(datasetPath);
    await rmdir(directory);
  }
});
