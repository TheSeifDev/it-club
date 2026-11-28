import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { IT_CLUB_EVENTS } from "@/src/data/events";
import { publicMetadata } from "@/src/components/site/content-utils";
import { ChapterRow, Chars, Grain, kit, KLine, KTile, Marquee, MaskLines, Meta, Pill, ScrollCue, TextLink } from "@/src/components/site/editorial/kit";
import { SiteFrame } from "@/src/components/site/SiteUI";

export const metadata: Metadata = publicMetadata(
  "Competitions & Hackathons",
  "The IT Club Annual Hackathon — 48 hours of building, mentorship and live pitches at BATU — plus how the club shows up at tech summits, university leagues and national hackathons.",
  "/competitions",
);

/** Facts below come from the committed club data (events + tracks + partners), never invented. */
const flagship = IT_CLUB_EVENTS.find((event) => event.id === "it-club-hackathon-2026");

const MOVES = [
  {
    code: "01",
    title: "Build",
    arabic: "ابني",
    color: "#28cdb7",
    line: "48 hours · non-stop",
    body: flagship?.highlights?.[0] ?? "A 48-hour continuous product hacking challenge.",
    word: "48H",
  },
  {
    code: "02",
    title: "Mentor",
    arabic: "اتعلّم من الأحسن",
    color: "#eaff00",
    line: "1:1 · senior engineers",
    body: flagship?.highlights?.[1] ?? "One-on-one mentorship from experienced software practitioners.",
    word: "1:1",
  },
  {
    code: "03",
    title: "Pitch",
    arabic: "اعرض شغلك",
    color: "#ff3ca7",
    line: "BATU Grand Auditorium · industry jury",
    body: flagship?.highlights?.[2] ?? "Live stage pitches in the BATU Grand Auditorium.",
    word: "LIVE",
  },
  {
    code: "04",
    title: "Incubate",
    arabic: "كمّل المشروع",
    color: "#9b7cff",
    line: "Projects · sponsors",
    body: flagship?.highlights?.[3] ?? "Direct project incubation and sponsor recruitment access.",
    word: "NEXT",
  },
] as const;

const CIRCUIT = [
  { title: "Tech summits", arabic: "قمم تقنية", note: "Public Relations · external delegations" },
  { title: "University leagues", arabic: "دوريات الجامعات", note: "Public Relations · external delegations" },
  { title: "National hackathons", arabic: "هاكاثونات وطنية", note: "Public Relations · external delegations" },
] as const;

const WAYS = [
  { n: "01", title: "Compete", arabic: "شارك في فريق", body: "Join the club, pick a track and take a seat in a squad when the next call opens.", href: "/register", cta: "Register" },
  { n: "02", title: "Mentor", arabic: "علّم وساعد", body: "R&D guides teams on novel architectures, experimental APIs and breakthrough implementations.", href: "/tracks", cta: "See the tracks" },
  { n: "03", title: "Back a prize", arabic: "ادعم جايزة", body: "Prize sponsorship for hackathon tracks, project grants and development hardware.", href: "/sponsors", cta: "Partner with us" },
  { n: "04", title: "Host", arabic: "استضف", body: "Venue and workspace partners host our hackathons, meetups and workshops.", href: "/contact", cta: "Offer a space" },
] as const;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(90px,.32fr)_minmax(0,1fr)] gap-4 border-t border-[rgb(255_255_255_/_.09)] py-4 text-[.84rem] leading-[1.55] last:border-b">
      <dt className={kit.meta}>{label}</dt>
      <dd className="m-0 text-[var(--site-ink)]">{value}</dd>
    </div>
  );
}

