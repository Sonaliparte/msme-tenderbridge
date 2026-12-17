export function evaluateRankedReferences(rankedReferences, labels, k) {
  if (!Number.isInteger(k) || k < 1) {
    throw new TypeError("k must be a positive integer");
  }
  const topResults = rankedReferences.slice(0, k);
  const relevantCount = topResults.filter(
    (reference) => labels[reference]?.label === "relevant"
  ).length;
  const partiallyRelevantCount = topResults.filter(
    (reference) => labels[reference]?.label === "partially_relevant"
  ).length;

  return {
    precision: relevantCount / k,
    relevantCount,
    partiallyRelevantCount
  };
}

export function summarizeEvaluation(results) {
  if (!results.length) {
    throw new TypeError("At least one evaluation result is required");
  }
  const mean = (key) =>
    results.reduce((total, result) => total + result[key].precision, 0) / results.length;
  return {
    meanPrecisionAt3: mean("precisionAt3"),
    meanPrecisionAt5: mean("precisionAt5")
  };
}
