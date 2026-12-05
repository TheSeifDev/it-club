# IT Club Public Site — Claude Playbook

> Project-specific guide for Claude Code. Treat source code and current user instructions as authoritative; use this file to orient, then verify actual files before changing behavior.

## Product and visual direction

The site is the public home and portfolio of IT Club: it should communicate the community, its tracks, real activities, partners and practical work. The approved inner-page direction is editorial and kinetic, informed by Attio Offsite and Awwwards animation references. Pages should each have a distinct visual idea rather than repeat a generic SaaS template. The home page has its own established hero and editorial structure; do not replace it while working on an inner page.

- English is primary, with short natural Arabic labels/subtitles where useful. Do not create a separate Arabic-only site.
- Brand palette: Night `#05070a`, Night-2 `#0a1016`, Night-3 `#111a22`, Ink `#f1f6f5`, Teal `#28cdb7`, Teal Ink `#52e8d1`; retain the six distinct track colors where relevant.
- Prefer full-width composition, controlled typography, cinematic negative space, light glass surfaces and modest radii. Remove decorative borders/hairlines rather than adding them by default.
- Avoid decorative icon clutter. Use typography, numbers, arrows, initials, photos and real content; retain only controls whose function needs a visible label or accessible name.
- Build UI with the project's Tailwind utilities. Do not introduce a new CSS file or CSS module for styling unless the user specifically authorizes it and the current architecture requires it.
- Keep motion smooth and legible: avoid scroll-jank, competing pinned timelines, permanently faded body copy and motion that hides content when JavaScript fails. Respect reduced motion and touch/compact layouts.

## Current state and immediate open request

The latest code visible in this workspace is `eeaf3e1` on local `main`. The prior GitHub PR #3 was reported merged, but local Manus and GitHub histories may differ; inspect the remote before synchronization. `/competitions` does not yet exist. The immediate requested task is to create an Awwwards-level competitions + hackathons page and connect it to navigation, route transitions and tests.

Current public routes found in `app/`: `/`, `/about`, `/community`, `/tracks`, `/events`, `/store`, `/sponsors`, `/alumni`, `/contact`, `/register`, `/student`, `/interview` plus privacy/terms and nested routes. Verify the actual tree; never assume this list is exhaustive.

## Key architecture

| Concern | Source of truth |
|---|---|
| App Router pages and server/client boundary | `app/**` |
| Global shell, header/footer and transition | `src/components/site/SiteUI.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`, `PublicPageTransition.tsx` |
| Editorial primitives for inner pages | `src/components/site/editorial/kit.tsx` |
| Editorial GSAP behavior | `src/components/site/motion/editorial-pages.ts` |
| Public navigation | `lib/ui/site-navigation.ts` |
| Public route transition allowlist and destination labels | `lib/ui/page-transition.ts`; tests in `tests/page-transition.test.ts` |
| Content schema | `lib/site-content/types.ts` |
| Public content/date helpers | `src/components/site/content-utils.*` (inspect exact extension) |
| Board member image roster | `lib/ui/board-roster.ts`; board photos manifest `lib/ui/board-photos.ts` |
| Store business rules | `lib/store/catalog.ts` |
| Store reservation endpoint/form | `app/api/store/reserve/route.ts`, `src/components/store/StoreReservation.tsx` |
| Existing Store integration guide | `docs/store-reservations-sheet.md` |

The editorial kit exports `Meta`, `Chars`, `KLine`, `KTile`, `MaskLines`, `Marquee`, `Pill`, `TextLink`, `ChapterRow`, `ScrollCue`, `Grain`, and the `kit` class map. Prefer these before creating one-off primitives. `app/events/page.tsx` is the nearest page example for hero, chapter rhythm, event listings, honest empty state and marquee.

## Motion hooks available

The shared motion engine activates inside `[data-editorial-page]`. Existing selectors include:

