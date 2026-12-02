"use client";

import { notFound } from "next/navigation";

import { HelplineLab } from "@/features/play-redesign/helplines/HelplineLab";

export default function HelplinesDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="min-h-screen bg-surface-page px-4 pb-16 pt-6">
      <HelplineLab />
    </main>
  );
}
