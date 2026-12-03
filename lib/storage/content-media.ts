import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import ffmpegStaticPath from "ffmpeg-static";
import { query } from "../db/content.ts";

export const MAX_INPUT_BYTES = 4 * 1024 * 1024;
export const MAX_TRUSTED_INPUT_BYTES = 12 * 1024 * 1024;
export const MAX_OUTPUT_BYTES = 250 * 1024;
export const MAX_IMAGE_SIDE = 12_000;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const DEFAULT_MAX_IMAGE_SIDE = 1_280;
export const FFMPEG_TIMEOUT_MS = 10_000;
export const CONTENT_IMAGE_PROCESSING_DEADLINE_MS = 45_000;
export const CONTENT_IMAGE_MIME = "image/webp" as const;
export const CONTENT_IMAGE_KINDS = ["member", "board", "track", "event", "sponsor", "announcement", "page"] as const;
export type ContentImageKind = (typeof CONTENT_IMAGE_KINDS)[number];
export type AcceptedImageMime = "image/jpeg" | "image/png" | "image/webp";

const FFMPEG_STDERR_LIMIT_BYTES = 64 * 1024;
const FFMPEG_OUTPUT_LIMIT_BYTES = 2 * 1024 * 1024;

export class ContentImageError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "ContentImageError";
    this.code = code;
  }
}

export interface ContentImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  /** Opt-in limit for trusted offline imports; dashboard uploads remain capped at 4 MiB. */
  maxInputBytes?: number;
}

export interface ProcessedContentImage {
  bytes: Uint8Array;
  mime: typeof CONTENT_IMAGE_MIME;
  width: number;
  height: number;
  bytesLength: number;
  checksum: string;
  sourceMime: AcceptedImageMime;
}

export interface ContentMediaRecord {
  id: string;
  ownerId: string;
  contentKind: ContentImageKind;
  contentSlug: string | null;
  mime: typeof CONTENT_IMAGE_MIME;
  width: number;
  height: number;
  bytes: Uint8Array;
  bytesLength: number;
  checksum: string;
  createdAt: string;
  updatedAt: string;
}

const MIME_BY_SIGNATURE: Readonly<Record<AcceptedImageMime, (bytes: Uint8Array) => boolean>> = {
  "image/png": (bytes) => bytes.length >= 8 && bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10",
  "image/jpeg": (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  "image/webp": (bytes) => bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP",
};
const SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end));
}
function uint16be(bytes: Uint8Array, offset: number): number { return (bytes[offset] << 8) | bytes[offset + 1]; }
function uint16le(bytes: Uint8Array, offset: number): number { return bytes[offset] | (bytes[offset + 1] << 8); }
function uint24le(bytes: Uint8Array, offset: number): number { return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16); }
function fail(code: string, message: string): never { throw new ContentImageError(code, message); }

export function detectContentImageMime(bytes: Uint8Array): AcceptedImageMime | null {
  for (const [mime, matches] of Object.entries(MIME_BY_SIGNATURE) as [AcceptedImageMime, (bytes: Uint8Array) => boolean][]) {
    if (matches(bytes)) return mime;
  }
  return null;
}

/** Read dimensions before invoking FFmpeg so huge declared images are rejected early. */
export function readDeclaredImageDimensions(bytes: Uint8Array, mime: AcceptedImageMime): { width: number; height: number } {
  if (mime === "image/png") {
    if (bytes.length < 24 || ascii(bytes, 12, 16) !== "IHDR") fail("IMAGE_DECODE_FAILED", "The PNG header is incomplete.");
    return { width: bytes[16] * 0x1000000 + (bytes[17] << 16) + (bytes[18] << 8) + bytes[19], height: bytes[20] * 0x1000000 + (bytes[21] << 16) + (bytes[22] << 8) + bytes[23] };
  }
  if (mime === "image/jpeg") {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset++; continue; }
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;
      const segmentLength = uint16be(bytes, offset);
      if (segmentLength < 2 || offset + segmentLength > bytes.length) break;
      if (SOF_MARKERS.has(marker) && segmentLength >= 7) return { height: uint16be(bytes, offset + 3), width: uint16be(bytes, offset + 5) };
      offset += segmentLength;
    }
    fail("IMAGE_DECODE_FAILED", "The JPEG dimensions could not be read.");
  }
  if (bytes.length < 30) fail("IMAGE_DECODE_FAILED", "The WebP header is incomplete.");
  const chunk = ascii(bytes, 12, 16);
  if (chunk === "VP8X" && bytes.length >= 30) return { width: uint24le(bytes, 24) + 1, height: uint24le(bytes, 27) + 1 };
  if (chunk === "VP8 " && bytes.length >= 30) return { width: uint16le(bytes, 26) & 0x3fff, height: uint16le(bytes, 28) & 0x3fff };
  if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
    return { width: 1 + ((bytes[21] | (bytes[22] << 8)) & 0x3fff), height: 1 + (((bytes[22] >> 6) | (bytes[23] << 2) | (bytes[24] << 10)) & 0x3fff) };
  }
  fail("IMAGE_DECODE_FAILED", "The WebP dimensions could not be read.");
}

