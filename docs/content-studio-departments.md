# Content studio: department rollout and media

## Department boundaries

Owner retains all content and account-management permissions. Editor can save drafts, while Publisher can publish, unpublish and archive within the assigned department. OC has events/hackathons only (`event`); HR has learning tracks and the Store page only (`track`, `page/store`); PR has partners only (`sponsor`). People, boards, other pages and announcements remain Owner-only. Non-owner accounts without an assigned department fail closed. Changing department/access/role revokes active sessions. These rules apply in the server API and scoped SQL, not only navigation.

The dashboard uses a dark-glass sidebar (`studio-chrome.tsx`) shared by `/admin` and `/admin/team`: brand mark, a workspace card showing the assigned department and editorial level, icon navigation limited to the scoped areas with live record counts and an active indicator, plus Accounts (Owner), View public site, access status and Sign out. A slim top bar carries the breadcrumb and session controls. Below 820px the sidebar becomes an off-canvas drawer opened from a sticky mobile bar, with backdrop, focus handling, body scroll lock and Escape-to-close. Owner assigns department independently from editorial level under `/admin/team`.

## Event presentation

`startsAt` and `endsAt` are timezone-explicit timestamps. The dashboard converts its clearly labeled browser-local datetime fields to ISO timestamps. Live means start has arrived and an explicit end has not passed. Near means a confirmed future start within seven days. Events sort live first, then nearest confirmed upcoming date. Undated briefs and date-only events do not invent a precise start/countdown. Legacy date/time resolves in `Africa/Cairo` through IANA timezone data. Registration is `open`, `closed` or `soon`; Open requires a safe registration URL. No configured state is represented as an unconfirmed/disabled registration action.

## Real leadership source

