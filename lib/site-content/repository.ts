import { randomUUID } from "node:crypto";
import { query, withContentTransaction } from "../db/content.ts";
import { canAccessContent, type NewContentActor } from "../auth/content-access.ts";
import type { ContentData, ContentEntry, ContentKind, ContentStatus } from "./types.ts";
import type { SiteContentSeed } from "./seed.ts";
import { validatePublishReadiness } from "./validation.ts";

export interface ContentPatch { slug?: string; sort_order?: number; featured?: boolean; publish_at?: string | null; unpublish_at?: string | null; data?: ContentData }
export interface CreateContentInput { kind: ContentKind; slug: string; sort_order: number; featured: boolean; publish_at: string | null; unpublish_at: string | null; data: ContentData }
export type ContentAction = "save" | "publish" | "archive" | "unpublish" | "restore";
export type EventTypeFilter = "competition" | "general" | null;
export class ContentAccessDeniedError extends Error { constructor() { super("Content access denied."); this.name = "ContentAccessDeniedError"; } }

export function prepareSeedForImport(seed: readonly SiteContentSeed[]): SiteContentSeed[] { return seed.map((item) => item.status === "published" && validatePublishReadiness(item.kind, item.data).length ? { ...item, status: "draft" } : item); }
export class SiteContentDatabaseError extends Error { readonly code?: string; constructor(error: { message?: string; code?: string } | null = null) { super(error?.message ?? "Site content database operation failed."); this.name = "SiteContentDatabaseError"; this.code = error?.code; } }
export function isMissingSiteContentSchema(error: unknown): boolean { return Boolean(error && typeof error === "object" && /relation .* does not exist|site_content|content_users|database/i.test(`${(error as Error).message ?? ""}`)); }
export function isUniqueConstraintError(error: unknown): boolean { return Boolean(error && typeof error === "object" && ((error as { code?: string }).code === "23505")); }

function timestamp(value: unknown): string { return value instanceof Date ? value.toISOString() : String(value); }
function mapRow(row: Record<string, unknown>): ContentEntry {
  const revision = Number(row.revision); const publishedRevision = row.published_revision == null ? null : Number(row.published_revision);
  return { id: String(row.id), kind: row.kind as ContentKind, slug: String(row.slug), status: row.status as ContentStatus, sort_order: Number(row.sort_order), featured: Boolean(row.featured), publish_at: row.publish_at == null ? null : timestamp(row.publish_at), unpublish_at: row.unpublish_at == null ? null : timestamp(row.unpublish_at), revision, data: row.draft_data as ContentData, created_at: row.created_at == null ? null : timestamp(row.created_at), updated_at: row.updated_at == null ? null : timestamp(row.updated_at), published_at: row.published_at == null ? null : timestamp(row.published_at), published_revision: publishedRevision, has_unpublished_changes: publishedRevision != null && revision !== publishedRevision };
}
const SELECT = `e.id,e.kind,e.slug,e.status,e.sort_order,e.featured,e.publish_at,e.unpublish_at,e.revision,e.draft_data,e.created_at,e.updated_at,p.published_at,p.revision as published_revision`;
export function matchesEventType(data: ContentData, eventType: EventTypeFilter): boolean { if (!eventType) return true; const category = typeof data.category === "string" ? data.category.trim().toLowerCase() : ""; const competition = ["hackathon", "hackathons", "competition", "competitions"].includes(category); return eventType === "competition" ? competition : !competition; }

function scopeClause(actor: Pick<NewContentActor, "role" | "department">, alias = "e"): string {
  if (actor.role === "owner") return "";
  if (actor.department === "oc") return `${alias}.kind = 'event'`;
  if (actor.department === "hr") return `(${alias}.kind = 'track' or (${alias}.kind = 'page' and ${alias}.slug = 'store'))`;
  if (actor.department === "pr") return `${alias}.kind = 'sponsor'`;
  return "false";
}

export async function listContent(actor: Pick<NewContentActor, "role" | "department">, kind: ContentKind | undefined, limit: number, offset: number, eventType: EventTypeFilter = null, search = ""): Promise<{ entries: ContentEntry[]; total: number }> {
  const values: unknown[] = []; const where: string[] = [];
  const scope = scopeClause(actor); if (scope) where.push(scope);
  if (kind) { values.push(kind); where.push(`e.kind = $${values.length}`); }
  if (kind === "event" && eventType === "competition") { values.push(["hackathon", "hackathons", "competition", "competitions"]); where.push(`lower(btrim(e.draft_data->>'category')) = any($${values.length}::text[])`); }
  if (kind === "event" && eventType === "general") { values.push(["hackathon", "hackathons", "competition", "competitions"]); where.push(`coalesce(lower(btrim(e.draft_data->>'category')),'') <> all($${values.length}::text[])`); }
  if (search) { values.push(`%${search}%`); where.push(`(e.slug ilike $${values.length} or coalesce(e.draft_data->>'title','') ilike $${values.length})`); }
  const clause = where.length ? `where ${where.join(" and ")}` : "";
  const count = await query<{ count: string }>(`select count(*)::text as count from site_content_entries e ${clause}`, values);
  values.push(limit, offset);
  const rows = await query<Record<string, unknown>>(`select ${SELECT} from site_content_entries e left join site_content_publications p on p.entry_id=e.id ${clause} order by e.sort_order,e.slug limit $${values.length - 1} offset $${values.length}`, values);
  return { entries: rows.rows.map(mapRow), total: Number(count.rows[0]?.count ?? 0) };
}