export default function CompetitionsPage() {
  return (
    <SiteFrame>
      <div className={kit.page} data-editorial-page>
        <section data-k-spread aria-labelledby="comp-title" className="relative flex min-h-[max(700px,100svh)] flex-col justify-between overflow-hidden px-[var(--site-gutter)] pt-[calc(var(--site-header-clearance,112px)+18px)] pb-[clamp(22px,3vw,40px)]">
          <span aria-hidden="true" data-k-sink className={`pointer-events-none absolute inset-x-0 top-[14%] -z-10 text-center text-[clamp(10rem,40vw,46rem)] leading-[.8] tracking-[-.09em] ${kit.outline} [--stroke:rgb(234_255_0_/_.16)]`}>48H</span>
          <div className="grid grid-cols-3 items-start gap-4 max-[700px]:grid-cols-2" data-k-fade>
            <Meta>IT Club — Compete</Meta>
            <Meta className="justify-self-center max-[700px]:hidden">Hackathon · {flagship?.date ?? "Fall 2026 Season"}</Meta>
            <p className="m-0 justify-self-end font-[family-name:var(--font-alexandria)] text-[.8rem] text-[var(--site-sky-ink)]" lang="ar" dir="rtl">بنتنافس وبنبني</p>
          </div>
          <div>
            <h1 id="comp-title" aria-label="Compete and build. Competitions and hackathons." data-k-title className="m-0 text-[clamp(4rem,15.6vw,18rem)] font-normal leading-[.84] tracking-[-.085em]">
              <KLine side="l"><Chars text="Compete" /><KTile className="w-[1.5em] bg-[#101417]"><Image src="/spotlight-stage.webp" alt="" fill sizes="30vw" className="object-cover" priority /></KTile></KLine>
              <KLine side="r" className="text-right"><span className="text-[var(--site-sky-ink)]"><Chars text="& build" /></span><Chars text="." /></KLine>
            </h1>
            <div className="mt-[clamp(22px,3vw,44px)] flex items-end justify-between gap-8 max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-5">
              <p data-k-fade className={kit.lead}>One flagship hackathon, forty-eight hours, and a stage at the end of it. Plus the leagues and summits where the club shows up.</p>
              <a data-k-fade href="#comp-flagship" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--site-sky-ink)]"><ScrollCue label="The flagship" /></a>
            </div>
          </div>
        </section>

        <section id="comp-flagship" aria-labelledby="comp-flagship-title" className="scroll-mt-[var(--site-header-clearance,112px)] pt-[clamp(90px,11vw,170px)] pb-[clamp(70px,8vw,130px)]">
          <div className={kit.gutter}>
            <ChapterRow number="I" label="The flagship" aside={<span className={`${kit.meta} max-[700px]:hidden`}>{flagship?.role ?? "Organizer & Host"}</span>} />
            <div className="mt-[clamp(28px,3.4vw,52px)] grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-end gap-x-[clamp(24px,5vw,90px)] gap-y-10 max-[900px]:grid-cols-1">
              <div className="relative">
                <p className="m-0 flex items-end gap-[.18em] leading-[.76] tracking-[-.09em] max-[900px]:flex-wrap" aria-label="48 hours">
                  <span aria-hidden="true" data-count="48" className="text-[clamp(8rem,20vw,23rem)] text-[var(--site-ink)] tabular-nums">48</span>
                  <span aria-hidden="true" className={`pb-[.12em] text-[clamp(1.6rem,4vw,4.6rem)] tracking-[-.06em] ${kit.outline} [--stroke:rgb(234_255_0_/_.8)]`}>hours</span>
                </p>
                <p className={`${kit.arabic} mt-4`} lang="ar" dir="rtl">٤٨ ساعة من البناء المتواصل.</p>
              </div>
              <div data-rise>
                <MaskLines id="comp-flagship-title" className={kit.h2} lines={["Annual", <em key="b">Hackathon.</em>, "2026."]} />
              </div>
            </div>
            <div className="mt-[clamp(40px,5vw,80px)] grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-[clamp(24px,5vw,90px)] gap-y-10 max-[900px]:grid-cols-1">
              <div data-rise className="flex flex-col items-start gap-8">
                <p className={kit.lead}>{flagship?.shortDescription}</p>
                <p className={`${kit.lead} text-[var(--site-copy)]`}>{flagship?.fullDescription}</p>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                  <Pill href={flagship?.externalLink ?? "/register"}>Register to take part</Pill>
                  <TextLink href="/events">All events</TextLink>
                </div>
              </div>
              <dl data-rise className="m-0">
                <Fact label="Season" value={flagship?.date ?? "Fall 2026 Season"} />
                <Fact label="Where" value={flagship?.location ?? "BATU Main Campus & Tech Hub"} />
                <Fact label="Tracks" value={flagship?.trackAffiliation ?? "All Tracks"} />
                <Fact label="Format" value="48-hour build · mentors · live pitch · industry jury" />
                <Fact label="Status" value="Dates to be announced" />
              </dl>
            </div>
          </div>
        </section>

        <section aria-labelledby="comp-moves-title" className="pb-[clamp(70px,8vw,130px)]">
          <div className={`${kit.gutter} pb-[clamp(40px,5vw,80px)]`}>
            <ChapterRow number="II" label="How it runs" aside={<span className={`${kit.meta} max-[700px]:hidden`}>Four moves</span>} />
            <MaskLines id="comp-moves-title" className={`${kit.h2} mt-[clamp(28px,3.4vw,52px)]`} lines={["From idea", <em key="b">to the stage.</em>]} />
          </div>
          <div data-stack className="relative grid gap-[clamp(14px,2vw,22px)] px-[var(--site-gutter)] min-[900px]:gap-0">
            {MOVES.map((move) => (
              <article
                key={move.code}
                data-stack-card
                aria-labelledby={`move-${move.code}`}
                style={{ "--move": move.color } as CSSProperties}
                className="min-[900px]:sticky min-[900px]:top-[calc(var(--site-header-clearance,112px)-6px)] min-[900px]:h-[calc(100svh-var(--site-header-clearance,112px)-10px)] min-[900px]:min-h-[560px] min-[900px]:pb-[clamp(14px,2vw,22px)]"
              >
                <div data-stack-body className="relative grid h-full origin-top overflow-hidden rounded-[22px] bg-[#0a0f13] shadow-[0_-30px_80px_rgb(0_0_0_/_.5),inset_0_1px_0_var(--site-glass-highlight)] min-[900px]:grid-cols-[1.1fr_1fr]">
                  <div className="relative grid min-h-[280px] place-items-center overflow-hidden [background:radial-gradient(ellipse_at_30%_20%,color-mix(in_srgb,var(--move)_40%,transparent),transparent_62%),radial-gradient(ellipse_at_80%_92%,color-mix(in_srgb,var(--move)_20%,transparent),transparent_60%),#0b1115]">
                    <span data-stack-photo aria-hidden="true" className="block text-[clamp(8rem,22vw,24rem)] leading-[.8] tracking-[-.09em] text-transparent [-webkit-text-stroke:1.5px_color-mix(in_srgb,var(--move)_85%,white)]">{move.word}</span>
                    <Grain className="opacity-25" />
                    <span aria-hidden="true" className="absolute inset-[clamp(12px,1.4vw,20px)] rounded-[10px] shadow-[inset_0_0_0_1px_rgb(255_255_255_/_.12)]" />
                    <p className="absolute top-[clamp(22px,2.4vw,34px)] left-[clamp(22px,2.4vw,34px)] m-0 text-[.62rem] uppercase tracking-[.16em] text-white/70">Move {move.code}</p>
                    <p className="absolute right-[clamp(22px,2.4vw,34px)] bottom-[clamp(22px,2.4vw,34px)] m-0 text-[.62rem] uppercase tracking-[.16em] text-white/70">{move.line}</p>
                  </div>
                  <div className="relative flex flex-col justify-between gap-8 p-[clamp(22px,3vw,52px)]">
                    <div className="flex items-start justify-between gap-4 text-[.68rem] uppercase tracking-[.14em] text-[var(--site-copy)]">
                      <span className="tabular-nums"><span className="text-[var(--move)]">{move.code}</span> / 04</span>
                      <span>Hackathon</span>
                    </div>
                    <div>
                      <p className="m-0 font-[family-name:var(--font-alexandria)] text-[clamp(.85rem,1.1vw,1rem)] text-[var(--move)]" lang="ar" dir="rtl">{move.arabic}</p>
                      <h3 id={`move-${move.code}`} className="mt-3 mb-0 text-[clamp(2.8rem,5.6vw,6.4rem)] font-normal leading-[.92] tracking-[-.075em]">{move.title}</h3>
                      <p className="mt-5 mb-0 max-w-[44ch] text-[clamp(.88rem,1vw,1rem)] leading-[1.75] text-[var(--site-copy)]">{move.body}</p>
                    </div>
                    <span aria-hidden="true" className="block h-px w-full origin-left bg-[var(--move)] opacity-60" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="comp-circuit-title" className="pb-[clamp(70px,8vw,130px)]">
          <div className={kit.gutter}>
            <ChapterRow number="III" label="The circuit" aside={<span className={`${kit.meta} max-[700px]:hidden`}>Outside the walls</span>} />
            <MaskLines id="comp-circuit-title" className={`${kit.h2} mt-[clamp(28px,3.4vw,52px)]`} lines={["We show up", <em key="b">everywhere.</em>]} />
            <p data-rise className={`${kit.lead} mt-6`}>Our Public Relations track sends delegations to tech summits, university leagues and national hackathons. Results get posted here once there is something real to show.</p>
          </div>
          <ol data-rise-group className="m-0 mt-[clamp(40px,5vw,80px)] list-none p-0" aria-label="Where the club competes">
            {CIRCUIT.map((row, index) => (
              <li key={row.title} data-rise className="group/row relative isolate overflow-hidden border-t border-[rgb(255_255_255_/_.09)] last:border-b before:absolute before:inset-0 before:-z-[1] before:origin-bottom before:scale-y-0 before:bg-[var(--site-sky)] before:transition-transform before:duration-[650ms] before:ease-[cubic-bezier(.7,0,.2,1)] hover:before:scale-y-100 motion-reduce:before:transition-none">
                <div className="grid min-h-[clamp(120px,12vw,190px)] grid-cols-[clamp(60px,9vw,150px)_minmax(0,1fr)_auto] items-center gap-x-[clamp(16px,3vw,48px)] px-[var(--site-gutter)] py-6 transition-colors duration-300 group-hover/row:text-[var(--site-night)] max-[700px]:grid-cols-[48px_minmax(0,1fr)]">
                  <span aria-hidden="true" className={`text-[clamp(2.2rem,5vw,5.4rem)] leading-[.8] tracking-[-.08em] ${kit.outline} group-hover/row:[--stroke:rgb(5_8_11_/_.7)]`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block text-[.64rem] uppercase tracking-[.14em] opacity-70">{row.note}</span>
                    <span className="mt-2 block text-[clamp(1.9rem,4.4vw,4.8rem)] leading-[1] tracking-[-.065em] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover/row:translate-x-[clamp(6px,1vw,16px)]">{row.title}</span>
                  </span>
                  <span className="font-[family-name:var(--font-alexandria)] text-[.86rem] opacity-80 max-[700px]:hidden" lang="ar" dir="rtl">{row.arabic}</span>
                </div>
              </li>
            ))}
          </ol>
          <div data-rise className="mx-[var(--site-gutter)] mt-[clamp(40px,5vw,70px)] flex items-center justify-between gap-6 rounded-[22px] border border-dashed border-[rgb(255_255_255_/_.22)] px-[clamp(20px,3vw,44px)] py-[clamp(22px,3vw,40px)] max-[700px]:flex-col max-[700px]:items-start">
            <p className="m-0 text-[clamp(1.3rem,2.4vw,2.6rem)] leading-[1.1] tracking-[-.05em]">No results published yet.<span className="text-[var(--site-copy)]"> The first podium lands here.</span></p>
            <span className={kit.meta}><span className="mr-2 inline-block size-1.5 rounded-full bg-[var(--site-sky)] align-middle motion-safe:animate-pulse" aria-hidden="true" />Waiting for the first one</span>
          </div>
        </section>

        <section aria-labelledby="comp-ways-title" className="pb-[clamp(70px,8vw,130px)]">
          <div className={kit.gutter}>
            <ChapterRow number="IV" label="Ways in" />
            <MaskLines id="comp-ways-title" className={`${kit.h2} mt-[clamp(28px,3.4vw,52px)]`} lines={["Find your", <em key="b">seat.</em>]} />
          </div>
          <ul data-rise-group className="m-0 mt-[clamp(40px,5vw,80px)] grid list-none grid-cols-4 gap-[clamp(10px,1.2vw,18px)] p-0 px-[var(--site-gutter)] max-[1100px]:grid-cols-2 max-[600px]:grid-cols-1">
            {WAYS.map((way) => (
              <li key={way.n} data-rise>
                <Link href={way.href} data-cursor={way.cta} className="group/way relative isolate flex h-full min-h-[clamp(300px,28vw,420px)] flex-col justify-between overflow-hidden rounded-[22px] border border-[rgb(255_255_255_/_.1)] bg-[#0a0f13] p-[clamp(20px,2vw,30px)] text-[var(--site-ink)]! transition-colors duration-500 before:absolute before:inset-0 before:-z-[1] before:translate-y-full before:bg-[var(--site-sky)] before:transition-transform before:duration-[650ms] before:ease-[cubic-bezier(.7,0,.2,1)] hover:text-[var(--site-night)]! hover:before:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--site-sky-ink)] motion-reduce:before:transition-none">
                  <span className="flex items-start justify-between gap-4 text-[.66rem] uppercase tracking-[.16em] opacity-75"><span className="tabular-nums">{way.n}</span><span className="font-[family-name:var(--font-alexandria)] normal-case tracking-normal" lang="ar" dir="rtl">{way.arabic}</span></span>
                  <span>
                    <span className="block text-[clamp(2rem,3.2vw,3.6rem)] leading-[.95] tracking-[-.07em]">{way.title}</span>
                    <span className="mt-4 block max-w-[30ch] text-[.84rem] leading-[1.65] opacity-75">{way.body}</span>
                  </span>
                  <span className="flex items-center justify-between text-[.76rem] tracking-[-.02em]">{way.cta}<span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-[var(--site-sky)] text-[var(--site-night)] transition-transform duration-500 group-hover/way:rotate-45 group-hover/way:bg-[var(--site-night)] group-hover/way:text-[var(--site-sky)] motion-reduce:group-hover/way:rotate-0">↗</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="comp-cta-title" className="relative overflow-hidden pt-[clamp(40px,5vw,90px)] pb-[clamp(70px,8vw,130px)]">
          <Marquee className="text-[clamp(4.6rem,13vw,14rem)] leading-[.95] tracking-[-.08em]" speed={1}>
            {Array.from({ length: 3 }, (_, index) => <span key={index} className="pr-[.3em]">Build it in 48 hours <span className={kit.outline}>—</span></span>)}
          </Marquee>
          <div className={`${kit.gutter} mt-[clamp(40px,5vw,80px)] flex items-end justify-between gap-8 max-[800px]:flex-col max-[800px]:items-start`} data-rise>
            <h2 id="comp-cta-title" className="m-0 max-w-[16ch] text-[clamp(2rem,3.6vw,4.2rem)] font-normal leading-[1.04] tracking-[-.065em]">Got a team, a sponsor or a challenge in mind?</h2>
            <Pill href="/contact">Talk to the club</Pill>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
