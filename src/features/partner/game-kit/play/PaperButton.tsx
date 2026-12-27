import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** The one big yellow action of a paper screen. */
export function PaperButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-16 w-full shrink-0 items-center justify-center gap-2 rounded-[20px] bg-[var(--sun)] px-4 text-center text-lg font-black leading-tight text-[var(--navy)] transition-[filter,opacity] hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 disabled:bg-white/10 disabled:text-white/60 disabled:hover:brightness-100",
        className,
      )}
      {...props}
    />
  );
}