export async function getContentEntry(id: string, actor: Pick<NewContentActor, "role" | "department">): Promise<ContentEntry | null> {
  const scope = scopeClause(actor); const clause = scope ? `and ${scope}` : "";
  const result = await query<Record<string, unknown>>(`select ${SELECT} from site_content_entries e left join site_content_publications p on p.entry_id=e.id where e.id=$1 ${clause}`, [id]);
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

export async function createContent(input: CreateContentInput, actorId: string, actor: Pick<NewContentActor, "role" | "department">): Promise<ContentEntry> {
  if (!canAccessContent(actor, input.kind, input.slug)) throw new ContentAccessDeniedError();
  const id = randomUUID();
  try {
    await withContentTransaction(async (client) => {
      await client.query(`insert into site_content_entries (id,kind,slug,status,sort_order,featured,publish_at,unpublish_at,revision,draft_data,created_by,updated_by) values ($1,$2,$3,'draft',$4,$5,$6,$7,1,$8,$9,$9)`, [id,input.kind,input.slug,input.sort_order,input.featured,input.publish_at,input.unpublish_at,input.data,actorId]);
      await client.query(`insert into site_content_audit (entry_id,actor_id,kind,action,to_revision,details) values ($1,$2,$3,'create',1,$4)`, [id,actorId,input.kind,JSON.stringify({ slug: input.slug })]);
    });
  } catch (error) { throw new SiteContentDatabaseError(error as { message?: string; code?: string }); }
  return (await getContentEntry(id, actor))!;
}

export async function patchContent(id: string, revision: number, action: ContentAction, patch: ContentPatch, actorId: string, actor: Pick<NewContentActor, "role" | "department">): Promise<{ entry: ContentEntry | null; conflict: boolean }> {
  try {
    const result = await withContentTransaction(async (client) => {
      const scope = scopeClause(actor); const scopeWhere = scope ? ` and ${scope}` : "";
      const current = await client.query<Record<string, unknown>>(`select * from site_content_entries e where e.id=$1${scopeWhere} for update`, [id]);
      if (!current.rows[0] || Number(current.rows[0].revision) !== revision) return { conflict: true, entry: null };
      const row = current.rows[0]; const nextRevision = revision + 1; const status = action === "publish" ? "published" : action === "archive" ? "archived" : action === "unpublish" || action === "restore" ? "draft" : row.status;
      const slug = patch.slug ?? row.slug;
      if (!canAccessContent(actor, row.kind as ContentKind, String(slug))) throw new ContentAccessDeniedError();
      const sortOrder = patch.sort_order ?? row.sort_order, featured = patch.featured ?? row.featured, publishAt = patch.publish_at === undefined ? row.publish_at : patch.publish_at, unpublishAt = patch.unpublish_at === undefined ? row.unpublish_at : patch.unpublish_at, data = patch.data ?? row.draft_data;
      await client.query(`update site_content_entries set slug=$2,sort_order=$3,featured=$4,publish_at=$5,unpublish_at=$6,draft_data=$7,status=$8,revision=$9,updated_by=$10,updated_at=now() where id=$1`, [id,slug,sortOrder,featured,publishAt,unpublishAt,data,status,nextRevision,actorId]);
      if (action === "publish") await client.query(`insert into site_content_publications (entry_id,kind,slug,sort_order,featured,publish_at,unpublish_at,revision,data) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (entry_id) do update set kind=excluded.kind,slug=excluded.slug,sort_order=excluded.sort_order,featured=excluded.featured,publish_at=excluded.publish_at,unpublish_at=excluded.unpublish_at,revision=excluded.revision,data=excluded.data,published_at=now()`, [id,row.kind,slug,sortOrder,featured,publishAt,unpublishAt,nextRevision,data]);
      if (action === "archive" || action === "unpublish") await client.query(`delete from site_content_publications where entry_id=$1`, [id]);
      await client.query(`insert into site_content_audit (entry_id,actor_id,kind,action,from_revision,to_revision,details) values ($1,$2,$3,$4,$5,$6,$7)`, [id,actorId,row.kind,action,revision,nextRevision,JSON.stringify({ slug })]);
      return { conflict: false, entry: null };
    });
    return result.conflict ? result : { conflict: false, entry: await getContentEntry(id, actor) };
  } catch (error) {
    if (error instanceof ContentAccessDeniedError) throw error;
    throw new SiteContentDatabaseError(error as { message?: string; code?: string });
  }
}

export async function importSiteSeed(seed: readonly SiteContentSeed[], actorId: string | null): Promise<{ inserted: number; skipped: number }> {
  const prepared = prepareSeedForImport(seed); let inserted = 0; let skipped = 0;
  await withContentTransaction(async (client) => { for (const item of prepared) { const result = await client.query(`insert into site_content_entries (id,kind,slug,status,sort_order,featured,publish_at,unpublish_at,revision,draft_data,seed_key,created_by,updated_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12) on conflict do nothing`, [item.id,item.kind,item.slug,item.status,item.sort_order,item.featured,item.publish_at,item.unpublish_at,item.revision,item.data,item.seed_key,actorId]); if (!result.rowCount) { skipped++; continue; } inserted++; if (item.status === "published") await client.query(`insert into site_content_publications (entry_id,kind,slug,sort_order,featured,publish_at,unpublish_at,revision,data) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict do nothing`, [item.id,item.kind,item.slug,item.sort_order,item.featured,item.publish_at,item.unpublish_at,item.revision,item.data]); await client.query(`insert into site_content_audit (entry_id,actor_id,kind,action,to_revision,details) values ($1,$2,$3,'seed_import',$4,$5)`, [item.id,actorId,item.kind,item.revision,JSON.stringify({ seed_key: item.seed_key })]); } });
  return { inserted, skipped };
}
