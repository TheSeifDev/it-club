import { redirect } from "next/navigation";
import { CONTENT_LOGIN_PATH, canContentActor, getContentActor, type ContentActor, type ContentPermission, type ContentResource } from "./content-access.ts";

export async function requireContentStaffPage(options: { allowPendingPasswordChange?: boolean; permission?: ContentPermission; resource?: ContentResource } = {}): Promise<ContentActor> {
  const actor = await getContentActor();
  if (!actor) redirect(`${CONTENT_LOGIN_PATH}?error=unauthorized`);
  if (options.resource && !canContentActor(actor, options.permission ?? "read", options.resource)) redirect(`${CONTENT_LOGIN_PATH}?error=forbidden`);
  if (!options.allowPendingPasswordChange && actor.passwordChangeRequired) redirect(`/admin/password?error=${actor.temporaryPasswordExpired ? "expired" : "required"}`);
  return actor;
}
