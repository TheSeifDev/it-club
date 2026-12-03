export const ABOUT_HREF = "/#about";

export const SITE_NAV_LINKS = [
  { href: ABOUT_HREF, label: "About", arabic: "عن النادي" },
  { href: "/committee", label: "Committee", arabic: "اللجان" },
  { href: "/events", label: "Events", arabic: "الفعاليات" },
  { href: "/competitions", label: "Compete", arabic: "المسابقات" },
  { href: "/store", label: "Store", arabic: "المتجر" },
  { href: "/sponsors", label: "Partners", arabic: "الشركاء" },
] as const;

/** Hash links identify a section, not an independently active page. */
export function isSitePageActive(pathname: string, href: string) {
  if (href.includes("#")) return false;
  if (href === "/committee" && pathname.startsWith("/community/")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
