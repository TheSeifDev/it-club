import type {
  ContentData,
  ContentEntry,
} from "../../../lib/site-content/types.ts";

export type EntryView = ContentEntry & {
  created_at?: string | null;
  updated_at?: string | null;
  published_at?: string | null;
};

export type FormModel = {
  title: string;
  subtitle: string;
  summary: string;
  body: string;
  arabicTitle: string;
  image: string;
  href: string;
  committee: string;
  role: string;
  date: string;
  time: string;
  startsAt: string;
  endsAt: string;
  registrationStatus: "" | "open" | "closed" | "soon";
  registrationUrl: string;
  location: string;
  email: string;
  category: string;
  responsibilitiesText: string;
  tagsText: string;
  linksText: string;
  alumni: boolean;
};

export type ApiErrorShape = {
  error?: string;
  message?: string;
  code?: string;
  issues?: unknown;
};

export const EMPTY_FORM: FormModel = {
  title: "",
  subtitle: "",
  summary: "",
  body: "",
  arabicTitle: "",
  image: "",
  href: "",
  committee: "",
  role: "",
  date: "",
  time: "",
  startsAt: "",
  endsAt: "",
  registrationStatus: "",
  registrationUrl: "",
  location: "",
  email: "",
  category: "",
  responsibilitiesText: "",
  tagsText: "",
  linksText: "",
  alumni: false,
};

export function toLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function fromLocalInput(value: string): string | null {
  if (!value.trim()) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null;
}

export function formFromEntry(entry: EntryView | null): FormModel {
  if (!entry) return { ...EMPTY_FORM };
  const data = entry.data;
  return {
    title: data.title ?? "",
    subtitle: data.subtitle ?? "",
    summary: data.summary ?? "",
    body: data.body ?? "",
    arabicTitle: data.arabicTitle ?? "",
    image: data.image ?? "",
    href: data.href ?? "",
    committee: data.committee ?? "",
    role: data.role ?? "",
    date: data.date ?? "",
    time: data.time ?? "",
    startsAt: toLocalInput(data.startsAt),
    endsAt: toLocalInput(data.endsAt),
    registrationStatus: data.registrationStatus ?? "",
    registrationUrl: data.registrationUrl ?? "",
    location: data.location ?? "",
    email: data.email ?? "",
    category: data.category ?? "",
    responsibilitiesText: (data.responsibilities ?? []).join("\n"),
    tagsText: (data.tags ?? []).join(", "),
    linksText: (data.links ?? [])
      .map((link) => `${link.label} | ${link.href}`)
      .join("\n"),
    alumni: Boolean(data.alumni),
  };
}

export function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseLinks(
  value: string,
): Array<{ label: string; href: string }> {
  return parseLines(value)
    .map((line) => {
      const splitAt = line.indexOf("|");
      if (splitAt < 0) return { label: line.trim(), href: line.trim() };
      return {
        label: line.slice(0, splitAt).trim(),
        href: line.slice(splitAt + 1).trim(),
      };
    })
    .filter((link) => link.label && link.href);
}

/**
 * Serializes form state to ContentData.
 * Converts browser datetime-local inputs (`startsAt`/`endsAt`) into strict timezone-qualified
 * ISO timestamps, falling back to the raw trimmed string if unparseable so server validation
 * rejects malformed values rather than silently dropping them.
 * Legacy `date` and `time` fields remain preserved when present on existing entries.
 */
export function toContentData(model: FormModel): ContentData {
  const optionalFields = [
    "subtitle",
    "summary",
    "body",
    "arabicTitle",
    "image",
    "href",
    "committee",
    "role",
    "date",
    "time",
    "startsAt",
    "endsAt",
    "registrationStatus",
    "registrationUrl",
    "location",
    "email",
    "category",
  ] as const;
  const data: ContentData = { title: model.title.trim() };
  for (const key of optionalFields) {
    const value = model[key].trim();
    if (!value) continue;
    if (key === "startsAt" || key === "endsAt") {
      const iso = fromLocalInput(value);
      Object.assign(data, { [key]: iso ?? value });
      continue;
    }
    Object.assign(data, { [key]: value });
  }
  const responsibilities = parseLines(model.responsibilitiesText);
  const tags = model.tagsText
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const links = parseLinks(model.linksText);
  if (responsibilities.length) data.responsibilities = responsibilities;
  if (tags.length) data.tags = tags;
  if (links.length) data.links = links;
  if (model.alumni) data.alumni = true;
  return data;
}

export function compactError(
  status: number,
  body?: ApiErrorShape,
  purpose?: "read" | "save" | "upload",
): string {
  if (status === 401)
    return "Your owner session has expired. Sign in again to continue.";
  if (status === 403)
    return "This account does not have owner access to the site content workspace.";
  if (status === 404)
    return "This content item is no longer available. Reload the list to continue.";
  if (status === 409)
    return "This item changed elsewhere while you were editing. Reload the latest revision before saving again.";
  if (status === 413)
    return "That image is larger than the 4 MiB upload limit.";
  if (status === 415) return "Choose a PNG, JPEG or WebP image.";
  if (status === 503 && purpose === "upload")
    return "Image storage is not configured yet. No file was uploaded.";
  if (status === 503)
    return "The content database is not configured yet. The workspace is read-only until setup is complete.";
  if (status === 400 && (body?.error || body?.message || body?.issues)) {
    const sanitize = (input: string) =>
      input.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
    const message = sanitize(body.error || body.message || "");
    const issues = Array.isArray(body.issues)
      ? body.issues
          .filter((issue): issue is string => typeof issue === "string")
          .map((issue) => sanitize(issue).slice(0, 200))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    if (issues.length > 0) {
      return `${message || "Request validation failed."} ${issues.join(" ")}`.slice(
        0,
        1_000,
      );
    }
    if (message.length > 0 && message.length < 240) return message;
  }
  if (purpose === "read")
    return "The content list could not be loaded. Please try again.";
  if (purpose === "upload")
    return "The image could not be uploaded. Please check the file and try again.";
  return "That change could not be saved. Please try again.";
}
