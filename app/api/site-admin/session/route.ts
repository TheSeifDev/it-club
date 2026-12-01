import { cookies } from "next/headers.js";
import { NextResponse } from "next/server.js";
import { isIP } from "node:net";
import { checkContentLoginRateLimit } from "../../../../lib/auth/content-login-rate-limit.ts";
import { createSessionToken, hashSessionToken, hasContentDatabase, query, verifyContentPassword } from "../../../../lib/db/content.ts";
import { CONTENT_NO_STORE_HEADERS, getContentCookieOptions, isSameOriginMutation } from "../../../../lib/auth/content-access.ts";
import { jsonError, parseJsonBody } from "../_shared.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) return jsonError(403, "Cross-origin mutation rejected.", "CSRF_REJECTED");
  if (!hasContentDatabase()) return jsonError(503, "Content service is unavailable.", "CMS_UNAVAILABLE");
  const parsed = await parseJsonBody(request, 8_000);
  if (!parsed.ok) return parsed.response;
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return jsonError(400, "A JSON object is required.", "INVALID_INPUT");
  const body = parsed.value as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 128) return jsonError(400, "Invalid email or password.", "INVALID_CREDENTIALS");
  // Only trust forwarding headers when the deployment operator explicitly confirms
  // that its ingress strips/rewrites caller-provided X-Forwarded-For values.
  const forwardedIp = process.env.CONTENT_TRUST_PROXY === "true" ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : undefined;
  const ip = forwardedIp && isIP(forwardedIp) ? forwardedIp : "unknown";
  try {
    const limit = await checkContentLoginRateLimit(ip, email);
    if (!limit.allowed) return NextResponse.json({ ok: false, error: "Too many login attempts. Try again later.", code: "RATE_LIMITED" }, { status: 429, headers: { ...CONTENT_NO_STORE_HEADERS, "Retry-After": String(limit.retryAfterSeconds) } });
    const result = await query<{ id: string; email: string; role: "owner" | "editor" | "publisher"; password_hash: string; password_change_required: boolean; temporary_password_expires_at: string | null }>(`select id,email,role,password_hash,password_change_required,temporary_password_expires_at from content_users where lower(email)=lower($1) and enabled=true limit 1`, [email]);
    const user = result.rows[0];
    if (!user || !(await verifyContentPassword(password, user.password_hash))) return jsonError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
    if (user.password_change_required && user.temporary_password_expires_at && Date.parse(user.temporary_password_expires_at) <= Date.now()) return jsonError(403, "Temporary password expired.", "TEMPORARY_PASSWORD_EXPIRED");
    const token = createSessionToken();
    const session = await query(`insert into content_sessions (token_hash,user_id,expires_at) select $1,id,now()+interval '12 hours' from content_users where id=$2 and enabled=true and password_hash=$3 returning token_hash`, [hashSessionToken(token), user.id, user.password_hash]);
    if (!session.rowCount) return jsonError(401, "Account credentials changed. Sign in again.", "INVALID_CREDENTIALS");
    const response = NextResponse.json({ ok: true, passwordChangeRequired: user.password_change_required, next: user.password_change_required ? "/admin/password" : "/admin" }, { headers: CONTENT_NO_STORE_HEADERS });
    response.cookies.set("content_session", token, getContentCookieOptions());
    return response;
  } catch { return jsonError(503, "Content service is temporarily unavailable.", "CMS_UNAVAILABLE"); }
}

export async function DELETE(request: Request) {
  if (!isSameOriginMutation(request)) return jsonError(403, "Cross-origin mutation rejected.", "CSRF_REJECTED");
  const token = (await cookies()).get("content_session")?.value;
  try {
    if (token && hasContentDatabase()) await query(`delete from content_sessions where token_hash=$1`, [hashSessionToken(token)]);
    const response = NextResponse.json({ ok: true }, { headers: CONTENT_NO_STORE_HEADERS });
    response.cookies.set("content_session", "", { ...getContentCookieOptions(), maxAge: 0 });
    return response;
  } catch { return jsonError(503, "Sign-out could not be completed. Please retry.", "CMS_UNAVAILABLE"); }
}
