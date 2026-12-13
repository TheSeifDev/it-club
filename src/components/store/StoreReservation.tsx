"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  committeeLabel,
  STORE_BUNDLE_PRICE_EGP,
  STORE_COMMITTEES,
  STORE_EDITIONS,
  STORE_PAYMENT_METHODS,
  STORE_VEST_SIZES,
  STORE_INSTAPAY_NUMBER,
  STORE_WALLET_NUMBER,
  validateReservation,
  type ReservationField,
  type StoreCommittee,
  type StoreEdition,
  type StorePaymentMethod,
  type StoreVestSize,
} from "@/lib/store/catalog";
import { createIdempotencyKey, formatReserveErrorMessage } from "./store-reservation-helpers";

type Errors = Partial<Record<ReservationField, string>>;
type Done = { code: string; stored: boolean };

const label = "m-0 text-[.6rem] font-medium uppercase tracking-[.16em] text-[var(--site-mist)]";
const input =
  "mt-2.5 block min-h-[54px] w-full rounded-[14px] bg-[var(--site-glass-soft)] px-4 text-[.92rem] text-[var(--site-ink)] shadow-[inset_0_0_0_1px_var(--site-glass-border)] outline-none transition placeholder:text-[var(--site-mist)] focus:shadow-[inset_0_0_0_1px_var(--site-sky-ink)] aria-[invalid=true]:shadow-[inset_0_0_0_1px_rgb(255_120_120_/_.6)]";
const chip = (on: boolean) =>
  `min-h-11 rounded-full px-4 text-[.72rem] transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-sky-ink)] motion-reduce:transition-none ${
    on ? "bg-[var(--site-ink)] text-[var(--site-night)]" : "bg-white/[.05] text-[var(--site-copy)] hover:bg-white/10 hover:text-[var(--site-ink)]"
  }`;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 mb-0 text-[.66rem] text-[rgb(255_150_150)]" role="alert">
      {message}
    </p>
  );
}

