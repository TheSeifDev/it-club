import { NextResponse } from "next/server.js";
import { requireContentApi, type ContentPermission, type ContentResource, CONTENT_NO_STORE_HEADERS } from "../../../lib/auth/content-access.ts";
import { SiteContentDatabaseError, isMissingSiteContentSchema } from "../../../lib/site-content/repository.ts";

export const NO_STORE_HEADERS = CONTENT_NO_STORE_HEADERS;
export function hasServiceConfiguration(): boolean { return Boolean(process.env.CONTENT_DATABASE_URL?.trim()); }
export async function requireContentStaff(request: Request, permission: ContentPermission = "read", options: { allowPendingPasswordChange?: boolean; mutation?: boolean; resource?: ContentResource } = {}) { return requireContentApi(request, permission, options); }
export async function requireOwner(request: Request) {
  const result = await requireContentApi(request, "team", { mutation: true });
  if (!result.authorized) return result;
  if (result.actor.role !== "owner") return { authorized: false as const, response: jsonError(403, "Owner access is required.", "FORBIDDEN") };
  return { authorized: true as const, actorId: result.actor.user.id, actor: result.actor };
}
export async function parseJsonBody(request: Request, maxBytes = 128_000): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) return { ok: false, response: jsonError(413, "Request body is too large.", "BODY_TOO_LARGE") };
  if (!request.body) return { ok: false, response: jsonError(400, "Invalid JSON request body.", "MALFORMED_JSON") };
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      total += chunk.value.byteLength;
      if (total > maxBytes) { await reader.cancel().catch(() => undefined); return { ok: false, response: jsonError(413, "Request body is too large.", "BODY_TOO_LARGE") }; }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } catch { return { ok: false, response: jsonError(400, "Invalid request body.", "INVALID_BODY") }; }
  finally { reader.releaseLock(); }
  try { return { ok: true, value: JSON.parse(text) as unknown }; } catch { return { ok: false, response: jsonError(400, "Invalid JSON request body.", "MALFORMED_JSON") }; }
}
export function jsonError(status: number, error: string, code: string, extra: Record<string, unknown> = {}) { return NextResponse.json({ ok: false, error, code, ...extra }, { status, headers: NO_STORE_HEADERS }); }
export function unavailableResponse(error?: unknown) { return jsonError(503, error instanceof SiteContentDatabaseError && isMissingSiteContentSchema(error) ? "Content service is not configured." : "Content service is temporarily unavailable.", error instanceof SiteContentDatabaseError && isMissingSiteContentSchema(error) ? "CMS_NOT_CONFIGURED" : "CMS_UNAVAILABLE"); }
