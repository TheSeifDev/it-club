import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ContentEntry } from "../lib/site-content/types.ts";
import { isCompetitionEvent } from "../lib/ui/competitions.ts";

function fixture(category?: string, overrides: Partial<ContentEntry> = {}): ContentEntry {
  return {
    id: "competition-fixture",
    kind: "event",
    slug: "competition-fixture",
    status: "published",
    sort_order: 1,
    featured: false,
    publish_at: null,
    unpublish_at: null,
    revision: 1,
    data: { title: "Published fixture", category, tags: ["student"] },
    ...overrides,
  };
}

describe("competition event predicate", () => {
  it("accepts exact singular and plural category aliases case-insensitively", () => {
    for (const category of ["hackathon", "Hackathon", "HACKATHONS", "competition", "Competitions"]) {
      assert.equal(isCompetitionEvent(fixture(category)), true, category);
    }
  });

  it("requires an event with an exact competition category", () => {
    assert.equal(isCompetitionEvent(fixture("hackathon finals")), false);
    assert.equal(isCompetitionEvent(fixture("Upcoming Events", { data: { title: "Tagged only", tags: ["Hackathon"] } })), false);
    assert.equal(isCompetitionEvent(fixture(undefined)), false);
    assert.equal(isCompetitionEvent(fixture("competition", { kind: "announcement" })), false);
  });

  it("does not mutate published content entries", () => {
    const entry = fixture("  Hackathon  ", { data: { title: "Challenge", category: "  Hackathon  ", tags: ["Build"] } });
    const before = structuredClone(entry);
    assert.equal(isCompetitionEvent(entry), true);
    assert.deepEqual(entry, before);
  });
});
