import "@/styles/application-utilities.css";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { canAccessDemos } from "@/lib/demos-access";

/** Game Studio's screens (HQ shows them in frames): local development, staging and shared concepts only, never the production site. */
export default async function StudioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!canAccessDemos((await headers()).get("host"))) notFound();
  return children;
}
