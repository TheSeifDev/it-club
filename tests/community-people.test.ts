import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { personLinks, safePersonHref, safePersonImage } from "../src/components/site/people-helpers.ts";

describe("public person content helpers", () => {
  it("accepts same-site paths and HTTPS profile links only", () => {
    assert.equal(safePersonHref("/people/ahmed.webp"), "/people/ahmed.webp");
    assert.equal(safePersonHref("https://github.com/example"), "https://github.com/example");
    assert.equal(safePersonHref("javascript:alert(1)"), undefined);
    assert.equal(safePersonHref("//evil.example/avatar"), undefined);
    assert.equal(safePersonHref("mailto:person@example.com"), undefined);
  });

  it("filters unsafe links without exposing contact fields", () => {
    assert.equal(safePersonImage("https://cdn.example/portrait.webp"), "https://cdn.example/portrait.webp");
    assert.equal(safePersonImage("data:image/svg+xml;base64,abc"), undefined);
    assert.deepEqual(
      personLinks([
        { label: "GitHub", href: "https://github.com/example" },
        { label: "Instagram", href: "javascript:alert(1)" },
        { label: "   ", href: "https://example.com" },
      ]),
      [{ label: "GitHub", href: "https://github.com/example" }],
    );
  });
});
