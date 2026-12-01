"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";

type DashboardMotionProps = {
  sectionKey: string;
  listKey: string;
  editorOpen: boolean;
};

/**
 * Dashboard-only choreography. The DOM remains fully visible without this enhancement;
 * transforms are additive and the context is reverted whenever the collection changes.
 */
export function DashboardMotion({ sectionKey, listKey, editorOpen }: DashboardMotionProps) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-admin-shell]");
    if (!root) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          editorial: "(min-width: 701px)",
        },
        (mediaContext) => {
          const conditions = mediaContext.conditions as { motion?: boolean; editorial?: boolean } | undefined;
          const reduced = !conditions?.motion;
          const editorial = Boolean(conditions?.editorial);
          const intro = root.querySelector<HTMLElement>("[data-dashboard-intro]");
          const activeNav = root.querySelector<HTMLElement>("[aria-current='page']");
          const rows = root.querySelectorAll<HTMLElement>("[data-dashboard-row]");
          const editor = root.querySelector<HTMLElement>("[data-dashboard-editor]");

          if (reduced) {
            gsap.set([intro, activeNav, rows, editor].filter(Boolean), { clearProps: "transform" });
            return () => undefined;
          }

          if (intro) {
            gsap.from(intro, {
              y: editorial ? 18 : 10,
              duration: editorial ? 0.72 : 0.45,
              ease: "power3.out",
              overwrite: "auto",
            });
          }

          if (activeNav) {
            gsap.fromTo(activeNav, { x: -5 }, { x: 0, duration: 0.38, ease: "power2.out", overwrite: "auto" });
          }

          if (rows.length) {
            gsap.from(rows, {
              y: editorial ? 12 : 6,
              duration: editorial ? 0.5 : 0.32,
              stagger: editorial ? 0.045 : 0.025,
              ease: "power2.out",
              overwrite: "auto",
            });
          }

          if (editor) {
            gsap.from(editor, {
              x: editorial ? 30 : 14,
              duration: editorial ? 0.58 : 0.35,
              ease: "power3.out",
              overwrite: "auto",
            });
          }

          return () => undefined;
        },
      );

      return () => media.revert();
    }, root);

    return () => context.revert();
  }, [editorOpen, listKey, sectionKey]);

  return null;
}
