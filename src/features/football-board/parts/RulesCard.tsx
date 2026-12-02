import type { BoardCopy } from "../board.copy";
import { poppins } from "../board.style";
import { SquareGuide } from "./SquareGuide";
import { TrophyStrip } from "./TrophyStrip";

/** How to play, the squares, the party rules (and the extras when on) and the trophies. No card of its own: it sits on the page. */
export function RulesCard({ copy, party, extras, targets }: { copy: BoardCopy; party?: boolean; extras?: boolean; targets: readonly number[] }) {
  return (
    <div className="text-left">
      <p className="text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.rulesTitle}</p>
      <ol className="mt-3 grid gap-2.5">
        {copy.rules.map((r, i) => (
          <li key={i} className="flex gap-3 text-sm leading-snug text-white/85">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-green text-xs font-black text-black">{i + 1}</span>{r}
          </li>
        ))}
      </ol>
      <p className="mt-5 text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.guideTitle}</p>
      <div className="mt-2"><SquareGuide copy={copy} config={extras ? { doubleOrNothing: true, rivalCards: true } : undefined} /></div>
      <p className="mt-2 text-[11px] text-white/55">{copy.guideHint}</p>
      {party && (
        <>
          <p className="mt-4 text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.rulesPartyName}</p>
          <ul className="mt-2 grid gap-2">
            {copy.rulesParty.map((r) => <li key={r} className="flex gap-2 text-sm leading-snug text-white/85"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-yellow" />{r}</li>)}
          </ul>
        </>
      )}
      {party && extras && (
        <>
          <p className="mt-4 text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.extrasName}</p>
          <ul className="mt-2 grid gap-2">
            {copy.rulesExtra.map((r) => <li key={r} className="flex gap-2 text-sm leading-snug text-white/85"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-blue" />{r}</li>)}
          </ul>
        </>
      )}
      <div className="mt-4"><TrophyStrip copy={copy} targets={targets} /></div>
    </div>
  );
}
