"use client";

import type { Ref } from "react";
import { ArrowUp } from "lucide-react";
import { motion } from "motion/react";
import { answerInputProps, composingAnswer } from "@/lib/answerKeyboard";

/** Typed answer on a strip of paper; `miss` changes on every refused answer and shakes it. */
export function AnswerBar({ value, onChange, onSubmit, placeholder, submitLabel, disabled = false, waiting = false, miss = 0, inputRef, testId }: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  submitLabel: string;
  disabled?: boolean;
  /** Nothing can be sent this moment; the field keeps its focus, so the phone keyboard stays up. */
  waiting?: boolean;
  miss?: number;
  inputRef?: Ref<HTMLInputElement>;
  testId?: string;
}) {
  const send = () => { if (!waiting && value.trim()) onSubmit(); };
  return (
    // The shake restarts by alternating between two equal keyframe lists, so the field keeps its focus.
    <motion.form onSubmit={(event) => { event.preventDefault(); send(); }} animate={miss === 0 ? { x: 0 } : { x: miss % 2 ? [0, -9, 8, -5, 3, 0] : [0, -9, 8, -5, 3, 0.01] }} transition={{ duration: 0.34 }} className="relative w-full shrink-0">
      <input
        ref={inputRef}
        data-testid={testId}
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        {...answerInputProps}
        autoCapitalize="off"
        onKeyDown={(event) => {
          if (composingAnswer(event) || event.key !== "Enter") return;
          event.preventDefault();
          send();
        }}
        className="h-16 w-full rounded-[20px] bg-[var(--cream)] pl-5 pr-[72px] text-lg font-bold text-[var(--navy)] outline-none placeholder:text-[var(--navy)]/55 focus-visible:ring-4 focus-visible:ring-[var(--sun)]/60 disabled:opacity-60"
      />
      <button type="submit" disabled={disabled || waiting || !value.trim()} aria-label={submitLabel} className="absolute right-2 top-2 flex size-12 items-center justify-center rounded-[14px] bg-[var(--navy)] text-[var(--cream)] transition-opacity hover:opacity-90 disabled:opacity-30">
        <ArrowUp className="size-6" strokeWidth={3} aria-hidden />
      </button>
    </motion.form>
  );
}
