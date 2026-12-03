import Image from "next/image";
import Link from "next/link";
import type { ContentEntry } from "@/lib/site-content/types";
import { eventDisplayDate, formatEventDate, publicEventPresentation, safeHref, safeImage } from "@/src/components/site/content-utils";
import { EventCountdown } from "@/src/components/site/events/EventCountdown";
import { EventRegistration, EventStatusBadge } from "@/src/components/site/events/EventActions";
import { kit } from "@/src/components/site/editorial/kit";

function detailHref(entry: ContentEntry): string {
  const approved = safeHref(entry.data.href);
  if (approved?.startsWith("https:") || approved?.startsWith("mailto:")) return approved;
  return `/events/${entry.slug}`;
}

function isExternal(href: string): boolean {
  return href.startsWith("https:") || href.startsWith("mailto:");
}

export function CompetitionLink({
  entry,
  children,
  className = "",
}: {
  entry: ContentEntry;
  children: React.ReactNode;
  className?: string;
}) {
  const href = detailHref(entry);
  const classes = `group/link inline-flex min-h-11 items-center gap-3 text-[.72rem] uppercase tracking-[.14em] text-[var(--site-ink)] transition-colors hover:text-[var(--site-sky-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--site-sky-ink)] ${className}`;
  if (isExternal(href)) {
    return (
      <a href={href} className={classes} target={href.startsWith("https:") ? "_blank" : undefined} rel={href.startsWith("https:") ? "noreferrer" : undefined}>
        {children}<span aria-hidden="true" className="text-[var(--site-sky-ink)] transition-transform group-hover/link:translate-x-1 group-hover/link:-translate-y-1">↗</span>
      </a>
    );
  }
  return <Link href={href} className={classes}>{children}<span aria-hidden="true" className="text-[var(--site-sky-ink)] transition-transform group-hover/link:translate-x-1 group-hover/link:-translate-y-1">↗</span></Link>;
}

