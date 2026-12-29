import { notFound } from "next/navigation";

/** Any other address on the advertiser site gets the site's own "not found" page, not the player site's. */
export default function AdsUnknownPage() {
  notFound();
}
