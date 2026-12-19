"use client";

import { MotionConfig } from "motion/react";

/** The page around every Football Treble screen: brand background, phone column, wide on desktop. */
export function BoardFrame({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-x-clip bg-surface-page text-white">
        <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-2 pb-6 pt-3 sm:px-4 lg:max-w-6xl lg:px-8">{children}</div>
      </div>
    </MotionConfig>
  );
}