function validateDimensions(dimensions: { width: number; height: number }): void {
  if (!Number.isSafeInteger(dimensions.width) || !Number.isSafeInteger(dimensions.height) || dimensions.width < 1 || dimensions.height < 1) fail("IMAGE_DECODE_FAILED", "The image dimensions are invalid.");
  if (dimensions.width > MAX_IMAGE_SIDE || dimensions.height > MAX_IMAGE_SIDE || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS) fail("IMAGE_PIXEL_BOMB", "The image dimensions are too large.");
}

function ffmpegPath(): string {
  if (ffmpegStaticPath) return ffmpegStaticPath;
  return "/usr/bin/ffmpeg";
}

interface FfmpegResult { stdout: Uint8Array; stderr: string; }
async function runFfmpeg(args: string[], input: Uint8Array, outputLimit = FFMPEG_OUTPUT_LIMIT_BYTES, timeoutMs = FFMPEG_TIMEOUT_MS): Promise<FfmpegResult> {
  if (timeoutMs <= 0) return Promise.reject(new ContentImageError("IMAGE_PROCESSING_TIMEOUT", "Image processing timed out."));
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath(), args, { shell: false, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    const output: Uint8Array[] = [];
    const errors: Uint8Array[] = [];
    let outputBytes = 0;
    let errorBytes = 0;
    let settled = false;
    const finish = (error?: Error, result?: FfmpegResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error); else resolve(result!);
    };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish(new ContentImageError("IMAGE_PROCESSING_TIMEOUT", "Image processing timed out."));
    }, timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => {
      if (settled) return;
      outputBytes += chunk.byteLength;
      if (outputBytes > outputLimit) {
        child.kill("SIGKILL");
        finish(new ContentImageError("IMAGE_OUTPUT_LIMIT_EXCEEDED", "FFmpeg produced an image larger than the bounded candidate limit."));
        return;
      }
      output.push(new Uint8Array(chunk));
    });
    child.stderr.on("data", (chunk: Buffer) => {
      const remaining = FFMPEG_STDERR_LIMIT_BYTES - errorBytes;
      if (remaining <= 0) return;
      const bounded = chunk.subarray(0, remaining);
      errors.push(new Uint8Array(bounded));
      errorBytes += bounded.byteLength;
    });
    child.once("error", (error) => finish(new ContentImageError("FFMPEG_UNAVAILABLE", `FFmpeg could not be started: ${error.message}`)));
    child.stdin.once("error", (error: Error & { code?: string }) => {
      if (settled || error.code === "EPIPE") return;
      finish(new ContentImageError("FFMPEG_UNAVAILABLE", `FFmpeg input could not be written: ${error.message}`));
    });
    child.once("close", (code, signal) => {
      if (settled) return;
      if (code !== 0) {
        finish(new ContentImageError("IMAGE_DECODE_FAILED", `FFmpeg rejected the image${signal ? ` (${signal})` : ""}.`));
        return;
      }
      const total = new Uint8Array(outputBytes);
      let cursor = 0;
      for (const chunk of output) { total.set(chunk, cursor); cursor += chunk.byteLength; }
      finish(undefined, { stdout: total, stderr: new TextDecoder().decode(concat(errors)) });
    });
    child.stdin.end(Buffer.from(input));
  });
}
function concat(chunks: Uint8Array[]): Uint8Array {
  const length = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result;
}
function parseShowInfoDimensions(stderr: string): { width: number; height: number } | null {
  const matches = [...stderr.matchAll(/\bs:(\d+)x(\d+)\b/g)];
  const match = matches.at(-1);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}