function Choice<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
}: {
  name: string;
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={error ? `${id}-e` : undefined}>
      <legend className={label}>{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={legend}>
        {options.map((option) => (
          <button
            aria-checked={value === option.value}
            className={chip(value === option.value)}
            key={option.value}
            name={name}
            onClick={() => onChange(option.value)}
            role="radio"
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
      <FieldError id={`${id}-e`} message={error} />
    </fieldset>
  );
}

function Step({ number, title, arabic, children }: { number: string; title: string; arabic: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] bg-[var(--site-glass)] p-[clamp(22px,2.6vw,38px)] shadow-[inset_0_1px_0_var(--site-glass-highlight)]">
      <div className="flex items-baseline justify-between gap-4">
        <p className="m-0 flex items-baseline gap-4">
          <span className="text-[.7rem] tabular-nums text-[var(--site-sky-ink)]">{number}</span>
          <span className="text-[clamp(1.4rem,2.2vw,2rem)] leading-none tracking-[-.06em] text-[var(--site-ink)]">{title}</span>
        </p>
        <span className="font-[family-name:var(--font-alexandria)] text-[.78rem] text-[var(--site-sky-ink)]" dir="rtl" lang="ar">
          {arabic}
        </span>
      </div>
      <div className="mt-[clamp(20px,2.4vw,32px)]">{children}</div>
    </section>
  );
}

function KitCard({
  selectable = false,
  selected = true,
  onSelect,
  letter,
  kicker,
  title,
  body,
  price,
}: {
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  letter: string;
  kicker: string;
  title: string;
  body: string;
  price: React.ReactNode;
}) {
  return (
    <div
      className={`group/kit relative isolate flex min-h-[210px] flex-col overflow-hidden rounded-[18px] p-[clamp(20px,2.2vw,30px)] transition-[background-color,box-shadow] duration-500 motion-reduce:transition-none ${
        selected
          ? "bg-[rgb(40_205_183_/_.1)] shadow-[inset_0_0_0_1px_rgb(82_232_209_/_.55)]"
          : "bg-white/[.025] shadow-[inset_0_0_0_1px_var(--site-glass-border)] hover:bg-white/[.045]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-[.05em] -bottom-[.22em] -z-[1] text-[clamp(8rem,13vw,13rem)] leading-none tracking-[-.09em] text-transparent transition-[-webkit-text-stroke-color] duration-500 [-webkit-text-stroke:1px_rgb(255_255_255_/_.12)] ${
          selected ? "[-webkit-text-stroke-color:rgb(82_232_209_/_.5)]" : ""
        }`}
      >
        {letter}
      </span>
      {selectable ? (
        <button
          aria-checked={selected}
          className="absolute inset-0 z-0 rounded-[18px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--site-sky-ink)]"
          onClick={onSelect}
          role="radio"
          type="button"
        >
          <span className="sr-only">{title}</span>
        </button>
      ) : null}
      <div className="pointer-events-none relative flex items-start justify-between gap-3">
        <p className="m-0 text-[.6rem] uppercase tracking-[.16em] text-[var(--site-sky-ink)]">{kicker}</p>
        <span
          className={`rounded-full px-3 py-1.5 text-[.58rem] uppercase tracking-[.14em] transition duration-500 ${
            selected ? "bg-[var(--site-sky)] text-[var(--site-night)]" : "bg-white/[.06] text-[var(--site-mist)]"
          }`}
        >
          {selectable ? (selected ? "Reserving" : "Select") : "Included"}
        </span>
      </div>
      <h3 className="pointer-events-none relative mt-5 mb-0 text-[clamp(1.6rem,2.4vw,2.4rem)] font-normal leading-[1] tracking-[-.065em]">{title}</h3>
      <p className="pointer-events-none relative mt-3 mb-0 max-w-[44ch] text-[.78rem] leading-[1.75] text-[var(--site-copy)]">{body}</p>
      <div className="pointer-events-none relative mt-auto pt-7">{price}</div>
    </div>
  );
}

/** One person, one kit: a reservation with payment screenshot uploaded to the sheet. */
export default function StoreReservation({ allowIdOnly = false }: { allowIdOnly?: boolean }) {
  const [edition, setEdition] = useState<StoreEdition>(allowIdOnly ? "id" : "full");
  const [name, setName] = useState("");
  const [academicId, setAcademicId] = useState("");
  const [committee, setCommittee] = useState<StoreCommittee | null>(null);
  const [vestSize, setVestSize] = useState<StoreVestSize | null>(null);
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<StorePaymentMethod | null>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [website, setWebsite] = useState("");
  const [serverErrors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const ids = useId();

  const activeEdition = allowIdOnly ? edition : "full";
  const priceEgp = STORE_EDITIONS[activeEdition].priceEgp;
  const selectedPayment = STORE_PAYMENT_METHODS.find((item) => item.value === paymentMethod) ?? null;

  // Validate on render to catch invalid state early
  const payload = { edition: activeEdition, eligibility: null, name, academicId, committee, vestSize: activeEdition === "full" ? vestSize : null, phone, paymentMethod };
  const check = validateReservation(payload);
  const shown: Errors = !tried ? {} : check.ok ? serverErrors : check.errors;

  useEffect(() => {
    return () => {
      if (screenshotPreview) URL.revokeObjectURL(screenshotPreview);
    };
  }, [screenshotPreview]);

  async function onScreenshotChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, screenshot: "Choose an image file (PNG, JPG or WebP)." }));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, screenshot: "The image is too large. Keep it under 8 MB." }));
      return;
    }
    setErrors((prev) => ({ ...prev, screenshot: undefined }));
    setScreenshot(file);
    setScreenshotPreview(URL.createObjectURL(file));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setTried(true);
    setErrors({});
    // Re-validate with current state to ensure KitCard selection is captured
    const currentPayload = {
      edition: activeEdition,
      eligibility: null,
      name,
      academicId,
      committee,
      vestSize: activeEdition === "full" ? vestSize : null,
      phone,
      paymentMethod,
    };
    const currentCheck = validateReservation(currentPayload);
    if (!currentCheck.ok) {
      setErrors(currentCheck.errors);
      const first = document.querySelector<HTMLElement>("[data-reserve-form] [aria-invalid='true'], [data-reserve-form] [role='alert']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!screenshot) {
      setErrors((prev) => ({ ...prev, screenshot: "Upload the payment screenshot." }));
      const first = document.querySelector<HTMLElement>("[data-reserve-form] [role='alert']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      // Convert the screenshot to base64 so the server can store it in the sheet.
      const screenshotBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result ?? "");
          const base64 = result.split(",")[1];
          if (!base64) {
            reject(new Error("Invalid screenshot format."));
          } else {
            resolve(base64);
          }
        };
        reader.onerror = () => reject(new Error("Could not read the screenshot."));
        reader.readAsDataURL(screenshot);
      });
      if (!screenshotBase64) {
        setErrors((prev) => ({ ...prev, screenshot: "Could not process the screenshot. Try again." }));
        setStatus("error");
        return;
      }
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      const response = await fetch("/api/store/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...currentPayload,
          website,
          idempotencyKey: idempotencyKeyRef.current,
          screenshot: { data: screenshotBase64, name: screenshot.name },
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reservation?: string;
        stored?: boolean;
        errors?: Errors;
        error?: string;
        code?: string;
      };
      if (!response.ok || !data.ok || !data.reservation) {
        if (data.errors) setErrors(data.errors);
        setStatus("error");
        setMessage(formatReserveErrorMessage(response.status, data));
        return;
      }
      idempotencyKeyRef.current = null;
      setDone({ code: data.reservation, stored: Boolean(data.stored) });
      setStatus("idle");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Connection lost. Check your internet and try again.");
    }
  }

  const slipRows: Array<[string, string]> = [
    ["Kit", STORE_EDITIONS[activeEdition].label],
    ["Name", name.trim() || "—"],
    ["Academic ID", academicId.trim() || "—"],
    ["Committee", committee ? committeeLabel(committee) : "—"],
    ["Phone", phone || "—"],
    ...(activeEdition === "full" ? ([["Vest size", vestSize ?? "—"]] as Array<[string, string]>) : []),
    ["Payment to", selectedPayment ? `${selectedPayment.label} · ${selectedPayment.number}` : "—"],
  ];

  return (
    <form
      id="shop-kit"
      data-reserve-form
      noValidate
      onSubmit={submit}
      className="grid scroll-mt-[var(--site-header-clearance,112px)] grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)] items-start gap-[clamp(14px,1.6vw,24px)] max-[960px]:grid-cols-1"
    >
      <div className="grid gap-[clamp(14px,1.6vw,24px)]">
        {allowIdOnly ? (
          <Step number="01" title="Choose your kit" arabic="اختار الكيت">
            <div className="grid grid-cols-2 gap-3 max-[680px]:grid-cols-1" role="radiogroup" aria-label="Kit">
              <KitCard
                selectable
                selected={activeEdition === "full"}
                onSelect={() => setEdition("full")}
                letter="A"
                kicker="Edition A · Full field kit"
                title="Vest + ID + lanyard"
                body="The complete set — the vest, your club ID, and its lanyard."
                price={
                  <p className="m-0 flex items-baseline gap-2">
                    <span className="text-[.6rem] uppercase tracking-[.16em] text-[var(--site-mist)]">EGP</span>
                    <strong className="text-[clamp(2rem,3vw,2.8rem)] font-normal leading-none tracking-[-.07em]">{STORE_EDITIONS.full.priceEgp}</strong>
                  </p>
                }
              />
              <KitCard
                selectable
                selected={activeEdition === "id"}
                onSelect={() => setEdition("id")}
                letter="B"
                kicker="Edition B · Identity set"
                title="ID + lanyard"
                body="Your club ID card and matching lanyard."
                price={
                  <p className="m-0 flex items-baseline gap-2">
                    <span className="text-[.6rem] uppercase tracking-[.16em] text-[var(--site-mist)]">EGP</span>
                    <strong className="text-[clamp(2rem,3vw,2.8rem)] font-normal leading-none tracking-[-.07em]">{STORE_EDITIONS.id.priceEgp}</strong>
                  </p>
                }
              />
            </div>
          </Step>
        ) : (
          <Step number="01" title="Your kit" arabic="الكيت الأساسي">
            <KitCard
              letter="A"
              kicker="Edition A · Full field kit"
              title="Vest + ID + lanyard"
              body="The complete set — the vest, your club ID, and its lanyard."
              price={
                <p className="m-0 flex items-baseline gap-2">
                  <span className="text-[.6rem] uppercase tracking-[.16em] text-[var(--site-mist)]">EGP</span>
                  <strong className="text-[clamp(2rem,3vw,2.8rem)] font-normal leading-none tracking-[-.07em]">{STORE_BUNDLE_PRICE_EGP}</strong>
                </p>
              }
            />
          </Step>
        )}

        <Step number="02" title="Who it’s for" arabic="بياناتك">
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 max-[680px]:grid-cols-1">
            <label className="block min-w-0">
              <span className={label}>Full name</span>
              <input
                aria-describedby={shown.name ? `${ids}-name` : undefined}
                aria-invalid={Boolean(shown.name)}
                autoComplete="name"
                className={input}
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                placeholder="As it should appear on your ID"
                value={name}
              />
              <FieldError id={`${ids}-name`} message={shown.name} />
            </label>
            <label className="block min-w-0">
              <span className={label}>Academic ID</span>
              <input
                aria-describedby={shown.academicId ? `${ids}-aid` : undefined}
                aria-invalid={Boolean(shown.academicId)}
                autoComplete="off"
                className={`${input} tabular-nums tracking-[.06em]`}
                dir="ltr"
                inputMode="numeric"
                maxLength={20}
                onChange={(event) => setAcademicId(event.target.value)}
                placeholder="الرقم الأكاديمي"
                value={academicId}
              />
              <FieldError id={`${ids}-aid`} message={shown.academicId} />
            </label>
            <div className="col-span-full">
              <Choice name="committee" legend="Committee" options={STORE_COMMITTEES.map((item) => ({ value: item.value, label: item.label }))} value={committee} onChange={setCommittee} error={shown.committee} />
            </div>
            <div className="col-span-full">
              <label className="block min-w-0">
                <span className={label}>Phone number</span>
                <input
                  aria-describedby={shown.phone ? `${ids}-phone` : undefined}
                  aria-invalid={Boolean(shown.phone)}
                  autoComplete="tel"
                  className={input}
                  maxLength={15}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Your phone number"
                  value={phone}
                />
                <FieldError id={`${ids}-phone`} message={shown.phone} />
              </label>
            </div>
            {activeEdition === "full" ? (
              <div className="col-span-full">
                <Choice name="size" legend="Vest size" options={STORE_VEST_SIZES.map((item) => ({ value: item, label: item }))} value={vestSize} onChange={setVestSize} error={shown.vestSize} />
              </div>
            ) : null}
          </div>
          <label aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            Website
            <input autoComplete="off" onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} value={website} />
          </label>
        </Step>

        <Step number="03" title="Payment" arabic="الدفع">
          <div className="rounded-[16px] bg-[var(--site-glass-soft)] p-[clamp(18px,2vw,28px)] shadow-[inset_0_0_0_1px_var(--site-glass-border)]">
            <p className="m-0 text-[.64rem] uppercase tracking-[.16em] text-[var(--site-sky-ink)]">Step 1 · Choose where you sent EGP {priceEgp} *</p>
            <fieldset
              className="mt-3.5 m-0 min-w-0 border-0 p-0"
              aria-describedby={shown.paymentMethod ? `${ids}-payment` : undefined}
              aria-invalid={Boolean(shown.paymentMethod)}
            >
              <legend className="sr-only">Payment number (required)</legend>
              <div className="grid grid-cols-2 gap-3 max-[540px]:grid-cols-1" role="radiogroup" aria-label="Payment method" aria-required="true">
                {STORE_PAYMENT_METHODS.map((method) => {
                  const active = paymentMethod === method.value;
                  const hasError = Boolean(shown.paymentMethod) && !active;
                  return (
                    <button
                      key={method.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPaymentMethod(method.value)}
                      className={`group/pay flex cursor-pointer flex-col items-start gap-2.5 rounded-[14px] px-4 py-3.5 text-left transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-sky-ink)] motion-reduce:transition-none ${
                        active
                          ? "bg-[rgb(40_205_183_/_.18)] text-[var(--site-ink)] shadow-[inset_0_0_0_1.5px_rgb(82_232_209_/_.85),0_8px_24px_rgb(0_0_0_/_.28)]"
                          : hasError
                            ? "bg-[rgb(255_120_120_/_.06)] text-[var(--site-copy)] shadow-[inset_0_0_0_1.5px_rgb(255_120_120_/_.65)] hover:-translate-y-0.5 hover:bg-white/[.08]"
                            : "bg-white/[.055] text-[var(--site-copy)] shadow-[inset_0_0_0_1px_rgb(255_255_255_/_.2)] hover:-translate-y-0.5 hover:bg-white/[.09] hover:text-[var(--site-ink)] hover:shadow-[inset_0_0_0_1px_rgb(82_232_209_/_.5)]"
                      }`}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[.6rem] uppercase tracking-[.14em] text-[var(--site-sky-ink)]">
                          <span
                            aria-hidden="true"
                            className={`grid size-4 place-items-center rounded-full border transition ${
                              active
                                ? "border-[var(--site-sky)] bg-[var(--site-sky)] text-[var(--site-night)]"
                                : "border-white/35 bg-transparent group-hover/pay:border-[var(--site-sky-ink)]"
                            }`}
                          >
                            {active ? <span className="size-1.5 rounded-full bg-[var(--site-night)]" /> : null}
                          </span>
                          <span>{method.label}</span>
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[.54rem] font-semibold uppercase tracking-[.12em] transition ${
                            active
                              ? "bg-[var(--site-sky)] text-[var(--site-night)]"
                              : "bg-white/[.08] text-[var(--site-mist)] group-hover/pay:bg-white/[.14] group-hover/pay:text-[var(--site-ink)]"
                          }`}
                        >
                          {active ? "Selected" : "Select"}
                        </span>
                      </span>
                      <span className="text-[clamp(1.35rem,2.4vw,2rem)] font-normal leading-none tracking-[-.04em] tabular-nums text-[var(--site-ink)]" dir="ltr">
                        {method.number}
                      </span>
                    </button>
                  );
                })}
              </div>
              <FieldError id={`${ids}-payment`} message={shown.paymentMethod} />
            </fieldset>
            <p className="mt-3 mb-0 text-[.74rem] leading-[1.7] text-[var(--site-copy)]">
              {selectedPayment
                ? `Send EGP ${priceEgp} via ${selectedPayment.label} to ${selectedPayment.number}, then upload the screenshot below.`
                : "Choose InstaPay or Wallet above, transfer the full amount, then upload the screenshot below."}
            </p>
            <div className="mt-6">
              <span className={label}>Payment screenshot</span>
              <label
                className={`mt-2.5 flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[14px] border-2 border-dashed px-6 py-8 text-center transition ${
                  screenshot ? "border-[var(--site-sky-ink)] bg-[rgb(40_205_183_/_.06)]" : "border-[rgb(255_255_255_/_.18)] bg-[var(--site-glass-soft)] hover:border-[rgb(255_255_255_/_.35)]"
                }`}
              >
                {screenshotPreview ? (
                  <>
                    <img src={screenshotPreview} alt="Payment screenshot preview" className="max-h-40 rounded-lg object-contain" />
                    <span className="text-[.72rem] text-[var(--site-sky-ink)]">{screenshot?.name}</span>
                    <span className="text-[.66rem] text-[var(--site-mist)]">Click to change</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-[var(--site-sky)] text-[1.4rem] text-[var(--site-night)]">↑</span>
                    <span className="text-[.82rem] text-[var(--site-ink)]">Upload payment screenshot</span>
                    <span className="text-[.68rem] text-[var(--site-mist)]">PNG, JPG or WebP · max 8 MB</span>
                  </>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={onScreenshotChange} />
              </label>
              <FieldError id={`${ids}-screenshot`} message={shown.screenshot} />
            </div>
          </div>
        </Step>
      </div>

      {/* The slip: fills live, then gets stamped with the reservation code. */}
      <aside aria-live="polite" className="sticky top-[calc(var(--site-header-clearance,112px)+8px)] max-[960px]:static">
        <div className="relative overflow-hidden rounded-[22px] bg-[var(--site-night-2)] shadow-[inset_0_0_0_1px_var(--site-glass-border)]">
          <div className="flex items-center justify-between gap-3 px-[clamp(20px,2.2vw,30px)] pt-[clamp(20px,2.2vw,28px)]">
            <p className={label}>Reservation slip</p>
            <p className="m-0 text-[.66rem] tabular-nums tracking-[.12em] text-[var(--site-sky-ink)]">{done ? done.code : "ITC-·····"}</p>
          </div>
          <dl className="m-0 grid gap-0 px-[clamp(20px,2.2vw,30px)] pt-5">
            {slipRows.map(([key, value]) => (
              <div className="flex items-baseline justify-between gap-4 py-2.5 shadow-[inset_0_-1px_0_rgb(255_255_255_/_.05)]" key={key}>
                <dt className="text-[.64rem] uppercase tracking-[.12em] text-[var(--site-mist)]">{key}</dt>
                <dd className={`m-0 min-w-0 truncate text-right text-[.82rem] ${value === "—" ? "text-[var(--site-mist)]" : "text-[var(--site-ink)]"}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-end justify-between gap-3 px-[clamp(20px,2.2vw,30px)] pt-6">
            <span className="text-[.64rem] uppercase tracking-[.12em] text-[var(--site-mist)]">Total</span>
            <strong className="text-[clamp(2rem,3vw,2.8rem)] font-normal leading-none tracking-[-.07em]">EGP {priceEgp}</strong>
          </div>

          {/* Perforation */}
          <div aria-hidden="true" className="relative mt-7 h-px [background:repeating-linear-gradient(90deg,rgb(255_255_255_/_.14)_0_6px,transparent_6px_12px)]">
            <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-[var(--site-night)]" />
            <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-[var(--site-night)]" />
          </div>

          <div className="px-[clamp(20px,2.2vw,30px)] pt-6 pb-[clamp(20px,2.2vw,28px)]">
            {done ? (
              <div>
                <p className="m-0 text-[.6rem] uppercase tracking-[.16em] text-[var(--site-sky-ink)]">{done.stored ? "Reserved · saved to the club sheet" : "Reserved"}</p>
                <p className="mt-3 mb-0 text-[clamp(2.2rem,3.6vw,3.2rem)] leading-none tracking-[-.04em] tabular-nums">{done.code}</p>
                <p className="mt-4 mb-0 text-[.76rem] leading-[1.75] text-[var(--site-copy)]">Your reservation is on the sheet. Keep this code for reference.</p>
              </div>
            ) : (
              <div>
                <p className={label}>Your reservation</p>
                <p className="mt-3 mb-0 text-[.76rem] leading-[1.75] text-[var(--site-copy)]">
                  {selectedPayment
                    ? `Pay EGP ${priceEgp} to ${selectedPayment.number} (${selectedPayment.label}), upload the screenshot, then reserve.`
                    : `Pay EGP ${priceEgp} via InstaPay (${STORE_INSTAPAY_NUMBER}) or wallet (${STORE_WALLET_NUMBER}), upload the screenshot, then reserve.`}
                </p>
                <button
                  className="group/order relative mt-6 inline-flex min-h-[56px] w-full items-center justify-between gap-4 overflow-hidden rounded-full bg-[var(--site-sky)] px-6 text-[.78rem] font-semibold text-[var(--site-night)] transition hover:bg-[var(--site-sky-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--site-sky-ink)] disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
                  disabled={status === "sending"}
                  type="submit"
                >
                  <span>{status === "sending" ? "Saving…" : "Reserve my kit"}</span>
                  <span aria-hidden="true" className="transition-transform duration-500 group-hover/order:rotate-45">↗</span>
                </button>
                {status === "error" ? (
                  <p className="mt-3 mb-0 text-[.7rem] text-[rgb(255_150_150)]" role="alert">
                    {message}
                  </p>
                ) : null}
                <p className="mt-4 mb-0 font-[family-name:var(--font-alexandria)] text-[.7rem] leading-[1.8] text-[var(--site-mist)]" dir="rtl" lang="ar">
                  {selectedPayment
                    ? `الحجز لشخص واحد. ادفع ${priceEgp} جنيه على ${selectedPayment.number} (${selectedPayment.label}) وارفع سكرين الدفع هنا.`
                    : `الحجز لشخص واحد. اختر إنستاباي أو المحفظة، ادفع ${priceEgp} جنيه وارفع سكرين الدفع هنا.`}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </form>
  );
}
