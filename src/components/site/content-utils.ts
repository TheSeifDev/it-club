import { cache } from "react";
import type { Metadata } from "next";
import { getPublicSiteContent } from "../../../lib/site-content/public.ts";
import type { ContentEntry } from "../../../lib/site-content/types.ts";
import { isSafeContentUrl, isValidTimestamp } from "../../../lib/site-content/validation.ts";

export const SITE_ORIGIN = "https://dev.itclub.one";

export const readPublicSiteContent = cache(getPublicSiteContent);

export function publicMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
    openGraph: {
      title: `${title} — IT Club | BATU`,
      description,
      url: path,
      siteName: "IT Club",
      locale: "en_US",
      type: "website",
    },
  };
}

export function isPublishedNow(entry: ContentEntry, now = Date.now()): boolean {
  if (entry.status !== "published") return false;
  if (entry.publish_at) {
    const publishTime = new Date(entry.publish_at).getTime();
    if (!Number.isFinite(publishTime) || publishTime > now) return false;
  }
  if (entry.unpublish_at) {
    const unpublishTime = new Date(entry.unpublish_at).getTime();
    if (!Number.isFinite(unpublishTime) || unpublishTime <= now) return false;
  }
  return true;
}

export function publishedEntries(entries: ContentEntry[]): ContentEntry[] {
  const now = Date.now();
  return entries.filter((entry) => isPublishedNow(entry, now)).sort((a, b) => a.sort_order - b.sort_order);
}

export function publicMembers(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => {
    if (entry.kind !== "member" || entry.data.alumni) return false;
    const role = entry.data.role?.trim();
    const committee = entry.data.committee?.trim();
    const unresolved = [role, committee].some((value) =>
      /unresolved|pending|unknown|unassigned|none/i.test(value ?? ""),
    );
    const excludedPrHead =
      /^head(?:\s+of\s+|\s+)?(?:pr|public relations)?$/i.test(role ?? "") &&
      /public relations/i.test(committee ?? "");
    return Boolean(entry.slug && entry.data.title.trim() && role && committee && !unresolved && !excludedPrHead);
  });
}

export function publicAlumni(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => {
    if (entry.kind !== "member" || !entry.data.alumni) return false;
    const hasScope = Boolean(
      entry.data.responsibilities?.some((item) => item.trim()) ||
        entry.data.summary?.trim() ||
        entry.data.body?.trim(),
    );
    return Boolean(entry.slug && entry.data.title.trim() && entry.data.role?.trim() && hasScope);
  });
}

export function publicBoards(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => entry.kind === "board");
}

export function publicTracks(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => entry.kind === "track");
}

export function publicPages(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => entry.kind === "page");
}

export function publicEvents(entries: ContentEntry[]): ContentEntry[] {
	return publishedEntries(entries).filter((entry) => entry.kind === "event");
}

export type PublicEventStatus = "live" | "near" | "upcoming" | "past" | "undated";

export type PublicEventPresentation = {
	status: PublicEventStatus;
	startAt?: number;
	endAt?: number;
	countdownTarget?: number;
	countdownLabel?: "Starts in" | "Ends in";
	registrationUrl?: string;
};

const CAIRO_TIME_ZONE = "Africa/Cairo";
const LEGACY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LEGACY_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const LEGACY_CLOCK = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;
const NEAR_EVENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1_000;

function validCalendarDate(year: number, month: number, day: number): boolean {
	const candidate = new Date(Date.UTC(year, month - 1, day));
	return candidate.getUTCFullYear() === year && candidate.getUTCMonth() === month - 1 && candidate.getUTCDate() === day;
}

