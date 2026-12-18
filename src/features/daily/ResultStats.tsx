import type { ReactNode } from 'react';

export function ResultStats({ children }: { children: ReactNode }) {
  return (
    <div className="@container mt-4">
      <dl className="grid gap-1.5 @min-[23rem]:grid-cols-[1fr_1.4fr_1fr] @min-[23rem]:gap-2">{children}</dl>
    </div>
  );
}

export function ResultStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-1 text-start [overflow-wrap:anywhere] @min-[23rem]:block @min-[23rem]:p-2 @min-[23rem]:text-center">
      <dt className="text-[11px] font-bold uppercase leading-tight text-white/80 @min-[23rem]:text-[10px]">{label}</dt>
      <dd className="max-w-[45%] shrink-0 text-end font-poppins text-base font-black tabular-nums @min-[23rem]:mt-0.5 @min-[23rem]:max-w-none @min-[23rem]:text-center @min-[23rem]:text-lg">{value}</dd>
    </div>
  );
}
