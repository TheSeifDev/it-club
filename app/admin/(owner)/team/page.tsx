import { redirect } from "next/navigation";
import { requireContentStaffPage } from "@/lib/auth/content-page-guard";
import { ContentTeam } from "@/src/components/admin-content/content-team";
export default async function ContentTeamPage() {
  const actor = await requireContentStaffPage();
  if (actor.role !== "owner") redirect("/admin");
  return <ContentTeam />;
}
