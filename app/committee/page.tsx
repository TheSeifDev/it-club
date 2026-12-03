import type { Metadata } from "next";
import type { CSSProperties } from "react";
import type { ContentEntry } from "@/lib/site-content/types";
import { getTrackTheme } from "@/lib/ui/track-theme";
import { isRetiredEntry } from "@/lib/site-content/retired";
import { IT_CLUB_TRACKS } from "@/src/components/interview/Tracks/tracks-data";
import CommunityHero from "@/src/components/site/CommunityHero";
import LeadershipSpotlight from "@/src/components/site/LeadershipSpotlight";
import CommunityDirectory from "@/src/components/site/CommunityDirectory";
import { type CommunityPerson } from "@/src/components/site/CommunityPersonCard";
import {
  communityBoards,
  communityMembers,
} from "@/src/components/site/community-content";
import {
  TracksStage,
  type ExhibitionBoard,
  type ExhibitionMember,
  type ExhibitionTrack,
} from "@/src/components/site/TracksExperience";
import {
  ChapterRow,
  kit,
  Marquee,
  MaskLines,
  Pill,
  TextLink,
} from "@/src/components/site/editorial/kit";
import {
  publicBoards,
  publicMembers,
  publicMetadata,
  publicTracks,
  readPublicSiteContent,
  safeHref,
  safeImage,
} from "@/src/components/site/content-utils";
import { SiteFrame, SiteUnavailable } from "@/src/components/site/SiteUI";

export const metadata: Metadata = publicMetadata(
  "Committee & Tracks",
  "Meet the boards, learning tracks, and members behind IT Club at Borg Al Arab Technological University.",
  "/committee",
);

function personFromEntry(entry: ContentEntry): CommunityPerson {
  const links = entry.data.links
    ?.map((link) => ({ label: link.label.trim(), href: safeHref(link.href) }))
    .filter((link): link is { label: string; href: string } =>
      Boolean(link.label && link.href),
    );
  return {
    slug: entry.slug,
    name: entry.data.title,
    role: entry.data.role ?? "",
    committee: entry.data.committee ?? "",
    summary: entry.data.summary?.trim() || undefined,
    image: safeImage(entry.data.image),
    links,
  };
}

