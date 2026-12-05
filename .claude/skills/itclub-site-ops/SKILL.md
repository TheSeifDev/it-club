---
name: itclub-site-ops
description: Maintain IT Club site content flows, CMS/publication behavior, event and board data, and Store reservation integrations. Use when changing schemas, public content queries, admin content APIs, Apps Script, WhatsApp handoff, or related tests.
---

# IT Club Content and Operations

Use this skill for CMS, content integrity, public data queries, board/event records and the Store reservation flow. Before changes, read `docs/club-site-playbook.md`, `AGENTS.md`, and the relevant contract below. Verify actual code and environment; never infer configured secrets from examples.

## Required contracts by task

- CMS schema/publication/admin API: `docs/content-contract.md` and `docs/site-content-backend.md`; inspect `lib/site-content/types.ts` and `lib/site-content/public.ts`.
- Event/competition content: inspect `app/events/page.tsx`, current public content helpers and the publication snapshot. Treat `src/data/events.ts` as historical seed, not verified current event truth.
- Board/member presentation: inspect `lib/ui/board-roster.ts`, `lib/ui/board-photos.ts` and source attribution before changing names, roles or committee membership.
- Store booking/Sheet/WhatsApp: read `docs/store-reservations-sheet.md`, `lib/store/catalog.ts`, `app/api/store/reserve/route.ts` and `src/components/store/StoreReservation.tsx`.

## Non-negotiable data rules

- Public pages read published/publication-snapshot data only; never expose drafts, private inquiries, admin audit data, student identifiers or secrets.
- Never invent an event date, result, prize, winner, metric, sponsor, quote, member responsibility or factual achievement. If verified content is empty, show an explicit truthful empty state.
- Never return fake success when the database, Sheet webhook, WhatsApp destination or storage is unconfigured. Preserve the existing honest error/unavailable contract.
- Treat Store as a reservation, not a cart or checkout. Do not claim that payment, stock, delivery or order acceptance occurred unless an actual verified flow proves it.
- Keep `STORE_SHEET_SECRET`, webhook URLs and phone numbers out of source control, client bundles, logs and documentation. Use the project's protected environment/configuration workflow when the user provides values.
- Personal photos and payment screenshots are intended for WhatsApp handoff; do not add public uploads or persist them to the Sheet unless the user explicitly changes that requirement and privacy handling is defined.

## Workflow

1. Identify whether the change is public-only, admin-only, backend/API, or integration configuration. Limit edits to that boundary and preserve authentication/authorization checks.
2. Read the relevant migration/schema and tests before changing data contracts. Do not apply migrations or write shared/production data during routine local validation.
3. Preserve publication status, explicit owner Publish, revision conflicts, RLS, honeypot and rate-limit protections. Avoid seed import at startup or fallback that can resurrect archived content.
4. For pure validation/formatting/business logic, add focused tests using sanitized fixture data. Do not include real student IDs, photos, payment proofs or credentials.
5. Run `npx tsc --noEmit -p .`, `npx eslint app src lib --quiet`, `npm run -s test:pure`, `npm run -s build`, and `git diff --check` as applicable. Do not describe an unconfigured integration as end-to-end tested.
6. Report precisely what data and integrations were/weren't exercised; keep user-provided configuration private and never publish production changes without authorization.

## Current known open integrations

The continuation notes in `docs/claude-handoff.md` list pending WhatsApp/Apps Script setup and unresolved Store confirmations. Treat those as pending until fresh evidence or user confirmation arrives. The Google Sheet was reported readable through a public link; do not broaden or preserve public access unnecessarily. Never store the Sheet ID, webhook secret or WhatsApp number in browser-visible code.
