"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import ClubSelect from "@/features/onboarding/ClubSelect";
import { OnboardingFlow } from "@/features/onboarding/OnboardingFlow";

/** /dev/clubs: the sign-up. /dev/clubs?list=1&geo=TR: only the club list, as a player in that country sees it. */
export default function ClubsPlaygroundPage() {
  return <Suspense><ClubsPlayground /></Suspense>;
}

function ClubsPlayground() {
  const list = useSearchParams().has("list");
  const [club, setClub] = useState("");
  const [done, setDone] = useState<string | null>(null);
  if (list) {
    return (
      <div className="mx-auto min-h-dvh w-full max-w-lg bg-background p-5 text-white">
        <ClubSelect value={club} onChange={setClub} />
      </div>
    );
  }
  if (done) return <pre className="min-h-dvh whitespace-pre-wrap bg-black p-6 text-white">{done}</pre>;
  return <OnboardingFlow onComplete={(data) => setDone(JSON.stringify(data, null, 2))} />;
}
