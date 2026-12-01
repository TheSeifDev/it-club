import { getCommittedPublicSeed, isVisibleAt } from "./seed.ts";
import { CONTENT_KINDS, PUBLIC_CONTENT_KEYS, type ContentEntry, type ContentKind, type PublicSiteContent } from "./types.ts";
import { hasContentDatabase, query } from "../db/content.ts";

const PUBLIC_LIMIT = 500;
function timestamp(value: unknown): string { return value instanceof Date ? value.toISOString() : String(value); }
export class SiteContentUnavailableError extends Error { constructor() { super("Published site content is temporarily unavailable."); this.name = "SiteContentUnavailableError"; } }

export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  if (!hasContentDatabase()) return getCommittedPublicSeed();
  try {
    const result: PublicSiteContent = { members: [], boards: [], tracks: [], events: [], sponsors: [], announcements: [], pages: [] };
    const rows = await query<Record<string, unknown>>(`select entry_id,kind,slug,sort_order,featured,publish_at,unpublish_at,revision,data,published_at from site_content_publications where (publish_at is null or publish_at <= now()) and (unpublish_at is null or unpublish_at > now()) order by sort_order,slug limit $1`, [PUBLIC_LIMIT]);
    for (const row of rows.rows) {
      const kind = row.kind as ContentKind;
      if (!CONTENT_KINDS.includes(kind)) continue;
      const entry: ContentEntry = { id: String(row.entry_id), kind, slug: String(row.slug), status: "published", sort_order: Number(row.sort_order), featured: Boolean(row.featured), publish_at: row.publish_at == null ? null : timestamp(row.publish_at), unpublish_at: row.unpublish_at == null ? null : timestamp(row.unpublish_at), revision: Number(row.revision), data: row.data as ContentEntry["data"], published_at: row.published_at == null ? null : timestamp(row.published_at) };
      if (isVisibleAt(entry, Date.now())) result[PUBLIC_CONTENT_KEYS[kind]].push(entry);
    }
    return result;
  } catch { throw new SiteContentUnavailableError(); }
}
