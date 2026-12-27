import "@/styles/application-utilities.css";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { canAccessDemos } from "@/lib/demos-access";

/** Staging and local development only: the sign-up and the club list without an account. */
export default async function ClubsPlaygroundLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!canAccessDemos((await headers()).get("host"))) notFound();
  return children;
}
