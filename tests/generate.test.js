import assert from "node:assert/strict";
import test from "node:test";
import handler from "../api/generate.js";

function responseRecorder() {
  const headers = new Map();
  let statusCode = 200;
  let payload;
  return {
    res: {
      setHeader(name, value) { headers.set(name.toLowerCase(), value); },
      status(code) { statusCode = code; return this; },
      json(value) { payload = value; return this; },
    },
    get statusCode() { return statusCode; },
    get payload() { return payload; },
    getHeader(name) { return headers.get(name.toLowerCase()); },
  };
}

test("rejects non-POST requests without contacting Gemini", async () => {
  const out = responseRecorder();
  await handler({ method: "GET" }, out.res, {});
  assert.equal(out.statusCode, 405);
  assert.match(out.payload.error, /POST/);
  assert.equal(out.getHeader("cache-control"), "no-store");
});

test("reports a missing server API key with an actionable error", async () => {
  const out = responseRecorder();
  await handler({ method: "POST", body: { prompt: "Bir ders planı hazırla." } }, out.res, { GEMINI_API_KEY: "" });
  assert.equal(out.statusCode, 503);
  assert.equal(out.payload.code, "MISSING_API_KEY");
});

test("rejects an empty prompt before any provider request", async () => {
  const out = responseRecorder();
  await handler({ method: "POST", body: { prompt: "   " } }, out.res, { GEMINI_API_KEY: "test-only" });
  assert.equal(out.statusCode, 400);
});

test("rejects prompts longer than the server limit before any provider request", async () => {
  const out = responseRecorder();
  await handler({ method: "POST", body: { prompt: "x".repeat(6001) } }, out.res, { GEMINI_API_KEY: "test-only" });
  assert.equal(out.statusCode, 400);
});
