# Laptop opening — home page

The first full-document visit to `/` in a tab/session opens on a very small, centred dark laptop. Its lid is 130–240 CSS pixels wide on desktop (18vw, clamped) and 34vw on phones (114px minimum). The black display carries the existing `/logo.webp`, not the words “IT Club”. The laptop itself is CSS geometry: no background grid, extra movie or newly generated image asset. A white cursor moves onto the display and presses.

## Sequence

| Time after hydration | State |
| --- | --- |
| 0–0.65 s | Small laptop and its centred logo settle into place. |
| 0.85–1.8 s | Cursor approaches the display and compresses on the simulated click. |
| 1.8 s | The existing muted hero video starts; the black display dissolves and the laptop begins enlarging at the same timeline position. |
| 1.8–6.4 s | A deliberate 4.6-second zoom enlarges the bezel and live film together. Each animation update measures the actual transformed display and clips the film to its visible rectangle. Portrait phones and wide desktops both end edge-to-edge. |
| 6.4–6.58 s | Screen covers the viewport and the bezel has left all edges. The opening relinquishes its fixed layer; the hero title and supporting text enter above the continuing film. |

`HomePreloader` borrows the existing hero film layer and its existing `HTMLVideoElement`. It never inserts another player, clones the media, resets `currentTime` or swaps sources. The film temporarily sits between the opening backdrop and laptop rim. Its container stacking context is released only while `html.itc-preloading` is present; after completion the film returns to its usual absolute full-bleed layer.

## One-stage hero

The hero is a single viewport-height editorial composition, with a 620px minimum for short screens. The large central “IT Club” wordmark has been removed. “Build beyond / the classroom.” is left-aligned, with a small IT CLUB / BATU eyebrow, concise introduction and adjacent links to Community and Tracks. The full-bleed film has room on the right. A directional gradient protects text contrast and fades in during the final 0.7 seconds of the laptop zoom, so there is no sudden shading change at handoff. On phones the copy sits lower with a stronger bottom gradient, leaving the upper film visible. The footer carries the club identity, Arabic accent, About scroll link and desktop location.

It scrolls away normally into About. There is no 250svh hero runway, sticky scroll stage, split/disappearing main heading, rotating tagline or second statement overlay. Entrance animation reveals two fixed headline lines, then description and actions. The existing video node, small logo-led laptop and 4.6-second zoom remain unchanged.

## Resilience and access

The inline boot script is home-only and keyed to `itc-laptop-intro-v2` in session storage. The version change lets returning preview visitors see this revised opening once. Repeat visits and client-side navigation do not replay it. Reduced-motion and no-JavaScript visits skip the scene and keep the static, readable hero. Storage being blocked does not strand the page. A 10.5-second watchdog leaves sufficient time for the slower opening while releasing it if hydration never arrives; the compressed hero poster remains available if playback fails.

A visible **Skip intro** button and Escape finish immediately. Resize/orientation changes, a hidden tab and a live reduced-motion change also settle rather than keeping stale geometry. The underlying home content, header and footer are inert only during the opening, Lenis is stopped/restarted, the site cursor is hidden in favour of the decorative pointer, and focus is restored if the skip control was used. Completion is idempotent; StrictMode and route cleanup restore owned properties and interaction. The pause/play control returns after the opening.

## Verification

Five deterministic geometry tests cover film fit, all-edge bezel coverage on portrait phones, ultrawide screens, fractional coordinates and zero-size guards. The pure suite contains 86 checks. Browser QA at 1440×1000 and 390×844 checks the small initial display, the existing logo, the absence of a second hero stage, playback starting at the click, the longer zoom, the unclipped same-player handoff, no horizontal overflow or inert/scroll lock, one completion event and repeat-visit skipping. Recovery scenarios cover Skip, Escape, resize, live reduced motion, video failure, blocked storage, initial reduced motion, no JavaScript and hydration watchdog recovery.
