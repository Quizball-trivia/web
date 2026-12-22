import "@/styles/application-utilities.css";
import { notFound } from "next/navigation";
import { ConceptPage } from "@/features/studio/StudioFrame";
import { CONCEPT_GAME } from "@/lib/concept";

export const metadata = { title: "Quizball concept", robots: { index: false, follow: false } };

/** The front page of a shared concept. Absent from every normal build. */
export default function Concept() {
  if (!CONCEPT_GAME) notFound();
  return <ConceptPage />;
}
