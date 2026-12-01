"use client";

import { useEffect, useRef } from "react";
import { gsap, motionQueries } from "./motion/gsap";
import { initials } from "@/lib/ui/initials";
import { safePersonImage } from "./people-helpers";
import { CommunityPersonTrigger, type CommunityPerson } from "./CommunityPersonCard";

type Figure = {
  person: CommunityPerson;
  index: string;
  role: string;
  arabicRole: string;
};

function FigureCard({ figure, side }: { figure: Figure; side: "left" | "right" }) {
  const { person } = figure;
  const image = safePersonImage(person.image);
  return (
    <figure data-lead-figure={side} className="group/lead relative m-0 flex min-w-0 flex-col">
      <CommunityPersonTrigger
        person={person}
        className="relative block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-[var(--site-sky-ink)]"
        aria-label={`View ${person.name}'s profile`}
      >
        <span data-lead-frame className="relative block overflow-hidden rounded-[26px] border border-[var(--site-glass-border)] bg-[radial-gradient(ellipse_at_50%_88%,rgba(40,205,183,0.22),transparent_62%),linear-gradient(180deg,rgb(14_22_28_/_0.9),rgb(6_10_14_/_0.96))] shadow-[inset_0_1px_0_var(--site-glass-highlight),0_40px_90px_-60px_rgb(0_0_0_/_0.9)]">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:linear-gradient(rgb(255_255_255_/_0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255_/_0.05)_1px,transparent_1px)] [background-size:64px_64px]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-[clamp(14px,1.6vw,22px)] left-[clamp(14px,1.6vw,22px)] h-6 w-6 border-t border-l border-[rgb(82_232_209_/_0.55)]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-[clamp(14px,1.6vw,22px)] right-[clamp(14px,1.6vw,22px)] h-6 w-6 border-t border-r border-[rgb(82_232_209_/_0.55)]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[clamp(14px,1.6vw,22px)] left-[clamp(14px,1.6vw,22px)] h-6 w-6 border-b border-l border-[rgb(82_232_209_/_0.55)]" />
          <span aria-hidden="true" className="pointer-events-none absolute right-[clamp(14px,1.6vw,22px)] bottom-[clamp(14px,1.6vw,22px)] h-6 w-6 border-r border-b border-[rgb(82_232_209_/_0.55)]" />
          <span className="absolute top-[clamp(16px,1.8vw,26px)] left-[clamp(46px,5vw,70px)] z-[2] text-[.62rem] tracking-[.18em] text-[var(--site-copy)]">{figure.index} / {figure.arabicRole}</span>
          <span className="relative block px-[clamp(8px,1.4vw,20px)] pt-[clamp(26px,3vw,44px)] pb-0">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                data-lead-portrait
                src={image}
                alt={`${person.name}, ${figure.role}`}
                loading={side === "left" ? "eager" : "lazy"}
                decoding="async"
                className="relative z-[1] mx-auto block h-[clamp(340px,45vw,620px)] w-auto max-w-full origin-bottom object-contain object-bottom drop-shadow-[0_30px_44px_rgb(0_0_0_/_0.6)] transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover/lead:scale-[1.035] group-focus-visible/lead:scale-[1.035] motion-reduce:transition-none"
              />
            ) : (
              <span className="relative z-[1] grid h-[clamp(340px,40vw,560px)] place-items-center text-[clamp(5rem,12vw,11rem)] leading-none tracking-[-.09em] text-[var(--site-ink)]">{initials(person.name)}</span>
            )}
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[16%] bg-[linear-gradient(to_top,rgb(5_8_11_/_0.55),transparent)]" />
        </span>
      </CommunityPersonTrigger>

      <figcaption data-lead-caption className="relative z-[2] mt-[clamp(14px,1.6vw,22px)] flex items-end justify-between gap-4 border-t border-[var(--site-glass-border)] pt-[clamp(14px,1.6vw,20px)]">
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-[.62rem] tracking-[.18em] text-[var(--site-sky-ink)]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--site-sky-ink)]" />
            {figure.role.toUpperCase()}
          </span>
          <span data-lead-name className="mt-2 block text-[clamp(1.6rem,2.5vw,2.6rem)] leading-[1.05] font-normal tracking-[-.06em] text-[var(--site-ink)]">{person.name}</span>
        </span>
        <span className="shrink-0 pb-1 text-right text-[.7rem] leading-[1.5] text-[var(--site-copy)]">{person.committee || "IT Club"}<br /><span className="text-[var(--site-sky-ink)]">Profile <span aria-hidden="true">↗</span></span></span>
      </figcaption>
    </figure>
  );
}

