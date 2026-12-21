import Link from "next/link";
import { Swords } from "lucide-react";

/** The one look of "you have a match running": every online game's way back is this card. */
export function RejoinCard({ href, title, detail, action, className }: { href: string; title: string; detail?: string; action: string; className?: string }) {
  return (
    <div className={className} data-rejoin>
      <div className="flex items-center gap-3 rounded-2xl border-2 border-brand-blue/70 bg-brand-blue/20 px-3 py-3 sm:px-4">
        <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white min-[400px]:flex"><Swords className="size-4" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">{title}</p>
          {detail && <p className="truncate text-xs text-white/65">{detail}</p>}
        </div>
        <Link href={href} className="shrink-0 rounded-full bg-brand-blue px-4 py-2 text-xs font-black uppercase text-white hover:bg-brand-blue/85">
          {action}
        </Link>
      </div>
    </div>
  );
}
