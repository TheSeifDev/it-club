import { closeContentPoolForTests } from "../lib/db/content.ts";
import { importSiteSeed } from "../lib/site-content/repository.ts";
import { SITE_CONTENT_SEED } from "../lib/site-content/seed.ts";

// New-database initialization only. Imports previously public boards/tracks/sponsors;
// excludes every draft member/event and never overwrites existing owner edits.
const approved = SITE_CONTENT_SEED.filter((entry) => entry.status === "published" && ["board", "track", "sponsor"].includes(entry.kind));
importSiteSeed(approved, null)
  .then((result) => console.log(JSON.stringify({ ...result, kinds: ["board", "track", "sponsor"] })))
  .catch(() => { console.error("Baseline import failed. No credentials were logged."); process.exitCode = 1; })
  .finally(closeContentPoolForTests);
