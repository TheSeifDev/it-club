import assert from "node:assert/strict";
import test from "node:test";
import { RESERVATION_SHEET_COLUMNS } from "../lib/store/catalog.ts";
import {
  appendToSheet,
  formatStoreReserveFailureLog,
  MAX_SCREENSHOT_BYTES,
  normalizeIdempotencyKey,
  parseValidScreenshot,
} from "../lib/store/reserve-service.ts";
import {
  createIdempotencyKey,
  formatReserveErrorMessage,
  STORE_UNAVAILABLE_CODE,
  STORE_UNAVAILABLE_FALLBACK_MESSAGE,
} from "../src/components/store/store-reservation-helpers.ts";

const VALID_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbxTestDeployment123/exec";
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const WEBP_BYTES = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);

test("parseValidScreenshot accepts PNG, JPEG, and WebP magic bytes", () => {
  const png = parseValidScreenshot({ data: PNG_BYTES.toString("base64"), name: "  receipt.png  " });
  assert.ok(png);
  assert.equal(png.contentType, "image/png");
  assert.equal(png.name, "receipt.png");
  assert.equal(png.byteLength, PNG_BYTES.byteLength);

  const jpeg = parseValidScreenshot({ data: JPEG_BYTES.toString("base64"), name: "receipt.jpg" });
  assert.ok(jpeg);
  assert.equal(jpeg.contentType, "image/jpeg");

  const webp = parseValidScreenshot({ data: WEBP_BYTES.toString("base64"), name: "receipt.webp" });
  assert.ok(webp);
  assert.equal(webp.contentType, "image/webp");
});

test("parseValidScreenshot rejects non-image bytes, malformed base64, empty name, and oversize files", () => {
  const gif = Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00", "binary").toString("base64");
  assert.equal(parseValidScreenshot({ data: gif, name: "fake.png" }), undefined);

  const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>").toString("base64");
  assert.equal(parseValidScreenshot({ data: svg, name: "xss.svg" }), undefined);

  assert.equal(parseValidScreenshot({ data: "not!valid*base64==", name: "bad.png" }), undefined);
  assert.equal(parseValidScreenshot({ data: PNG_BYTES.toString("base64"), name: "   " }), undefined);
  assert.equal(parseValidScreenshot(null), undefined);

  const oversize = Buffer.alloc(MAX_SCREENSHOT_BYTES + 1, 0);
  PNG_BYTES.copy(oversize, 0);
  assert.equal(parseValidScreenshot({ data: oversize.toString("base64"), name: "huge.png" }), undefined);
});

test("normalizeIdempotencyKey preserves valid keys and replaces invalid ones", () => {
  assert.equal(normalizeIdempotencyKey("valid_idemp-key_123456"), "valid_idemp-key_123456");
  assert.equal(normalizeIdempotencyKey("too-short", () => "fallback_idemp_key_01"), "fallback_idemp_key_01");
  assert.equal(normalizeIdempotencyKey("bad spaces in key!!", () => "fallback_idemp_key_02"), "fallback_idemp_key_02");
});

test("appendToSheet classifies missing/invalid config without calling fetch", async () => {
  let called = false;
  const neverFetch: typeof fetch = async () => {
    called = true;
    return new Response(null, { status: 200 });
  };

  const baseInput = {
    row: ["IT-ABC", "2026-12-06T00:00:00.000Z"],
    screenshot: PNG_BYTES.toString("base64"),
    screenshotName: "receipt.png",
    screenshotMime: "image/png" as const,
    idempotencyKey: "idemp_key_1234567890",
    correlationId: "corr-1",
  };

  const missingUrl = await appendToSheet(baseInput, { webhookUrl: "", webhookSecret: "sec", fetchImpl: neverFetch });
  assert.deepEqual({ ok: missingUrl.ok, category: missingUrl.category }, { ok: false, category: "missing_webhook_url" });

  const invalidUrl = await appendToSheet(baseInput, {
    webhookUrl: "https://script.google.com/macros/s/AKfycbxTest/dev",
    webhookSecret: "sec",
    fetchImpl: neverFetch,
  });
  assert.deepEqual({ ok: invalidUrl.ok, category: invalidUrl.category }, { ok: false, category: "invalid_webhook_url" });

  const missingSecret = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "   ",
    fetchImpl: neverFetch,
  });
  assert.deepEqual({ ok: missingSecret.ok, category: missingSecret.category }, { ok: false, category: "missing_webhook_secret" });
  assert.equal(called, false);
});

