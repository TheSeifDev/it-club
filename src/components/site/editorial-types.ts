export type EditorialTrack = {
  id: string;
  slug: string;
  title: string;
  arabicTitle?: string;
  category?: string;
  summary?: string;
  capabilities: string[];
  color: string;
  ink: string;
  /** Short typographic code, e.g. "HR". */
  code?: string;
};

export type EditorialPerson = {
  id: string;
  slug: string;
  name: string;
  role?: string;
  committee?: string;
  scope: string;
};

export type EditorialEvent = {
  id: string;
  slug: string;
  title: string;
  date: string;
  dateTime?: string;
  day?: string;
  month?: string;
  year?: string;
  time?: string;
  location?: string;
  category?: string;
  image?: string;
	href?: string;
	summary?: string;
	status?: "live" | "near" | "upcoming" | "past" | "undated";
	countdownTarget?: number;
	countdownLabel?: "Starts in" | "Ends in";
	registrationStatus?: "open" | "closed" | "soon";
	registrationUrl?: string;
};

export type EditorialPartner = {
  id: string;
  name: string;
  href?: string;
};