function remainingProcessingTime(deadline: number): number {
  const remaining = deadline - Date.now();
  if (remaining <= 0) fail("IMAGE_PROCESSING_TIMEOUT", "Image processing timed out.");
  return Math.min(FFMPEG_TIMEOUT_MS, remaining);
}

async function decodeAndInspect(bytes: Uint8Array, mime: AcceptedImageMime, deadline = Date.now() + FFMPEG_TIMEOUT_MS): Promise<{ width: number; height: number }> {
  const result = await runFfmpeg([
    "-hide_banner", "-loglevel", "info", "-nostdin", "-threads", "2", "-filter_threads", "2", "-filter_complex_threads", "2",
    "-f", mime === "image/jpeg" ? "mjpeg" : mime === "image/png" ? "png_pipe" : "webp_pipe", "-i", "pipe:0", "-map", "0:v:0", "-frames:v", "1", "-vf", "showinfo", "-f", "null", "-",
  ], bytes, 1, remainingProcessingTime(deadline));
  const dimensions = parseShowInfoDimensions(result.stderr);
  if (!dimensions) fail("IMAGE_DECODE_FAILED", "FFmpeg could not verify the image dimensions.");
  validateDimensions(dimensions);
  return dimensions;
}

function checksum(bytes: Uint8Array): string { return createHash("sha256").update(bytes).digest("hex"); }
function boundedDimension(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_IMAGE_SIDE) fail("INVALID_IMAGE_OPTIONS", "Image dimensions are invalid.");
  return value;
}
function boundedInputBytes(value: number | undefined): number {
  if (value === undefined) return MAX_INPUT_BYTES;
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_TRUSTED_INPUT_BYTES) fail("INVALID_IMAGE_OPTIONS", "The trusted image input limit is invalid.");
  return value;
}

async function encodeWebp(bytes: Uint8Array, sourceMime: AcceptedImageMime, source: { width: number; height: number }, width: number, height: number, quality: number, deadline: number): Promise<Uint8Array> {
  const scale = width < source.width || height < source.height ? ["-vf", `scale=${width}:${height}:force_original_aspect_ratio=decrease`] : [];
  const result = await runFfmpeg([
    "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "2", "-filter_threads", "2", "-filter_complex_threads", "2",
    "-f", sourceMime === "image/jpeg" ? "mjpeg" : sourceMime === "image/png" ? "png_pipe" : "webp_pipe", "-i", "pipe:0", "-map", "0:v:0", "-frames:v", "1", ...scale,
    "-c:v", "libwebp", "-q:v", String(quality), "-compression_level", "6", "-map_metadata", "-1", "-f", "webp", "pipe:1",
  ], bytes, FFMPEG_OUTPUT_LIMIT_BYTES, remainingProcessingTime(deadline));
  if (result.stdout.byteLength === 0 || detectContentImageMime(result.stdout) !== "image/webp") fail("IMAGE_COMPRESSION_FAILED", "FFmpeg did not produce a WebP image.");
  return result.stdout;
}

