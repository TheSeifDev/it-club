import { NextResponse } from "next/server.js";
import { canAccessContent } from "../../../../lib/auth/content-access.ts";
import { CONTENT_IMAGE_KINDS, ContentImageError, createContentMedia, detectContentImageMime, processContentImage, MAX_INPUT_BYTES, type ContentImageKind } from "../../../../lib/storage/content-media.ts";
import { isValidSlug } from "../../../../lib/site-content/validation.ts";
import { jsonError, NO_STORE_HEADERS, requireContentStaff, unavailableResponse } from "../_shared.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function validKind(value: string | null): value is ContentImageKind {
  return Boolean(value && (CONTENT_IMAGE_KINDS as readonly string[]).includes(value));
}
function imageErrorResponse(error: unknown) {
  if (!(error instanceof ContentImageError)) return unavailableResponse(error);
  const status = ["IMAGE_TOO_LARGE", "IMAGE_PIXEL_BOMB", "IMAGE_BUDGET_EXCEEDED"].includes(error.code) ? 413 : 400;
  return jsonError(status, error.message, error.code);
}

export async function POST(request: Request) {
  const auth = await requireContentStaff(request, "draft", { mutation: true });
  if (!auth.authorized) return auth.response;
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_INPUT_BYTES + 65_536) return jsonError(413, "Image upload must be no larger than 4 MiB.", "IMAGE_TOO_LARGE");

  let form: FormData;
  try { form = await request.formData(); } catch { return jsonError(400, "A multipart image upload is required.", "INVALID_UPLOAD"); }
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError(400, "A file field is required.", "INVALID_UPLOAD");
  if (file.size <= 0 || file.size > MAX_INPUT_BYTES) return jsonError(413, "Image must be no larger than 4 MiB.", "IMAGE_TOO_LARGE");

  const rawKind = form.get("kind");
  const rawSlug = form.get("slug");
  const kind = typeof rawKind === "string" ? rawKind : null;
  const slug = rawSlug === null || rawSlug === "" ? null : typeof rawSlug === "string" ? rawSlug : null;
  if (!validKind(kind)) return jsonError(400, "A valid content kind is required.", "INVALID_CONTENT_SCOPE");
  if (slug !== null && !isValidSlug(slug)) return jsonError(400, "slug must be a lowercase URL-safe identifier.", "INVALID_CONTENT_SCOPE");
  if (!canAccessContent(auth.actor, kind, slug ?? undefined)) return jsonError(403, "You do not have permission to upload media for this content scope.", "FORBIDDEN");

  let bytes: Uint8Array;
  try { bytes = new Uint8Array(await file.arrayBuffer()); } catch { return jsonError(400, "The image could not be read.", "INVALID_UPLOAD"); }
  const detectedMime = detectContentImageMime(bytes);
  if (!detectedMime) return jsonError(400, "Only JPEG, PNG, and WebP images are accepted.", "UNSUPPORTED_IMAGE_TYPE");
  try {
    const image = await processContentImage(bytes, detectedMime);
    const media = await createContentMedia({ ownerId: auth.actor.user.id, contentKind: kind, contentSlug: slug, image });
    return NextResponse.json({ ok: true, url: `/api/content-media/${media.id}`, bytes: image.bytesLength, width: image.width, height: image.height, mime: image.mime }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    return imageErrorResponse(error);
  }
}
