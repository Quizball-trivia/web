"use client";

import { notFound } from "next/navigation";

import { HelplineStore } from "@/features/play-redesign/helplines/HelplineStore";

export default function StoreNewDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="min-h-screen bg-surface-page px-4 pb-16 pt-6">
      <HelplineStore />
    </main>
  );
}
