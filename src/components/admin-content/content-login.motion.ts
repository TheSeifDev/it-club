import { gsap } from "gsap";

export function setupContentLoginMotion(root: HTMLElement) {
  const context = gsap.context(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const titleLines = root.querySelectorAll<HTMLElement>("[data-login-title-line]");
      const reveals = root.querySelectorAll<HTMLElement>("[data-login-reveal]");
      const fields = root.querySelectorAll<HTMLElement>("[data-login-field]");
      const chips = root.querySelectorAll<HTMLElement>("[data-login-chip]");
      const formSurface = root.querySelector<HTMLElement>("[data-login-form-surface]");
      const depthLayers = root.querySelectorAll<HTMLElement>("[data-login-depth]");
      const submit = root.querySelector<HTMLElement>("[data-login-submit]");
      const arrow = root.querySelector<HTMLElement>("[data-login-submit-arrow]");

      gsap.set(titleLines, { yPercent: 112 });
      gsap.set([...reveals, ...fields, ...chips], { opacity: 0, y: 16 });
      gsap.set(formSurface, { opacity: 0, y: 28 });

      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .to(formSurface, { opacity: 1, y: 0, duration: 0.78 }, 0)
        .to(titleLines, { yPercent: 0, duration: 1.05, stagger: 0.09, ease: "power4.out" }, 0.1)
        .to(reveals, { opacity: 1, y: 0, duration: 0.62, stagger: 0.045 }, 0.34)
        .to(fields, { opacity: 1, y: 0, duration: 0.52, stagger: 0.08 }, 0.5)
        .to(chips, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "back.out(1.4)" }, 0.62);

      const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
      let removePointerListeners = () => {};

      if (pointerQuery.matches && depthLayers.length) {
        const xTos = Array.from(depthLayers, (layer, index) =>
          gsap.quickTo(layer, "x", { duration: 0.8 + index * 0.08, ease: "power3.out" }),
        );
        const yTos = Array.from(depthLayers, (layer, index) =>
          gsap.quickTo(layer, "y", { duration: 0.8 + index * 0.08, ease: "power3.out" }),
        );
        const onPointerMove = (event: PointerEvent) => {
          const bounds = root.getBoundingClientRect();
          const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
          const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
          xTos.forEach((move, index) => move(x * (index ? 7 : 11)));
          yTos.forEach((move, index) => move(y * (index ? 5 : 8)));
        };
        const onPointerLeave = () => {
          xTos.forEach((move) => move(0));
          yTos.forEach((move) => move(0));
        };
        root.addEventListener("pointermove", onPointerMove, { passive: true });
        root.addEventListener("pointerleave", onPointerLeave, { passive: true });
        removePointerListeners = () => {
          root.removeEventListener("pointermove", onPointerMove);
          root.removeEventListener("pointerleave", onPointerLeave);
        };
      }

      const arrowTo = arrow
        ? gsap.quickTo(arrow, "x", { duration: 0.28, ease: "power2.out" })
        : undefined;
      // quickTo tweens were created in this media context; callbacks create no new tweens.
      const onSubmitEnter = () => arrowTo?.(5);
      const onSubmitLeave = () => arrowTo?.(0);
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
