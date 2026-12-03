import type { Metadata } from "next";
import { isCompetitionEvent } from "@/lib/ui/competitions";
import { publicEventTimeline, publicMetadata, publicEvents, readPublicSiteContent } from "@/src/components/site/content-utils";
import { CompetitionHero } from "@/src/components/site/competitions/CompetitionHero";
import { CompetitionList } from "@/src/components/site/competitions/CompetitionList";
import { kit, Marquee, Pill } from "@/src/components/site/editorial/kit";
import { SiteFrame } from "@/src/components/site/SiteUI";

export const metadata: Metadata = publicMetadata(
  "Competitions & Hackathons",
  "Published IT Club competitions and hackathons: real briefs, dates, venues and event details when they are confirmed.",
  "/competitions",
);

export default async function CompetitionsPage() {
  const content = await readPublicSiteContent();
  const competitions = publicEvents(content.events).filter(isCompetitionEvent);
  const { upcoming, archive, undated } = publicEventTimeline(competitions);
  const featured = competitions.find((entry) => entry.featured);

  return (
    <SiteFrame>
      <div className={kit.page} data-editorial-page>
        <CompetitionHero featured={featured} />

        <CompetitionList
          id="competition-upcoming"
          number="II"
          label="Up next"
          heading={["Make room", "for the next one."]}
          entries={upcoming}
          empty={!upcoming.length}
        />

        {undated.length ? (
          <CompetitionList
            id="competition-undated"
            number="III"
            label="Date not listed"
            heading={["Briefs without", "a date."]}
            entries={undated}
          />
        ) : null}

        {archive.length ? (
          <CompetitionList
            id="competition-archive"
            number={undated.length ? "IV" : "III"}
            label="The archive"
            heading={["Already", "in the archive."]}
            entries={archive}
            past
          />
        ) : null}

        <section aria-labelledby="competition-contact-title" className="relative overflow-hidden pb-[clamp(80px,10vw,150px)] pt-[clamp(30px,5vw,80px)]">
          <Marquee className="text-[clamp(4.6rem,13vw,14rem)] leading-[.95] tracking-[-.08em]" speed={1}>
            {Array.from({ length: 3 }, (_, index) => <span key={index} className="pr-[.3em]">Build past the brief <span className={kit.outline}>—</span></span>)}
          </Marquee>
          <div className={`${kit.gutter} mt-[clamp(40px,6vw,90px)] flex items-end justify-between gap-8 max-[800px]:flex-col max-[800px]:items-start`} data-rise>
            <div>
              <p className={kit.meta}>Have a real challenge?</p>
              <h2 id="competition-contact-title" className="m-0 mt-5 max-w-[15ch] text-[clamp(2.2rem,4.5vw,5rem)] font-normal leading-[.98] tracking-[-.07em]">Bring the brief. We’ll bring the room.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Pill href="/contact">Talk to the club</Pill>
              <Pill href="/committee#tracks-index">See the tracks</Pill>
            </div>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
