import "dotenv/config";
import { createApi } from "./api.js";
import { Param2EmbeddingService } from "./param2EmbeddingService.js";

const embeddingService = new Param2EmbeddingService({
  apiKey: process.env.PARAM_API_KEY
});
const app = createApi({ embeddingService });

app.listen(Number(process.env.PORT || 3001), () => {
  console.log(`TenderBridge backend listening on port ${process.env.PORT || 3001}`);
});
