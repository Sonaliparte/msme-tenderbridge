import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildStructuredProfileQuery } from "../../frontend/src/dashboard/profile/businessProfileModel.js";

const datasetUrl = new URL("../data/param2-evaluation.json", import.meta.url);
const seedUrl = new URL("../data/verified-tenders.json", import.meta.url);

test("manual Param 2 evaluation data covers three languages and every seed tender", async () => {
  const [dataset, tenders] = await Promise.all([
    readFile(datasetUrl, "utf8").then(JSON.parse),
    readFile(seedUrl, "utf8").then(JSON.parse)
  ]);
  const references = tenders.map((tender) => tender.official_tender_reference).sort();
  const languages = new Set(dataset.profiles.map((profile) => profile.language));

  assert.deepEqual([...languages].sort(), ["English", "Hindi", "Marathi"]);
  for (const profile of dataset.profiles) {
    assert.ok(profile.descriptionOnlyQuery.trim());
    assert.ok(buildStructuredProfileQuery(profile.profile).length > profile.descriptionOnlyQuery.length);
    assert.deepEqual(Object.keys(profile.labels).sort(), references);
    for (const { label } of Object.values(profile.labels)) {
      assert.ok(["relevant", "partially_relevant", "irrelevant"].includes(label));
    }
  }
});
