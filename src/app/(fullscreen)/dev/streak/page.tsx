"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const StreakLab = dynamic(() => import("@/features/streaks/StreakLab").then((m) => m.StreakLab), { ssr: false });

export default function StreakDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense fallback={null}>
      <StreakLab />
    </Suspense>
  );
}
