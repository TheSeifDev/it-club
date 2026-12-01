import { query } from "../../../../lib/db/content.ts";
import { canAccessContent, getContentActor, type ContentActor } from "../../../../lib/auth/content-access.ts";
import { getContentMedia, type ContentImageKind } from "../../../../lib/storage/content-media.ts";
import { NextResponse } from "next/server.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PUBLIC_CACHE = "public, max-age=0, must-revalidate";
const PRIVATE_CACHE = "private, no-store, max-age=0";

async function isReferencedByPublishedSnapshot(id: string): Promise<boolean> {
  const url = `/api/content-media/${id}`;
  const result = await query<{ present: boolean }>(`select true as present from site_content_publications where data->>'image'=$1 and (publish_at is null or publish_at <= now()) and (unpublish_at is null or unpublish_at > now()) limit 1`, [url]);
  return result.rows.length > 0;
}
function canReadDraft(actor: ContentActor, kind: ContentImageKind, slug: string | null): boolean {
  return !actor.passwordChangeRequired && !actor.temporaryPasswordExpired && canAccessContent(actor, kind, slug ?? undefined);
}
function notFound() { return new NextResponse(null, { status: 404, headers: { "Cache-Control": PRIVATE_CACHE, Vary: "Cookie" } }); }

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!UUID.test(id)) return notFound();
  try {
    const media = await getContentMedia(id);
    if (!media) return notFound();
    let isPublic = false;
    try { isPublic = await isReferencedByPublishedSnapshot(id); } catch { isPublic = false; }
    if (!isPublic) {
      const actor = await getContentActor().catch(() => null);
      if (!actor || !canReadDraft(actor, media.contentKind, media.contentSlug)) return notFound();
    }
    const headers = new Headers({ "Content-Type": media.mime, "Content-Length": String(media.bytesLength), "X-Content-Type-Options": "nosniff", "Cache-Control": isPublic ? PUBLIC_CACHE : PRIVATE_CACHE });
    if (!isPublic) headers.set("Vary", "Cookie");
    return new NextResponse(Buffer.from(media.bytes), { status: 200, headers });
  } catch {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": PRIVATE_CACHE, Vary: "Cookie" } });
  }
}
