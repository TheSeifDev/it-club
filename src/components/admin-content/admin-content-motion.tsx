"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";

type DashboardMotionProps = {
  sectionKey: string;
  listKey: string;
  editorOpen: boolean;
};

/** Independent contexts keep editor interactions from replaying the workspace. */
export function DashboardMotion({ sectionKey, listKey, editorOpen }: DashboardMotionProps) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-admin-shell]");
    if (!root) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const desktop = window.matchMedia("(min-width: 701px)").matches;
        const intro = root.querySelector<HTMLElement>("[data-dashboard-intro]");
        const headings = root.querySelectorAll<HTMLElement>("[data-dashboard-heading]");
        const activeNav = root.querySelector<HTMLElement>("[aria-current='page']");
        const rows = root.querySelectorAll<HTMLElement>("[data-dashboard-row]");
        if (intro) gsap.from(intro, { y: desktop ? 18 : 10, duration: .72, ease: "power3.out" });
        if (headings.length) {
          gsap.fromTo(headings,
            { clipPath: "inset(0 0 100% 0)", y: desktop ? 14 : 8 },
            { clipPath: "inset(0 0 0% 0)", y: 0, duration: desktop ? .82 : .5, stagger: .08, ease: "power3.out" },
          );
        }
        if (activeNav) gsap.fromTo(activeNav, { x: -5 }, { x: 0, duration: .38, ease: "power2.out" });
        if (rows.length) gsap.from(rows, { y: desktop ? 12 : 6, duration: desktop ? .5 : .32, stagger: desktop ? .045 : .025, ease: "power2.out" });
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [listKey, sectionKey]);

  useLayoutEffect(() => {
    if (!editorOpen) return;
    const root = document.querySelector<HTMLElement>("[data-admin-shell]");
    if (!root) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const editor = root.querySelector<HTMLElement>("[data-dashboard-editor]");
        if (!editor) return;
        const desktop = window.matchMedia("(min-width: 701px)").matches;
        gsap.fromTo(editor,
          { x: desktop ? 30 : 14, rotationY: desktop ? 1.2 : 0, transformPerspective: 900 },
          { x: 0, rotationY: 0, duration: desktop ? .62 : .38, ease: "power3.out" },
        );
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [editorOpen, sectionKey]);

  return null;
}
