import { requireContentStaffPage } from "@/lib/auth/content-page-guard";
import { ContentLogin } from "@/src/components/admin-content/content-login";
export default async function ContentPasswordPage() {
  const actor = await requireContentStaffPage({ allowPendingPasswordChange: true });
  return <ContentLogin changePassword requireCurrentPassword={!actor.passwordChangeRequired} />;
}
