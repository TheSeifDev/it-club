import { Pill } from "@/src/components/site/editorial/kit";

export function CompetitionEmptyState({ compact = false }: { compact?: boolean }) {
  return (
    <div data-rise className={`relative isolate overflow-hidden rounded-[26px] border border-[rgb(255_255_255_/_.14)] bg-[var(--site-sky)] text-[var(--site-night)] ${compact ? "p-[clamp(22px,3vw,42px)]" : "p-[clamp(24px,4vw,64px)]"}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-[.08em] -top-[.2em] text-[clamp(9rem,27vw,28rem)] leading-[.7] tracking-[-.12em] text-[rgb(5_7_10_/.1)]">?</span>
      <div className="relative max-w-[850px]">
        <p className="m-0 text-[.66rem] font-medium uppercase tracking-[.16em]">Featured challenge / open slot</p>
        <h2 className={`m-0 mt-[clamp(28px,5vw,72px)] max-w-[8ch] font-normal leading-[.82] tracking-[-.09em] ${compact ? "text-[clamp(3.2rem,8vw,7rem)]" : "text-[clamp(4.3rem,11vw,11rem)]"}`}>
          Next challenge<span className="text-[rgb(5_7_10_/.45)]">.</span>
        </h2>
        <p className="mt-5 text-[clamp(1.45rem,3vw,3.4rem)] leading-[.95] tracking-[-.06em] text-[rgb(5_7_10_/.66)]">Not announced yet.</p>
        <p className="mt-7 max-w-[46ch] text-[.86rem] leading-[1.7] text-[rgb(5_7_10_/.72)]">There is no published competition brief to show right now. When the club confirms one, its real date, venue and details will appear here — without placeholders.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Pill href="/contact">Ask about the next brief</Pill>
          <Pill href="/committee#tracks-index">Explore the tracks</Pill>
        </div>
      </div>
    </div>
  );
}
