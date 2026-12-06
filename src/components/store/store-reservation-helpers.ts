export const STORE_UNAVAILABLE_CODE = "STORE_UNAVAILABLE";
export const STORE_UNAVAILABLE_FALLBACK_MESSAGE =
  "Reservations are temporarily unavailable. Your details are still here—please try again in a moment.";

/** Generates a stable client idempotency key matching ^[A-Za-z0-9_-]{16,80}$. */
export function createIdempotencyKey(): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 14);
  return `res_${time}_${rand}`.padEnd(16, "0").slice(0, 80);
}

/** Formats an honest, actionable client error message while surfacing STORE_UNAVAILABLE when applicable. */
export function formatReserveErrorMessage(
  status: number,
  data: { error?: string; code?: string } | null | undefined,
): string {
  const code = typeof data?.code === "string" ? data.code.trim() : "";
  const rawError = typeof data?.error === "string" ? data.error.trim() : "";
  if (status === 503 || code === STORE_UNAVAILABLE_CODE) {
    const base = rawError || STORE_UNAVAILABLE_FALLBACK_MESSAGE;
    return base.includes(STORE_UNAVAILABLE_CODE) ? base : `${base} (${STORE_UNAVAILABLE_CODE})`;
  }
  return rawError || "We couldn’t save the reservation. Try again in a moment.";
}