export async function processContentImage(input: Uint8Array, declaredMime: string, options: ContentImageOptions = {}): Promise<ProcessedContentImage> {
  const maxInputBytes = boundedInputBytes(options.maxInputBytes);
  if (!(input instanceof Uint8Array) || input.byteLength === 0) fail("INVALID_IMAGE", "An image is required.");
  if (input.byteLength > maxInputBytes) fail("IMAGE_TOO_LARGE", "Image must be no larger than 4 MiB.");
  const sourceMime = detectContentImageMime(input);
  if (!sourceMime || !Object.prototype.hasOwnProperty.call(MIME_BY_SIGNATURE, declaredMime)) fail("UNSUPPORTED_IMAGE_TYPE", "Only JPEG, PNG, and WebP images are accepted.");
  if (declaredMime !== sourceMime) fail("IMAGE_SIGNATURE_MISMATCH", "Image type does not match its file signature.");
  const declared = readDeclaredImageDimensions(input, sourceMime);
  validateDimensions(declared);
  const deadline = Date.now() + CONTENT_IMAGE_PROCESSING_DEADLINE_MS;
  const decoded = await decodeAndInspect(input, sourceMime, deadline);
  const dimensionsMatch = decoded.width === declared.width && decoded.height === declared.height;
  const jpegAutorotationSwappedDimensions = sourceMime === "image/jpeg" && decoded.width === declared.height && decoded.height === declared.width;
  if (!dimensionsMatch && !jpegAutorotationSwappedDimensions) fail("IMAGE_DECODE_FAILED", "Decoded image dimensions do not match its header.");

  const maxWidth = boundedDimension(options.maxWidth, Math.min(decoded.width, DEFAULT_MAX_IMAGE_SIDE));
  const maxHeight = boundedDimension(options.maxHeight, Math.min(decoded.height, DEFAULT_MAX_IMAGE_SIDE));
  const fit = Math.min(1, maxWidth / decoded.width, maxHeight / decoded.height);
  const baseWidth = Math.max(1, Math.round(decoded.width * fit));
  const baseHeight = Math.max(1, Math.round(decoded.height * fit));
  const attempts = [
    { scale: 1, quality: 80 }, { scale: 1, quality: 72 }, { scale: 1, quality: 64 },
    { scale: 0.9, quality: 80 }, { scale: 0.9, quality: 72 },
    { scale: 0.8, quality: 80 }, { scale: 0.8, quality: 72 },
    { scale: 0.7, quality: 80 }, { scale: 0.6, quality: 60 },
  ];
  let best: Uint8Array | null = null;
  for (const attempt of attempts) {
    const width = Math.max(1, Math.round(baseWidth * attempt.scale));
    const height = Math.max(1, Math.round(baseHeight * attempt.scale));
    let candidate: Uint8Array;
    try {
      candidate = await encodeWebp(input, sourceMime, decoded, width, height, attempt.quality, deadline);
    } catch (error) {
      if (error instanceof ContentImageError && error.code === "IMAGE_OUTPUT_LIMIT_EXCEEDED") continue;
      throw error;
    }
    if (candidate.byteLength <= MAX_OUTPUT_BYTES) { best = candidate; break; }
  }
  if (!best) fail("IMAGE_BUDGET_EXCEEDED", "The image could not be compressed below 250 KiB while preserving quality.");
  const outputDimensions = await decodeAndInspect(best, "image/webp", deadline);
  if (detectContentImageMime(best) !== CONTENT_IMAGE_MIME || best.byteLength > MAX_OUTPUT_BYTES) fail("IMAGE_COMPRESSION_FAILED", "The compressed image failed validation.");
  return { bytes: best, mime: CONTENT_IMAGE_MIME, width: outputDimensions.width, height: outputDimensions.height, bytesLength: best.byteLength, checksum: checksum(best), sourceMime };
}

/** Stable parent-facing helper: returns only validated WebP bytes, never the original. */
export async function compressContentImage(input: Uint8Array, mime: string, options?: ContentImageOptions): Promise<Uint8Array> {
  return (await processContentImage(input, mime, options)).bytes;
}

function mapMediaRow(row: Record<string, unknown>): ContentMediaRecord {
  return {
    id: String(row.id), ownerId: String(row.owner_id), contentKind: row.content_kind as ContentImageKind, contentSlug: row.content_slug == null ? null : String(row.content_slug),
    mime: row.mime as typeof CONTENT_IMAGE_MIME, width: Number(row.width), height: Number(row.height), bytes: new Uint8Array(row.bytes as Buffer),
    bytesLength: Number(row.byte_size ?? (row.bytes as Buffer).byteLength), checksum: String(row.checksum_sha256), createdAt: new Date(String(row.created_at)).toISOString(), updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export async function createContentMedia(input: { ownerId: string; contentKind: ContentImageKind; contentSlug: string | null; image: ProcessedContentImage }): Promise<ContentMediaRecord> {
  const result = await query<Record<string, unknown>>(`insert into content_media (owner_id,content_kind,content_slug,mime,width,height,byte_size,checksum_sha256,bytes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id,owner_id,content_kind,content_slug,mime,width,height,byte_size,checksum_sha256,bytes,created_at,updated_at`, [input.ownerId, input.contentKind, input.contentSlug, input.image.mime, input.image.width, input.image.height, input.image.bytesLength, input.image.checksum, Buffer.from(input.image.bytes)]);
  if (!result.rows[0]) throw new Error("Content media insert returned no row.");
  return mapMediaRow(result.rows[0]);
}

export async function getContentMedia(id: string): Promise<ContentMediaRecord | null> {
  const result = await query<Record<string, unknown>>(`select id,owner_id,content_kind,content_slug,mime,width,height,byte_size,checksum_sha256,bytes,created_at,updated_at from content_media where id=$1 limit 1`, [id]);
  return result.rows[0] ? mapMediaRow(result.rows[0]) : null;
}
