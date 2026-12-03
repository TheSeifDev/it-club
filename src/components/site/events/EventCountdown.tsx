"use client";

import { useEffect, useState } from "react";

type Remaining = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  complete: boolean;
};

function remainingUntil(targetAt: number, now: number): Remaining {
  const seconds = Math.max(0, Math.floor((targetAt - now) / 1_000));
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor((seconds % 86_400) / 3_600),
    minutes: Math.floor((seconds % 3_600) / 60),
    seconds: seconds % 60,
    complete: seconds === 0,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function EventCountdown({ targetAt, label }: { targetAt?: number; label: "Starts in" | "Ends in" }) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    if (!Number.isFinite(targetAt)) return;
    const update = () => setRemaining(remainingUntil(targetAt as number, Date.now()));
    update();
    const timer = window.setInterval(update, 1_000);
    return () => window.clearInterval(timer);
  }, [targetAt]);

  if (!Number.isFinite(targetAt)) return null;
  const value = remaining ?? { days: 0, hours: 0, minutes: 0, seconds: 0, complete: false };
  const timeLabel = `${label} ${value.days} days ${value.hours} hours ${value.minutes} minutes ${value.seconds} seconds`;
  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={timeLabel}
      className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[var(--site-glass-border)] bg-[var(--site-glass)] px-4 py-3 text-[var(--site-ink)] shadow-[inset_0_1px_0_var(--site-glass-highlight)] motion-reduce:transition-none"
    >
      <span className="text-[.58rem] font-semibold uppercase tracking-[.14em] text-[var(--site-sky-ink)]">{value.complete ? (label === "Ends in" ? "Event ended" : "Starting now") : label}</span>
      <span className="tabular-nums text-[.78rem] tracking-[-.02em]" aria-hidden="true">
        {pad(value.days)}d {pad(value.hours)}h {pad(value.minutes)}m {pad(value.seconds)}s
      </span>
    </div>
  );
}
