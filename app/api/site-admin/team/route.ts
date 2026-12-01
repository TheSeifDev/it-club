import { NextResponse } from "next/server.js";
import { generateStaffTemporaryPassword } from "../../../../lib/auth/staff-credentials.ts";
import { hashContentPassword, query } from "../../../../lib/db/content.ts";
import { CONTENT_DEPARTMENTS, CONTENT_NO_STORE_HEADERS, requireContentApi, type ContentDepartment } from "../../../../lib/auth/content-access.ts";
import { parseJsonBody, jsonError } from "../_shared.ts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function member(row: Record<string, unknown>) { return { user_id: String(row.id), email: String(row.email), role: row.role, department: row.department ?? null, enabled: Boolean(row.enabled), password_change_required: Boolean(row.password_change_required), created_at: String(row.created_at) }; }
function validDepartment(value: unknown): value is Exclude<ContentDepartment, null> { return typeof value === "string" && (CONTENT_DEPARTMENTS as readonly string[]).includes(value); }
export async function GET(request: Request) {
  const auth = await requireContentApi(request, "team"); if (!auth.authorized) return auth.response;
  const url = new URL(request.url); const limit = Number(url.searchParams.get("limit") ?? 100); const offset = Number(url.searchParams.get("offset") ?? 0);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0) return jsonError(400, "Invalid pagination values.", "INVALID_PAGINATION");
  try { const totalResult = await query<{ count: string }>(`select count(*)::text as count from content_users`); const result = await query<Record<string, unknown>>(`select id,email,role,department,enabled,password_change_required,created_at from content_users order by created_at asc limit $1 offset $2`, [limit, offset]); return NextResponse.json({ ok: true, members: result.rows.map(member), total: Number(totalResult.rows[0]?.count ?? 0) }, { headers: CONTENT_NO_STORE_HEADERS }); } catch { return jsonError(503, "Content service is temporarily unavailable.", "CMS_UNAVAILABLE"); }
}
export async function POST(request: Request) {
  const auth = await requireContentApi(request, "team", { mutation: true }); if (!auth.authorized) return auth.response;
  const parsed = await parseJsonBody(request, 16_000); if (!parsed.ok) return parsed.response;
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return jsonError(400, "A JSON object is required.", "INVALID_INPUT");
  const body = parsed.value as Record<string, unknown>; const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""; const role = body.role;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role !== "editor" && role !== "publisher")) return jsonError(400, "A valid email and editor or publisher role are required.", "INVALID_INPUT");
  if (!validDepartment(body.department)) return jsonError(400, "A valid oc, hr, or pr department is required.", "INVALID_DEPARTMENT");
  const temporaryPassword = generateStaffTemporaryPassword(); const passwordHash = await hashContentPassword(temporaryPassword);
  try {
    const result = await query<Record<string, unknown>>(`insert into content_users (email,password_hash,role,department,enabled,password_change_required,temporary_password_issued_at,temporary_password_expires_at,created_by) values ($1,$2,$3,$4,true,true,now(),now()+interval '24 hours',$5) returning id,email,role,department,enabled,password_change_required,created_at`, [email,passwordHash,role,body.department,auth.actor.user.id]);
    return NextResponse.json({ ok: true, member: member(result.rows[0]), temporaryPassword }, { status: 201, headers: CONTENT_NO_STORE_HEADERS });
  } catch (error) { return jsonError((error as { code?: string }).code === "23505" ? 409 : 503, (error as { code?: string }).code === "23505" ? "An account with this email already exists." : "Content service is temporarily unavailable.", (error as { code?: string }).code === "23505" ? "ACCOUNT_ALREADY_EXISTS" : "CMS_UNAVAILABLE"); }
}
