import { RectangleVertical } from "lucide-react";
import type { BoardCopy } from "../board.copy";
import { poppins, primaryButton, secondaryButton } from "../board.style";

/** Suspended: pay the fine or play the comeback question (doing neither sits the turn out when the clock runs out). */
export function JailPanel({ copy, turnsLeft, bail, canPay, onChoice }: { copy: BoardCopy; turnsLeft: number; bail: number; canPay: boolean; onChoice: (choice: "pay" | "challenge" | "wait") => void }) {
  return (
    <div className="rounded-2xl border-2 border-brand-red bg-surface-page-alt p-4">
      <p className="flex items-center gap-2 text-sm font-black uppercase text-brand-red-light" style={poppins}><RectangleVertical className="size-4 fill-brand-red text-brand-red" />{copy.jailTitle(turnsLeft)}</p>
      <div className="mt-3 grid gap-2">
        <button type="button" disabled={!canPay} onClick={() => onChoice("pay")} className={primaryButton}>{copy.payBail(bail)}<span className="block text-[11px] font-semibold normal-case opacity-75">{copy.jailHelp.pay}</span></button>
        <button type="button" onClick={() => onChoice("challenge")} className={secondaryButton}>{copy.playComeback}<span className="block text-[11px] font-semibold opacity-70">{copy.jailHelp.answer}</span></button>
      </div>
    </div>
  );
}
