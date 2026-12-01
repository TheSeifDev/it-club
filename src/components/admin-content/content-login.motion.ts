import { gsap } from "gsap";

export function setupContentLoginMotion(root: HTMLElement) {
  const context = gsap.context(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const titleLines = root.querySelectorAll<HTMLElement>("[data-login-title-line]");
      const reveals = root.querySelectorAll<HTMLElement>("[data-login-reveal]");
      const fields = root.querySelectorAll<HTMLElement>("[data-login-field]");
      const rail = root.querySelector<HTMLElement>("[data-login-rail]");
      const formSurface = root.querySelector<HTMLElement>("[data-login-form-surface]");
      const submit = root.querySelector<HTMLElement>("[data-login-submit]");
      const arrow = root.querySelector<HTMLElement>("[data-login-submit-arrow]");
      const art = root.querySelector<HTMLElement>("[data-login-art]");

      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .fromTo(rail, { x: -12, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 }, 0)
        .fromTo(formSurface, { y: 24 }, { y: 0, duration: 0.9 }, 0)
        .fromTo(titleLines, { yPercent: 108 }, { yPercent: 0, duration: 1.05, stagger: 0.08, ease: "power4.out" }, 0.12)
        .fromTo(reveals, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, stagger: 0.045 }, 0.42)
        .fromTo(fields, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08 }, 0.52);

      let removePointerListeners = () => {};
      if (art && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const xTo = gsap.quickTo(art, "x", { duration: 0.7, ease: "power3.out" });
        const yTo = gsap.quickTo(art, "y", { duration: 0.7, ease: "power3.out" });
        const onPointerMove = (event: PointerEvent) => {
          const bounds = root.getBoundingClientRect();
          xTo((event.clientX - bounds.left - bounds.width / 2) * 0.018);
          yTo((event.clientY - bounds.top - bounds.height / 2) * 0.012);
        };
        const onPointerLeave = () => {
          xTo(0);
          yTo(0);
        };
        root.addEventListener("pointermove", onPointerMove, { passive: true });
        root.addEventListener("pointerleave", onPointerLeave, { passive: true });
        removePointerListeners = () => {
          root.removeEventListener("pointermove", onPointerMove);
          root.removeEventListener("pointerleave", onPointerLeave);
        };
      }

      const onSubmitEnter = () => {
        if (submit && arrow) gsap.to(arrow, { x: 5, duration: 0.28, ease: "power2.out", overwrite: true });
      };
      const onSubmitLeave = () => {
        if (arrow) gsap.to(arrow, { x: 0, duration: 0.35, ease: "power2.out", overwrite: true });
      };
      submit?.addEventListener("pointerenter", onSubmitEnter);
      submit?.addEventListener("pointerleave", onSubmitLeave);

      return () => {
        removePointerListeners();
        submit?.removeEventListener("pointerenter", onSubmitEnter);
        submit?.removeEventListener("pointerleave", onSubmitLeave);
      };
    });

    return () => media.revert();
  }, root);

  return () => context.revert();
}
