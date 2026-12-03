import { NextResponse } from "next/server.js";
import { contentActorResponse, CONTENT_NO_STORE_HEADERS, requireContentApi } from "../../../../lib/auth/content-access.ts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await requireContentApi(request, "read", { allowPendingPasswordChange: true });
  if (!auth.authorized) return auth.response;
  const actor = contentActorResponse(auth.actor);
  return NextResponse.json({ ok: true, user: { id: actor.id, email: actor.email }, role: actor.role, department: actor.department, allowedKinds: actor.allowedKinds, allowedAreas: actor.allowedAreas, canPublish: actor.canPublish, canManageTeam: actor.canManageTeam, passwordChangeRequired: actor.passwordChangeRequired }, { headers: CONTENT_NO_STORE_HEADERS });
}
