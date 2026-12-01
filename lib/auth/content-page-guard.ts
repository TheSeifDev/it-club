import { redirect } from "next/navigation";
import { CONTENT_LOGIN_PATH, getContentActor, type ContentActor } from "./content-access.ts";

export async function requireContentStaffPage(options: { allowPendingPasswordChange?: boolean } = {}): Promise<ContentActor> {
  const actor = await getContentActor();
  if (!actor) redirect(`${CONTENT_LOGIN_PATH}?error=unauthorized`);
  if (!options.allowPendingPasswordChange && actor.passwordChangeRequired) redirect(`/admin/password?error=${actor.temporaryPasswordExpired ? "expired" : "required"}`);
  return actor;
}
