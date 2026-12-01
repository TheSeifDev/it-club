"use client";

import { useEffect, useRef, useState } from "react";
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

function Portrait({ figure, active }: { figure: Figure; active: boolean }) {
  const image = safePersonImage(figure.person.image);
  return (
    <div
      data-spot-slide
      data-active={active ? "true" : "false"}
      aria-hidden={active ? undefined : true}
      className={`pointer-events-none absolute inset-0 flex items-end justify-center px-[6%] pt-[9%] pb-0 ${active ? "opacity-100" : "opacity-0"}`}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          data-spot-portrait
          className="h-full w-full object-contain object-bottom drop-shadow-[0_30px_60px_rgb(0_0_0_/_55%)]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="mb-[18%] grid size-[54%] place-items-center rounded-full border border-[var(--site-glass-border)] bg-[var(--site-glass-soft)] text-[clamp(3rem,9vw,6rem)] font-medium tracking-[-.06em] text-[var(--site-sky-ink)]"
        >
          {initials(figure.person.name)}
        </span>
      )}
    </div>
  );
}

export default function LeadershipSpotlight({ head, vice }: { head: CommunityPerson; vice: CommunityPerson }) {
  const root = useRef<HTMLDivElement>(null);
  const slides = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const [active, setActive] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const figures: Figure[] = [
    { person: head, index: "01", role: "Club Head", arabicRole: "الرئيس" },
    { person: vice, index: "02", role: "Vice Head", arabicRole: "نائب الرئيس" },
  ];
  const current = figures[active];

  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add(motionQueries.motion, () => {
        const stage = scope.querySelector<HTMLElement>("[data-spot-stage]");
        const beam = scope.querySelector<HTMLElement>("[data-spot-beam]");
        const ghost = scope.querySelector<HTMLElement>("[data-spot-ghost]");
        const portrait = scope.querySelector<HTMLElement>("[data-spot-portrait]");

        if (stage) {
          gsap.fromTo(stage,
            { clipPath: "inset(100% 0% 0% 0% round 30px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 30px)",
              ease: "none",
              scrollTrigger: { trigger: scope, start: "top 88%", end: "top 40%", scrub: 0.6 },
            });
        }
        if (beam) {
          gsap.fromTo(beam,
            { autoAlpha: 0, scaleY: 0.82 },
            {
              autoAlpha: 1,
              scaleY: 1,
              duration: 1.4,
              ease: "power2.out",
              transformOrigin: "top center",
              scrollTrigger: { trigger: scope, start: "top 80%", once: true },
            });
        }
        if (ghost) {
          gsap.fromTo(ghost,
            { xPercent: -6 },
            {
              xPercent: 6,
              ease: "none",
              scrollTrigger: { trigger: scope, start: "top bottom", end: "bottom top", scrub: 0.7 },
            });
        }
        if (portrait) {
          gsap.to(portrait, { y: -10, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
        }
        if (caption.current) {
          gsap.fromTo(caption.current.children,
            { y: 30, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.85,
              stagger: 0.07,
              ease: "power3.out",
              scrollTrigger: { trigger: caption.current, start: "top 88%", once: true },
            });
        }
      });

      media.add(motionQueries.finePointer, () => {
        const stage = scope.querySelector<HTMLElement>("[data-spot-tilt]");
        if (!stage) return;
        const rotateX = gsap.quickTo(stage, "rotationX", { duration: 0.6, ease: "power3.out" });
        const rotateY = gsap.quickTo(stage, "rotationY", { duration: 0.6, ease: "power3.out" });
        const move = (event: PointerEvent) => {
          const rect = stage.getBoundingClientRect();
          rotateY(((event.clientX - rect.left) / rect.width - 0.5) * 7);
          rotateX(((event.clientY - rect.top) / rect.height - 0.5) * -6);
        };
        const reset = () => {
          rotateX(0);
          rotateY(0);
        };
        stage.addEventListener("pointermove", move);
        stage.addEventListener("pointerleave", reset);
        return () => {
          stage.removeEventListener("pointermove", move);
          stage.removeEventListener("pointerleave", reset);
          gsap.set(stage, { rotateX: 0, rotateY: 0 });
        };
      });

      return () => media.revert();
    }, scope);
    return () => context.revert();
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const scope = slides.current;
    if (!scope) return;
    const incoming = scope.querySelector<HTMLElement>(`[data-spot-slide][data-active="true"]`);
    const outgoing = Array.from(scope.querySelectorAll<HTMLElement>(`[data-spot-slide][data-active="false"]`));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      gsap.set([...outgoing, incoming].filter(Boolean), { clearProps: "all", autoAlpha: 1, clipPath: "none" });
      return;
    }
    const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
    if (outgoing.length) {
      timeline.to(outgoing, { autoAlpha: 0, scale: 0.985, duration: 0.45, overwrite: true }, 0);
    }
    if (incoming) {
      timeline.fromTo(incoming,
        { autoAlpha: 1, clipPath: "inset(100% 0% 0% 0%)", scale: 1.05 },
        { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 0.9 }, 0);
    }
    if (caption.current) {
      timeline.fromTo(caption.current.children,
        { y: 18, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.05 }, 0.15);
    }
    return () => {
      timeline.kill();
    };
  }, [active]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const last = figures.length - 1;
    const next = event.key === "Home" ? 0
      : event.key === "End" ? last
      : event.key === "ArrowRight" ? (active + 1) % figures.length
      : (active - 1 + figures.length) % figures.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div ref={root} data-leadership-spotlight className="relative isolate flex flex-col items-center">
      <span data-spot-ghost aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[clamp(10px,3vw,44px)] z-0 block text-center text-[clamp(3.6rem,13vw,13rem)] leading-[.78] font-medium tracking-[-.08em] whitespace-nowrap text-transparent [-webkit-text-stroke:1px_rgb(82_232_209_/_0.13)] select-none">LEADERSHIP</span>
      <div aria-hidden="true" className="pointer-events-none absolute top-0 left-1/2 z-0 h-[72%] w-[min(720px,92vw)] -translate-x-1/2 [background:conic-gradient(from_180deg_at_50%_0%,transparent_36%,rgb(82_232_209_/_0.22)_50%,transparent_64%)] blur-[2px]" data-spot-beam />
      <div aria-hidden="true" className="pointer-events-none absolute top-[18%] left-1/2 z-0 h-[62%] w-[min(680px,90vw)] -translate-x-1/2 [background:radial-gradient(ellipse_at_50%_35%,rgba(40,205,183,0.18),transparent_62%)]" />

      <div className="relative z-[1] w-full max-w-[470px] [perspective:1400px]" data-spot-tilt>
        <div
          data-spot-stage
          role="tabpanel"
          id="spot-panel"
          aria-labelledby={`spot-tab-${active}`}
          tabIndex={-1}
          className="relative aspect-[3/4] w-full overflow-hidden rounded-[30px] border border-[var(--site-glass-border)] bg-[linear-gradient(160deg,rgba(82,232,209,0.09),transparent_38%),radial-gradient(120%_80%_at_50%_0%,rgba(10,26,32,0.9),rgba(4,9,12,0.98))] shadow-[0_50px_120px_rgb(0_0_0_/_55%),inset_0_1px_0_var(--site-glass-highlight)]"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-[0.5] [background-image:linear-gradient(rgb(255_255_255_/_0.045)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255_/_0.045)_1px,transparent_1px)] [background-size:64px_64px]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-12%] bottom-[-6%] z-0 h-[22%] rounded-[50%] [background:radial-gradient(ellipse_at_center,rgba(82,232,209,0.28),rgba(82,232,209,0.06)_55%,transparent_72%)] blur-[6px]" />
          <div aria-hidden="true" className="pointer-events-none absolute top-6 left-1/2 z-[2] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--site-glass-border)] bg-[rgb(4_9_12_/_55%)] px-3 py-1.5 text-[.56rem] whitespace-nowrap tracking-[.16em] uppercase text-[var(--site-sky-ink)] backdrop-blur-sm min-[420px]:px-3.5 min-[420px]:text-[.62rem]">
            <span className="text-[var(--site-copy)]">{current.index}</span>
            <span className="h-px w-5 bg-[var(--site-sky-ink)]/50" />
            {current.role}
            <span lang="ar" dir="rtl" className="tracking-normal">{current.arabicRole}</span>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute top-5 left-5 z-[2] size-7 border-t border-l border-[var(--site-sky-ink)]/45" />
          <div aria-hidden="true" className="pointer-events-none absolute top-5 right-5 z-[2] size-7 border-t border-r border-[var(--site-sky-ink)]/45" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-5 left-5 z-[2] size-7 border-b border-l border-[var(--site-sky-ink)]/45" />
          <div aria-hidden="true" className="pointer-events-none absolute right-5 bottom-5 z-[2] size-7 border-r border-b border-[var(--site-sky-ink)]/45" />

          <div ref={slides} className="absolute inset-0 z-[1]">
            {figures.map((figure, index) => (
              <Portrait key={figure.person.slug} figure={figure} active={index === active} />
            ))}
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[26%] bg-[linear-gradient(to_top,rgba(4,9,12,0.94),rgba(4,9,12,0.55)_45%,transparent)]" />

          <CommunityPersonTrigger
            person={current.person}
            aria-label={`Open ${current.person.name} profile`}
            className="group absolute inset-0 z-[3] rounded-[30px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--site-sky-ink)]"
          >
            <span className="sr-only">{current.person.name} profile</span>
            <span aria-hidden="true" className="pointer-events-none absolute right-6 bottom-6 grid size-11 place-items-center rounded-full border border-[var(--site-glass-border)] bg-[var(--site-glass-soft)] text-[var(--site-sky-ink)] opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">↗</span>
          </CommunityPersonTrigger>
        </div>
      </div>

      <div ref={caption} className="relative z-[2] mt-[clamp(28px,3.4vw,46px)] flex max-w-[640px] flex-col items-center text-center">
        <p className="m-0 flex items-center gap-3 text-[.7rem] tracking-[.18em] uppercase text-[var(--site-sky-ink)]">
          <span aria-hidden="true" className="text-[var(--site-copy)]">{current.index}</span>
          <span aria-hidden="true" className="h-px w-8 bg-[var(--site-sky-ink)]/45" />
          {current.role}
        </p>
        <h3 lang="ar" dir="rtl" className="mt-4 mb-0 text-[clamp(2.2rem,5.4vw,4.2rem)] leading-[1.02] font-normal tracking-[-.02em]">{current.person.name}</h3>
        <p className="mt-3 mb-0 text-[.86rem] text-[var(--site-copy)]">
          {current.person.committee || "IT Club"} · <span lang="ar" dir="rtl">{current.arabicRole}</span>
        </p>
      </div>

      <div role="tablist" aria-label="Club leadership" onKeyDown={onKeyDown} className="relative z-[2] mt-[clamp(26px,3vw,40px)] flex items-center gap-2 rounded-full border border-[var(--site-glass-border)] bg-[var(--site-glass-soft)] p-1.5">
        {figures.map((figure, index) => {
          const selected = index === active;
          return (
            <button
              key={figure.person.slug}
              ref={(node) => { tabRefs.current[index] = node; }}
              type="button"
              role="tab"
              id={`spot-tab-${index}`}
              aria-selected={selected}
              aria-controls="spot-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(index)}
              className={`flex items-center gap-2.5 rounded-full px-4 py-2 text-[.78rem] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-sky-ink)] ${selected ? "bg-[var(--site-sky)] text-[var(--site-night)]" : "text-[var(--site-copy)] hover:text-[var(--site-ink)]"}`}
            >
              <span aria-hidden="true" className="text-[.66rem] opacity-70">{figure.index}</span>
              {figure.role}
            </button>
          );
        })}
      </div>
    </div>
  );
}
