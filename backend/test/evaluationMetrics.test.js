import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateRankedReferences,
  summarizeEvaluation
} from "../src/evaluationMetrics.js";

test("Precision@k counts only relevant labels and reports partial labels separately", () => {
  const labels = {
    first: { label: "relevant" },
    second: { label: "partially_relevant" },
    third: { label: "irrelevant" }
  };
  assert.deepEqual(evaluateRankedReferences(["first", "second", "third"], labels, 3), {
    precision: 1 / 3,
    relevantCount: 1,
    partiallyRelevantCount: 1
  });
});

test("evaluation summary averages profile-level Precision@k", () => {
  const results = [
    { precisionAt3: { precision: 1 / 3 }, precisionAt5: { precision: 2 / 5 } },
    { precisionAt3: { precision: 2 / 3 }, precisionAt5: { precision: 3 / 5 } }
  ];
  assert.deepEqual(summarizeEvaluation(results), {
    meanPrecisionAt3: 0.5,
    meanPrecisionAt5: 0.5
  });
});

test("evaluation metrics reject invalid cutoff and empty summaries", () => {
  assert.throws(() => evaluateRankedReferences([], {}, 0), /positive integer/);
  assert.throws(() => summarizeEvaluation([]), /At least one/);
});