test("appendToSheet handles upstream failures, timeouts, and idempotent confirmations", async () => {
  const baseInput = {
    row: new Array(RESERVATION_SHEET_COLUMNS.length).fill("x"),
    screenshot: JPEG_BYTES.toString("base64"),
    screenshotName: "receipt.jpg",
    screenshotMime: "image/jpeg" as const,
    idempotencyKey: "idemp_key_1234567890",
    correlationId: "corr-2",
  };

  const httpErr = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    fetchImpl: async () => new Response("Server Error", { status: 502 }),
  });
  assert.equal(httpErr.ok, false);
  assert.equal(httpErr.category, "upstream_http_error");
  assert.equal(httpErr.upstreamStatus, 502);

  const htmlResp = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    fetchImpl: async () => new Response("<html>Login</html>", { status: 200 }),
  });
  assert.equal(htmlResp.ok, false);
  assert.equal(htmlResp.category, "invalid_upstream_json");

  const rejected = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    fetchImpl: async () => Response.json({ ok: false, error: "unauthorized" }),
  });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.category, "upstream_rejected");

  const netErr = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    fetchImpl: async () => {
      throw new TypeError("fetch failed");
    },
  });
  assert.equal(netErr.ok, false);
  assert.equal(netErr.category, "network_error");

  const timedOut = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    timeoutMs: 15,
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      }),
  });
  assert.equal(timedOut.ok, false);
  assert.equal(timedOut.category, "timeout");

  let capturedBody: Record<string, unknown> = {};
  let hasCapturedBody = false;
  const okResp = await appendToSheet(baseInput, {
    webhookUrl: VALID_WEBHOOK_URL,
    webhookSecret: "super-secret-value",
    fetchImpl: async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      hasCapturedBody = true;
      return Response.json({ ok: true, duplicate: true });
    },
  });
  assert.equal(okResp.ok, true);
  assert.equal(okResp.duplicate, true);
  assert.equal(okResp.category, "ok");
  assert.equal(hasCapturedBody, true);
  assert.equal(capturedBody.screenshotMime, "image/jpeg");
  assert.equal(capturedBody.idempotencyKey, "idemp_key_1234567890");
  assert.equal(capturedBody.correlationId, "corr-2");
  assert.deepEqual(capturedBody.columns, RESERVATION_SHEET_COLUMNS);
});

test("formatStoreReserveFailureLog emits safe diagnostics without PII, secrets, or URLs", () => {
  const line = formatStoreReserveFailureLog("corr-safe-1", {
    ok: false,
    category: "upstream_rejected",
    upstreamStatus: 200,
    durationMs: 312,
  });
  const parsed = JSON.parse(line) as Record<string, unknown>;
  assert.equal(parsed.event, "store.reserve.sheet_append_failed");
  assert.equal(parsed.correlationId, "corr-safe-1");
  assert.equal(parsed.category, "upstream_rejected");
  assert.equal(parsed.upstreamStatus, 200);
  assert.equal(parsed.durationMs, 312);
  assert.equal(line.includes("script.google.com"), false);
});

test("client helpers generate valid idempotency keys and format 503 errors with STORE_UNAVAILABLE", () => {
  const key = createIdempotencyKey();
  assert.match(key, /^[A-Za-z0-9_-]{16,80}$/);

  const withCode = formatReserveErrorMessage(503, {
    error: "Reservations are temporarily unavailable.",
    code: STORE_UNAVAILABLE_CODE,
  });
  assert.equal(withCode, "Reservations are temporarily unavailable. (STORE_UNAVAILABLE)");

  const fallback = formatReserveErrorMessage(503, null);
  assert.equal(fallback, `${STORE_UNAVAILABLE_FALLBACK_MESSAGE} (${STORE_UNAVAILABLE_CODE})`);
});