function EventMeta({ entry }: { entry: ContentEntry }) {
  const values = [
		eventDisplayDate(entry) ? { label: "When", value: formatEventDate(eventDisplayDate(entry)) } : null,
    entry.data.time ? { label: "Time", value: entry.data.time } : null,
    entry.data.location ? { label: "Where", value: entry.data.location } : null,
  ].filter((item): item is { label: string; value: string } => Boolean(item?.value?.trim()));

  if (!values.length) return <p className={`${kit.meta} mt-5`}>Details will be published here.</p>;
  return (
    <dl className="mt-7 grid max-w-[34rem] grid-cols-1 gap-0 border-t border-[rgb(255_255_255_/_.12)] sm:grid-cols-3">
      {values.map((item) => (
        <div key={item.label} className="border-b border-[rgb(255_255_255_/_.12)] py-3 sm:border-r sm:px-4 sm:first:pl-0 sm:last:border-r-0">
          <dt className="text-[.6rem] uppercase tracking-[.14em] text-[var(--site-copy)]">{item.label}</dt>
          <dd className="m-0 mt-2 text-[.78rem] leading-[1.4] text-[var(--site-ink)]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CompetitionCard({ entry, featured = false, past = false }: { entry: ContentEntry; featured?: boolean; past?: boolean }) {
	const image = safeImage(entry.data.image);
	const summary = entry.data.summary?.trim() || entry.data.body?.trim();
	const tags = entry.data.tags?.map((tag) => tag.trim()).filter(Boolean).slice(0, 4) ?? [];
	const presentation = publicEventPresentation(entry);

  if (featured) {
    return (
      <article className="relative isolate overflow-hidden rounded-[26px] border border-[rgb(255_255_255_/_.14)] bg-[var(--site-night-2)] shadow-[0_28px_100px_rgb(0_0_0_/_.28)]" data-rise>
        <div className="grid min-h-[min(620px,74svh)] grid-cols-[minmax(0,1.08fr)_minmax(280px,.92fr)] max-[800px]:grid-cols-1">
          <div className="relative flex flex-col justify-between gap-14 overflow-hidden bg-[radial-gradient(circle_at_20%_10%,rgb(40_205_183_/.22),transparent_45%),var(--site-night-2)] p-[clamp(22px,4vw,64px)]">
            <div className="flex items-start justify-between gap-6">
              <p className={kit.meta}>Featured challenge</p>
              <span className="font-[family-name:var(--font-alexandria)] text-[.78rem] text-[var(--site-sky-ink)]" lang="ar" dir="rtl">مساحة للتحدي</span>
            </div>
            <div>
				<div className="mb-4 flex flex-wrap items-center gap-2"><p className="m-0 text-[.68rem] uppercase tracking-[.16em] text-[var(--site-sky-ink)]">{entry.data.category || "Competition"}</p><EventStatusBadge status={presentation.status} /></div>
              <h2 className="m-0 max-w-[12ch] text-[clamp(2.8rem,6.5vw,7.8rem)] font-normal leading-[.86] tracking-[-.08em]">{entry.data.title}</h2>
              {summary ? <p className="mt-7 max-w-[48ch] text-[clamp(.9rem,1.15vw,1.06rem)] leading-[1.7] text-[var(--site-copy)]">{summary}</p> : null}
				<EventMeta entry={entry} />
				{presentation.countdownTarget && presentation.countdownLabel ? <EventCountdown targetAt={presentation.countdownTarget} label={presentation.countdownLabel} /> : null}
			</div>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
					<div className="flex flex-wrap items-center gap-4"><CompetitionLink entry={entry}>Open challenge</CompetitionLink>{entry.data.registrationStatus ? <EventRegistration status={entry.data.registrationStatus} url={presentation.registrationUrl} /> : null}</div>
              {tags.length ? <span className="text-[.65rem] uppercase tracking-[.12em] text-[var(--site-copy)]">{tags.join(" · ")}</span> : null}
            </div>
          </div>
          <div className="relative min-h-[280px] overflow-hidden border-l border-[rgb(255_255_255_/_.12)] bg-[#0b1115] max-[800px]:min-h-[340px] max-[800px]:border-l-0 max-[800px]:border-t">
            {image ? (
              <div data-clip="side" className="absolute inset-0 overflow-hidden">
                <Image src={image} alt="" fill sizes="(max-width: 800px) 100vw, 44vw" className="object-cover opacity-80" unoptimized />
                <div data-clip-inner className="absolute inset-0 bg-[linear-gradient(145deg,rgb(5_7_10_/.1),rgb(5_7_10_/.72))]" />
              </div>
            ) : null}
            <span aria-hidden="true" className="absolute inset-5 rounded-[18px] border border-[rgb(255_255_255_/_.14)]" />
            <span aria-hidden="true" className={`${kit.outline} absolute bottom-5 right-5 text-[clamp(5rem,13vw,13rem)] leading-[.75] [--stroke:rgb(82_232_209_/_.72)]`}>GO</span>
            {!image ? <p className="absolute inset-0 grid place-items-center p-8 text-center text-[.68rem] uppercase tracking-[.16em] text-[var(--site-copy)]">No published image for this challenge</p> : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <li data-rise className="border-t border-[rgb(255_255_255_/_.1)] last:border-b">
      <article className="group/card grid min-h-[clamp(150px,15vw,224px)] grid-cols-[clamp(78px,11vw,170px)_minmax(0,1fr)_auto] items-center gap-x-[clamp(14px,3vw,44px)] px-[var(--site-gutter)] py-6 transition-colors duration-500 hover:bg-[rgb(40_205_183_/.08)] max-[650px]:grid-cols-[minmax(0,1fr)_auto] max-[650px]:gap-y-4">
        <div className="relative hidden aspect-[1.2/1] overflow-hidden rounded-[14px] border border-[rgb(255_255_255_/_.12)] bg-[var(--site-night-2)] max-[650px]:col-span-full max-[650px]:block max-[650px]:aspect-[2.2/1] min-[651px]:block">
          {image ? <Image src={image} alt="" fill sizes="(max-width: 650px) 100vw, 14vw" className="object-cover opacity-75 grayscale transition duration-700 group-hover/card:scale-105 group-hover/card:grayscale-0" unoptimized /> : <span className={`${kit.outline} absolute bottom-2 right-3 text-[clamp(3rem,6vw,5rem)] leading-none [--stroke:rgb(82_232_209_/_.5)]`}>—</span>}
        </div>
        <div className="min-w-0">
			<div className="flex flex-wrap items-center gap-2"><p className="m-0 text-[.64rem] uppercase tracking-[.14em] text-[var(--site-sky-ink)]">{past ? "Archive" : "Published challenge"}{entry.data.time ? ` · ${entry.data.time}` : ""}</p><EventStatusBadge status={presentation.status} /></div>
          <h3 className="mt-2 mb-0 max-w-[24ch] text-[clamp(1.75rem,3.7vw,4rem)] font-normal leading-[.95] tracking-[-.07em] transition-transform duration-500 group-hover/card:translate-x-2">{entry.data.title}</h3>
          {summary ? <p className="mt-3 max-w-[58ch] text-[.82rem] leading-[1.6] text-[var(--site-copy)]">{summary}</p> : null}
			{entry.data.location ? <p className="mt-3 text-[.72rem] text-[var(--site-copy)]">{entry.data.location}</p> : null}
			{presentation.countdownTarget && presentation.countdownLabel ? <EventCountdown targetAt={presentation.countdownTarget} label={presentation.countdownLabel} /> : null}
		</div>
		<div className="flex flex-col items-end gap-3 text-right">
			<p className={`m-0 text-[.7rem] uppercase tracking-[.12em] ${past ? "text-[var(--site-copy)]" : "text-[var(--site-sky-ink)]"}`}>{eventDisplayDate(entry) ? formatEventDate(eventDisplayDate(entry)) : "Date not listed"}</p>
			{entry.data.registrationStatus ? <EventRegistration status={entry.data.registrationStatus} url={presentation.registrationUrl} /> : null}
          <CompetitionLink entry={entry} className="justify-end"><span className="sr-only">{entry.data.title}: </span>Details</CompetitionLink>
        </div>
      </article>
    </li>
  );
}
