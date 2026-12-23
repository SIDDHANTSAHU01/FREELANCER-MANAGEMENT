import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../app.js";
import { signToken, verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { createProjectSchema } from "../controllers/projectController.js";

test("JWT signToken and verifyToken preserve id and role", () => {
  const token = signToken({ _id: "65f1234567890abcdef12345", role: "admin" });
  const decoded = verifyToken(token);
  assert.equal(decoded.id, "65f1234567890abcdef12345");
  assert.equal(decoded.role, "admin");
});

test("authorizeRoles blocks unauthorized role with 403", () => {
  const guard = authorizeRoles("admin");
  const req = { user: { role: "freelancer" } };
  let statusCode = 200;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
    },
  };
  let nextCalled = false;
  guard(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.match(body.message, /Access denied/);
});

test("authorizeRoles allows matching role", () => {
  const guard = authorizeRoles("client", "admin");
  const req = { user: { role: "client" } };
  let nextCalled = false;
  guard(req, {}, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test("validate middleware rejects invalid project payload with 400", () => {
  const mw = validate(createProjectSchema);
  const req = { body: { title: "Hi", description: "Too short", budget: -5 } };
  let statusCode = 200;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
    },
  };
  let nextCalled = false;
  mw(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 400);
  assert.equal(body.message, "Validation failed");
  assert.ok(Array.isArray(body.errors) && body.errors.length >= 2);
});

test("Express app health endpoint responds 200 and protected admin route blocks unauthenticated requests", async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "healthy");

    const adminRes = await fetch(`http://127.0.0.1:${port}/api/analytics/admin`);
    assert.equal(adminRes.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
