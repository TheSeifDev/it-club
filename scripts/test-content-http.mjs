// Integration test for a NEW/unpublished content database. Uses only uniquely named test fixtures.
// Run: node --env-file=.env.local --experimental-strip-types scripts/test-content-http.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hashContentPassword, query, closeContentPoolForTests } from "../lib/db/content.ts";
const base = process.env.CONTENT_TEST_ORIGIN || "http://localhost:3000";
const prefix = `cms-test-${randomUUID().slice(0,8)}`;
let ownerId;
const ids = [];
const entries = [];
async function api(path, method = "GET", body, cookie = "", origin = base) {
  const response = await fetch(base + path, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" ? { Origin: origin } : {}), ...(cookie ? { Cookie: cookie } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), redirect: "manual" });
  let data; try { data = await response.json(); } catch { data = null; }
  return { status: response.status, data, cookie: response.headers.get("set-cookie")?.split(";")[0] || cookie };
}
function expect(result, status, name) { assert.equal(result.status, status, `${name}: expected ${status}, got ${result.status} ${JSON.stringify(result.data)}`); console.log("PASS", name); }
try {
  const password = `Test-only-${randomUUID()}!`;
  const email = `${prefix}-owner@example.invalid`;
  const inserted = await query("insert into content_users(email,password_hash,role,password_change_required) values($1,$2,'owner',false) returning id", [email, await hashContentPassword(password)]);
  ownerId = inserted.rows[0].id; ids.push(ownerId);
  expect(await api("/api/site-admin/me"),401,"anonymous private API denied");
  const headerless = await fetch(base+"/api/site-admin/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});assert.equal(headerless.status,403);console.log("PASS headerless mutation denied");
  expect(await api("/api/site-admin/session","POST",{email,password},"","https://evil.example.invalid"),403,"cross-origin login denied");
  const owner = await api("/api/site-admin/session","POST",{email,password}); expect(owner,200,"provisioned owner signs in");
  const ownerMe = await api("/api/site-admin/me","GET",undefined,owner.cookie); expect(ownerMe,200,"owner verified server-side"); assert.equal(ownerMe.data.canManageTeam,true);
  const editorEmail = `${prefix}-editor@example.invalid`;
  const editor = await api("/api/site-admin/team","POST",{email:editorEmail,role:"editor"},owner.cookie); expect(editor,201,"owner creates editor"); ids.push(editor.data.member.user_id);
  const editorLogin = await api("/api/site-admin/session","POST",{email:editorEmail,password:editor.data.temporaryPassword}); expect(editorLogin,200,"editor temporary login"); assert.equal(editorLogin.data.passwordChangeRequired,true);
  expect(await api("/api/site-admin/content?kind=event","GET",undefined,editorLogin.cookie),403,"initial password change enforced");
  const editorChanged = await api("/api/site-admin/password","POST",{password:`Permanent-${randomUUID()}!`},editorLogin.cookie); expect(editorChanged,200,"editor changes temporary password");
  const editorCookie = editorChanged.cookie;
  assert.notEqual(editorCookie,editorLogin.cookie);
  expect(await api("/api/site-admin/me","GET",undefined,editorLogin.cookie),401,"old session revoked after password change");
  expect(await api("/api/site-admin/password","POST",null,editorCookie),400,"null password payload rejected");
  expect(await api("/api/site-admin/team","GET",undefined,editorCookie),403,"editor cannot read account list");
  const content = { kind:"event", slug:prefix, sort_order:0, featured:true, publish_at:"2026-12-01T00:00:00Z", unpublish_at:null, data:{title:`Integration test ${prefix}`,summary:"Temporary integration test fixture. Not real club content.",body:"This test verifies private draft and public snapshot separation.",date:"2027-02-01",time:"10:00",location:"Test only",category:" Hackathon "} };
  const created = await api("/api/site-admin/content","POST",content,editorCookie); expect(created,201,"editor creates hackathon draft"); const entry=created.data.entry; entries.push(entry.id);
  const draftPublic = await query("select entry_id from site_content_publications where entry_id=$1 limit 1",[entry.id]);assert.equal(draftPublic.rows.length,0); console.log("PASS draft is not public");
  expect(await api(`/api/site-admin/content/${entry.id}`,"PATCH",{revision:entry.revision,action:"publish"},editorCookie),403,"editor cannot publish");
  const publisherEmail=`${prefix}-publisher@example.invalid`;
  const publisher=await api("/api/site-admin/team","POST",{email:publisherEmail,role:"publisher"},owner.cookie);expect(publisher,201,"owner creates publisher");ids.push(publisher.data.member.user_id);
  const pLogin=await api("/api/site-admin/session","POST",{email:publisherEmail,password:publisher.data.temporaryPassword});expect(pLogin,200,"publisher temporary login");
  const pChanged=await api("/api/site-admin/password","POST",{password:`Publisher-${randomUUID()}!`},pLogin.cookie);expect(pChanged,200,"publisher password change");
  const pCookie=pChanged.cookie;
  expect(await api("/api/site-admin/team","POST",{email:`${prefix}-forbidden@example.invalid`,role:"publisher"},pCookie),403,"publisher cannot create accounts");
  const published=await api(`/api/site-admin/content/${entry.id}`,"PATCH",{revision:entry.revision,action:"publish"},pCookie);expect(published,200,"publisher explicitly publishes");
  expect(await api(`/api/site-admin/content/${entry.id}`,"PATCH",{revision:published.data.entry.revision,action:"restore"},editorCookie),400,"editor cannot restore a live item to bypass state");
  const publicRow=await query("select data,revision from site_content_publications where entry_id=$1 limit 1",[entry.id]);assert.equal(publicRow.rows.length,1);
  const saved=await api(`/api/site-admin/content/${entry.id}`,"PATCH",{revision:published.data.entry.revision,action:"save",data:{...content.data,title:`Edited private ${prefix}`}},editorCookie);expect(saved,200,"editor changes private draft on live item");
  const stillPublic=await query("select data from site_content_publications where entry_id=$1 limit 1",[entry.id]);assert.equal(stillPublic.rows[0].data.title,content.data.title);console.log("PASS public snapshot unchanged after draft save");
  expect(await api(`/api/site-admin/content/${entry.id}`,"PATCH",{revision:entry.revision,action:"save",data:content.data},editorCookie),409,"stale revision rejected");
  const filtered=await api("/api/site-admin/content?kind=event&event_type=competition&limit=50&offset=0","GET",undefined,editorCookie);expect(filtered,200,"hackathon filtered collection");assert.ok(filtered.data.entries.some(x=>x.id===entry.id));
  const reset=await api(`/api/site-admin/team/${publisher.data.member.user_id}`,"PATCH",{resetPassword:true},owner.cookie);expect(reset,200,"owner reissues temporary password");
  expect(await api("/api/site-admin/me","GET",undefined,pCookie),401,"reset revokes publisher sessions");
  await query("update content_users set temporary_password_expires_at=now()-interval '1 minute' where id=$1",[publisher.data.member.user_id]);
  expect(await api("/api/site-admin/session","POST",{email:publisherEmail,password:reset.data.temporaryPassword}),403,"expired temporary password cannot sign in");
  const disabled=await api(`/api/site-admin/team/${editor.data.member.user_id}`,"PATCH",{enabled:false},owner.cookie);expect(disabled,200,"owner disables editor");
  expect(await api("/api/site-admin/content?kind=event","GET",undefined,editorCookie),401,"disabled account session revoked");
  expect(await api(`/api/site-admin/team/${editor.data.member.user_id}`,"PATCH",{enabled:true},owner.cookie),200,"owner re-enables editor");
  expect(await api("/api/site-admin/me","GET",undefined,editorCookie),401,"re-enable never revives revoked session");
  expect(await api("/api/site-admin/session","DELETE",undefined,owner.cookie),200,"sign out");
  expect(await api("/api/site-admin/me","GET",undefined,owner.cookie),401,"signed-out token denied");
  console.log("Content HTTP integration complete.");
} finally {
  for(const id of entries){ await query("delete from site_content_audit where entry_id=$1",[id]);await query("delete from site_content_entries where id=$1",[id]); }
  if(ids.length){await query("delete from site_content_audit where actor_id=any($1::uuid[])",[ids]);await query("delete from content_users where id=any($1::uuid[])",[ids]);}
  await closeContentPoolForTests();
  console.log("Temporary fixtures removed.");
}
