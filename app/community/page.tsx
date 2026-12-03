import { permanentRedirect } from "next/navigation";

export default function CommunityRedirectPage() {
  permanentRedirect("/committee");
}
