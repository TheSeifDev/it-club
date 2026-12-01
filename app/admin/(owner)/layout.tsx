import { requireContentStaffPage } from "@/lib/auth/content-page-guard";
export default async function OwnerContentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireContentStaffPage();
  return children;
}
