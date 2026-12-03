import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canAccessContent, canContentActor, contentActorResponse, isSameOriginMutation, type ContentDepartment, type ContentRole } from "../lib/auth/content-access.ts";
import { createSessionToken, hashContentPassword, hashSessionToken, verifyContentPassword } from "../lib/db/content.ts";
import type { ContentKind } from "../lib/site-content/types.ts";

const actor = (role: ContentRole, department: ContentDepartment = role === "owner" ? null : "oc") => ({
  user: { id: "00000000-0000-4000-8000-000000000001", email: "content@example.invalid" }, role, department,
  enabled: true, passwordChangeRequired: false, canPublish: role !== "editor", canManageTeam: role === "owner", temporaryPasswordExpired: false,
});

const kinds: ContentKind[] = ["member", "board", "track", "event", "sponsor", "announcement", "page"];

describe("isolated Neon content authorization", () => {
  it("keeps draft and publication permissions separate from team management", () => {
    assert.equal(canContentActor(actor("editor", "oc"), "read"), true);
    assert.equal(canContentActor(actor("editor", "oc"), "draft"), true);
    assert.equal(canContentActor(actor("editor", "oc"), "publish"), false);
    assert.equal(canContentActor(actor("publisher", "oc"), "publish"), true);
    assert.equal(canContentActor(actor("publisher", "oc"), "team"), false);
    assert.equal(canContentActor(actor("owner"), "publish"), true);
    assert.equal(canContentActor(actor("owner"), "team"), true);
    assert.equal(canContentActor(actor("editor", null), "read"), false);
    assert.equal(canContentActor(actor("publisher", null), "publish"), false);
  });

  it("maps every department to only its allowed content resources", () => {
    const expectations: Record<Exclude<ContentDepartment, null>, Record<ContentKind, boolean>> = {
      oc: { member: false, board: false, track: false, event: true, sponsor: false, announcement: false, page: false },
      hr: { member: false, board: false, track: true, event: false, sponsor: false, announcement: false, page: false },
      pr: { member: false, board: false, track: false, event: false, sponsor: true, announcement: false, page: false },
    };
    for (const department of ["oc", "hr", "pr"] as const) {
      for (const kind of kinds) assert.equal(canAccessContent(actor("editor", department), kind), expectations[department][kind], `${department}:${kind}`);
    }
    assert.equal(canAccessContent(actor("editor", "hr"), "page", "store"), true);
    assert.equal(canAccessContent(actor("editor", "hr"), "page", "about"), false);
    assert.equal(canAccessContent(actor("owner"), "member", "anything"), true);
  });

  it("applies resource scope to generic draft and publish checks", () => {
    assert.equal(canContentActor(actor("editor", "hr"), "draft", { kind: "track", slug: "web" }), true);
    assert.equal(canContentActor(actor("editor", "hr"), "draft", { kind: "event", slug: "hackathon" }), false);
    assert.equal(canContentActor(actor("publisher", "pr"), "publish", { kind: "sponsor", slug: "partner" }), true);
    assert.equal(canContentActor(actor("publisher", "pr"), "publish", { kind: "page", slug: "store" }), false);
    assert.equal(canContentActor(actor("publisher", "hr"), "draft", { kind: "page", slug: "store" }), true);
    assert.equal(canContentActor(actor("publisher", "hr"), "draft", { kind: "page", slug: "storefront" }), false);
  });

  it("returns explicit department and allowed-kind metadata", () => {
    assert.deepEqual(contentActorResponse(actor("editor", "hr")), {
      id: "00000000-0000-4000-8000-000000000001", email: "content@example.invalid", role: "editor", department: "hr",
      allowedKinds: ["track", "page"], allowedAreas: ["tracks", "store"], canPublish: false, canManageTeam: false, passwordChangeRequired: false,
    });
    assert.deepEqual(contentActorResponse(actor("owner")), {
      id: "00000000-0000-4000-8000-000000000001", email: "content@example.invalid", role: "owner", department: null,
      allowedKinds: kinds, allowedAreas: ["all"], canPublish: true, canManageTeam: true, passwordChangeRequired: false,
    });
  });

  it("requires an exact origin and rejects missing or cross-origin metadata", () => {
    assert.equal(isSameOriginMutation(new Request("https://cms.example.invalid/api/site-admin/team", { method: "POST" })), false);
    assert.equal(isSameOriginMutation(new Request("https://cms.example.invalid/api/site-admin/team", { method: "POST", headers: { origin: "https://cms.example.invalid" } })), true);
    assert.equal(isSameOriginMutation(new Request("https://cms.example.invalid/api/site-admin/team", { method: "POST", headers: { origin: "https://evil.example.invalid" } })), false);
    assert.equal(isSameOriginMutation(new Request("https://cms.example.invalid/api/site-admin/team", { method: "POST", headers: { referer: "https://evil.example.invalid/form" } })), false);
    assert.equal(isSameOriginMutation(new Request("https://cms.example.invalid/api/site-admin/team", { method: "POST", headers: { origin: "https://cms.example.invalid", "sec-fetch-site": "cross-site" } })), false);
  });

  it("hashes passwords and stores only a one-way session token digest", async () => {
    const passwordHash = await hashContentPassword("correct horse battery staple");
    assert.equal(await verifyContentPassword("correct horse battery staple", passwordHash), true);
    assert.equal(await verifyContentPassword("wrong password", passwordHash), false);
    const token = createSessionToken();
    assert.notEqual(token, hashSessionToken(token));
    assert.equal(hashSessionToken(token).length, 64);
  });
});
