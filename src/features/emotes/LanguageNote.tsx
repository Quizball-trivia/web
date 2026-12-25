'use client';

import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';

const KEY = 'emotes:language-notes';
const TIMES = 3;
const seen = () => { try { return Number(window.localStorage.getItem(KEY)) || 0; } catch { return TIMES; } };

/** Under the first three lines a player ever sends: the rival is not reading them in this language, but in his own. */
export function LanguageNote({ table = false, className = 'mt-5' }: { /** More than one rival reads it. */ table?: boolean; className?: string }) {
  const { t } = useLocale();
  const [show] = useState(() => typeof window !== 'undefined' && seen() < TIMES);
  useEffect(() => {
    if (!show) return;
    // (Counted once it has been up long enough to be read.)
    const id = window.setTimeout(() => { try { window.localStorage.setItem(KEY, String(seen() + 1)); } catch { /* storage unavailable */ } }, 1_000);
    return () => window.clearTimeout(id);
  }, [show]);
  if (!show) return null;
  return (
    <span className={`mx-auto flex w-max max-w-[210px] items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-[11px] leading-tight text-white ${className}`} style={{ fontFamily: "'Poppins', sans-serif" }} data-emote-language-note>
      <Globe className="size-3 shrink-0" aria-hidden />{t(table ? 'emotes.everyLanguage' : 'emotes.theirLanguage')}
    </span>
  );
}
