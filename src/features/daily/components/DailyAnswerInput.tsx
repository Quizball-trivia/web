"use client";

import { answerInputProps, composingAnswer } from '@/lib/answerKeyboard';

/** Typed-answer field + submit, styled exactly like the ranked Who Am I board
 *  (CluesBoard): blue pill input, green pill button, stacked. */
export function DailyAnswerInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  submitLabel,
  disabled = false,
  showPrompt = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  submitLabel: string;
  disabled?: boolean;
  showPrompt?: boolean;
}) {
  return (
    <div className={showPrompt ? "mt-4 space-y-2 [@media(max-height:600px)]:mt-1 [@media(max-height:600px)]:space-y-1 [@media(max-height:600px)]:[&>input]:h-11 [@media(max-height:600px)]:[&>button]:h-11" : "mt-4 space-y-2"}>
      {showPrompt && <p className="text-center text-sm font-semibold leading-tight text-white">{placeholder}</p>}
      <input
        type="text"
        value={value}
        placeholder={showPrompt ? undefined : placeholder}
        disabled={disabled}
        autoFocus
        onChange={(event) => onChange(event.target.value)}
        {...answerInputProps}
        onKeyDown={(event) => {
          if (composingAnswer(event)) return;
          if (event.key === "Enter") {
            event.preventDefault();
            // Like the button, which is off while the box is empty: a stray Enter must not spend the question.
            if (value.trim()) onSubmit();
          }
        }}
        aria-label={placeholder}
        className="font-poppins h-14 w-full rounded-xl border-none bg-raised px-5 text-center text-base text-white outline-none placeholder:text-white/70 focus:outline-none disabled:opacity-50"
       
      />
      <button
        type="button"
        onClick={onSubmit}
        disabled={!value.trim() || disabled}
        className="font-poppins h-14 w-full rounded-xl bg-brand-yellow text-play-ink outline-none transition-colors hover:bg-brand-yellow-deep disabled:cursor-not-allowed disabled:opacity-40"
        style={{ fontSize: 16, }}
      >
        {submitLabel}
      </button>
    </div>
  );
}
