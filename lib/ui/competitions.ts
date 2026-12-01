import type { ContentEntry } from "@/lib/site-content/types";

/** Categories that are explicitly published as competition programming. */
export const COMPETITION_CATEGORIES = ["hackathon", "competition"] as const;

function normalizeCategory(value?: string): string {
  return value?.trim().toLocaleLowerCase().replace(/\s+/g, " ") ?? "";
}

/**
 * Keep the public competition surface narrow: event kind plus an exact category.
 * Tags remain optional descriptive metadata and never promote a differently
 * categorized event (for example a summit tagged with the word hackathon).
 */
export function isCompetitionEvent(entry: ContentEntry): boolean {
  if (entry.kind !== "event") return false;
  const category = normalizeCategory(entry.data.category);
  return (COMPETITION_CATEGORIES as readonly string[]).some(
    (accepted) => category === accepted || category === `${accepted}s`,
  );
}
