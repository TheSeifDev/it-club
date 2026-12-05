---
name: itclub-public-site
description: Build or refine public-facing pages for the IT Club Next.js site. Use for page design, editorial layouts, Tailwind styling, GSAP motion, navigation, responsive behavior, or route transitions in this repository.
---

# IT Club Public Site

Use this skill when changing the public IT Club website. Start by reading `docs/club-site-playbook.md`, `docs/claude-handoff.md`, and `AGENTS.md`. Read the actual target page and shared components before coding. The source code is authoritative over old handoff notes.

## Product/design rules

- Make each page tell its own story in an editorial, Attio Offsite/Awwwards-inspired style; do not copy one section template across all pages.
- Use Night/Ink/Teal tokens, preserve track-specific colors, use English-first content with concise natural Arabic accents, and favor full-width typographic composition.
- Keep radii modest; avoid unnecessary outlines, hairlines, cards and decorative icons. Prefer typography, image, number, texture and real data.
- Use Tailwind utilities and existing primitives. Avoid new CSS files/modules unless explicitly requested and justified by the repository architecture.
- Keep content readable without motion. Respect `prefers-reduced-motion`, mobile/touch layouts, keyboard/focus behavior and semantic HTML. Stop/clean up GSAP work on unmount and avoid competing ScrollTriggers.

## Workflow

1. Verify the route and inspect `app/events/page.tsx`, `src/components/site/editorial/kit.tsx`, and `src/components/site/motion/editorial-pages.ts` when building an inner page. Check analogous pages only for reusable behavior, not as a requirement to duplicate their composition.
2. Keep pages server-rendered by default; isolate client components to interactions that require client state or browser APIs.
3. When adding a public route, update `lib/ui/site-navigation.ts` if it belongs in navigation; update `lib/ui/page-transition.ts` allowlist and bilingual `EXTRA_LABELS`; extend `tests/page-transition.test.ts` and navigation tests as applicable. Update `public/manus-routes.json` if present.
4. Use public, verified content only. Do not invent events, competition dates/results, winners, metrics, member duties, quotes or sponsors. Render a composed, honest empty state if data is absent.
5. Run the focused tests, then `npx tsc --noEmit -p .`, `npx eslint app src lib --quiet`, `npm run -s test:pure`, `npm run -s build`, and `git diff --check` as applicable. State clearly which checks actually ran.
6. Inspect `git status` and remote history before Git operations. Never force-push or claim production deployment/merge without confirming it.

## Existing building blocks

The editorial kit exports `Meta`, `Chars`, `KLine`, `KTile`, `MaskLines`, `Marquee`, `Pill`, `TextLink`, `ChapterRow`, `ScrollCue`, `Grain` and `kit`. The motion engine uses `data-editorial-page` plus selectors such as `data-k-title`, `data-k-char`, `data-k-tile`, `data-k-spread`, `data-v-marquee`, `data-clip`, `data-rise`, `data-fill`, `data-stack`, `data-print`, `data-line-mask`, `data-magnetic` and `data-cursor`. Verify details and current behavior in source before using them.

For the pending `/competitions` work, read `docs/claude-handoff.md` first. The route is not present in the observed tree; connect it to navigation, the public route transition and tests. Filter only published events and use an honest TBA state when none match. The old seed in `src/data/events.ts` is not evidence of current competitions.
