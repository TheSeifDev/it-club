import type { EventRegistrationStatus } from "@/lib/site-content/types";
import { safeRegistrationHref } from "@/src/components/site/content-utils";
import type { PublicEventStatus } from "@/src/components/site/content-utils";

const statusLabels: Record<PublicEventStatus, string> = {
  live: "Live now",
  near: "Soon",
  upcoming: "Upcoming",
  past: "Past event",
  undated: "Date not listed",
};

export function EventStatusBadge({ status }: { status: PublicEventStatus }) {
  return (
    <span className="inline-flex min-h-7 items-center rounded-full bg-[var(--site-glass-soft)] px-3 py-1.5 text-[.59rem] font-semibold uppercase leading-[1.25] tracking-[.08em] text-[var(--site-sky-ink)]">
      {statusLabels[status]}
    </span>
  );
}

export function EventRegistration({ status, url }: { status?: EventRegistrationStatus; url?: string }) {
  if (!status) return null;
  const href = safeRegistrationHref(url);
  const label = status === "open" && href
    ? "Registration open"
    : status === "open"
      ? "Registration unavailable"
      : status === "closed"
        ? "Registration closed"
        : "Registration opens soon";
  return href ? (
    <a
      href={href}
      target={href.startsWith("https:") ? "_blank" : undefined}
      rel={href.startsWith("https:") ? "noreferrer" : undefined}
      className="inline-flex min-h-11 items-center rounded-full bg-[var(--site-sky)] px-4 py-2 text-[.68rem] font-semibold uppercase tracking-[.1em] text-[var(--site-night)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--site-sky-ink)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {label} <span aria-hidden="true" className="ml-2">↗</span>
    </a>
  ) : (
    <button
      type="button"
      disabled
      aria-disabled="true"
      className="inline-flex min-h-11 cursor-not-allowed items-center rounded-full bg-[var(--site-glass-soft)] px-4 py-2 text-[.68rem] font-semibold uppercase tracking-[.1em] text-[var(--site-mist)] opacity-80"
    >
      {label}
    </button>
  );
}
