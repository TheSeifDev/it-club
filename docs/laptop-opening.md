# Laptop opening — home page

The first full-document visit to `/` in a tab/session opens on a centred, dark laptop inspired by the supplied reference. The laptop is CSS geometry, not a raster asset: no new image download, no background grid, no added video file. A terminal-style black screen carries the club wordmark; a white cursor moves onto it and presses.

## Sequence

| Time after hydration | State |
| --- | --- |
| 0–0.65 s | Laptop settles into place; two terminal lines appear. |
| 0.8–1.6 s | Cursor moves to the display and compresses on the simulated click. |
| 1.62 s | The existing muted hero video starts; the black display dissolves and the laptop begins enlarging in the same timeline position. |
| 1.62–3.27 s | Bezel and film open together. Each animation update measures the actual transformed display and clips the film to its visible rectangle; portrait phones and wide desktops both end edge-to-edge. |
| 3.27–3.45 s | Screen covers the viewport, bezel has left all edges, then the opening relinquishes its fixed layer. The hero title/supporting text enter above the continuing film. |

`HomePreloader` borrows the existing hero film layer and its existing `HTMLVideoElement` for the opening. It never inserts another player, clones the media, resets `currentTime` or swaps sources. The film temporarily sits between the opening backdrop and the laptop rim. The sticky stacking context is released only while `html.itc-preloading` is present; after completion the film returns to its usual absolute full-bleed layer. The previous inline title tile was removed so the end cannot snap back to a small rectangle. The existing scroll scene now moves the hero typography and reveals its statement over the full-bleed film.

## Resilience and access

The inline boot script is home-only and keyed to `itc-laptop-intro-v1` in session storage. Repeat visits and client-side navigation do not replay it. Reduced-motion and no-JavaScript visits skip the scene and keep the static, readable hero. Storage being blocked does not strand the page. The inline 6.5-second watchdog releases the opening even if hydration never arrives; the compressed hero poster remains available if playback fails.

A visible **Skip intro** button and Escape finish immediately. Resize/orientation changes, a hidden tab and a live reduced-motion change also settle rather than keeping stale geometry. The underlying home content, header and footer are inert only during the opening, Lenis is stopped/restarted, the site cursor is hidden in favour of the decorative pointer, and focus is restored if the skip control was used. Completion is idempotent; StrictMode and route cleanup restore owned properties and interaction. The pause/play control returns after the opening.

## Verification

Five deterministic geometry tests cover film fit, all-edge bezel coverage on portrait phones, ultrawide screens, fractional coordinates and zero-size guards. The complete pure suite contains 86 passing checks. Browser QA at 1440×1000 and 390×844 checks that the film is paused before the click, advances during the zoom, returns to an unclipped absolute layer without restarting, leaves no horizontal overflow or inert/scroll lock, emits completion once and skips a repeat visit. Separate browser scenarios cover Skip, Escape, resize, live reduced motion, video failure, blocked storage, initial reduced motion, no JavaScript and hydration watchdog recovery.
