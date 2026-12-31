"use client";

import { useState } from "react";

import { CrestDisc } from "@/components/shared/CrestDisc";
import { useClub } from "@/hooks/useClub";
import { useClubNames } from "@/hooks/useClubNames";

/** The favourite club as its crest (the name for screen readers and as a tooltip); the name alone when it has no crest. */
export function ClubMark({ club }: { club: string }) {
  const c = useClub(club);
  const name = useClubNames(club)(club);
  const [failed, setFailed] = useState<string>();
  if (!c?.logo || failed === c.logo) return <span className="max-w-full [overflow-wrap:anywhere]">{name}</span>;
  return (
    <span className="inline-flex items-center gap-1.5" title={name}>
      <CrestDisc src={c.logo} onError={() => setFailed(c.logo)} alt={name} className="size-[28px]" loading="lazy" />
    </span>
  );
}
