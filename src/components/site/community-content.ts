import { publicBoards, publicMembers } from "./content-utils.ts";
import type { ContentEntry } from "../../../lib/site-content/types.ts";
import { isRetiredEntry } from "../../../lib/site-content/retired.ts";

export function communityMembers(entries: ContentEntry[]): ContentEntry[] {
  return publicMembers(entries).filter(
    (entry) => !isRetiredEntry([entry.data.committee]),
  );
}

export function communityBoards(entries: ContentEntry[]): ContentEntry[] {
  return publicBoards(entries).filter(
    (entry) =>
      ![
        entry.slug,
        entry.data.title,
        entry.data.committee,
        entry.data.arabicTitle,
      ].some((value) => isRetiredEntry([value])),
  );
}
