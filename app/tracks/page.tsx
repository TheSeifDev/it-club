import { permanentRedirect } from "next/navigation";

export default function TracksRedirectPage() {
  permanentRedirect("/committee#tracks-index");
}
