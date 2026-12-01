import type { ContentEntry } from "@/lib/site-content/types";
import { CompetitionCard } from "@/src/components/site/competitions/CompetitionCard";
import { CompetitionEmptyState } from "@/src/components/site/competitions/CompetitionEmptyState";
import { Chars, KLine, KTile, kit, Meta, ScrollCue } from "@/src/components/site/editorial/kit";

export function CompetitionHero({ featured }: { featured?: ContentEntry }) {
  return (
    <>
      <section data-k-spread aria-labelledby="competitions-title" className="relative flex min-h-[max(680px,100svh)] flex-col justify-between overflow-hidden px-[var(--site-gutter)] pt-[calc(var(--site-header-clearance,112px)+18px)] pb-[clamp(24px,4vw,54px)]">
        <span aria-hidden="true" data-k-sink className={`pointer-events-none absolute inset-x-0 top-[17%] -z-10 text-center text-[clamp(9rem,38vw,44rem)] leading-[.74] tracking-[-.13em] ${kit.outline} [--stroke:rgb(82_232_209_/_.13)]`}>GO</span>
        <div className="grid grid-cols-3 items-start gap-4 max-[700px]:grid-cols-2" data-k-fade>
          <Meta>IT Club / Competitions &amp; Hackathons</Meta>
          <Meta className="justify-self-center max-[700px]:hidden">Published briefs only</Meta>
          <p className="m-0 justify-self-end font-[family-name:var(--font-alexandria)] text-[.8rem] text-[var(--site-sky-ink)]" lang="ar" dir="rtl">برا الفكرة</p>
        </div>
        <div>
          <h1 id="competitions-title" aria-label="Beyond the brief. Competitions and hackathons." data-k-title className="m-0 text-[clamp(4rem,15.4vw,18rem)] font-normal leading-[.82] tracking-[-.09em]">
            <KLine side="l"><Chars text="Beyond" /></KLine>
            <KLine side="r" className="text-right"><span className="text-[var(--site-sky-ink)]"><Chars text="the brief" /></span><Chars text="." /><KTile className="w-[.82em] bg-[var(--site-sky)]"><span className="absolute inset-0 grid place-items-center text-[.22em] font-medium tracking-[-.04em] text-[var(--site-night)]">GO</span></KTile></KLine>
          </h1>
          <div className="mt-[clamp(22px,3vw,44px)] flex items-end justify-between gap-8 max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-5">
            <p data-k-fade className={kit.lead}>Competitions and hackathons published by the club — the brief, the place and the work that follows it.</p>
            <a data-k-fade href="#competition-upcoming" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--site-sky-ink)]"><ScrollCue label="See the briefs" /></a>
          </div>
        </div>
      </section>

      <section aria-labelledby="featured-challenge-title" className="scroll-mt-[var(--site-header-clearance,112px)] px-[var(--site-gutter)] pb-[clamp(80px,10vw,150px)]">
        <div className="mb-[clamp(26px,3vw,44px)] flex items-center justify-between gap-6">
          <p className="m-0 inline-flex items-center gap-3 text-[.7rem] uppercase tracking-[.16em] text-[var(--site-copy)]"><span className="text-[var(--site-sky-ink)]">I</span><i aria-hidden="true" className="block h-px w-8 bg-[rgb(255_255_255_/_.25)]" />Featured challenge</p>
          <span className="hidden text-[.66rem] uppercase tracking-[.14em] text-[var(--site-copy)] min-[701px]:block">One published entry</span>
        </div>
        {featured ? <><h2 id="featured-challenge-title" className="sr-only">Featured challenge: {featured.data.title}</h2><CompetitionCard entry={featured} featured /></> : <><h2 id="featured-challenge-title" className="sr-only">Featured challenge not announced</h2><CompetitionEmptyState /></>}
      </section>
    </>
  );
}