Source: [user-provided IT Club For APP spreadsheet](https://docs.google.com/spreadsheets/d/1e_HWk3lKLlcs9wvhh7qndZY3djzkwRPLID0HtZn-EnQ/edit?gid=0), read 1 December 2026 through the connected Google account. Only columns A (name), D (committee), E (role), F (portrait link) were retained. No phone, student identifier or email was imported into frontend/CMS data.

The sheet contains 43 leadership records: Head, Vice Head, Supervisor and Leader, including two club-level records. It has 33 portrait links: 32 accessible files were downloaded and compressed; one Drive file is unavailable, and ten records have no image link. Eleven cards therefore use honest initials fallbacks. Two HEIC source images were decoded privately before passing the same in-project FFmpeg WebP pipeline. One source above the normal upload limit used the bounded 12 MiB trusted offline import option; dashboard uploads remain capped at 4 MiB. The sheet contains no personal quote or social profile URLs; those fields remain blank until the Owner enters approved values. No biographies, links or personal duties are invented.

Compressed portraits live directly in `public/people` and are referenced by CMS member records. The reviewed public-only manifest is `lib/site-content/leadership-baseline.json`. CMS content, including each name, role, committee, quote, profile links and replacement image, remains editable. Replacement uploads use the compressed Neon media store; editing cannot write the Vercel filesystem. Unpublishing a profile removes it from CMS-backed public displays rather than resurrecting a hardcoded roster.

### Transparent, uniform portraits

All 32 downloaded portraits were re-cut with a transparent background so the community page shows one consistent, formal look. The offline pipeline (outside the deployed app, originals kept outside the repository) segments each person with `birefnet-portrait`, detects the face with MediaPipe BlazeFace, drops small disconnected alpha islands (a neighbour's sleeve, a wall patch), and then crops a fixed 3:4 window derived only from the face box: the face is 27% of the canvas height, its centre sits on the canvas centre line, and the head top lands at the same height for everyone. Every portrait is therefore framed identically at 720×960, graded, sharpened, resized with Lanczos and encoded as WebP with a quality loop that stays at or below 160 KiB; the 32 files total roughly 1.6 MB. Dashboard replacements still go through the FFmpeg pipeline below.

The community page no longer renders the "In the frame" board section or the full leadership line-up. A dedicated section, *Leading, together.*, is a single centred spotlight: one large portrait stage with a spotlight beam, floor light and a role badge, and two tabs (Head / Vice Head) that swap the portrait, name and role with a clip-path wipe and a staggered caption. Arrow keys, Home and End move between the tabs, the stage is the `tabpanel`, and clicking the portrait opens the same accessible profile dialog. Reduced-motion users get the static final layout because every tween applies its own start state at runtime.

Directory cards now use a fixed-height media box with the portrait anchored bottom-centre, so every card shows the person at the same size and position instead of stretching to the card's text length.

### Removed board index and retired R&D

The community page no longer renders the board index with its hover preview card; the page now runs hero → leadership spotlight → people directory. The spotlight shows one portrait at a time (the inactive slide is hidden from first paint), so the two leaders never overlap.

Research & Development is retired. `lib/site-content/retired.ts` exposes a shared matcher that the home page, `/tracks` and the community filters apply to published CMS entries, so a leftover `rnd` row cannot reappear publicly. The static track list, registration track list, legacy tracks page, footer links, speaker-application options, event copy and admin track tabs no longer offer it, and the two `rnd` entries in the isolated preview database were moved back to draft. Stored `rnd` values stay readable in historical records so old applications and evaluations do not break.

## Mandatory compression and persistence

All new dashboard image uploads pass through server FFmpeg before a `content_media` insert. JPEG/PNG/WebP file signatures, dimensions and decoder output are checked. The server strips metadata, respects EXIF orientation, preserves aspect ratio, targets WebP, bounds quality/resolution iterations and rejects anything above **250 KiB** after compression. Normal inputs: maximum **4 MiB** to remain within the Vercel function request limit. Standard output bounds: 1280×1280, quality floor 60, 10-second subprocess timeout and 45-second overall processing deadline. The static FFmpeg executable is an npm dependency and explicitly included in Next output tracing.

The Neon table stores only processed WebP bytes plus metadata, with independent byte-length/check constraints. Original files never enter the database. Content create/update validates replacement image references on the server, preventing clients from bypassing the upload UI with raw external URLs. Existing unchanged legacy references remain readable; new raw URLs are rejected. Static imported person portraits must also be local, actual WebP and within the byte ceiling.

Draft media requires a valid scoped staff session with password change completed. Anonymous media reads require an exact image reference in a currently published snapshot. Public media revalidates so an unpublish is not masked by a year-long cache. Asset URLs are random IDs, but unpredictability is not treated as authorization. Image storage is Neon `bytea`, not unconfigured R2 or ephemeral server files. Storage/traffic still consume the database provider's plan quota; compression does not make storage unlimited.

## Isolated Preview rollout

A separate Neon branch `content-studio-preview` was created in project `dawn-cell-72156703`; branch ID `br-shiny-band-bgi27f3b`. Additive migrations 003/004 and the leadership/Store import were applied there only. Local Manus Preview uses this branch. Production content and recruitment/Supabase were not modified. Owner account/password was inherited without resetting credentials.

Scripts: `scripts/migrate-content-scopes.ts`, `scripts/compress-leadership-portraits.ts`, `scripts/import-leadership-content.ts`. The migration/import scripts refuse non-preview databases by default; deliberate production rollout requires a reviewed migration/import step. Do not merge the Preview database into production wholesale: it may contain isolated test history. No test events should remain published or persisted after HTTP verification.

## Verification notes

Public people filtering now agrees with publication validation: a confirmed role and committee do not require an invented personal quote. HTTP SSR shows 43 cards. A focused regression pass at 1440px and 390px confirmed no horizontal overflow, body-portal placement above transformed/overflow-hidden cards, background `inert`, trapped focus, Escape close and restored trigger focus. CMS editor, preview and confirmation dialogs also use scoped initial focus/background inert/Tab containment. All 81 pure checks pass, including actual FFmpeg processing tests.

Vercel has a **Secret** `CONTENT_DATABASE_URL` override scoped only to Preview branch `feat/editorial-content-studio`; the original Production+Preview global variable remains unchanged. `ffmpeg-static` is externalized from Turbopack to retain its actual package-relative executable path, and its binary is traced into deployment output. Upload declares `maxDuration=60`; application processing itself remains bounded to 45 seconds. Current production schema/import are still the separate deliberate rollout step described above.

The local isolated HTTP integration run passed 54 assertions, including an exact 4 MiB input compressed before persistence, real WebP-only DB bytes under 250 KiB, scoped draft media, anonymous published media, unpublish access revocation and session revocation on department change. Fixture users, entries, sessions and media are removed in finally cleanup. A production build and Vercel deployment are separate evidence, not implied by local tests.

A focused navigation regression check authenticated the real Owner with the unchanged private selected password, confirmed the sidebar renders its eight scoped items with no document overflow at 1440px/390px, switched sections from the sidebar, opened and closed the mobile drawer (focus moved in, Escape returned focus to the menu button, selecting a section closed it), verified `/admin/team` shares the same chrome, then opened an unsaved Event editor and confirmed focus containment. No content was saved. Owner sign-out returned 200, and no client errors were reported.

Expanded isolated HTTP verification passed **73 checks**, adding PR sponsor allow/other-resource deny coverage, OC cross-kind denial, HR non-Store page denial, null-department fail-closed behavior, and raw external image POST/PATCH bypass rejection. The reusable script passes scoped ESLint and TypeScript. No fixture records remain after its final cleanup.

### Production merge prerequisite

Before deploying this feature to production, apply additive migrations `003_departments.sql` and `004_content_media.sql` to the production **content** database, then deliberately import the reviewed leadership/Store baseline if desired. Production still uses its original Neon main branch. Do not point production at the isolated Preview branch and do not apply these migrations to recruitment Supabase. Existing non-owner accounts must receive an explicit department; until then they fail closed. The baseline import is idempotent and skips existing records rather than overwriting Owner edits. Passwords are not changed by either rollout script.

Final local production build passed after the FFmpeg external-package and media UUID fixes. Commit `c52fd60846a6231d00b7a682943bf0b3c028e5e8` was pushed to `feat/editorial-content-studio` and [PR #5](https://github.com/TheSeifDev/it-club/pull/5) updated. This is a user-repository feature commit, not a Manus checkpoint or production publication.

### Confirmed Vercel runtime

Preview deployment `4hBz2N4pe3swM5Ua7t77k1WvQZ71` for feature commit `c52fd60` completed successfully. A focused same-origin API check on that actual Vercel Preview authenticated the unchanged real Owner (200), confirmed 43 CMS people, uploaded a test image through packaged FFmpeg (201), received `image/webp`, 900×1200, **82,408 bytes**, read the draft privately (200), signed out (200), then received anonymous404 for that unpublished media. The exact test media row was deleted from the guarded Preview database afterward. No test content was published, and production/recruitment were untouched.
