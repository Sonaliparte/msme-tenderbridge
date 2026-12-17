import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { buildStructuredProfileQuery } from "../../frontend/src/dashboard/profile/businessProfileModel.js";
import { evaluateRankedReferences, summarizeEvaluation } from "../src/evaluationMetrics.js";
import {
  hashEmbeddingText,
  Param2EmbeddingService
} from "../src/param2EmbeddingService.js";

const seedUrl = new URL("../data/verified-tenders.json", import.meta.url);
const datasetUrl = new URL("../data/param2-evaluation.json", import.meta.url);
const resultsUrl = new URL("../data/param2-evaluation-results.json", import.meta.url);

async function main() {
  const [tenders, dataset] = await Promise.all([
    readFile(seedUrl, "utf8").then(JSON.parse),
    readFile(datasetUrl, "utf8").then(JSON.parse)
  ]);
  if (!process.env.PARAM_API_KEY) {
    throw new Error("PARAM_API_KEY is not configured in the backend environment.");
  }

  const service = new Param2EmbeddingService({ apiKey: process.env.PARAM_API_KEY });
  const vectorCache = new Map();
  const embedOnce = async (text) => {
    const hash = hashEmbeddingText(text);
    if (!vectorCache.has(hash)) {
      vectorCache.set(hash, await service.embed(text));
    }
    return vectorCache.get(hash);
  };
  const tenderVectors = [];
  for (const tender of tenders) {
    const text = [
      tender.title,
      tender.description,
      tender.product_category,
      ...(tender.relevant_keywords ?? [])
    ].filter(Boolean).join("\n");
    tenderVectors.push(await embedOnce(text));
  }

  const evaluations = [];
  for (const profile of dataset.profiles) {
    const queries = [
      {
        mode: "description-only",
        text: profile.descriptionOnlyQuery
      },
      {
        mode: "structured-profile",
        text: buildStructuredProfileQuery(profile.profile)
      }
    ];
    for (const query of queries) {
      const queryVector = await embedOnce(query.text);
      const ranked = tenders
        .map((tender, index) => ({
          reference: tender.official_tender_reference,
          relevance: Param2EmbeddingService.cosineSimilarity(queryVector, tenderVectors[index]),
          index
        }))
        .sort((left, right) => right.relevance - left.relevance || left.index - right.index);
      const rankedReferences = ranked.map((entry) => entry.reference);
      evaluations.push({
        profileId: profile.id,
        language: profile.language,
        mode: query.mode,
        query: query.text,
        rankedResults: ranked.map(({ reference, relevance }) => ({
          reference,
          relevance: Number(relevance.toFixed(6)),
          label: profile.labels[reference].label
        })),
        precisionAt3: evaluateRankedReferences(rankedReferences, profile.labels, 3),
        precisionAt5: evaluateRankedReferences(rankedReferences, profile.labels, 5)
      });
    }
  }

  const byMode = Object.fromEntries(
    ["description-only", "structured-profile"].map((mode) => {
      const modeResults = evaluations.filter((result) => result.mode === mode);
      return [mode, summarizeEvaluation(modeResults)];
    })
  );
  const resultDocument = {
    evaluatedAt: new Date().toISOString(),
    provider: "BharatGen Param 2 Embedding",
    model: "param2-embedding",
    dimension: 2048,
    labelSource: dataset.labelSource,
    profileCount: dataset.profiles.length,
    tenderCount: tenders.length,
    uniqueEmbeddingsRequested: vectorCache.size,
    metricDefinition: "Precision@k counts only manually labelled relevant items; partially relevant items are reported separately.",
    byMode,
    deltaStructuredMinusDescription: {
      meanPrecisionAt3:
        byMode["structured-profile"].meanPrecisionAt3
        - byMode["description-only"].meanPrecisionAt3,
      meanPrecisionAt5:
        byMode["structured-profile"].meanPrecisionAt5
        - byMode["description-only"].meanPrecisionAt5
    },
    evaluations
  };

  await writeFile(resultsUrl, `${JSON.stringify(resultDocument, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    evaluatedAt: resultDocument.evaluatedAt,
    profileCount: resultDocument.profileCount,
    tenderCount: resultDocument.tenderCount,
    uniqueEmbeddingsRequested: resultDocument.uniqueEmbeddingsRequested,
    byMode: resultDocument.byMode,
    deltaStructuredMinusDescription: resultDocument.deltaStructuredMinusDescription,
    resultsFile: resultsUrl.pathname
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message || "Param 2 evaluation failed.");
  process.exitCode = 1;
});
