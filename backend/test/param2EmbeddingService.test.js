import test from "node:test";
import assert from "node:assert/strict";
import {
  Param2EmbeddingService,
  Param2EmbeddingError
} from "../src/param2EmbeddingService.js";

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  };
}

test("embeds through Param2 and caches the returned vector", async () => {
  const saved = [];
  const vector = Array.from({ length: 2048 }, (_, index) => index / 2048);
  const entityRef = { type: "business", id: "11111111-1111-4111-8111-111111111111" };
  let callCount = 0;
  const service = new Param2EmbeddingService({
    apiKey: "test-key",
    repository: {
      findByHash: async (_textHash, requestedEntityRef) => {
        assert.deepEqual(requestedEntityRef, entityRef);
        return null;
      },
      save: async (value) => saved.push(value)
    },
    fetchImpl: async () => {
      callCount += 1;
      return response(200, { data: [{ embedding: vector }] });
    }
  });

  assert.deepEqual(await service.embed("industrial water pumps", { entityRef }), vector);
  assert.equal(callCount, 1);
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0].entityRef, entityRef);
});

test("reuses a stored vector", async () => {
  const vector = Array(2048).fill(0.1);
  const entityRef = { type: "business", id: "11111111-1111-4111-8111-111111111111" };
  const service = new Param2EmbeddingService({
    apiKey: "test-key",
    repository: {
      findByHash: async () => ({ vector }),
      save: async () => {}
    },
    fetchImpl: async () => {
      throw new Error("fetch should not run");
    }
  });

  assert.deepEqual(await service.embed("industrial water pumps", { entityRef }), vector);
});

test("requires entity ownership context before using a repository", async () => {
  const service = new Param2EmbeddingService({
    apiKey: "test-key",
    repository: {
      findByHash: async () => null,
      save: async () => {}
    },
    fetchImpl: async () => {
      throw new Error("Param2 should not be called");
    }
  });

  await assert.rejects(
    service.embed("industrial water pumps"),
    (error) => error instanceof Param2EmbeddingError
      && error.statusCode === 400
      && /entity reference is required/.test(error.message)
  );
});

test("maps rate limiting and authentication failures", async () => {
  for (const [status, expectedStatus] of [[401, 401], [429, 429]]) {
    const service = new Param2EmbeddingService({
      apiKey: "test-key",
      fetchImpl: async () => response(status, {})
    });
    await assert.rejects(
      service.embed("test"),
      (error) => error instanceof Param2EmbeddingError && error.statusCode === expectedStatus
    );
  }
});

test("calculates cosine similarity", () => {
  const similarity = Param2EmbeddingService.cosineSimilarity([1, 0], [1, 0]);
  assert.equal(similarity, 1);
});

test("rejects vectors that are not 2048 dimensions", async () => {
  const service = new Param2EmbeddingService({
    apiKey: "test-key",
    fetchImpl: async () => response(200, {
      data: [{ embedding: [0.1, 0.2, 0.3] }]
    })
  });

  await assert.rejects(
    service.embed("test"),
    (error) => error instanceof Param2EmbeddingError
      && error.statusCode === 502
      && error.httpStatus === null
  );
});
