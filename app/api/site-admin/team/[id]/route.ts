import { NextResponse } from "next/server.js";
import { generateStaffTemporaryPassword } from "../../../../../lib/auth/staff-credentials.ts";
import { hashContentPassword, withContentTransaction } from "../../../../../lib/db/content.ts";
import { CONTENT_DEPARTMENTS, CONTENT_NO_STORE_HEADERS, requireContentApi, type ContentDepartment } from "../../../../../lib/auth/content-access.ts";
import { jsonError, parseJsonBody } from "../../_shared.ts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function member(row: Record<string, unknown>) { return { user_id: String(row.id), email: String(row.email), role: row.role, department: row.department ?? null, enabled: Boolean(row.enabled), password_change_required: Boolean(row.password_change_required), created_at: String(row.created_at) }; }
function validDepartment(value: unknown): value is Exclude<ContentDepartment, null> { return typeof value === "string" && (CONTENT_DEPARTMENTS as readonly string[]).includes(value); }
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireContentApi(request, "team", { mutation: true });
  if (!auth.authorized) return auth.response;
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError(400, "Invalid member id.", "INVALID_ID");
  if (id === auth.actor.user.id) return jsonError(400, "You cannot modify your own content account.", "SELF_MODIFICATION_FORBIDDEN");
  const parsed = await parseJsonBody(request, 8_000);
  if (!parsed.ok) return parsed.response;
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return jsonError(400, "A JSON object is required.", "INVALID_INPUT");
  const body = parsed.value as Record<string, unknown>;
  if (Object.keys(body).some((key) => !["enabled", "role", "department", "resetPassword"].includes(key)) || ("resetPassword" in body && body.resetPassword !== true)) return jsonError(400, "Only enabled, role, department, or resetPassword=true may be changed.", "INVALID_INPUT");
  const fields: string[] = [];
  const values: unknown[] = [];
  let accessChanged = false;
  if ("enabled" in body) { if (typeof body.enabled !== "boolean") return jsonError(400, "enabled must be boolean.", "INVALID_INPUT"); values.push(body.enabled); fields.push(`enabled=$${values.length}`); accessChanged = true; }
  if ("role" in body) { if (body.role !== "editor" && body.role !== "publisher") return jsonError(400, "role must be editor or publisher.", "INVALID_ROLE"); values.push(body.role); fields.push(`role=$${values.length}`); accessChanged = true; }
  if ("department" in body) { if (body.department !== null && !validDepartment(body.department)) return jsonError(400, "department must be oc, hr, pr, or null.", "INVALID_DEPARTMENT"); values.push(body.department); fields.push(`department=$${values.length}`); accessChanged = true; }
  try {
    const temporaryPassword = body.resetPassword === true ? generateStaffTemporaryPassword() : undefined;
    if (temporaryPassword) { values.push(await hashContentPassword(temporaryPassword)); fields.push(`password_hash=$${values.length}`, "password_change_required=true", "temporary_password_issued_at=now()", "temporary_password_expires_at=now()+interval '24 hours'", "password_changed_at=null"); accessChanged = true; }
    if (!fields.length) return jsonError(400, "Provide at least one account change.", "INVALID_INPUT");
    values.push(id);
    const row = await withContentTransaction(async (client) => {
      const result = await client.query<Record<string, unknown>>(`update content_users set ${fields.join(",")},updated_at=now() where id=$${values.length} and role<>'owner' returning id,email,role,department,enabled,password_change_required,created_at`, values);
      if (result.rows[0] && accessChanged) await client.query(`delete from content_sessions where user_id=$1`, [id]);
      return result.rows[0];
    });
    if (!row) return jsonError(404, "Content member was not found.", "NOT_FOUND");
    return NextResponse.json({ ok: true, member: member(row), ...(temporaryPassword ? { temporaryPassword } : {}) }, { headers: CONTENT_NO_STORE_HEADERS });
  } catch { return jsonError(503, "Content service is temporarily unavailable.", "CMS_UNAVAILABLE"); }
}