/** Resolve a wall-clock Cairo date without assuming a fixed UTC offset. */
function cairoLocalTimestamp(dateValue: string, clockValue = "00:00:00"): number | undefined {
	const dateMatch = LEGACY_DATE.exec(dateValue);
	const clockMatch = LEGACY_CLOCK.exec(clockValue);
	if (!dateMatch || !clockMatch) return undefined;
	const [, yearText, monthText, dayText] = dateMatch;
	const [, hourText, minuteText, secondText = "0"] = clockMatch;
	const year = Number(yearText);
	const month = Number(monthText);
	const day = Number(dayText);
	const hour = Number(hourText);
	const minute = Number(minuteText);
	const second = Number(secondText);
	if (!validCalendarDate(year, month, day) || hour > 23 || minute > 59 || second > 59) return undefined;
	const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
	let candidate = targetAsUtc;
	const formatter = new Intl.DateTimeFormat("en-GB", {
		timeZone: CAIRO_TIME_ZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	});
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const parts = formatter.formatToParts(new Date(candidate));
		const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value ?? "NaN");
		const observedAsUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
		candidate += targetAsUtc - observedAsUtc;
	}
	return Number.isFinite(candidate) ? candidate : undefined;
}

function validLegacyClock(value?: string): boolean {
	return Boolean(value && cairoLocalTimestamp("2000-01-01", value));
}

type EventTiming = {
	startAt?: number;
	endAt?: number;
	dateOnly: boolean;
	dateKey?: string;
	exactStart: boolean;
};

function eventTiming(entry: ContentEntry): EventTiming | undefined {
	const data = entry.data;
	if (Object.prototype.hasOwnProperty.call(data, "startsAt")) {
		const startAt = isValidTimestamp(data.startsAt) && typeof data.startsAt === "string" ? Date.parse(data.startsAt) : undefined;
		const endAt = isValidTimestamp(data.endsAt) && typeof data.endsAt === "string" ? Date.parse(data.endsAt) : undefined;
		return { startAt: Number.isFinite(startAt) ? startAt : undefined, endAt: Number.isFinite(endAt) ? endAt : undefined, dateOnly: false, exactStart: Number.isFinite(startAt) };
	}
	const rawDate = data.date?.trim();
	if (!rawDate) return undefined;
	const dateMatch = LEGACY_DATE.exec(rawDate);
	if (dateMatch) {
		const [, yearText, monthText, dayText] = dateMatch;
		if (!validCalendarDate(Number(yearText), Number(monthText), Number(dayText))) return undefined;
		const exactStart = validLegacyClock(data.time);
		const startAt = cairoLocalTimestamp(rawDate, exactStart ? data.time : "00:00:00");
		return { startAt, dateOnly: !exactStart, dateKey: rawDate, exactStart };
	}
	if (!LEGACY_TIMESTAMP.test(rawDate) || !Number.isFinite(Date.parse(rawDate))) return undefined;
	return { startAt: Date.parse(rawDate), dateOnly: false, exactStart: true };
}

export function eventStartAt(entry: ContentEntry): number | undefined {
	return eventTiming(entry)?.startAt;
}

function calendarDayDifference(fromDate: string, toDate: string): number {
	const from = fromDate.split("-").map(Number);
	const to = toDate.split("-").map(Number);
	return (Date.UTC(to[0], to[1] - 1, to[2]) - Date.UTC(from[0], from[1] - 1, from[2])) / (24 * 60 * 60 * 1_000);
}

export function publicEventStatus(entry: ContentEntry, now = Date.now()): PublicEventStatus {
	const timing = eventTiming(entry);
	if (timing?.startAt === undefined || !Number.isFinite(timing.startAt)) return "undated";
	if (timing.dateOnly && timing.dateKey) {
		const dayDifference = calendarDayDifference(cairoDateKey(now), timing.dateKey);
		if (dayDifference < 0) return "past";
		return dayDifference <= 7 ? "near" : "upcoming";
	}
	if (timing.endAt !== undefined && timing.startAt <= now && now < timing.endAt) return "live";
	if (timing.startAt > now) return timing.startAt - now <= NEAR_EVENT_WINDOW_MS ? "near" : "upcoming";
	return "past";
}

