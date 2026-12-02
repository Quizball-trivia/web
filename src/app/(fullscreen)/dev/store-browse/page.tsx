"use client";

/**
 * Dev prototype: ways to browse the Season 3 store (docs/season3/STORE-BROWSE-RESEARCH.md), on the real catalogue
 * and the signed-in account's real items. `?v=a…g`. Nothing is bought or saved from here. Guarded by NODE_ENV.
 */

import { notFound, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { StoreBrowseLab, type Variant } from "@/features/store-browse/StoreBrowseLab";

export default function DevStoreBrowsePage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

function Lab() {
  const v = useSearchParams().get("v");
  const VARIANTS: readonly Variant[] = ["a", "b", "c", "d", "e", "f", "g"];
  const variant: Variant = (VARIANTS as readonly string[]).includes(v ?? "") ? (v as Variant) : "b";
  return <StoreBrowseLab variant={variant} />;
}
