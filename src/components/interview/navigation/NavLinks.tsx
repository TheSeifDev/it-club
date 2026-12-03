import { SITE_NAV_LINKS, isSitePageActive } from "@/lib/ui/site-navigation";

export interface NavLink {
  readonly label: string;
  readonly href: string;
}

export const BRAND: NavLink = { label: "IT CLUB", href: "/" };

export const NAV_LINKS: readonly NavLink[] = SITE_NAV_LINKS;

export function isActiveLink(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return isSitePageActive(pathname, href);
}
