import type { Metadata } from "next";
import { HomeHero } from "@/src/components/site/HomeHero";
import { HomeScrollRail } from "@/src/components/site/HomeScrollRail";
import { HomePreloader } from "@/src/components/site/HomePreloader";
import { sessionPhotos } from "@/lib/ui/session-gallery";
import { EditorialHome } from "@/src/components/site/EditorialHome";
import { editorialEvents } from "@/src/components/site/editorial-events";
import { SiteFrame, SiteUnavailable } from "@/src/components/site/SiteUI";
import { getTrackTheme } from "@/lib/ui/track-theme";
import { isRetiredEntry } from "@/lib/site-content/retired";
import {
  activeAnnouncements,
  displayResponsibilities,
  publicMembers,
  publicMetadata,
  publicSponsors,
  publicTracks,
  readPublicSiteContent,
  safeHref,
} from "@/src/components/site/content-utils";

export const metadata: Metadata = publicMetadata(
  "IT Club — BATU",
  "Curiosity deserves a community. Meet the people, teams and shared practice of IT Club at Borg Al Arab Technological University.",
  "/",
);

export default async function HomePage() {
  let content;
  try {
    content = await readPublicSiteContent();
  } catch {
    return <SiteFrame><SiteUnavailable /></SiteFrame>;
  }
  const publishedPeople = publicMembers(content.members);
  const people = [...publishedPeople.filter((member) => member.featured), ...publishedPeople.filter((member) => !member.featured)].map((member) => ({
    id: member.id,
    slug: member.slug,
    name: member.data.title,
    role: member.data.role,
    committee: member.data.committee,
    scope: displayResponsibilities(member)[0] || "",
  }));
  const tracks = publicTracks(content.tracks)
    .filter((track) => !isRetiredEntry([track.slug, track.data.title, track.data.arabicTitle, track.data.committee]))
    .map((track) => {
    const theme = getTrackTheme(track.slug || track.data.title);
    return {
      id: track.id,
      slug: track.slug,
      title: track.data.title,
      arabicTitle: track.data.arabicTitle || theme.arabic,
      category: track.data.category,
      summary: track.data.summary || track.data.body,
      capabilities: track.data.responsibilities?.slice(0, 3) || [],
      color: theme.color,
      ink: theme.ink,
      code: theme.short,
    };
  });
  const { events, eventMode } = editorialEvents(content.events);
  const partners = publicSponsors(content.sponsors).map((partner) => ({
    id: partner.id,
    name: partner.data.title,
    href: safeHref(partner.data.href),
  }));
  const notice = activeAnnouncements(content.announcements)[0];
  // Only real, published counts; zero values are hidden by the component.
  const stats = [
    { value: tracks.length, label: "Tracks to grow in", arabic: "مسارات" },
    { value: publishedPeople.length, label: "Published profiles", arabic: "أعضاء" },
    { value: events.length, label: eventMode === "upcoming" ? "Upcoming events" : "Published events", arabic: "فعاليات" },
    { value: partners.length, label: "Partners", arabic: "شركاء" },
  ];

  return (
    <SiteFrame>
      <HomePreloader />
      <div data-editorial-home>
        <HomeScrollRail />
        <HomeHero />
        <EditorialHome
          tracks={tracks}
          people={people}
          events={events}
          eventMode={eventMode}
          partners={partners}
          stats={stats}
          sessions={sessionPhotos()}
          notice={notice ? { title: notice.data.title, summary: notice.data.summary, href: safeHref(notice.data.href) } : undefined}
        />
      </div>
    </SiteFrame>
  );
}
