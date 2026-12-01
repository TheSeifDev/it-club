import { spawn } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import ffmpegStaticPath from "ffmpeg-static";
import {
  MAX_INPUT_BYTES,
  MAX_OUTPUT_BYTES,
  compressContentImage,
  detectContentImageMime,
  processContentImage,
  readDeclaredImageDimensions,
} from "../lib/storage/content-media.ts";

function ffmpegFixture(format: "png" | "mjpeg" | "webp", width = 320, height = 240, noisy = false): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegStaticPath ?? "/usr/bin/ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "2", "-f", "lavfi", "-i", noisy ? `color=c=black:s=${width}x${height},noise=alls=100:allf=t+u` : `color=c=red:s=${width}x${height}`,
      "-frames:v", "1", ...(format === "png" ? ["-f", "image2pipe", "-vcodec", "png"] : ["-f", format]), "pipe:1",
    ], { shell: false, stdio: ["ignore", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    const errors: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.once("error", reject);
    child.once("close", (code) => {
      if (code !== 0) reject(new Error(Buffer.concat(errors).toString("utf8"))); else resolve(new Uint8Array(Buffer.concat(chunks)));
    });
  });
}

function addExifOrientation(jpeg: Uint8Array, orientation: number): Uint8Array {
  const exif = Uint8Array.from([
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00,
    0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, orientation, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  ]);
  const segmentLength = exif.byteLength + 2;
  const segment = Uint8Array.from([0xff, 0xe1, segmentLength >> 8, segmentLength & 0xff, ...exif]);
  const result = new Uint8Array(jpeg.byteLength + segment.byteLength);
  result.set(jpeg.slice(0, 2));
  result.set(segment, 2);
  result.set(jpeg.slice(2), 2 + segment.byteLength);
  return result;
}

function expectCode(error: unknown, code: string): void {
  assert.equal((error as { code?: string }).code, code);
}

describe("content media FFmpeg pipeline", () => {
  it("decodes a real FFmpeg PNG fixture, strips it to bounded WebP, and reports metadata", async () => {
    const source = await ffmpegFixture("png", 320, 240);
    assert.equal(detectContentImageMime(source), "image/png");
    const result = await processContentImage(source, "image/png");
    assert.equal(result.mime, "image/webp");
    assert.equal(detectContentImageMime(result.bytes), "image/webp");
    assert.equal(result.width, 320);
    assert.equal(result.height, 240);
    assert.equal(result.bytesLength, result.bytes.byteLength);
    assert.equal(result.checksum.length, 64);
    assert.ok(result.bytes.byteLength <= MAX_OUTPUT_BYTES);
    assert.notDeepEqual(result.bytes, source);
  });

  it("falls back from oversized quality candidates to a smaller bounded image while preserving metadata", async () => {
    const source = await ffmpegFixture("mjpeg", 1800, 1200, true);
    const result = await processContentImage(source, "image/jpeg");
    assert.equal(result.mime, "image/webp");
    assert.ok(result.width < 1280, `expected resize fallback, got ${result.width}x${result.height}`);
    assert.ok(result.height < 853, `expected resize fallback, got ${result.width}x${result.height}`);
    assert.equal(result.bytesLength, result.bytes.byteLength);
    assert.ok(result.bytesLength <= MAX_OUTPUT_BYTES);
    assert.match(result.checksum, /^[a-f0-9]{64}$/);
    assert.equal(detectContentImageMime(result.bytes), "image/webp");
  });

  it("accepts JPEG and WebP signatures produced by FFmpeg", async () => {
    const jpeg = await ffmpegFixture("mjpeg", 96, 64);
    assert.equal(detectContentImageMime(jpeg), "image/jpeg");
    assert.deepEqual(readDeclaredImageDimensions(jpeg, "image/jpeg"), { width: 96, height: 64 });
    const compressedJpeg = await compressContentImage(jpeg, "image/jpeg");
    assert.equal(detectContentImageMime(compressedJpeg), "image/webp");

    const webp = await ffmpegFixture("webp", 80, 50);
    assert.equal(detectContentImageMime(webp), "image/webp");
    const compressedWebp = await compressContentImage(webp, "image/webp");
    assert.equal(detectContentImageMime(compressedWebp), "image/webp");
  });

  it("accepts exact JPEG dimension swaps caused by EXIF autorotation and strips the orientation metadata", async () => {
    const orientedJpeg = addExifOrientation(await ffmpegFixture("mjpeg", 320, 240), 6);
    const result = await processContentImage(orientedJpeg, "image/jpeg");
    assert.equal(result.width, 240);
    assert.equal(result.height, 320);
    assert.equal(detectContentImageMime(result.bytes), "image/webp");
    assert.ok(result.bytes.byteLength <= MAX_OUTPUT_BYTES);
  });

  it("rejects MIME/signature mismatches and malformed images before persistence", async () => {
    const png = await ffmpegFixture("png", 32, 32);
    await assert.rejects(() => processContentImage(png, "image/jpeg"), (error: unknown) => { expectCode(error, "IMAGE_SIGNATURE_MISMATCH"); return true; });
    await assert.rejects(() => processContentImage(new Uint8Array([1, 2, 3]), "image/png"), (error: unknown) => { expectCode(error, "UNSUPPORTED_IMAGE_TYPE"); return true; });
  });

  it("rejects oversized input and declared pixel bombs without invoking a database write", async () => {
    await assert.rejects(() => processContentImage(new Uint8Array(MAX_INPUT_BYTES + 1), "image/png"), (error: unknown) => { expectCode(error, "IMAGE_TOO_LARGE"); return true; });
    const bomb = new Uint8Array(33);
    bomb.set([137, 80, 78, 71, 13, 10, 26, 10]);
    bomb.set([73, 72, 68, 82], 12);
    bomb[16] = 0x7f; bomb[17] = 0xff; bomb[18] = 0xff; bomb[19] = 0xff;
    bomb[20] = 0x7f; bomb[21] = 0xff; bomb[22] = 0xff; bomb[23] = 0xff;
    await assert.rejects(() => processContentImage(bomb, "image/png"), (error: unknown) => { expectCode(error, "IMAGE_PIXEL_BOMB"); return true; });
  });

  it("keeps aspect ratio when optional output dimensions require a resize", async () => {
    const source = await ffmpegFixture("png", 640, 320);
    const result = await processContentImage(source, "image/png", { maxWidth: 160, maxHeight: 160 });
    assert.equal(result.width, 160);
    assert.equal(result.height, 80);
    assert.ok(result.bytes.byteLength <= MAX_OUTPUT_BYTES);
  });
});
