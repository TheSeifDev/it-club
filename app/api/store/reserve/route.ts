import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server.js";
import {
  reservationCode,
  reservationSheetRow,
  validateReservation,
} from "../../../../lib/store/catalog.ts";
import {
  appendToSheet,
  formatStoreReserveFailureLog,
  normalizeIdempotencyKey,
  parseValidScreenshot,
} from "../../../../lib/store/reserve-service.ts";
import { checkContactRateLimit } from "../../../../lib/site-content/rate-limit.ts";
import { NO_STORE_HEADERS, jsonError } from "../../site-admin/_shared.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 12 * 1024 * 1024; // Allow the base64 screenshot payload.

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(`store:${candidate.slice(0, 128)}`).digest("hex");
}



export async function POST(request: Request) {
  const length = request.headers.get("content-length");
  if (length && Number(length) > MAX_BODY_BYTES) return jsonError(413, "Request body is too large.", "BODY_TOO_LARGE");
  let body: unknown;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return jsonError(413, "Request body is too large.", "BODY_TOO_LARGE");
    body = JSON.parse(raw) as unknown;
  } catch {
    return jsonError(400, "Invalid JSON request body.", "MALFORMED_JSON");
  }
  // Honeypot: real visitors never see or fill this field.
  if (body && typeof body === "object" && typeof (body as { website?: unknown }).website === "string" && (body as { website: string }).website.trim()) {
    return jsonError(400, "Invalid form submission.", "INVALID_SUBMISSION");
  }
  const result = validateReservation(body);
  if (!result.ok) {
    return NextResponse.json({ ok: false, code: "INVALID_INPUT", errors: result.errors }, { status: 400, headers: NO_STORE_HEADERS });
  }
  const screenshot = parseValidScreenshot((body as { screenshot?: unknown }).screenshot);
  if (!screenshot) {
    return NextResponse.json(
      { ok: false, code: "INVALID_INPUT", errors: { screenshot: "Upload a valid PNG, JPEG, or WebP payment screenshot under 8 MB." } },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const limit = await checkContactRateLimit(clientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many reservations from this connection. Try again later.", code: "RATE_LIMITED" },
      { status: 429, headers: { ...NO_STORE_HEADERS, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const code = reservationCode(randomBytes(5));
  const correlationId = randomUUID();
  const idempotencyKey = normalizeIdempotencyKey((body as { idempotencyKey?: unknown }).idempotencyKey);
  const sheetResult = await appendToSheet({
    row: reservationSheetRow(code, result.value, new Date(), screenshot.name),
    screenshot: screenshot.data,
    screenshotName: screenshot.name,
    screenshotMime: screenshot.contentType,
    idempotencyKey,
    correlationId,
  });

  if (!sheetResult.ok) {
    console.error(formatStoreReserveFailureLog(correlationId, sheetResult));
    return jsonError(
      503,
      "Reservations are temporarily unavailable. Your details are still here—please try again in a moment.",
      "STORE_UNAVAILABLE",
    );
  }

  return NextResponse.json(
    { ok: true, reservation: code, stored: true, duplicate: sheetResult.duplicate === true },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
