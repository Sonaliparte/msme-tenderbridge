import test from "node:test";
import assert from "node:assert/strict";
import {
  createAuthMiddleware,
  getAuthenticatedUserSummary
} from "../src/authMiddleware.js";

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

function createRequest(authorization) {
  return {
    get(name) {
      assert.equal(name, "authorization");
      return authorization;
    }
  };
}

test("rejects requests without a bearer token", async () => {
  let factoryCalls = 0;
  const middleware = createAuthMiddleware({
    requestClientFactory: () => {
      factoryCalls += 1;
    }
  });
  const request = createRequest(undefined);
  const response = createResponse();
  let nextCalled = false;

  await middleware(request, response, () => {
    nextCalled = true;
  });

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: "Authentication required" });
  assert.equal(factoryCalls, 0);
  assert.equal(nextCalled, false);
});

test("rejects invalid and expired tokens without returning the token", async () => {
  for (const status of [401, 403]) {
    const token = "test-invalid-user-token";
    const middleware = createAuthMiddleware({
      requestClientFactory: () => ({
        auth: {
          getUser: async (receivedToken) => {
            assert.equal(receivedToken, token);
            return { data: { user: null }, error: { status } };
          }
        }
      })
    });
    const response = createResponse();

    await middleware(createRequest(`Bearer ${token}`), response, () => {
      assert.fail("next must not be called for invalid tokens");
    });

    assert.equal(response.statusCode, 401);
    assert.doesNotMatch(JSON.stringify(response.body), new RegExp(token));
  }
});

test("attaches the verified user, request-scoped client, and repository", async () => {
  const token = "test-valid-user-token";
  const user = { id: "user-123", email: "private@example.test" };
  const scopedClient = {
    auth: {
      getUser: async (receivedToken) => {
        assert.equal(receivedToken, token);
        return { data: { user }, error: null };
      }
    }
  };
  const repository = { marker: "repository" };
  const factoryTokens = [];
  const repositoryClients = [];
  const middleware = createAuthMiddleware({
    requestClientFactory: (receivedToken) => {
      factoryTokens.push(receivedToken);
      return scopedClient;
    },
    repositoryFactory: (client) => {
      repositoryClients.push(client);
      return repository;
    }
  });
  const request = createRequest(`Bearer ${token}`);
  const response = createResponse();
  let nextCalled = false;

  await middleware(request, response, () => {
    nextCalled = true;
  });

  assert.deepEqual(factoryTokens, [token]);
  assert.deepEqual(repositoryClients, [scopedClient]);
  assert.equal(request.user, user);
  assert.equal(request.supabase, scopedClient);
  assert.equal(request.embeddingRepository, repository);
  assert.equal(nextCalled, true);
  assert.equal(response.statusCode, null);
});

test("returns a safe service error if token verification cannot reach Supabase", async () => {
  const token = "test-user-token";
  const middleware = createAuthMiddleware({
    requestClientFactory: () => ({
      auth: {
        getUser: async () => {
          throw new Error(`Network error while processing ${token}`);
        }
      }
    })
  });
  const response = createResponse();

  await middleware(createRequest(`Bearer ${token}`), response, () => {
    assert.fail("next must not be called when verification fails");
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, { error: "Authentication service is unavailable" });
  assert.doesNotMatch(JSON.stringify(response.body), new RegExp(token));
});

test("returns only the authenticated user's ID from the auth summary handler", () => {
  const response = createResponse();
  getAuthenticatedUserSummary({
    user: {
      id: "user-123",
      email: "private@example.test",
      access_token: "must-not-be-returned"
    }
  }, response);

  assert.deepEqual(response.body, { id: "user-123" });
});
