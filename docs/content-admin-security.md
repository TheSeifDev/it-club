# IT Club content studio — setup and security

## Independent content system

The new content dashboard uses Neon project `it-club`, project ID `dawn-cell-72156703`, database `itclub`. The two content migrations have been applied to that new database. Previously public boards, tracks and sponsors have been imported (6 boards, 6 tracks, 2 sponsors). Draft source members and events were not published. Recruitment Supabase authentication and student/interviewer data remain unchanged. No unidentified legacy database content was migrated.

`CONTENT_DATABASE_URL` is server-only. It has no generic `DATABASE_URL` fallback. Remote PostgreSQL connections require validated TLS. Never place the connection string or account passwords in a `NEXT_PUBLIC_*` variable or commit them to Git.

## Accounts and sessions

The Owner account is `seif.tanjiro@gmail.com`. The Owner's selected password was set and verified privately without storing it in source; no reset is needed. Collaborator temporary passwords expire after 24 hours and must be changed before accessing content or account APIs.

`/admin/login` is independent from recruitment login. There is no public content signup. The Owner creates Editor and Publisher accounts from `/admin/team`; credentials are displayed once and shared manually. The owner can change roles, disable/enable accounts, and reset collaborator passwords. Owner accounts cannot be granted or altered through that UI.

Editors read/create/save drafts and upload images. Publishers additionally publish, unpublish and archive content. Owners have content and account management rights. Every API request resolves current enabled membership from Neon; client role flags are not authoritative. Content membership never grants recruitment privileges.

Passwords use salted scrypt (`N=32768`, `r=8`, `p=3`) and are bounded to 128 characters. Session cookies contain opaque 32-byte random tokens; Neon stores only SHA-256 digests. Sessions expire after 12 hours. Password changes atomically revoke all old sessions and issue a new token. Changing an already active password requires the current password. Disabling an account or resetting its password atomically revokes its sessions; re-enabling it does not revive them.

## Origin, cookies and rate limits

Mutations require a positive, exact Origin/Referer match and reject cross-site fetch metadata or requests without origin evidence. Accepted origins are the request URL origin and explicitly configured `CONTENT_APP_BASE_URL`/`APP_BASE_URL`. Do not trust arbitrary forwarded host headers. Configure `CONTENT_APP_BASE_URL` to the actual public HTTPS origin for reverse-proxied Preview and production. Keep recruitment's `APP_BASE_URL` intact when those origins differ.

Set `NEXT_PUBLIC_PREVIEW_MODE=true` only for embedded HTTPS Preview; cookies use `SameSite=None; Secure` there. Ordinary production uses `SameSite=Lax; Secure`. Browser third-party-cookie policies may still restrict embedded login. No Preview user or auth bypass exists.

Login limits persist in Neon across process restarts: 10 attempts/email and 30 attempts/IP per 15 minutes. Database/limiter failures reject login with a service-unavailable response. IP extraction trusts `X-Forwarded-For` only with `CONTENT_TRUST_PROXY=true`; enable it only when the hosting ingress strips and rewrites caller-supplied values. Otherwise all requests share the conservative `unknown` IP bucket while email limiting remains independent. JSON bodies are bounded while streaming, and private API responses are no-store.

## Content publication

The dashboard keeps private editable records separate from public snapshots. Saving edits to a published item does not change the live snapshot; Publisher/Owner must explicitly publish again. Revision checks reject concurrent stale saves. Publication windows use ISO timestamps and are enforced by public reads. Archive/unpublish remove the snapshot; restore is valid only for archived records and returns them to draft.

`/competitions` uses published events whose trimmed, case-insensitive category is exactly `hackathon`, `hackathons`, `competition`, or `competitions`. The admin Hackathons filter uses the same classification. Dates and locations are optional for an approved undated brief; a supplied date must be an ISO date, not a seasonal or ambiguous claim. The UI does not invent dates, prizes, participant counts or deadlines.

When Neon is configured but unavailable, public reads fail visibly rather than resurrecting seed content. Committed public seed is a source-only fallback when `CONTENT_DATABASE_URL` is absent. `scripts/seed-content-baseline.ts` initializes previously public boards/tracks/sponsors only; it excludes all draft people and events and never overwrites owner edits. The owner-only seed API can import source drafts separately for review.

## Deployment and images

The functional content dashboard was merged through PR #4 by the owner. On 1 December 2026, Vercel project `it-club` was configured with server-only `CONTENT_DATABASE_URL` for production and Preview, `CONTENT_APP_BASE_URL=https://dev.itclub.one` for production, and separate Preview/production cookie modes. `CONTENT_TRUST_PROXY=false` retains conservative rate limiting. Existing recruitment variables were preserved. Production deployment `dpl_2tQvYea2NrQdnSiVEueo2WUxmk2w` from merged main commit `f9a982fbdcb47756f2d79cce76384d267c2770ad` reached READY; real Owner login and sign-out succeeded without changing its password. The subsequent visual redesign remains a separate branch for Preview review, not an automatic production merge. Database secrets exist only in protected deployment settings and ignored local configuration, not source control.

New uploads use mandatory server-side FFmpeg processing before Neon persistence: maximum 4 MiB input and 250 KiB WebP output, with validation, bounded dimensions, timeouts and metadata removal. Only processed bytes reach `content_media`; no R2 credentials are needed. Content create/image-change rejects raw external image URLs, preventing upload bypass. Existing unchanged legacy references remain readable. Public media requires a currently published exact image reference; drafts require scoped staff authorization. See [department and media rollout](content-studio-departments.md) for scope rules, real portrait provenance, isolated Preview schema/import status and production rollout requirements.

The old content-specific Supabase migration is archived in `docs/legacy/` and is not part of Supabase's executable migration discovery path. Do not apply it for the new content system.

## Operator commands

Run commands in the repository using Node 22+. Migrations are in `migrations/content/` and target only the new content database.

```sh
# Initial owner creation on a brand-new database, with credentials supplied privately:
node --env-file=.env.local --experimental-strip-types scripts/bootstrap-content-owner.ts
# Requires CONTENT_OWNER_EMAIL and CONTENT_OWNER_PASSWORD in the process environment.
# One-time bootstrap is serialized and refuses when any Owner already exists.

# Operator-only reset if an existing Owner temporary password expires:
node --env-file=.env.local --experimental-strip-types scripts/reset-content-owner.ts
# Requires explicit CONTENT_OWNER_EMAIL and CONTENT_OWNER_PASSWORD; cannot grant Owner.

# Import previously public baseline data without publishing source drafts:
node --env-file=.env.local --experimental-strip-types scripts/seed-content-baseline.ts

npm run test:pure
npx tsc --noEmit
npm run build
```

`scripts/test-content-http.mjs` is an integration test for a new/unpublished development database. It creates uniquely named temporary users/content and removes only its own fixtures. Do not run it against production: publishing test fixtures is a real database write.
