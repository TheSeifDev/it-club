/**
 * Committees the club has retired. Their stored records stay untouched, but
 * nothing that matches them is presented on public pages, so an old CMS row
 * cannot resurrect a board the club no longer runs.
 */
function normalizeLabel(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function isRetiredCommittee(value?: string | null): boolean {
  if (!value) return false;
  const normalized = normalizeLabel(value);
  const compact = normalized.replace(/\s+/g, "");
  return (
    /\bresearch(?:\s+and)?\s+development\b/.test(normalized) ||
    /\br\s*(?:and\s*)?d\b/.test(normalized) ||
    /\brnd\b/.test(normalized) ||
    /^(?:research(?:and)?development|r(?:and)?d|rnd)(?:committee|team|board|group|unit|division)?$/.test(compact) ||
    normalized.includes("البحث والتطوير")
  );
}

export function isRetiredEntry(values: Array<string | undefined | null>): boolean {
  return values.some((value) => isRetiredCommittee(value));
}
