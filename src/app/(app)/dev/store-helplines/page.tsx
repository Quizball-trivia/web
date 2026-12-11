"use client";

import { notFound } from "next/navigation";

import { StoreHelplineOptions } from "@/features/play-redesign/helplines/StoreHelplineOptions";

export default function StoreHelplinesDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-screen pb-20">
      <div className="container mx-auto max-w-5xl px-4 py-8 md:px-0">
        <StoreHelplineOptions />
      </div>
    </div>
  );
}