function themeKey(value: string): string {
  return getTrackTheme(value)
    .short.toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function isClubLeadership(person: CommunityPerson): boolean {
  const committee = themeKey(person.committee);
  return (
    committee === "club" ||
    /^(?:it\s*club|club\s*leadership|executive|leadership)$/i.test(
      person.committee.trim(),
    )
  );
}

function canonicalFor(slug: string, title: string) {
  const normalizedSlug = slug.trim().toLowerCase();
  const normalizedTitle = title.trim().toLowerCase();
  return IT_CLUB_TRACKS.find(
    (track) =>
      track.id === normalizedSlug ||
      track.anchorIds.includes(normalizedSlug) ||
      track.title.toLowerCase() === normalizedTitle,
  );
}

function publishedBoardFor(
  boards: ReturnType<typeof publicBoards>,
  slug: string,
  title: string,
) {
  const canonical = canonicalFor(slug, title);
  return boards.find((board) => {
    const boardTitle = board.data.title.trim().toLowerCase();
    return (
      board.slug === slug ||
      boardTitle === title.trim().toLowerCase() ||
      board.slug === canonical?.id
    );
  });
}

export default async function CommitteePage() {
  let content;
  try {
    content = await readPublicSiteContent();
  } catch {
    return (
      <SiteFrame>
        <SiteUnavailable />
      </SiteFrame>
    );
  }

  // Community & Leadership data
  const members = communityMembers(content.members);
  const boards = communityBoards(content.boards);
  const people = members.map(personFromEntry);
  const leadership = people.filter(isClubLeadership);
  const directoryMembers = people.filter((person) => !isClubLeadership(person));
  const committees = [
    ...new Set(
      directoryMembers.map((member) => member.committee.trim()).filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  const teams = boards.map((board) => {
    const theme = getTrackTheme(
      board.slug || board.data.committee || board.data.title,
    );
    return {
      name: board.data.title,
      short: theme.short === "CLUB" ? "IT" : theme.short,
      color: theme.color,
    };
  });

  const clubHead = leadership.find(
    (person) => /head/i.test(person.role) && !/vice/i.test(person.role),
  );
  const clubVice = leadership.find((person) => /vice\s*head/i.test(person.role));
  const leaders = [clubHead, clubVice].filter(
    (person): person is CommunityPerson => Boolean(person),
  );

  // Tracks data
  const publishedTracks = publicTracks(content.tracks).filter(
    (entry) =>
      !isRetiredEntry([
        entry.slug,
        entry.data.title,
        entry.data.arabicTitle,
        entry.data.committee,
      ]),
  );
  const trackBoards = publicBoards(content.boards).filter(
    (entry) =>
      !isRetiredEntry([entry.slug, entry.data.title, entry.data.committee]),
  );
  const allPublicMembers = publicMembers(content.members);

  const tracks: ExhibitionTrack[] = publishedTracks.map((entry) => {
    const canonical = canonicalFor(entry.slug, entry.data.title);
    const board = publishedBoardFor(trackBoards, entry.slug, entry.data.title);
    const theme = getTrackTheme(canonical?.id ?? entry.slug);
    const responsibilities = entry.data.responsibilities
      ?.map((item) => item.trim())
      .filter(Boolean);
    const boardResponsibilities = board?.data.responsibilities
      ?.map((item) => item.trim())
      .filter(Boolean);
    const terrain = responsibilities?.length
      ? responsibilities.map((title) => ({ title }))
      : boardResponsibilities?.length
        ? boardResponsibilities.map((title) => ({ title }))
        : (canonical?.terrain ?? []).map(({ title, desc }) => ({
            title,
            desc,
          }));
    const canonicalMembers = new Set(canonical?.memberIds ?? []);
    const linkedMembers: ExhibitionMember[] = allPublicMembers
      .filter((member) => canonicalMembers.has(member.slug))
      .map((member) => ({
        slug: member.slug,
        name: member.data.title,
        role: member.data.role,
      }));
    const anchor = canonical?.id ?? entry.slug;

    return {
      id: entry.id,
      slug: anchor,
      title: entry.data.title || canonical?.title || "Published track",
      arabicTitle:
        entry.data.arabicTitle?.trim() || canonical?.arabicTitle || "",
      tag: entry.data.category?.trim() || canonical?.tag || "IT CLUB TRACK",
      summary:
        entry.data.summary?.trim() ||
        entry.data.body?.trim() ||
        canonical?.description ||
        "Published track information from IT Club.",
      body: entry.data.body?.trim(),
      color: theme.color,
      rgb: theme.rgb,
      ink: theme.ink,
      terrain,
      board: board
        ? ({
            title: board.data.title,
            href: safeHref(board.data.href) ?? "#community-directory",
          } satisfies ExhibitionBoard)
        : undefined,
      members: linkedMembers,
      code: theme.short === "CLUB" ? "IT" : theme.short,
      number:
        canonical?.number ??
        String(publishedTracks.indexOf(entry) + 1).padStart(2, "0"),
    };
  });

  const hasLeaders = leaders.length === 2;
  const tracksIndexChapter = hasLeaders ? "II" : "I";
  const tracksStageChapter = hasLeaders ? "III" : "II";
  const directoryChapter = hasLeaders ? "IV" : "III";

  return (
    <SiteFrame>
      <div
        className={kit.page}
        data-editorial-page
        data-tint-scope
        style={{ "--tint": "#28cdb7" } as CSSProperties}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_120%,color-mix(in_srgb,var(--tint)_22%,transparent),transparent_60%)]"
        />

        <CommunityHero
          teams={teams}
          eyebrow="IT Club — Committee"
          arabicLabel="اللجان والمسارات"
          scrollTarget={hasLeaders ? "#committee-leadership" : "#tracks-index"}
          scrollLabel="Explore committees & tracks"
        />

        {hasLeaders ? (
          <section
            id="committee-leadership"
            aria-labelledby="community-leadership-title"
            className="relative scroll-mt-[var(--site-header-clearance,112px)] overflow-hidden py-[clamp(70px,8vw,130px)]"
          >
            <div className={kit.gutter}>
              <ChapterRow
                number="I"
                label="Club leadership"
                aside={
                  <p className={`${kit.arabic} max-[700px]:hidden`} lang="ar" dir="rtl">
                    قيادة النادي
                  </p>
                }
              />
              <div className="mt-[clamp(28px,3.4vw,52px)] grid grid-cols-[minmax(0,1fr)_minmax(240px,.36fr)] items-end gap-10 max-[900px]:grid-cols-1 max-[900px]:gap-6">
                <MaskLines
                  id="community-leadership-title"
                  className={kit.h2}
                  lines={["Leading,", <em key="b">together.</em>]}
                />
                <p className={kit.lead} data-rise>
                  The head and vice head of IT Club — the two people who set the
                  direction, hold the boards together and keep the work moving.
                </p>
              </div>
            </div>
            <div className={`${kit.gutter} mt-[clamp(50px,6vw,100px)]`}>
              <LeadershipSpotlight head={leaders[0]} vice={leaders[1]} />
            </div>
          </section>
        ) : null}

        <TracksStage
          tracks={tracks}
          indexChapter={tracksIndexChapter}
          stageChapter={tracksStageChapter}
        />

        {directoryMembers.length ? (
          <section
            id="community-directory"
            aria-labelledby="community-directory-title"
            className="scroll-mt-[var(--site-header-clearance,112px)] py-[clamp(70px,8vw,130px)]"
          >
            <div className={kit.gutter}>
              <ChapterRow
                number={directoryChapter}
                label="Who does what"
                aside={
                  <p className={`${kit.arabic} max-[700px]:hidden`} lang="ar" dir="rtl">
                    دليل الأعضاء
                  </p>
                }
              />
              <MaskLines
                id="community-directory-title"
                className={`${kit.h2} mt-[clamp(28px,3.4vw,52px)]`}
                lines={["Know the people", <em key="b">behind the work.</em>]}
              />
            </div>
            <CommunityDirectory
              members={directoryMembers}
              committees={committees}
            />
          </section>
        ) : null}

        <section
          aria-labelledby="committee-cta-title"
          className="relative overflow-hidden pt-[clamp(60px,7vw,120px)] pb-[clamp(70px,8vw,130px)]"
        >
          <Marquee
            className="text-[clamp(4.6rem,13vw,14rem)] leading-[.95] tracking-[-.08em]"
            speed={1}
          >
            {Array.from({ length: 3 }, (_, index) => (
              <span key={index} className="pr-[.3em]">
                Find your people <span className={kit.outline}>—</span>
              </span>
            ))}
          </Marquee>
          <Marquee
            dir="r"
            className="text-[clamp(4.6rem,13vw,14rem)] leading-[.95] tracking-[-.08em]"
            speed={0.8}
          >
            {Array.from({ length: 3 }, (_, index) => (
              <span key={index} className="pr-[.3em]">
                <span className={kit.outline}>Build</span> something real ·
              </span>
            ))}
          </Marquee>
          <div
            className={`${kit.gutter} mt-[clamp(40px,5vw,80px)] flex items-end justify-between gap-8 max-[800px]:flex-col max-[800px]:items-start`}
            data-rise
          >
            <h2
              id="committee-cta-title"
              className="m-0 max-w-[16ch] text-[clamp(2rem,3.6vw,4.2rem)] font-normal leading-[1.04] tracking-[-.065em]"
            >
              There is a board for the way you like to work.
            </h2>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <Pill href="/register">Apply to a track</Pill>
              <TextLink href="/alumni">Meet the alumni</TextLink>
            </div>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
