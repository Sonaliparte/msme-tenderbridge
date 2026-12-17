import "dotenv/config";
import { Param2EmbeddingService } from "../src/param2EmbeddingService.js";

const service = new Param2EmbeddingService({
  apiKey: process.env.PARAM_API_KEY
});

const examples = [
  "आम्ही औद्योगिक पाण्याचे पंप तयार करतो.",
  "हम औद्योगिक पानी के पंप बनाते हैं।",
  "We manufacture industrial water pumps."
];

let successCount = 0;

for (const text of examples) {
  try {
    const vector = await service.embed(text);
    successCount += 1;
    console.log(JSON.stringify({ success: true, vector_dimension: vector.length }));
  } catch (error) {
    console.log(JSON.stringify({
      success: false,
      http_status: error.httpStatus ?? null
    }));
  }
}

process.exitCode = successCount === examples.length ? 0 : 1;
