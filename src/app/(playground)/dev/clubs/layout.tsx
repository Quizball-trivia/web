import "@/styles/application-utilities.css";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { canAccessDemos } from "@/lib/demos-access";

/** A finished build started on this machine with LOCAL_PREVIEW=1. Never set on a server. */
const isLocalPreview = (host: string | null) => process.env.LOCAL_PREVIEW === "1" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? "");

/** Staging and local development only: the sign-up and the club list without an account. */
export default async function ClubsPlaygroundLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const host = (await headers()).get("host");
  if (!canAccessDemos(host) && !isLocalPreview(host)) notFound();
  return children;
}
