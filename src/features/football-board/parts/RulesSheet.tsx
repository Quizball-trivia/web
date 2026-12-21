"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import type { BoardCopy } from "../board.copy";
import { poppins } from "../board.style";
import { RulesCard } from "./RulesCard";

/** All the rules over the game (the "?" in the header, and "All rules" on the first screen). Solid page, no dim. */
export function RulesSheet({ copy, targets, party, extras, onClose }: { copy: BoardCopy; targets: readonly number[]; party: boolean; extras: boolean; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <motion.div role="dialog" aria-modal="true" aria-label={copy.rulesTitle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-surface-page text-white">
      <div className="mx-auto max-w-md px-4 pb-10 pt-3">
        <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between bg-surface-page px-4 py-2">
          <p className="text-sm font-black uppercase" style={poppins}>{copy.rulesTitle}</p>
          <button type="button" onClick={onClose} aria-label={copy.close} className="flex size-9 items-center justify-center rounded-full bg-surface-page-alt hover:bg-white/5"><X className="size-4" /></button>
        </div>
        <RulesCard copy={copy} party={party} extras={extras} targets={targets} />
      </div>
    </motion.div>
  );
}
