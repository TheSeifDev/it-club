import type { ContentEntry } from "@/lib/site-content/types";
import { CompetitionCard } from "@/src/components/site/competitions/CompetitionCard";
import { CompetitionEmptyState } from "@/src/components/site/competitions/CompetitionEmptyState";
import { MaskLines, kit } from "@/src/components/site/editorial/kit";

export function CompetitionList({
  id,
  number,
  label,
  heading,
  entries,
  past = false,
  empty = false,
}: {
  id: string;
  number: string;
  label: string;
  heading: [string, string];
  entries: ContentEntry[];
  past?: boolean;
  empty?: boolean;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-[var(--site-header-clearance,112px)] pb-[clamp(70px,9vw,140px)]">
      <div className={kit.gutter}>
        <div className="flex items-center justify-between gap-6">
          <p className="m-0 inline-flex items-center gap-3 text-[.7rem] uppercase tracking-[.16em] text-[var(--site-copy)]"><span className="text-[var(--site-sky-ink)]">{number}</span><i aria-hidden="true" className="block h-px w-8 bg-[rgb(255_255_255_/_.25)]" />{label}</p>
          {entries.length ? <span className="hidden text-[.66rem] uppercase tracking-[.14em] text-[var(--site-copy)] min-[701px]:block">{entries.length === 1 ? "One entry" : `${entries.length} entries`}</span> : null}
        </div>
        <MaskLines id={`${id}-title`} className={`${kit.h2} mt-[clamp(28px,3.4vw,52px)]`} lines={[heading[0], <em key="b">{heading[1]}</em>]} />
      </div>
      <div className="mt-[clamp(40px,5vw,80px)]">
        {empty ? <div className={kit.gutter}><CompetitionEmptyState compact /></div> : <ol className="m-0 list-none p-0" aria-label={past ? "Past competitions and hackathons" : label}>{entries.map((entry) => <CompetitionCard key={entry.id} entry={entry} past={past} />)}</ol>}
      </div>
    </section>
  );
}
