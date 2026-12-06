import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import {
  compactError,
  EMPTY_FORM,
  formFromEntry,
  toContentData,
  toLocalInput,
} from "../src/components/admin-content/content-form-helpers.ts";
import {
  validateContentData,
  validatePublishReadiness,
} from "../lib/site-content/validation.ts";

describe("CMS Event form serialization and HTTP 400 error handling", () => {
  it("reproduces why raw datetime-local values failed server validation (HTTP 400 INVALID_CONTENT)", () => {
    const rawBrokenPayload = {
      title: "BATU Tech Hackathon",
      startsAt: "2026-12-06T14:30",
    };
    const issues = validateContentData("event", rawBrokenPayload);
    assert.deepEqual(issues, [
      "data.startsAt must be a strict ISO timestamp with an explicit timezone.",
    ]);
  });

  it("converts datetime-local Start/End inputs into valid timezone-qualified ISO timestamps", () => {
    const form = {
      ...EMPTY_FORM,
      title: "BATU Tech Hackathon",
      summary: "Annual campus hackathon at Borg Al Arab Technological University.",
      startsAt: "2026-12-06T14:30",
      endsAt: "2026-12-06T18:30",
      category: "hackathon",
      registrationStatus: "open" as const,
      registrationUrl: "https://dev.itclub.one/register",
    };

    const data = toContentData(form);
    assert.match(
      data.startsAt ?? "",
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/,
    );
    assert.match(
      data.endsAt ?? "",
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/,
    );
    assert.deepEqual(validateContentData("event", data), []);
    assert.deepEqual(validatePublishReadiness("event", data), []);
  });

  it("does not silently drop malformed Start/End values so server validation still catches them", () => {
    const form = {
      ...EMPTY_FORM,
      title: "Malformed Timestamp Event",
      startsAt: "not-a-timestamp",
    };
    const data = toContentData(form);
    assert.equal(data.startsAt, "not-a-timestamp");
    const issues = validateContentData("event", data);
    assert.ok(
      issues.includes(
        "data.startsAt must be a strict ISO timestamp with an explicit timezone.",
      ),
    );
  });

  it("preserves legacy stored date and time on existing events without visible legacy inputs", () => {
    const legacyEntry = {
      id: "11111111-1111-4111-8111-111111111111",
      kind: "event" as const,
      slug: "legacy-workshop",
      status: "published" as const,
      sort_order: 1,
      featured: false,
      publish_at: null,
      unpublish_at: null,
      revision: 3,
      data: {
        title: "Legacy Workshop",
        summary: "An earlier published workshop.",
        date: "2025-11-15",
        time: "14:00",
      },
    };

    const form = formFromEntry(legacyEntry);
    assert.equal(form.date, "2025-11-15");
    assert.equal(form.time, "14:00");

    const updatedForm = {
      ...form,
      location: "Main Auditorium",
    };
    const payloadData = toContentData(updatedForm);
    assert.equal(payloadData.date, "2025-11-15");
    assert.equal(payloadData.time, "14:00");
    assert.equal(payloadData.location, "Main Auditorium");
    assert.deepEqual(validateContentData("event", payloadData), []);
    assert.deepEqual(validatePublishReadiness("event", payloadData), []);
  });

  it("round-trips existing startsAt/endsAt ISO values cleanly through formFromEntry -> toContentData", () => {
    const startIso = "2026-12-10T10:00:00.000Z";
    const endIso = "2026-12-10T13:00:00.000Z";
    const entry = {
      id: "22222222-2222-4222-8222-222222222222",
      kind: "event" as const,
      slug: "iso-roundtrip",
      status: "draft" as const,
      sort_order: 0,
      featured: false,
      publish_at: null,
      unpublish_at: null,
      revision: 1,
      data: {
        title: "ISO Roundtrip",
        startsAt: startIso,
        endsAt: endIso,
      },
    };

    const form = formFromEntry(entry);
    assert.equal(form.startsAt, toLocalInput(startIso));
    const data = toContentData(form);
    assert.equal(data.startsAt, startIso);
    assert.equal(data.endsAt, endIso);
    assert.deepEqual(validateContentData("event", data), []);
  });

  it("still requires a safe registrationUrl when registrationStatus is open", () => {
    const form = {
      ...EMPTY_FORM,
      title: "Open Registration Event",
      registrationStatus: "open" as const,
    };
    const data = toContentData(form);
    const issues = validateContentData("event", data);
    assert.ok(
      issues.includes(
        "An open event registration requires a safe registrationUrl.",
      ),
    );
  });

  it("formats HTTP 400 validation issues safely and bounds length and count", () => {
    const msg = compactError(
      400,
      {
        error: "Content needs correction.",
        code: "INVALID_CONTENT",
        issues: [
          "data.startsAt must be a strict ISO timestamp with an explicit timezone.",
          "An open event registration requires a safe registrationUrl.\nline2",
          "Issue 3",
          "Issue 4",
          "Issue 5",
          "Issue 6 should be omitted",
        ],
      },
      "save",
    );

    assert.match(msg, /^Content needs correction\./);
    assert.ok(msg.includes("data.startsAt"));
    assert.ok(!msg.includes("\n"));
    assert.ok(!msg.includes("Issue 6 should be omitted"));
    assert.ok(msg.length <= 1_000);
  });

  it("removes visible Legacy date/time controls and hints from admin-content.tsx", () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        "src/components/admin-content/admin-content.tsx",
      ),
      "utf8",
    );
    assert.equal(source.includes("Legacy date"), false);
    assert.equal(source.includes("Legacy time"), false);
    assert.equal(
      source.includes("Optional legacy field retained for existing records."),
      false,
    );
    assert.equal(source.includes("mm/dd/yyyy"), false);
  });

  it("confirms hero poster and MP4/WebM assets exist and are referenced by HeroVideo.tsx", () => {
    const root = process.cwd();
    for (const rel of [
      "public/media/club-hero-poster.webp",
      "public/media/club-hero.mp4",
      "public/media/club-hero.webm",
    ]) {
      const full = resolve(root, rel);
      assert.equal(existsSync(full), true, `${rel} must exist`);
      assert.ok(statSync(full).size > 0, `${rel} must be non-empty`);
    }
    const heroVideo = readFileSync(
      resolve(root, "src/components/site/HeroVideo.tsx"),
      "utf8",
    );
    assert.ok(heroVideo.includes("/media/club-hero-poster.webp"));
    assert.ok(heroVideo.includes("/media/club-hero.mp4"));
  });
});
