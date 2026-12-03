import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import ffmpegStaticPath from "ffmpeg-static";
import {
  closeContentPoolForTests,
  createSessionToken,
  hashContentPassword,
  hashSessionToken,
  query,
} from "../lib/db/content.ts";
import { MAX_INPUT_BYTES } from "../lib/storage/content-media.ts";

const BASE = process.env.CONTENT_TEST_ORIGIN || "http://localhost:3000";
const ORIGIN = "http://localhost:3000";
const PREFIX = `dept-http-${randomUUID().slice(0, 8)}`;
const ALL_KINDS = ["member", "board", "track", "event", "sponsor", "announcement", "page"] as const;

type JsonObject = Record<string, unknown>;
type ContentEntry = JsonObject & { id: string; kind: string; slug: string; revision: number };
type ApiResult = { status: number; data: unknown; headers: Headers };

const fixtureUserIds: string[] = [];
const fixtureEntryIds: string[] = [];
const fixtureMediaIds: string[] = [];
const fixtureSessionHashes: string[] = [];
let ownerId: string | undefined;
let ownerCookie = "";
let tempDir: string | undefined;
let fixturePath: string | undefined;
let passCount = 0;

function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function asRecord(value: unknown): JsonObject | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : null;
}

function dataField(result: ApiResult, key: string): unknown {
  return asRecord(result.data)?.[key];
}

function readContentEntry(value: unknown, label: string): ContentEntry {
  const entry = asRecord(value);
  ensure(entry, `${label}: response entry missing`);
  ensure(typeof entry.id === "string", `${label}: response entry id missing`);
  ensure(typeof entry.kind === "string", `${label}: response entry kind missing`);
  ensure(typeof entry.slug === "string", `${label}: response entry slug missing`);
  ensure(typeof entry.revision === "number", `${label}: response entry revision missing`);
  return entry as ContentEntry;
}

function contentEntries(result: ApiResult, label: string): ContentEntry[] {
  const entries = dataField(result, "entries");
  ensure(Array.isArray(entries), `${label}: response entries missing`);
  return entries.map((entry, index) => readContentEntry(entry, `${label} entry ${index + 1}`));
}

function pass(label: string): void {
  passCount += 1;
  console.log(`PASS ${label}`);
}

function expectStatus(result: ApiResult, status: number, label: string): void {
  if (result.status !== status) {
    const data = asRecord(result.data);
    const code = typeof data?.code === "string" ? ` code=${data.code}` : "";
    throw new Error(`${label}: expected HTTP ${status}, got HTTP ${result.status}${code}`);
  }
  pass(label);
}

function expectData(condition: unknown, label: string): void {
  ensure(condition, label);
  pass(label);
}

async function api(path: string, method = "GET", body?: unknown, cookie = ""): Promise<ApiResult> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers: Record<string, string> = {};
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
  if (method !== "GET" && method !== "HEAD") headers.Origin = ORIGIN;
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body as FormData : JSON.stringify(body),
    redirect: "manual",
  });
  let data: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try { data = await response.json(); } catch { data = null; }
  }
  return { status: response.status, data, headers: response.headers };
}

async function insertSession(userId: string): Promise<string> {
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  await query(
    "insert into content_sessions(token_hash,user_id,expires_at) values($1,$2,now()+interval '12 hours')",
    [tokenHash, userId],
  );
  fixtureSessionHashes.push(tokenHash);
  return `content_session=${token}`;
}

async function insertFixtureUser(label: string, role: "editor" | "publisher", department: "oc" | "hr" | "pr" | null): Promise<{ id: string; cookie: string }> {
  const email = `${PREFIX}-${label}@example.invalid`;
  const passwordHash = await hashContentPassword(`${PREFIX}-${label}-${randomUUID()}!`);
  const result = await query<{ id: string }>(
    `insert into content_users(email,password_hash,role,department,enabled,password_change_required,created_by)
     values($1,$2,$3,$4,true,false,$5) returning id`,
    [email, passwordHash, role, department, ownerId],
  );
  const id = result.rows[0]?.id;
  ensure(id, `fixture user ${label} insert returned no id`);
  fixtureUserIds.push(id);
  return { id, cookie: await insertSession(id) };
}

