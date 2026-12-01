"use client";

/* The modal deliberately passes stable refs during render for focus trapping/restoration. */
/* eslint-disable react-hooks/refs */

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { getTrackTheme } from "@/lib/ui/track-theme";
import { initials } from "@/lib/ui/initials";
import { personLinks, safePersonImage } from "@/src/components/site/people-helpers";

const styles = {
  card: "group relative min-w-0 overflow-hidden rounded-[22px] border border-[var(--site-glass-border)] bg-[var(--site-glass)] text-[var(--site-ink)] shadow-[inset_0_1px_0_var(--site-glass-highlight)] transition-[transform,box-shadow,border-color] duration-[280ms] ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--track-color)_45%,var(--site-glass-border))] hover:shadow-[0_22px_60px_-38px_color-mix(in_srgb,var(--track-color)_70%,transparent)] focus-within:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:transform-none",
  trigger: "flex min-h-[390px] w-full min-w-0 flex-col overflow-hidden p-0 text-left font-[inherit] text-inherit focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--site-sky-ink)]",
  media: "relative grid h-[clamp(220px,21vw,310px)] w-full place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_38%,rgba(var(--track-rgb),0.16),transparent_52%),var(--site-night-2)] px-3 pt-3 pb-0",
  image: "relative z-[1] h-full w-full object-contain object-bottom drop-shadow-[0_24px_38px_rgb(0_0_0_/_45%)] transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.035] motion-reduce:transition-none",
  monogram: "relative z-[1] text-[clamp(4rem,8vw,7.5rem)] font-medium leading-none tracking-[-.1em] text-[var(--site-ink)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.04] motion-reduce:transition-none",
  mediaCode: "absolute top-4 left-4 z-[2] text-[.62rem] uppercase tracking-[.16em] text-[var(--track-color)]",
  arrow: "absolute right-4 bottom-4 z-[2] grid size-10 place-items-center rounded-full bg-[var(--site-glass-strong)] text-[var(--site-sky-ink)] opacity-0 transition-[opacity,transform,background-color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-within:translate-x-0.5 group-focus-within:-translate-y-0.5 group-focus-within:opacity-100 motion-reduce:transition-none",
  footer: "flex min-w-0 items-end justify-between gap-4 p-[clamp(18px,2vw,28px)]",
  eyebrow: "m-0 flex min-w-0 flex-wrap items-center gap-2 text-[.68rem] leading-[1.45] font-medium text-[var(--track-color)]",
  swatch: "size-2 shrink-0 rounded-full bg-[var(--track-color)]",
  name: "m-0 mt-2 max-w-full overflow-wrap-anywhere text-[clamp(1.35rem,2.2vw,2rem)] leading-[1.05] font-medium tracking-[-.055em]",
  role: "m-0 max-w-[22ch] text-right text-[.76rem] leading-[1.5] text-[var(--site-copy)]",
  dialogBackdrop: "fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[rgb(2_5_8_/_78%)] p-[var(--site-gutter)] backdrop-blur-sm",
  dialog: "relative grid w-[min(100%,920px)] overflow-hidden rounded-[24px] border border-[var(--site-glass-border)] bg-[var(--site-glass-strong)] text-[var(--site-ink)] shadow-[0_30px_120px_rgb(0_0_0_/_55%),inset_0_1px_0_var(--site-glass-highlight)] min-[760px]:grid-cols-[minmax(260px,.82fr)_minmax(0,1.18fr)]",
  dialogMedia: "relative grid min-h-[300px] place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(var(--track-rgb),0.2),transparent_52%),var(--site-night-2)] p-8 min-[760px]:min-h-[520px]",
  dialogImage: "relative z-[1] max-h-[440px] w-full object-contain drop-shadow-[0_24px_50px_rgb(0_0_0_/_55%)]",
  dialogCopy: "min-w-0 p-[clamp(26px,4vw,58px)]",
  close: "absolute top-4 right-4 z-[3] grid size-10 place-items-center rounded-full bg-[var(--site-glass-soft)] text-lg text-[var(--site-ink)] transition-colors hover:bg-[var(--site-sky)] hover:text-[var(--site-night)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--site-sky-ink)]",
  dialogKicker: "m-0 text-[.68rem] uppercase tracking-[.16em] text-[var(--track-color)]",
  dialogTitle: "mt-4 mb-0 text-[clamp(2.4rem,6vw,5.6rem)] font-normal leading-[.92] tracking-[-.075em]",
  dialogRole: "mt-5 mb-0 text-[.86rem] text-[var(--site-copy)]",
  dialogSummary: "mt-7 mb-0 max-w-[48ch] text-[clamp(1rem,1.35vw,1.18rem)] leading-[1.75] text-[var(--site-ink)]",
  links: "mt-9 flex flex-wrap gap-2",
  link: "inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--site-glass-soft)] px-4 text-[.72rem] text-[var(--site-ink)] transition-colors hover:bg-[var(--track-color)] hover:text-[var(--track-ink)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--site-sky-ink)]",
} as const;

export type CommunityPersonLink = { label: string; href: string };

export type CommunityPerson = {
  slug: string;
  name: string;
  role: string;
  committee: string;
  summary?: string;
  image?: string;
  links?: CommunityPersonLink[];
};

