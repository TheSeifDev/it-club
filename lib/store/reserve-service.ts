import { randomUUID } from "node:crypto";
import { RESERVATION_SHEET_COLUMNS } from "./catalog.ts";

export const MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024;
export const SHEET_TIMEOUT_MS = 15_000;
export const STORE_WEBHOOK_URL_PATTERN = /^https:\/\/script\.google\.com\/macros\/s\/[\w\-=]+\/exec$/;

export type ScreenshotMimeType = "image/png" | "image/jpeg" | "image/webp";

export interface ParsedScreenshot {
  data: string;
  name: string;
  contentType: ScreenshotMimeType;
  byteLength: number;
}

export type SheetAppendCategory =
  | "ok"
  | "missing_webhook_url"
  | "invalid_webhook_url"
  | "missing_webhook_secret"
  | "timeout"
  | "network_error"
  | "upstream_http_error"
  | "invalid_upstream_json"
  | "upstream_rejected";

export interface SheetAppendResult {
  ok: boolean;
  duplicate?: boolean;
  category: SheetAppendCategory;
  upstreamStatus?: number;
  durationMs: number;
}

export interface AppendToSheetInput {
  row: string[];
  screenshot: string;
  screenshotName: string;
  screenshotMime: ScreenshotMimeType;
  idempotencyKey: string;
  correlationId: string;
}

export interface AppendToSheetDeps {
  webhookUrl?: string;
  webhookSecret?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: () => number;
}

function detectScreenshotMime(bytes: Buffer): ScreenshotMimeType | undefined {
  if (
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (bytes.byteLength >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return undefined;
}

/** Validates base64 encoding, byte-length limits, and image magic bytes (PNG/JPEG/WebP). */
export function parseValidScreenshot(value: unknown): ParsedScreenshot | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const rawData = (value as { data?: unknown }).data;
  const rawName = (value as { name?: unknown }).name;
  if (typeof rawData !== "string" || typeof rawName !== "string") return undefined;

  const trimmedName = rawName.trim();
  const normalizedData = rawData.trim();
  if (!trimmedName || !normalizedData) return undefined;
  if (normalizedData.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedData)) {
    return undefined;
  }

  const bytes = Buffer.from(normalizedData, "base64");
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_SCREENSHOT_BYTES) return undefined;

  const contentType = detectScreenshotMime(bytes);
  if (!contentType) return undefined;

  return {
    data: normalizedData,
    name: trimmedName.slice(0, 120),
    contentType,
    byteLength: bytes.byteLength,
  };
}

/** Accepts a client-supplied idempotency token or generates a safe server-side fallback. */
export function normalizeIdempotencyKey(value: unknown, fallbackFactory: () => string = randomUUID): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^[A-Za-z0-9_-]{16,80}$/.test(trimmed)) return trimmed;
  }
  return fallbackFactory();
}

/** Appends a reservation row through the club's Google Apps Script web app with structured diagnostics. */
export async function appendToSheet(
  input: AppendToSheetInput,
  deps: AppendToSheetDeps = {},
): Promise<SheetAppendResult> {
  const now = deps.now ?? Date.now;
  const startedAt = now();
  const elapsed = () => Math.max(0, now() - startedAt);

  const rawUrl = deps.webhookUrl !== undefined ? deps.webhookUrl : process.env.STORE_SHEET_WEBHOOK_URL;
  const url = rawUrl?.trim() ?? "";
  if (!url) {
    return { ok: false, category: "missing_webhook_url", durationMs: elapsed() };
  }
  if (!STORE_WEBHOOK_URL_PATTERN.test(url)) {
    return { ok: false, category: "invalid_webhook_url", durationMs: elapsed() };
  }

  const rawSecret = deps.webhookSecret !== undefined ? deps.webhookSecret : process.env.STORE_SHEET_SECRET;
  const secret = rawSecret?.trim() ?? "";
  if (!secret) {
    return { ok: false, category: "missing_webhook_secret", durationMs: elapsed() };
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? SHEET_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "POST",
      redirect: "follow",
      signal: controller.signal,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret,
        columns: RESERVATION_SHEET_COLUMNS,
        row: input.row,
        screenshot: input.screenshot,
        screenshotName: input.screenshotName,
        screenshotMime: input.screenshotMime,
        idempotencyKey: input.idempotencyKey,
        correlationId: input.correlationId,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        category: "upstream_http_error",
        upstreamStatus: response.status,
        durationMs: elapsed(),
      };
    }

    const parsed = (await response.json().catch(() => null)) as { ok?: unknown; duplicate?: unknown } | null;
    if (!parsed || typeof parsed !== "object") {
      return {
        ok: false,
        category: "invalid_upstream_json",
        upstreamStatus: response.status,
        durationMs: elapsed(),
      };
    }

    if (parsed.ok === true) {
      return {
        ok: true,
        duplicate: parsed.duplicate === true,
        category: "ok",
        upstreamStatus: response.status,
        durationMs: elapsed(),
      };
    }

    return {
      ok: false,
      category: "upstream_rejected",
      upstreamStatus: response.status,
      durationMs: elapsed(),
    };
  } catch (error) {
    const isAbort =
      controller.signal.aborted ||
      (error instanceof Error && error.name === "AbortError");
    return {
      ok: false,
      category: isAbort ? "timeout" : "network_error",
      durationMs: elapsed(),
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Formats a safe structured log line with zero PII, secrets, URLs, or upstream bodies. */
export function formatStoreReserveFailureLog(correlationId: string, result: SheetAppendResult): string {
  return JSON.stringify({
    event: "store.reserve.sheet_append_failed",
    correlationId,
    category: result.category,
    upstreamStatus: result.upstreamStatus ?? null,
    durationMs: result.durationMs,
  });
}
