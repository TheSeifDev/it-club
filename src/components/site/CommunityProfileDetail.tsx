import { initials } from "@/lib/ui/initials";
import type { ContentEntry } from "@/lib/site-content/types";
import { displayResponsibilities } from "@/src/components/site/content-utils";
import { personLinks, safePersonImage } from "@/src/components/site/people-helpers";
import { siteUi } from "@/src/components/site/public-ui";

export default function CommunityProfileDetail({ entry }: { entry: ContentEntry }) {
  const responsibilities = displayResponsibilities(entry);
  const links = personLinks(entry.data.links);
  const image = safePersonImage(entry.data.image);
  return (
    <article className={siteUi("site-detail-layout")}>
      <div className={siteUi("site-detail-layout__copy")}>
        <p className={siteUi("site-eyebrow")}>PROFILE / {entry.data.committee ?? "COMMUNITY"}</p>
        <h1 className={siteUi("site-display site-detail-title")} data-line-heading>{entry.data.title}</h1>
        <p className={siteUi("site-detail-role")}>{[entry.data.role, entry.data.committee].filter(Boolean).join(" · ")}</p>
        {entry.data.summary ? <p className={siteUi("site-detail-lede")}>{entry.data.summary}</p> : null}
        {entry.data.body ? <p className={siteUi("site-detail-body")}>{entry.data.body}</p> : null}
        {responsibilities.length ? <div className={siteUi("site-detail-responsibilities")}><p className={siteUi("site-eyebrow")}>PUBLISHED TEAM SCOPE</p><ul>{responsibilities.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}
        {links.length ? <nav className={siteUi("site-detail-links")} aria-label={`${entry.data.title} links`}>{links.map((link) => <a key={`${link.label}-${link.href}`} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<span aria-hidden="true">↗</span></a>)}</nav> : null}
      </div>
      <figure className={siteUi("site-detail-portrait")} data-spotlight data-public-surface="glass">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`${entry.data.title}, ${entry.data.role ?? "IT Club community member"}`} className="h-full w-full object-contain object-center p-[clamp(18px,4vw,52px)]" />
        ) : <div className={siteUi("site-profile-symbol")} aria-hidden="true">{initials(entry.data.title)}</div>}
        <figcaption>{entry.data.role ?? "IT Club community"}</figcaption>
      </figure>
    </article>
  );
}
