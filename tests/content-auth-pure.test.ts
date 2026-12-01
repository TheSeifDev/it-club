import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canContentActor, isSameOriginMutation } from "../lib/auth/content-access.ts";
import { createSessionToken, hashContentPassword, hashSessionToken, verifyContentPassword } from "../lib/db/content.ts";

const actor = (role: "owner" | "editor" | "publisher") => ({
  user: { id: "00000000-0000-4000-8000-000000000001", email: "content@example.invalid" }, role,
  enabled: true, passwordChangeRequired: false, canPublish: role !== "editor", canManageTeam: role === "owner", temporaryPasswordExpired: false,
});

describe("isolated Neon content authorization", () => {
  it("keeps draft and publication permissions separate from team management", () => {
    assert.equal(canContentActor(actor("editor"), "read"), true);
    assert.equal(canContentActor(actor("editor"), "draft"), true);
    assert.equal(canContentActor(actor("editor"), "publish"), false);
    assert.equal(canContentActor(actor("publisher"), "publish"), true);
    assert.equal(canContentActor(actor("publisher"), "team"), false);
    assert.equal(canContentActor(actor("owner"), "publish"), true);
    assert.equal(canContentActor(actor("owner"), "team"), true);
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
