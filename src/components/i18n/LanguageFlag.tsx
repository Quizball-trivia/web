import { CountryFlag } from "@/components/CountryFlag";
import { cn } from "@/lib/utils";

// One picture for every language flag (scripts/build-language-flags.mjs). The menu button
// shows a flag from it too, so the whole menu is already loaded before it opens.
const FLAGS = ["gb", "ge", "es", "tr", "ru", "br", "de", "fr", "gr", "it", "id", "sa"];
const WIDTH = 84;
const CELL = 92;
const GUTTER = 4;
const SHEET = CELL * FLAGS.length;

/** A 4:3 language flag; set its width with `className`. */
export function LanguageFlag({ code, className }: { code: string; className?: string }) {
  const index = FLAGS.indexOf(code);
  if (index === -1) return <CountryFlag code={code} className={className} />;
  return (
    <span
      aria-hidden
      data-flag={code}
      className={cn("inline-block aspect-[4/3] shrink-0 bg-no-repeat", className)}
      style={{
        backgroundImage: 'url("/assets/flags/languages-v1.webp")',
        backgroundSize: `${(SHEET / WIDTH) * 100}% 100%`,
        backgroundPosition: `${((index * CELL + GUTTER) / (SHEET - WIDTH)) * 100}% 0`,
      }}
    />
  );
}