export default function LeadershipSpotlight({ head, vice }: { head: CommunityPerson; vice: CommunityPerson }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add(motionQueries.motion, () => {
        const figures = gsap.utils.toArray<HTMLElement>("[data-lead-figure]", scope);
        figures.forEach((figure, index) => {
          const frame = figure.querySelector<HTMLElement>("[data-lead-frame]");
          const portrait = figure.querySelector<HTMLElement>("[data-lead-portrait]");
          const caption = figure.querySelector<HTMLElement>("[data-lead-caption]");
          if (frame) {
            gsap.fromTo(frame,
              { clipPath: "inset(100% 0% 0% 0% round 26px)" },
              {
                clipPath: "inset(0% 0% 0% 0% round 26px)",
                ease: "none",
                scrollTrigger: { trigger: figure, start: "top 92%", end: "top 46%", scrub: 0.6 },
              });
          }
          if (portrait) {
            gsap.fromTo(portrait,
              { yPercent: 14, scale: 1.08 },
              {
                yPercent: 0,
                scale: 1,
                ease: "none",
                scrollTrigger: { trigger: figure, start: "top 92%", end: "bottom 40%", scrub: 0.8 },
              });
          }
          if (caption) {
            gsap.fromTo(caption,
              { y: 46, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.9,
                delay: index * 0.12,
                ease: "power3.out",
                scrollTrigger: { trigger: figure, start: "top 62%", once: true },
              });
          }
        });

        const ghost = scope.querySelector<HTMLElement>("[data-lead-ghost]");
        if (ghost) {
          gsap.fromTo(ghost,
            { xPercent: -7 },
            {
              xPercent: 7,
              ease: "none",
              scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: 0.7 },
            });
        }

        const seam = scope.querySelector<HTMLElement>("[data-lead-seam]");
        if (seam) {
          gsap.fromTo(seam,
            { scaleY: 0 },
            {
              scaleY: 1,
              transformOrigin: "top center",
              ease: "none",
              scrollTrigger: { trigger: scope, start: "top 78%", end: "center 55%", scrub: 0.6 },
            });
        }
      });

      media.add(motionQueries.finePointer, () => {
        const figures = gsap.utils.toArray<HTMLElement>("[data-lead-figure]", scope);
        const cleanups = figures.map((figure, index) => {
          const frame = figure.querySelector<HTMLElement>("[data-lead-frame]");
          if (!frame) return () => {};
          const direction = index === 0 ? 1 : -1;
          const rotateX = gsap.quickTo(frame, "rotationX", { duration: 0.5, ease: "power3.out" });
          const rotateY = gsap.quickTo(frame, "rotationY", { duration: 0.5, ease: "power3.out" });
          const moveX = gsap.quickTo(frame, "x", { duration: 0.6, ease: "power3.out" });
          gsap.set(frame, { transformPerspective: 1200, transformOrigin: "center bottom" });
          const onMove = (event: PointerEvent) => {
            const rect = figure.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width - 0.5;
            const py = (event.clientY - rect.top) / rect.height - 0.5;
            rotateY(px * 7);
            rotateX(-py * 5);
            moveX(px * 10 * direction);
          };
          const onLeave = () => { rotateX(0); rotateY(0); moveX(0); };
          figure.addEventListener("pointermove", onMove, { passive: true });
          figure.addEventListener("pointerleave", onLeave);
          return () => {
            figure.removeEventListener("pointermove", onMove);
            figure.removeEventListener("pointerleave", onLeave);
            gsap.killTweensOf(frame);
            gsap.set(frame, { clearProps: "transform" });
          };
        });
        return () => cleanups.forEach((cleanup) => cleanup());
      });

      media.add(motionQueries.finePointer, () => {
        const portraits = gsap.utils.toArray<HTMLElement>("[data-lead-portrait]", scope);
        const tweens = portraits.map((portrait, index) => gsap.to(portrait, {
          y: index % 2 === 0 ? -12 : 10,
          duration: 3.6 + index * 0.4,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: index * 0.5,
        }));
        return () => tweens.forEach((tween) => tween.kill());
      });

      return () => media.revert();
    }, scope);
    return () => context.revert();
  }, []);

  return (
    <div ref={root} data-leadership-spotlight className="relative isolate">
      <span data-lead-ghost aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[clamp(18px,4vw,70px)] z-0 block text-center text-[clamp(4.4rem,15vw,15rem)] leading-[.78] font-medium tracking-[-.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:1px_rgb(82_232_209_/_0.16)] select-none">LEADERSHIP</span>
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 z-0 h-[70%] w-[min(1100px,90vw)] -translate-x-1/2 -translate-y-1/2 [background:radial-gradient(ellipse_at_center,rgba(40,205,183,0.16),transparent_66%)]" />
      <div className="relative z-[1] grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-end gap-[clamp(14px,2.4vw,40px)] max-[760px]:grid-cols-1 max-[760px]:gap-10">
        <FigureCard figure={{ person: head, index: "01", role: "Head", arabicRole: "الرئيس" }} side="left" />
        <span data-lead-seam aria-hidden="true" className="pointer-events-none absolute top-[6%] bottom-[10%] left-1/2 hidden w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,rgb(82_232_209_/_0.45),transparent)] min-[761px]:block" />
        <div className="max-[760px]:order-3"><FigureCard figure={{ person: vice, index: "02", role: "Vice head", arabicRole: "نائب الرئيس" }} side="right" /></div>
      </div>
    </div>
  );
}