- Kinetic titles: `data-k-title`, `data-k-char`, `data-k-tile`; split/side motion: `data-k-spread`, `data-k-side`, `data-k-sink`.
- Fade/reveal and visual rhythms: `data-k-fade`, `data-v-marquee`, `data-clip`, `data-clip-inner`, `data-parallax`.
- Scroll choreography: `data-rise-group`, `data-rise`, `data-stack`, `data-stack-card`, `data-stack-body`, `data-stack-photo`, `data-spin`.
- Scroll text: `data-fill` with CSS variables `--fill`, `--fill-ink`, `--stroke`; `data-count`, `data-count-pad`, `data-tint`.
- Printed/photo and typography details: `data-print-table`, `data-print`, `data-line-mask`, `data-line`, `data-magnetic`, `data-cursor`.

Inspect the implementation and a current page before reusing any selector. Keep server components unless interactivity truly requires client state. For a new isolated widget, scope GSAP context to the component/page, clean up listeners/ScrollTriggers, and provide a non-animated readable state. Do not import the full motion engine into a component just for one hover.

## Data and content integrity

`ContentData` has string fields including `title`, `summary`, `body`, `arabicTitle`, `date`, `time`, `location`, `category` and `href`; `ContentEntry` has kind/status, sort order, featured, publication windows, revision and data. Public reads must use the public publication snapshot, not drafts. Read `docs/content-contract.md` and `docs/site-content-backend.md` before touching CMS or public event logic.

Never invent competition results, winners, sponsor relationships, quotes, event dates, attendance metrics, awards or member responsibilities. `src/data/events.ts` contains older seed data and is not reliable proof of a current event. If no verified public event exists, render a designed but truthful TBA/empty state. Keep claims traceable to published content or user-approved sources.

## Store and privacy boundary

The Store is a reservation flow, not a shopping cart or payment checkout. Current configured product assumptions in code include Edition A at 250 EGP and a conditional ID + lanyard Edition B; open confirmations and integration setup are listed in `docs/claude-handoff.md`. Photos and payment screenshots are handed off through WhatsApp, not uploaded to the public website. Never add credentials to Git, client bundles, examples or this documentation. Do not imply an order/payment was completed when it is only reserved or sent for review. Read `docs/store-reservations-sheet.md` before changing its Apps Script contract.

## Implementation workflow

1. Read `AGENTS.md`, this guide and the exact target page/component/tests. Follow the applicable Next.js agent instructions; check the installed Next.js docs under `node_modules/next/dist/docs/` before relying on framework behavior.
2. Confirm whether the requested change affects navigation, page-transition allowlists/labels, route manifest, CMS/data types, APIs, or just presentation. Avoid unrelated refactors.
3. Preserve visual system, accessibility, keyboard operation, reduced motion, focus states, responsive behavior and truthful content. Check for horizontal overflow at narrow widths when tools are available.
4. Add/update pure tests when changing pure route, content or reservation logic. Do not mock a business success where an integration is unconfigured.
5. Run focused and then project checks as feasible: `npx tsc --noEmit -p .`; `npx eslint app src lib --quiet`; `npm run -s test:pure`; `npm run -s build`; `git diff --check`.
6. Summarize exact files, checks, unverified assumptions and outstanding integrations. Do not claim a deployment, PR merge or real-world test without evidence.

## Git and delivery

The repository histories may be split between the Manus workspace and the GitHub clone. Inspect `git status`, `git log`, `git remote -v` and the actual GitHub branch/PR before syncing. Never force-push, overwrite remote history, alter production data or publish a deployment without the user's applicable authorization. Do not include secrets in a commit.

## Read next when needed

- Inner-page composition: `app/events/page.tsx`, `src/components/site/editorial/kit.tsx`.
- Content/CMS changes: `docs/content-contract.md`, `docs/site-content-backend.md`.
- Motion selector semantics: `src/components/site/motion/editorial-pages.ts`.
- Reservation integration: `docs/store-reservations-sheet.md`.
- Historical redesign record: `docs/redesign-handoff.md` (long and partly historical; verify every detail in source before relying on it).