async function ffmpegPngFixture(): Promise<Uint8Array> {
  return await new Promise((resolve, reject) => {
    const child = spawn(ffmpegStaticPath ?? "/usr/bin/ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "2",
      "-f", "lavfi", "-i", "color=c=red:s=640x480",
      "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1",
    ], { shell: false, stdio: ["ignore", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    const errors: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.once("error", reject);
    child.once("close", (code) => {
      if (code !== 0) reject(new Error(`FFmpeg fixture failed: ${Buffer.concat(errors).toString("utf8").slice(0, 240)}`));
      else resolve(new Uint8Array(Buffer.concat(chunks)));
    });
  });
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function padPngToExactLimit(source: Uint8Array, target: number): Uint8Array {
  ensure(source.length < target - 24, "FFmpeg PNG fixture is unexpectedly large");
  const dataLength = target - source.length - 24;
  const type = new TextEncoder().encode("tEXt");
  const data = new Uint8Array(dataLength);
  data[0] = 0x66; // keyword: "f"
  data[1] = 0x00;
  data.fill(0x41, 2);
  const chunkBody = new Uint8Array(type.length + data.length);
  chunkBody.set(type, 0);
  chunkBody.set(data, type.length);
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set(type, 4);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunkBody));
  const result = new Uint8Array(target);
  const iendOffset = source.length - 12;
  result.set(source.slice(0, iendOffset), 0);
  result.set(chunk, iendOffset);
  result.set(source.slice(iendOffset), iendOffset + chunk.length);
  ensure(result.length === target, "PNG fixture did not reach the 4 MiB boundary");
  return result;
}

async function upload(bytes: Uint8Array, kind: string, slug: string, cookie: string): Promise<ApiResult> {
  const form = new FormData();
  form.set("kind", kind);
  form.set("slug", slug);
  const blobBytes = new Uint8Array(bytes.byteLength);
  blobBytes.set(bytes);
  form.set("file", new Blob([blobBytes.buffer], { type: "image/png" }), "department-fixture.png");
  return api("/api/site-admin/upload", "POST", form, cookie);
}

async function mediaGet(id: string, cookie = ""): Promise<{ status: number; bytes: Uint8Array; headers: Headers }> {
  const headers: Record<string, string> = cookie ? { Cookie: cookie } : {};
  const response = await fetch(`${BASE}/api/content-media/${id}`, { headers, redirect: "manual" });
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { status: response.status, bytes, headers: response.headers };
}

async function requiredColumnCheck(): Promise<void> {
  const expected: Record<string, string[]> = {
    content_users: ["id", "email", "password_hash", "role", "department", "enabled", "password_change_required"],
    content_sessions: ["token_hash", "user_id", "expires_at"],
    site_content_entries: ["id", "kind", "slug", "status", "revision", "draft_data"],
    site_content_publications: ["entry_id", "kind", "slug", "revision", "data"],
    site_content_audit: ["entry_id", "actor_id", "action"],
    content_media: ["id", "owner_id", "content_kind", "content_slug", "mime", "byte_size", "bytes"],
  };
  for (const [table, columns] of Object.entries(expected)) {
    const result = await query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_schema='public' and table_name=$1 and column_name = any($2::text[]) order by ordinal_position limit 100`,
      [table, columns],
    );
    const present = new Set(result.rows.map((row) => row.column_name));
    for (const column of columns) ensure(present.has(column), `required ${table}.${column} is missing`);
  }
}

async function createContent(cookie: string, input: JsonObject, label: string): Promise<ContentEntry> {
  const result = await api("/api/site-admin/content", "POST", input, cookie);
  expectStatus(result, 201, label);
  const entry = readContentEntry(dataField(result, "entry"), label);
  fixtureEntryIds.push(entry.id);
  return entry;
}

async function cleanup(): Promise<void> {
  const cleanupErrors: string[] = [];
  const attempt = async (label: string, work: () => Promise<unknown>) => {
    try { await work(); } catch { cleanupErrors.push(label); }
  };
  for (const hash of fixtureSessionHashes) await attempt("session", () => query("delete from content_sessions where token_hash=$1", [hash]));
  for (const id of fixtureMediaIds) await attempt("media", () => query("delete from content_media where id=$1", [id]));
  for (const id of fixtureEntryIds) {
    await attempt("audit", () => query("delete from site_content_audit where entry_id=$1", [id]));
    await attempt("entry", () => query("delete from site_content_entries where id=$1", [id]));
  }
  if (fixtureUserIds.length) {
    await attempt("user sessions", () => query("delete from content_sessions where user_id=any($1::uuid[])", [fixtureUserIds]));
    await attempt("user audit", () => query("delete from site_content_audit where actor_id=any($1::uuid[])", [fixtureUserIds]));
    await attempt("users", () => query("delete from content_users where id=any($1::uuid[])", [fixtureUserIds]));
  }
  if (fixturePath) await attempt("fixture file", () => unlink(fixturePath!).catch(() => undefined));
  if (tempDir) await attempt("fixture directory", () => rm(tempDir!, { recursive: true, force: true }));
  if (cleanupErrors.length) throw new Error(`cleanup failed for ${cleanupErrors.join(",")}`);
}

async function verifyClean(): Promise<void> {
  if (fixtureEntryIds.length) {
    const entries = await query<{ count: string }>("select count(*)::text as count from site_content_entries where id=any($1::uuid[]) limit 1", [fixtureEntryIds]);
    ensure(Number(entries.rows[0]?.count ?? 0) === 0, "fixture entries remain after cleanup");
  }
  if (fixtureMediaIds.length) {
    const media = await query<{ count: string }>("select count(*)::text as count from content_media where id=any($1::uuid[]) limit 1", [fixtureMediaIds]);
    ensure(Number(media.rows[0]?.count ?? 0) === 0, "fixture media remain after cleanup");
  }
  if (fixtureUserIds.length) {
    const users = await query<{ count: string }>("select count(*)::text as count from content_users where id=any($1::uuid[]) limit 1", [fixtureUserIds]);
    ensure(Number(users.rows[0]?.count ?? 0) === 0, "fixture users remain after cleanup");
  }
  if (fixtureSessionHashes.length) {
    const sessions = await query<{ count: string }>("select count(*)::text as count from content_sessions where token_hash=any($1::text[]) limit 1", [fixtureSessionHashes]);
    ensure(Number(sessions.rows[0]?.count ?? 0) === 0, "fixture sessions remain after cleanup");
  }
}

async function run(): Promise<void> {
  const databaseUrl = process.env.CONTENT_DATABASE_URL || "";
  ensure(databaseUrl.includes("ep-wispy-night-bgq24l7t"), "ABORTED: CONTENT_DATABASE_URL is not the isolated preview branch ep-wispy-night-bgq24l7t");
  ensure(BASE === ORIGIN, `ABORTED: test origin must be ${ORIGIN}`);
  await requiredColumnCheck();
  pass("isolated preview database marker and required table signatures");

  const ownerResult = await query<{ id: string }>("select id from content_users where role='owner' and enabled=true order by created_at asc limit 1");
  ownerId = ownerResult.rows[0]?.id;
  ensure(ownerId, "ABORTED: no enabled owner exists for private OwnerQA session");
  ownerCookie = await insertSession(ownerId);

  const ocEditor = await insertFixtureUser("oceditor", "editor", "oc");
  const ocPublisher = await insertFixtureUser("ocpublisher", "publisher", "oc");
  const hrPublisher = await insertFixtureUser("hrpublisher", "publisher", "hr");
  const prPublisher = await insertFixtureUser("prpublisher", "publisher", "pr");
  const unassignedEditor = await insertFixtureUser("unassignededitor", "editor", null);
  pass("isolated fixture users and private hashed sessions");

  expectStatus(await api("/api/site-admin/seed", "POST", {}, ocEditor.cookie), 403, "non-owner seed denied");
  expectStatus(await api("/api/site-admin/team", "GET", undefined, ocEditor.cookie), 403, "non-owner team read denied");
  const nonOwnerTeam = await api("/api/site-admin/team", "POST", { email: `${PREFIX}-unexpected@example.invalid`, role: "publisher", department: "oc" }, ocPublisher.cookie);
  const unexpectedMemberId = asRecord(asRecord(nonOwnerTeam.data)?.member)?.user_id;
  if (nonOwnerTeam.status === 201 && typeof unexpectedMemberId === "string") fixtureUserIds.push(unexpectedMemberId);
  expectStatus(nonOwnerTeam, 403, "non-owner team create denied");

  const missingDepartment = await api("/api/site-admin/team", "POST", { email: `${PREFIX}-missing-department@example.invalid`, role: "editor" }, ownerCookie);
  expectStatus(missingDepartment, 400, "owner team create without department rejected");
  expectData(!Object.prototype.hasOwnProperty.call(asRecord(missingDepartment.data) || {}, "temporaryPassword"), "missing-department response has no credentials");

  const member = await createContent(ownerCookie, {
    kind: "member", slug: `${PREFIX}-member`, sort_order: 10, featured: false, data: { title: "Department HTTP member", role: "Editor", committee: "QA", responsibilities: ["Temporary isolated fixture"] },
  }, "owner creates member fixture");
  const board = await createContent(ownerCookie, {
    kind: "board", slug: `${PREFIX}-board`, sort_order: 11, featured: false, data: { title: "Department HTTP board", committee: "QA", summary: "Temporary isolated fixture" },
  }, "owner creates board fixture");
  const track = await createContent(ownerCookie, {
    kind: "track", slug: `${PREFIX}-track`, sort_order: 12, featured: false, data: { title: "Department HTTP track", summary: "Temporary isolated fixture" },
  }, "owner creates track fixture");
  const sponsor = await createContent(ownerCookie, {
    kind: "sponsor", slug: `${PREFIX}-sponsor`, sort_order: 13, featured: false, data: { title: "Department HTTP sponsor", category: "QA" },
  }, "owner creates sponsor fixture");
  const announcement = await createContent(ownerCookie, {
    kind: "announcement", slug: `${PREFIX}-announcement`, sort_order: 14, featured: false, data: { title: "Department HTTP announcement", summary: "Temporary isolated fixture" },
  }, "owner creates announcement fixture");
  const existingStore = await query<{ id: string }>("select id from site_content_entries where kind='page' and slug='store' limit 1");
  const storePage = existingStore.rows[0]
    ? { id: existingStore.rows[0].id }
    : await createContent(ownerCookie, {
      kind: "page", slug: "store", sort_order: 15, featured: false, data: { title: "Department HTTP store", summary: "Temporary isolated store fixture", body: "Temporary isolated fixture" },
    }, "owner creates HR store page fixture");
  const ownerEvent = await createContent(ownerCookie, {
    kind: "event", slug: `${PREFIX}-owner-event`, sort_order: 16, featured: false, data: { title: "Department HTTP owner event", summary: "Temporary isolated fixture", category: "general", registrationStatus: "closed" },
  }, "owner creates event fixture");
  expectData([member, board, track, sponsor, announcement].every((entry) => fixtureEntryIds.includes(entry.id)) && (fixtureEntryIds.includes(storePage.id) || existingStore.rows.length > 0), "all created fixture IDs tracked for cleanup");

  expectStatus(await api("/api/site-admin/content", "POST", { kind: "track", slug: `${PREFIX}-oc-track-denied`, sort_order: 90, featured: false, data: { title: "OC cannot create track", summary: "Authorization fixture" } }, ocEditor.cookie), 403, "OC editor cannot create track");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "sponsor", slug: `${PREFIX}-oc-sponsor-denied`, sort_order: 91, featured: false, data: { title: "OC cannot create sponsor", category: "Authorization" } }, ocEditor.cookie), 403, "OC editor cannot create sponsor");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "page", slug: `${PREFIX}-hr-page-denied`, sort_order: 92, featured: false, data: { title: "HR cannot create arbitrary page", summary: "Authorization fixture" } }, hrPublisher.cookie), 403, "HR publisher cannot create non-store page");

  const prSponsor = await createContent(prPublisher.cookie, {
    kind: "sponsor", slug: `${PREFIX}-pr-sponsor`, sort_order: 93, featured: false, data: { title: "Department HTTP PR sponsor", category: "QA" },
  }, "PR publisher creates sponsor fixture");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "event", slug: `${PREFIX}-pr-event-denied`, sort_order: 94, featured: false, data: { title: "PR cannot create event", summary: "Authorization fixture", category: "general", registrationStatus: "closed" } }, prPublisher.cookie), 403, "PR publisher cannot create event");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "track", slug: `${PREFIX}-pr-track-denied`, sort_order: 95, featured: false, data: { title: "PR cannot create track", summary: "Authorization fixture" } }, prPublisher.cookie), 403, "PR publisher cannot create track");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "page", slug: `${PREFIX}-pr-page-denied`, sort_order: 96, featured: false, data: { title: "PR cannot create page", summary: "Authorization fixture" } }, prPublisher.cookie), 403, "PR publisher cannot create page");
  for (const kind of ["event", "track", "page"] as const) {
    const deniedList = await api(`/api/site-admin/content?kind=${kind}&limit=100&offset=0`, "GET", undefined, prPublisher.cookie);
    expectStatus(deniedList, 403, `PR publisher cannot list ${kind}`);
  }
  const prList = await api("/api/site-admin/content?limit=100&offset=0", "GET", undefined, prPublisher.cookie);
  expectStatus(prList, 200, "PR publisher lists scoped content");
  const prEntries = contentEntries(prList, "PR publisher list");
  expectData(prEntries.some((entry) => entry.id === sponsor.id || entry.id === prSponsor.id) && prEntries.every((entry) => entry.kind === "sponsor"), "PR list contains sponsors and excludes event, track, and page fixtures");

  const unassignedList = await api("/api/site-admin/content?limit=100&offset=0", "GET", undefined, unassignedEditor.cookie);
  expectStatus(unassignedList, 403, "null-department non-owner list fails closed");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "event", slug: `${PREFIX}-unassigned-denied`, sort_order: 97, featured: false, data: { title: "Unassigned cannot create event", summary: "Authorization fixture", category: "general", registrationStatus: "closed" } }, unassignedEditor.cookie), 403, "null-department non-owner create fails closed");

	const ownerList = await api("/api/site-admin/content?limit=100&offset=0", "GET", undefined, ownerCookie);
	expectStatus(ownerList, 200, "owner lists all content kinds");
  expectData(dataField(ownerList, "configured") === true, "owner list reports configured isolated database");
  const ownerEntries = contentEntries(ownerList, "owner list");
  expectData(ALL_KINDS.every((kind) => ownerEntries.some((entry) => entry.kind === kind && (entry.id === member.id || entry.id === board.id || entry.id === track.id || entry.id === sponsor.id || entry.id === announcement.id || entry.id === storePage.id || entry.id === ownerEvent.id))), "owner list includes fixture kinds");

  const hrList = await api("/api/site-admin/content?limit=100&offset=0", "GET", undefined, hrPublisher.cookie);
  expectStatus(hrList, 200, "HR lists scoped content");
  const hrEntries = contentEntries(hrList, "HR list");
  expectData(hrEntries.some((entry) => entry.id === track.id), "HR can list track fixture");
  expectData(hrEntries.some((entry) => entry.id === storePage.id), "HR can list store page fixture");
  expectData(hrEntries.every((entry) => entry.kind === "track" || (entry.kind === "page" && entry.slug === "store")), "HR list excludes non-HR resources");
  expectStatus(await api(`/api/site-admin/content/${sponsor.id}`, "PATCH", { revision: sponsor.revision, action: "save", data: { title: "forbidden" } }, hrPublisher.cookie), 404, "cross-resource PATCH returns 404");

  const sourcePng = await ffmpegPngFixture();
  tempDir = await mkdtemp(join(tmpdir(), `${PREFIX}-`));
  fixturePath = join(tempDir, "department-fixture-4mib.png");
  const exactFourMiB = padPngToExactLimit(sourcePng, MAX_INPUT_BYTES);
  await writeFile(fixturePath, exactFourMiB);
  const uploadBytes = new Uint8Array(await readFile(fixturePath));
  ensure(uploadBytes.length === MAX_INPUT_BYTES, "temporary FFmpeg PNG fixture is not exactly 4 MiB");
  pass("temporary FFmpeg PNG fixture generated at 4 MiB without public-file writes");

  const uploadResult = await upload(uploadBytes, "event", `${PREFIX}-event`, ownerCookie);
  expectStatus(uploadResult, 201, "owner uploads exact 4 MiB event image");
  expectData(dataField(uploadResult, "mime") === "image/webp", "upload returns WebP metadata");
  expectData(Number(dataField(uploadResult, "bytes")) > 0 && Number(dataField(uploadResult, "bytes")) <= 250 * 1024, "upload returns compressed bytes at or below 250 KiB");
  expectData(dataField(uploadResult, "width") === 640 && dataField(uploadResult, "height") === 480, "upload returns decoded image dimensions");
  const mediaUrl = dataField(uploadResult, "url");
  ensure(typeof mediaUrl === "string" && /^\/api\/content-media\/[0-9a-f-]+$/i.test(mediaUrl), "upload URL is a managed media URL");
  const mediaId = mediaUrl.split("/").at(-1)!;
  fixtureMediaIds.push(mediaId);
  const mediaRow = await query<{ id: string; owner_id: string; content_kind: string; content_slug: string | null; mime: string; byte_size: number; stored_bytes: number }>(
    "select id,owner_id,content_kind,content_slug,mime,byte_size,octet_length(bytes) as stored_bytes from content_media where id=$1 limit 1",
    [mediaId],
  );
  expectData(mediaRow.rows.length === 1, "compressed media row persisted");
  expectData(mediaRow.rows[0].owner_id === ownerId && mediaRow.rows[0].content_kind === "event" && mediaRow.rows[0].content_slug === `${PREFIX}-event`, "media row has fixture owner and scope");
  expectData(mediaRow.rows[0].mime === "image/webp" && mediaRow.rows[0].byte_size === mediaRow.rows[0].stored_bytes && mediaRow.rows[0].byte_size <= 250 * 1024, "database stores compressed WebP bytes only");

  expectStatus(await upload(sourcePng, "sponsor", `${PREFIX}-wrong-kind`, ocEditor.cookie), 403, "OC editor cannot upload outside event scope");
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "track", slug: `${PREFIX}-bad-image`, sort_order: 99, featured: false, data: { title: "Cross department image", summary: "Should be rejected", image: mediaUrl } }, hrPublisher.cookie), 400, "cross-department managed image attachment rejected");
  expectData(dataField(await api("/api/site-admin/content", "POST", { kind: "track", slug: `${PREFIX}-bad-image-2`, sort_order: 99, featured: false, data: { title: "Cross department image", summary: "Should be rejected", image: mediaUrl } }, hrPublisher.cookie), "code") === "IMAGE_NOT_PROCESSED", "cross-department image rejection identifies unprocessed image");

  expectData((await mediaGet(mediaId)).status === 404, "draft media is anonymous 404");
  expectData((await mediaGet(mediaId, hrPublisher.cookie)).status === 404, "draft media is cross-department 404");
  expectData((await mediaGet(mediaId, ocEditor.cookie)).status === 200, "draft media is same-OC 200");
  expectData((await mediaGet(mediaId, unassignedEditor.cookie)).status === 404, "draft media is null-department non-owner 404");
  await query("update content_users set password_change_required=true where id=$1", [unassignedEditor.id]);
  expectData((await mediaGet(mediaId, unassignedEditor.cookie)).status === 404, "pending-password actor cannot read draft media");
  await query("update content_users set password_change_required=false where id=$1", [unassignedEditor.id]);

  const eventData = { title: "Department HTTP event", summary: "Temporary isolated event fixture", category: "general", registrationStatus: "closed", registrationUrl: "https://example.invalid/closed", image: mediaUrl, date: "2027-02-01" };
  const externalImage = "https://example.invalid/unverified.webp";
  expectStatus(await api("/api/site-admin/content", "POST", { kind: "event", slug: `${PREFIX}-external-create`, sort_order: 1, featured: false, data: { ...eventData, image: externalImage } }, ocEditor.cookie), 400, "raw external image create rejected");
  expectData(dataField(await api("/api/site-admin/content", "POST", { kind: "event", slug: `${PREFIX}-external-create-2`, sort_order: 1, featured: false, data: { ...eventData, image: externalImage } }, ocEditor.cookie), "code") === "IMAGE_NOT_PROCESSED", "raw external image create identifies unprocessed image");
  const event = await createContent(ocEditor.cookie, {
    kind: "event", slug: `${PREFIX}-event`, sort_order: 1, featured: true, publish_at: null, unpublish_at: null, data: eventData,
  }, "OC editor creates event fixture");
  expectStatus(await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: event.revision, kind: "sponsor", action: "save" }, ocEditor.cookie), 400, "content kind forging denied");
  expectStatus(await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: event.revision, action: "publish" }, ocEditor.cookie), 403, "OC editor cannot publish event");
  const saved = await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: event.revision, action: "save", data: { ...eventData, title: "Department HTTP event saved" } }, ocEditor.cookie);
  expectStatus(saved, 200, "OC editor saves event draft");
  const savedEntry = readContentEntry(dataField(saved, "entry"), "saved event");
  expectData(savedEntry.revision === event.revision + 1, "event revision increments on draft save");
  expectStatus(await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: savedEntry.revision, action: "save", data: { ...eventData, title: "External image PATCH", image: externalImage } }, ocEditor.cookie), 400, "raw external image PATCH rejected");
  expectData(dataField(await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: savedEntry.revision, action: "save", data: { ...eventData, title: "External image PATCH 2", image: externalImage } }, ocEditor.cookie), "code") === "IMAGE_NOT_PROCESSED", "raw external image PATCH identifies unprocessed image");
  expectStatus(await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: event.revision, action: "save" }, ocEditor.cookie), 409, "stale event revision rejected");
  const published = await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: savedEntry.revision, action: "publish" }, ocPublisher.cookie);
  expectStatus(published, 200, "OC publisher publishes event fixture");
  const publication = await query<{ entry_id: string; revision: number; image: string }>("select entry_id,revision,data->>'image' as image from site_content_publications where entry_id=$1 limit 1", [event.id]);
  expectData(publication.rows.length === 1 && publication.rows[0].image === mediaUrl, "publication snapshot references managed media");

  const publicMedia = await mediaGet(mediaId);
  expectData(publicMedia.status === 200, "published media is anonymous 200");
  expectData(publicMedia.headers.get("content-type") === "image/webp", "published media serves WebP");
  const cache = publicMedia.headers.get("cache-control") || "";
  expectData(!cache.includes("immutable") && !cache.includes("31536000"), "published media is not immutable one-year cached");
  expectData(publicMedia.bytes.length === mediaRow.rows[0].stored_bytes, "public media bytes match compressed DB bytes");

  const publishedEntry = readContentEntry(dataField(published, "entry"), "published event");
  const unpublished = await api(`/api/site-admin/content/${event.id}`, "PATCH", { revision: publishedEntry.revision, action: "unpublish" }, ocPublisher.cookie);
  expectStatus(unpublished, 200, "OC publisher unpublishes event fixture");
  const unpublishedMedia = await mediaGet(mediaId);
  expectData(unpublishedMedia.status === 404, "unpublished media returns anonymous 404");
  expectData((unpublishedMedia.headers.get("cache-control") || "").includes("no-store"), "unpublished media response is private no-store");

  const revocationSession = await insertSession(ocEditor.id);
  expectStatus(await api(`/api/site-admin/team/${ocEditor.id}`, "PATCH", { department: "hr" }, ownerCookie), 200, "owner changes fixture department");
  const revoked = await query<{ token_hash: string }>("select token_hash from content_sessions where token_hash=$1 limit 1", [hashSessionToken(revocationSession.split("=")[1])]);
  expectData(revoked.rows.length === 0, "department change revokes fixture sessions");

  await cleanup();
  await verifyClean();
  console.log(`PASS complete (${passCount} checks)`);
}

let failure: unknown = null;
try {
  await run();
} catch (error) {
  failure = error;
  const message = error instanceof Error ? error.message : "unknown failure";
  console.error(`FAIL ${message}`);
} finally {
  try { await cleanup(); } catch (error) { console.error(`FAIL cleanup ${error instanceof Error ? error.message : "unknown cleanup failure"}`); if (!failure) failure = error; }
  try { await verifyClean(); } catch (error) { console.error(`FAIL final fixture check ${error instanceof Error ? error.message : "unknown fixture residue"}`); if (!failure) failure = error; }
  await closeContentPoolForTests();
}

if (failure) process.exitCode = 1;
