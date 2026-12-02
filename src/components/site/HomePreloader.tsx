"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "./motion/gsap";
import { openingGeometry } from "./motion/preloader-geometry";
import styles from "./home-preloader.module.css";

export const PRELOADER_EVENT = "itc:preloader-done";
export const PRELOADER_PLAY_EVENT = "itc:preloader-play";
const SESSION_KEY = "itc-laptop-intro-v1";

/** CSS-first, home-only, once/session; a watchdog releases even late hydration. */
const BOOT = `(function(){try{var d=document.documentElement;if(location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;try{if(sessionStorage.getItem("${SESSION_KEY}"))return;sessionStorage.setItem("${SESSION_KEY}","1")}catch(e){}d.classList.add("itc-preloading");setTimeout(function(){if(d.classList.contains("itc-preloading")){d.classList.remove("itc-preloading","itc-preloader-playing");window.dispatchEvent(new Event("${PRELOADER_EVENT}"))}},6500)}catch(e){}})();`;

export function PreloaderBoot() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}

export function HomePreloader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    const html = document.documentElement;
    if (!element || !html.classList.contains("itc-preloading")) return;
    const hero = document.querySelector<HTMLElement>("[data-editorial-hero]");
    const film = hero?.querySelector<HTMLElement>("[data-editorial-film]");
    const media = hero?.querySelector<HTMLElement>("[data-hero-media]");
    const shade = hero?.querySelector<HTMLElement>("[data-hero-shade]");
    const screen = element.querySelector<HTMLElement>("[data-laptop-screen]");
    const laptop = element.querySelector<HTMLElement>("[data-laptop]");
    const video = hero?.querySelector<HTMLVideoElement>("[data-editorial-video]");
    const cursor = element.querySelector<HTMLElement>("[data-laptop-cursor]");
    const ring = element.querySelector<HTMLElement>("[data-laptop-click]");
    const black = element.querySelector<HTMLElement>("[data-laptop-black]");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let finished = false;
    let timeline: gsap.core.Timeline | undefined;
    let context: gsap.Context | undefined;
    window.__siteLenis?.stop();

    const inertTargets = Array.from(document.querySelectorAll<HTMLElement>(
      ".site-motion-root > header, .site-motion-root > footer, [data-editorial-home]",
    ));
    const priorInert = inertTargets.map((target) => target.inert);
    inertTargets.forEach((target) => { target.inert = true; });

    const finish = (event?: Event) => {
      if (finished) return;
      finished = true;
      timeline?.kill();
      // Restore only properties owned by this opening, never the other scenes.
      if (film) gsap.set(film, { clearProps: "clipPath,visibility,opacity" });
      if (media) gsap.set(media, { clearProps: "transform,width,height" });
      if (shade) gsap.set(shade, { opacity: motion.matches ? 1 : .25 });
      element.dataset.preloaderPhase = "done";
      html.classList.remove("itc-preloading", "itc-preloader-playing");
      inertTargets.forEach((target, index) => { target.inert = priorInert[index]; });
      window.__siteLenis?.start();
      if (element.contains(document.activeElement)) {
        document.querySelector<HTMLElement>("#main-content")?.focus({ preventScroll: true });
      }
      // Skip/watchdog already dispatched this notification; never echo it.
      if (event?.type !== PRELOADER_EVENT) window.dispatchEvent(new Event(PRELOADER_EVENT));
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") finish(); };
    const onVisibility = () => { if (document.hidden) finish(); };
    const onMotion = () => { if (motion.matches) finish(); };
    window.addEventListener(PRELOADER_EVENT, finish);
    window.addEventListener("resize", finish, { once: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);

    if (!film || !media || !screen || !laptop || !video || !cursor || !ring || !black) {
      finish();
    } else {
      // Explicit percent coordinates avoid GSAP inferring a different origin
      // from a mobile fractional translate(-50%, -50%) matrix.
      gsap.set(laptop, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
      const rect = screen.getBoundingClientRect();
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const geometry = openingGeometry(rect, viewport);
      const target = { x: rect.left + rect.width * .54, y: rect.top + rect.height * .52 };
      const laptopRect = laptop.getBoundingClientRect();
      element.dataset.preloaderPhase = "boot";
      context = gsap.context(() => {
        gsap.set(film, { clipPath: geometry.clip, visibility: "hidden", opacity: 0 });
        gsap.set(media, { ...geometry.media, scale: 1, transformOrigin: "0 0" });
        gsap.set(laptop, {
          transformOrigin: `${rect.left + rect.width / 2 - laptopRect.left}px ${rect.top + rect.height / 2 - laptopRect.top}px`,
        });
        gsap.set(cursor, { x: viewport.width * .79, y: viewport.height * .8, opacity: 0 });
        gsap.set(ring, { x: target.x - 24, y: target.y - 24, scale: .3, opacity: 0 });
        timeline = gsap.timeline({ onComplete: finish });
        timeline
          .fromTo(laptop, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .65, ease: "power3.out" }, 0)
          .fromTo("[data-laptop-terminal]", { opacity: 0 }, { opacity: 1, duration: .4, stagger: .12 }, .25)
          .to(cursor, { opacity: 1, duration: .2 }, .75)
          .to(cursor, { x: target.x, y: target.y, duration: .8, ease: "power3.inOut" }, .8)
          .to(cursor, { scale: .82, duration: .1, ease: "power2.in" }, 1.6)
          .call(() => {
            element.dataset.preloaderPhase = "opening";
            html.classList.add("itc-preloader-playing");
            // The real hero video starts in the same task as the simulated click.
            window.dispatchEvent(new Event(PRELOADER_PLAY_EVENT));
            void video.play().catch(() => undefined); // compressed poster remains on failure
          }, [], 1.62)
          .set(shade ?? [], { opacity: 0 }, 1.62)
          .set(film, { visibility: "visible" }, 1.62)
          .to(film, { opacity: 1, duration: .18, ease: "none" }, 1.62)
          .to(black, { opacity: 0, duration: .18, ease: "none" }, 1.62)
          .to(ring, { opacity: .8, scale: 1, duration: .18 }, 1.62)
          .to(cursor, { scale: 1, duration: .14 }, 1.7)
          .to(ring, { opacity: 0, scale: 1.6, duration: .4 }, 1.8)
          .to(cursor, { opacity: 0, duration: .25 }, 1.85)
          .to("[data-laptop-meta]", { opacity: 0, duration: .3 }, 1.62)
          // The bezel and live film enlarge together. The film is not duplicated.
          .to(laptop, {
            ...geometry.device, duration: 1.65, ease: "power3.inOut",
            onUpdate: () => {
              const display = screen.getBoundingClientRect();
              // Track the actual bezel on every frame, including portrait phones.
              const projection = openingGeometry(display, viewport);
              gsap.set(film, { clipPath: projection.clip });
              gsap.set(media, projection.media);
            },
          }, 1.62)
          .set(film, { clipPath: "inset(0px 0px 0px 0px round 0px)" }, 3.27)
          .to(shade ?? [], { opacity: .25, duration: .5, ease: "none" }, 2.9)
          .set(element, { attr: { "data-preloader-phase": "fullscreen" } }, 3.27)
          .to({}, { duration: .18 });
      }, element);
    }

    return () => {
      window.removeEventListener(PRELOADER_EVENT, finish);
      window.removeEventListener("resize", finish);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      context?.revert();
      inertTargets.forEach((target, index) => { target.inert = priorInert[index]; });
      // StrictMode repeats this effect on a connected node; only settle a real unmount.
      window.setTimeout(() => { if (!element.isConnected) finish(); }, 0);
    };
  }, []);

  return (
    <div ref={root} className={styles.root} data-home-preloader>
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.meta} data-laptop-meta>
        <span>IT Club / BATU</span>
        <button type="button" onClick={() => window.dispatchEvent(new Event(PRELOADER_EVENT))} className="pointer-events-auto cursor-pointer rounded-full px-3 py-2 text-[inherit] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--site-sky-ink)]">Skip intro ↗</button>
      </div>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.laptop} data-laptop>
          <div className={styles.shadow} />
          <div className={styles.lid}>
            <div className={styles.screen} data-laptop-screen>
              <div className={styles.blackScreen} data-laptop-black>
                <div className={styles.terminal}>
                  <span data-laptop-terminal className={styles.muted}>itclub@batu:~</span>
                  <span data-laptop-terminal>&gt; open community_</span>
                </div>
                <div className={styles.bootMark}>
                  <strong>IT Club</strong>
                  <small>CLICK INTO WHAT’S NEXT</small>
                </div>
              </div>
            </div>
            <div className={styles.notch} />
            <span className={styles.chin}>IT CLUB — BATU</span>
          </div>
          <div className={styles.base}><span className={styles.trackpad} /></div>
        </div>
      </div>
      <svg className={styles.cursor} data-laptop-cursor aria-hidden="true" viewBox="0 0 30 36">
        <path d="M5 2 5 27 11.5 21.5 16.8 33 21.2 31 16 19.5 25 19.5Z" fill="#f1f6f5" stroke="#07120e" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span className={styles.click} data-laptop-click aria-hidden="true" />
      <div className={styles.footer} aria-hidden="true" data-laptop-meta>
        <span>From a screen. To a community.</span>
        <span>Opening / 01</span>
      </div>
    </div>
  );
}
