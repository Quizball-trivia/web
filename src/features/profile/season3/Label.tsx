import type { ReactNode } from "react";

export const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

export function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{children}</h2>
      {right}
    </div>
  );
}
