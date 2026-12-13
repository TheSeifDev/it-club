/**
 * IT Club store — reservation rules (pure, no I/O).
 * A visitor reserves exactly one kit for themselves; it is not a cart.
 * The record (including the payment screenshot) goes straight to the club Google Sheet.
 */
export const STORE_BUNDLE_PRICE_EGP = 250;
export const STORE_ID_PRICE_EGP = 50;
export const STORE_ID_ONLY_QUERY_PARAM = "kit";
export const STORE_ID_ONLY_QUERY_VALUE = "id-only";
export const STORE_PAYMENT_METHODS = [
  { value: "INSTA", label: "InstaPay", number: "01113085079" },
  { value: "محفظه", label: "Wallet (محفظة)", number: "01009622968" },
] as const;
export type StorePaymentMethod = (typeof STORE_PAYMENT_METHODS)[number]["value"];
export const STORE_INSTAPAY_NUMBER = STORE_PAYMENT_METHODS[0].number;
export const STORE_WALLET_NUMBER = STORE_PAYMENT_METHODS[1].number;
export const STORE_CONTACT_EMAIL = "contact@itclub.one";

export const STORE_EDITIONS = {
  full: { code: "A", label: "Vest + ID + lanyard", priceEgp: STORE_BUNDLE_PRICE_EGP },
  id: { code: "B", label: "ID + lanyard", priceEgp: STORE_ID_PRICE_EGP },
} as const;
export type StoreEdition = keyof typeof STORE_EDITIONS;

export function isIdOnlyUnlocked(param: string | string[] | undefined | null): boolean {
  const value = Array.isArray(param) ? param[0] : param;
  return typeof value === "string" && value.trim() === STORE_ID_ONLY_QUERY_VALUE;
}

export const STORE_ELIGIBILITY = {} as const;
export type StoreEligibility = string;

export const STORE_COMMITTEES = [
  { value: "HR", label: "Human Resources" },
  { value: "PR", label: "Public Relations" },
  { value: "SM", label: "Social Media" },
  { value: "OC", label: "Organizing Committee" },
  { value: "IT", label: "Information Technology" },
] as const;
export type StoreCommittee = (typeof STORE_COMMITTEES)[number]["value"];

export const STORE_VEST_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type StoreVestSize = (typeof STORE_VEST_SIZES)[number];

export type StoreReservation = {
  edition: StoreEdition;
  eligibility: StoreEligibility | null;
  name: string;
  academicId: string;
  committee: StoreCommittee;
  vestSize: StoreVestSize | null;
  phone: string;
  paymentMethod: StorePaymentMethod;
};

export type ReservationField = "edition" | "eligibility" | "name" | "academicId" | "committee" | "vestSize" | "phone" | "paymentMethod" | "screenshot";
export type ReservationResult =
  | { ok: true; value: StoreReservation }
  | { ok: false; errors: Partial<Record<ReservationField, string>> };

const CONTROL = /[\u0000-\u001f\u007f]/;
/** Arabic-Indic and Persian digits → Latin, so "٢٠٢٤١٢٣" is accepted as typed. */
export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
}

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

export function validateReservation(raw: unknown): ReservationResult {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const errors: Partial<Record<ReservationField, string>> = {};

  // Edition must match "full" or "id" - null/undefined/other values trigger error
  let edition: StoreEdition = "full";
  if (input.edition === "full" || input.edition === "id") {
    edition = input.edition;
  } else {
    errors.edition = "Choose what you’re reserving.";
  }

  const name = typeof input.name === "string" ? input.name.replace(/\s+/g, " ").trim() : "";
  if (name.length < 3 || name.length > 80 || CONTROL.test(name) || !/\p{L}/u.test(name)) errors.name = "Write your full name.";

  const academicId = typeof input.academicId === "string" ? normalizeDigits(input.academicId).replace(/\s+/g, "").toUpperCase() : "";
  if (!/^[A-Z0-9-]{4,20}$/.test(academicId) || !/\d/.test(academicId)) errors.academicId = "Enter your academic ID (numbers only, as on your card).";

  const committeeValues = STORE_COMMITTEES.map((item) => item.value);
  if (!includes(committeeValues, input.committee)) errors.committee = "Choose your committee.";

  // Vest size is only required for the "full" kit edition
  let vestSize: StoreVestSize | null = null;
  if (edition === "full") {
    if (includes(STORE_VEST_SIZES, input.vestSize)) vestSize = input.vestSize;
    else errors.vestSize = "Choose your vest size.";
  }

  const phone = typeof input.phone === "string" ? normalizeDigits(input.phone).replace(/\s+/g, "").trim() : "";
  if (!/^01\d{9}$/.test(phone)) errors.phone = "Enter a valid Egyptian phone number (01XXXXXXXXX).";

  const paymentValues = STORE_PAYMENT_METHODS.map((item) => item.value);
  if (!includes(paymentValues, input.paymentMethod)) errors.paymentMethod = "Choose where you sent the payment.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      edition,
      eligibility: null,
      name,
      academicId,
      committee: input.committee as StoreCommittee,
      vestSize,
      phone,
      paymentMethod: input.paymentMethod as StorePaymentMethod,
    },
  };
}

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
/** Human-readable, unambiguous code (no 0/O/1/I). `bytes` should be cryptographically random. */
export function reservationCode(bytes: ArrayLike<number>): string {
  let out = "";
  for (let index = 0; index < 5; index += 1) out += CODE_ALPHABET[(bytes[index] ?? 0) % CODE_ALPHABET.length];
  return `ITC-${out}`;
}

export function committeeLabel(value: StoreCommittee): string {
  return STORE_COMMITTEES.find((item) => item.value === value)?.label ?? value;
}

/** Column order of the club Google Sheet (see docs/store-reservations-sheet.md). */
export const RESERVATION_SHEET_COLUMNS = [
  "Submitted at",
  "Code",
  "Kit",
  "Eligibility",
  "Price (EGP)",
  "Name",
  "Academic ID",
  "Committee",
  "Vest size",
  "Phone",
  "Payment screenshot",
  "Status",
  "Payment method",
] as const;

export function reservationSheetRow(code: string, value: StoreReservation, at: Date, screenshotName: string): string[] {
  const editionMeta = STORE_EDITIONS[value.edition];
  return [
    at.toISOString(),
    code,
    editionMeta.label,
    "",
    String(editionMeta.priceEgp),
    value.name,
    `'${value.academicId}`,
    committeeLabel(value.committee),
    value.vestSize ?? "",
    value.phone,
    screenshotName,
    "Reserved",
    value.paymentMethod,
  ];
}