type ThemeVars = CSSProperties & {
  "--track-color"?: string;
  "--track-rgb"?: string;
  "--track-ink"?: string;
};

function usePersonDialog() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previousActive = document.activeElement as HTMLElement | null;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => dialogRef.current?.querySelectorAll<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])") ?? [];
    const modalRoot = dialogRef.current?.closest("[data-person-modal-root]");
    const background = Array.from(document.body.children).filter((element): element is HTMLElement => element instanceof HTMLElement && element !== modalRoot);
    const previousInert = background.map((element) => element.inert);
    background.forEach((element) => { element.inert = true; });
    const focusTimer = window.setTimeout(() => focusable()[0]?.focus(), 0);
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !dialogRef.current?.contains(event.target)) focusable()[0]?.focus();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(focusable());
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      background.forEach((element, index) => { element.inert = previousInert[index]; });
      document.body.style.overflow = previousOverflow;
      window.setTimeout(() => (previousActive ?? trigger)?.focus(), 0);
    };
  }, [open]);

  return { open, setOpen, triggerRef, dialogRef, titleId, descriptionId };
}

function PersonMedia({ person, theme, className = styles.media, dialog = false }: { person: CommunityPerson; theme: ReturnType<typeof getTrackTheme>; className?: string; dialog?: boolean }) {
  const image = safePersonImage(person.image);
  return (
    <span className={className}>
      <span className={styles.mediaCode} aria-hidden="true">{theme.short}</span>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={dialog ? `${person.name}, ${person.role}` : ""} loading={dialog ? "eager" : "lazy"} decoding="async" className={dialog ? styles.dialogImage : styles.image} />
      ) : (
        <span className={styles.monogram} aria-hidden="true">{initials(person.name)}</span>
      )}
      {!dialog ? <span className={styles.arrow} aria-hidden="true">↗</span> : null}
    </span>
  );
}

function PersonDialog({ person, theme, dialogRef, titleId, descriptionId, onClose }: { person: CommunityPerson; theme: ReturnType<typeof getTrackTheme>; dialogRef: React.RefObject<HTMLDivElement | null>; titleId: string; descriptionId: string; onClose: () => void }) {
  const links = personLinks(person.links);
  const summary = person.summary?.trim();
  const onBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };
  return (
    <div className={styles.dialogBackdrop} role="presentation" onMouseDown={onBackdropMouseDown}>
      <div ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={summary ? descriptionId : undefined}>
        <button type="button" className={styles.close} onClick={onClose} aria-label={`Close ${person.name}'s profile`}>×</button>
        <PersonMedia person={person} theme={theme} className={styles.dialogMedia} dialog />
        <div className={styles.dialogCopy}>
          <p className={styles.dialogKicker}>{person.committee || "IT Club"}</p>
          <h2 id={titleId} className={styles.dialogTitle}>{person.name}</h2>
          {person.role ? <p className={styles.dialogRole}>{person.role}</p> : null}
          {summary ? <p id={descriptionId} className={styles.dialogSummary}>{summary}</p> : null}
          {links.length ? (
            <nav className={styles.links} aria-label={`${person.name} profile links`}>
              {links.map((link) => <a key={`${link.label}-${link.href}`} className={styles.link} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<span aria-hidden="true">↗</span></a>)}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function CommunityPersonTrigger({ person, children, className = "", style, "aria-label": ariaLabel }: { person: CommunityPerson; children: ReactNode; className?: string; style?: CSSProperties; "aria-label"?: string }) {
  const theme = getTrackTheme(person.committee);
  const themeStyle: ThemeVars = { "--track-color": theme.color, "--track-rgb": theme.rgb, "--track-ink": theme.ink, ...style };
  const dialog = usePersonDialog();
  return (
    <>
      <button ref={dialog.triggerRef} type="button" className={className} style={themeStyle} aria-label={ariaLabel ?? `View ${person.name}'s profile`} onClick={() => dialog.setOpen(true)}>{children}</button>
      {dialog.open ? createPortal(<div className="site-root" data-person-modal-root style={themeStyle}><PersonDialog person={person} theme={theme} dialogRef={dialog.dialogRef} titleId={dialog.titleId} descriptionId={dialog.descriptionId} onClose={() => dialog.setOpen(false)} /></div>, document.body) : null}
    </>
  );
}

export default function CommunityPersonCard({ person, variant = "directory" }: { person: CommunityPerson; variant?: "leadership" | "directory" }) {
  const theme = getTrackTheme(person.committee);
  const style: ThemeVars = { "--track-color": theme.color, "--track-rgb": theme.rgb, "--track-ink": theme.ink };
  return (
    <article className={`${styles.card} ${variant === "leadership" ? "min-[900px]:min-w-[320px]" : ""}`} data-community-card data-spotlight data-reveal style={style}>
      <CommunityPersonTrigger person={person} className={styles.trigger}>
        <PersonMedia person={person} theme={theme} />
        <span className={styles.footer}>
          <span className="min-w-0">
            <span className={styles.eyebrow}><span className={styles.swatch} aria-hidden="true" />{person.committee || "IT Club"}</span>
            <span className={styles.name}>{person.name}</span>
          </span>
          {person.role ? <span className={styles.role}>{person.role}</span> : null}
        </span>
      </CommunityPersonTrigger>
    </article>
  );
}