export function safeRegistrationHref(value?: string): string | undefined {
	if (!value || !isSafeContentUrl(value, "link")) return undefined;
	return value;
}

export function publicEventPresentation(entry: ContentEntry, now = Date.now()): PublicEventPresentation {
	const timing = eventTiming(entry);
	const status = publicEventStatus(entry, now);
	const registrationUrl = safeRegistrationHref(entry.data.registrationUrl);
	const presentation: PublicEventPresentation = { status, registrationUrl };
	if (timing?.startAt !== undefined) presentation.startAt = timing.startAt;
	if (timing?.endAt !== undefined) presentation.endAt = timing.endAt;
	if (status === "live" && timing?.endAt !== undefined) {
		presentation.countdownTarget = timing.endAt;
		presentation.countdownLabel = "Ends in";
	} else if ((status === "near" || status === "upcoming") && timing?.exactStart && timing.startAt !== undefined) {
		presentation.countdownTarget = timing.startAt;
		presentation.countdownLabel = "Starts in";
	}
	return presentation;
}

export function eventDisplayDate(entry: ContentEntry): string | undefined {
	if (Object.prototype.hasOwnProperty.call(entry.data, "startsAt")) return isValidTimestamp(entry.data.startsAt) && typeof entry.data.startsAt === "string" ? entry.data.startsAt : undefined;
	return entry.data.date;
}

function cairoDateKey(timestamp: number): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatEventDate(value?: string): string {
  if (!value?.trim()) return "DATE NOT LISTED";
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  const timestamp = dateOnly
    ? Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12)
    : Date.parse(value);
  if (!Number.isFinite(timestamp)) return value.trim();
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Africa/Cairo",
  }).format(timestamp);
}

export function publicEventTimeline(entries: ContentEntry[], now = Date.now()): {
  upcoming: ContentEntry[];
  archive: ContentEntry[];
  undated: ContentEntry[];
} {
  const events = publicEvents(entries);
	const timestamp = (entry: ContentEntry) => eventStartAt(entry) ?? Number.NaN;
	const undated = events.filter((entry) => publicEventStatus(entry, now) === "undated");
	const dated = events.filter((entry) => publicEventStatus(entry, now) !== "undated");
	const upcoming = dated.filter((entry) => ["live", "near", "upcoming"].includes(publicEventStatus(entry, now)));
	const archive = dated.filter((entry) => publicEventStatus(entry, now) === "past");
	const statusOrder = (entry: ContentEntry) => publicEventStatus(entry, now) === "live" ? 0 : 1;
	return {
		upcoming: upcoming.sort((a, b) => statusOrder(a) - statusOrder(b) || timestamp(a) - timestamp(b)),
    archive: archive.sort((a, b) => timestamp(b) - timestamp(a)),
    undated,
  };
}

export function publicSponsors(entries: ContentEntry[]): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => entry.kind === "sponsor");
}

export function activeAnnouncements(entries: ContentEntry[], now = Date.now()): ContentEntry[] {
  return publishedEntries(entries).filter((entry) => {
    return (
      entry.kind === "announcement" &&
      (!entry.publish_at || new Date(entry.publish_at).getTime() <= now) &&
      (!entry.unpublish_at || new Date(entry.unpublish_at).getTime() > now)
    );
  });
}

export function safeHref(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("//") || /[\u0000-\u001f]/.test(trimmed)) return undefined;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "mailto:" ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function safeImage(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function validSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function lookupBySlug(entries: ContentEntry[], slug: string): ContentEntry | undefined {
  if (!validSlug(slug)) return undefined;
  return publishedEntries(entries).find((entry) => entry.slug === slug);
}

export function displayResponsibilities(entry: ContentEntry): string[] {
  const values = entry.data.responsibilities?.map((item) => item.trim()).filter(Boolean) ?? [];
  if (values.length) return values;
  const fallback = entry.data.summary?.trim() || entry.data.body?.trim();
  return fallback ? [fallback] : [];
}
