import { cookies } from "next/headers.js";
import { NextResponse } from "next/server.js";
import { hasContentDatabase, hashSessionToken, query } from "../db/content.ts";
import type { ContentKind } from "../site-content/types.ts";

export type ContentRole = "owner" | "editor" | "publisher";
export type ContentDepartment = "oc" | "hr" | "pr" | null;
export type ContentPermission = "read" | "draft" | "publish" | "team";
export type ContentResource = { kind: ContentKind; slug?: string };

export interface NewContentActor {
  user: { id: string; email: string };
  role: ContentRole;
  department: ContentDepartment;
  enabled: boolean;
  passwordChangeRequired: boolean;
  canPublish: boolean;
  canManageTeam: boolean;
  temporaryPasswordExpired: boolean;
}

export type ContentActor = NewContentActor;

export const CONTENT_LOGIN_PATH = "/admin/login";
export const CONTENT_NO_STORE_HEADERS = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
export const CONTENT_DEPARTMENTS = ["oc", "hr", "pr"] as const;
export const ALL_CONTENT_KINDS: readonly ContentKind[] = ["member", "board", "track", "event", "sponsor", "announcement", "page"];

export function getAllowedKinds(actor: Pick<NewContentActor, "role" | "department">): ContentKind[] {
  if (actor.role === "owner") return [...ALL_CONTENT_KINDS];
  if (actor.department === "oc") return ["event"];
  if (actor.department === "hr") return ["track", "page"];
  if (actor.department === "pr") return ["sponsor"];
  return [];
}

export function getAllowedAreas(actor: Pick<NewContentActor, "role" | "department">): string[] {
  if (actor.role === "owner") return ["all"];
  if (actor.department === "oc") return ["events", "hackathons"];
  if (actor.department === "hr") return ["tracks", "store"];
  if (actor.department === "pr") return ["partners", "sponsors"];
  return [];
}

/** Pure resource authorization. Owner accounts retain access to every content kind. */
export function canAccessContent(actor: Pick<NewContentActor, "role" | "department">, kind: ContentKind, slug?: string): boolean {
  if (actor.role === "owner") return true;
  if (actor.department === "oc") return kind === "event";
  if (actor.department === "hr") return kind === "track" || (kind === "page" && slug === "store");
  if (actor.department === "pr") return kind === "sponsor";
  return false;
}

export function getContentCookieOptions() {
  const preview = process.env.NEXT_PUBLIC_PREVIEW_MODE === "true";
  return { httpOnly: true, secure: preview || process.env.NODE_ENV === "production", sameSite: preview ? "none" as const : "lax" as const, path: "/", maxAge: 60 * 60 * 12 };
}

export function hasContentServiceConfiguration(): boolean { return hasContentDatabase(); }

export async function getContentActor(): Promise<ContentActor | null> {
  if (!hasContentDatabase()) return null;
  const token = (await cookies()).get("content_session")?.value;
  if (!token || !/^[A-Za-z0-9_-]{40,128}$/.test(token)) return null;
  const result = await query<{
    id: string; email: string; role: ContentRole; department: ContentDepartment; enabled: boolean; password_change_required: boolean; temporary_password_expires_at: string | null;
  }>(`select u.id, u.email, u.role, u.department, u.enabled, u.password_change_required, u.temporary_password_expires_at
      from content_users u join content_sessions s on s.user_id = u.id
      where s.token_hash = $1 and s.expires_at > now() and u.enabled = true limit 1`, [hashSessionToken(token)]);
  const row = result.rows[0];
  if (!row) return null;
  const expired = Boolean(row.password_change_required && row.temporary_password_expires_at && Date.parse(row.temporary_password_expires_at) <= Date.now());
  return { user: { id: row.id, email: row.email }, role: row.role, department: row.role === "owner" ? null : row.department ?? null, enabled: row.enabled, passwordChangeRequired: row.password_change_required, canPublish: row.role === "owner" || row.role === "publisher", canManageTeam: row.role === "owner", temporaryPasswordExpired: expired };
}

export function canContentActor(actor: NewContentActor, permission: ContentPermission, resource?: ContentResource): boolean {
  if (actor.role === "owner") return true;
  if (!actor.department) return false;
  if (resource && !canAccessContent(actor, resource.kind, resource.slug)) return false;
  if (permission === "read" || permission === "draft") return true;
  return permission === "publish" && actor.role === "publisher";
}

export function isSameOriginMutation(request: Request): boolean {
  const expectedOrigins = new Set([new URL(request.url).origin]);
  for (const publicBase of [process.env.CONTENT_APP_BASE_URL, process.env.APP_BASE_URL]) {
    if (publicBase) { try { expectedOrigins.add(new URL(publicBase).origin); } catch { return false; } }
  }
  const origin = request.headers.get("origin");
  if (origin && !expectedOrigins.has(origin)) return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) return false;
  const referer = request.headers.get("referer");
  if (!origin && !referer) return false;
  if (referer) { try { if (!expectedOrigins.has(new URL(referer).origin)) return false; } catch { return false; } }
  return true;
}

export function jsonContentError(status: number, error: string, code: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, code, ...extra }, { status, headers: CONTENT_NO_STORE_HEADERS });
}

export async function requireContentApi(request: Request, permission: ContentPermission = "read", options: { allowPendingPasswordChange?: boolean; mutation?: boolean; resource?: ContentResource } = {}) {
  if (options.mutation && !isSameOriginMutation(request)) return { authorized: false as const, response: jsonContentError(403, "Cross-origin mutation rejected.", "CSRF_REJECTED") };
  if (!hasContentDatabase()) return { authorized: false as const, response: jsonContentError(503, "Content service is unavailable.", "CMS_UNAVAILABLE") };
  let actor: ContentActor | null;
  try { actor = await getContentActor(); } catch { return { authorized: false as const, response: jsonContentError(503, "Content service is temporarily unavailable.", "CMS_UNAVAILABLE") }; }
  if (!actor) return { authorized: false as const, response: jsonContentError(401, "Content authentication required.", "UNAUTHORIZED") };
  if (!canContentActor(actor, permission, options.resource)) return { authorized: false as const, response: jsonContentError(403, "Content permission is required.", "FORBIDDEN") };
  if (!options.allowPendingPasswordChange && actor.passwordChangeRequired) return { authorized: false as const, response: jsonContentError(403, actor.temporaryPasswordExpired ? "Temporary password expired." : "Password change is required.", actor.temporaryPasswordExpired ? "TEMPORARY_PASSWORD_EXPIRED" : "PASSWORD_CHANGE_REQUIRED") };
  return { authorized: true as const, actor };
}

export function contentActorResponse(actor: ContentActor) {
  return { id: actor.user.id, email: actor.user.email, role: actor.role, department: actor.department, allowedKinds: getAllowedKinds(actor), allowedAreas: getAllowedAreas(actor), canPublish: actor.canPublish, canManageTeam: actor.canManageTeam, passwordChangeRequired: actor.passwordChangeRequired };
}
