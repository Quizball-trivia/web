import { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from '@/lib/config';
import type { Locale } from '@/lib/i18n/messages';
import { normalizeGridAnswerText, prepareGridPlayers, searchGridPlayers, type GridTypeaheadPlayer, type GridTypeaheadPreparedPlayer } from './typeahead';

const PAUSE_MS = 120;
const TIMEOUT_MS = 4_000;
const KEPT = 200;
const LIMIT = 6;

const kept = new Map<string, GridTypeaheadPlayer[]>();
const NONE: GridTypeaheadPlayer[] = [];

const keyOf = (locale: Locale, query: string) => {
  const typed = normalizeGridAnswerText(query);
  return typed.replaceAll(' ', '').length < 2 ? null : `${locale}|${typed}`;
};

export function forgetGridSuggestions(): void { kept.clear(); }

export async function fetchGridSuggestions(query: string, locale: Locale, signal: AbortSignal): Promise<GridTypeaheadPlayer[]> {
  const params = new URLSearchParams({ q: normalizeGridAnswerText(query), locale });
  const res = await fetch(`${API_BASE_URL}/api/v1/football-grid/suggest?${params}`, { signal });
  if (!res.ok) throw new Error(`suggestions failed: ${res.status}`);
  const { items } = await res.json() as { items: Array<{ id: string; nameEn: string } & Partial<GridTypeaheadPlayer>> };
  return items.map((item) => ({ ...item, nameKa: item.nameKa ?? null, nameRu: item.nameRu ?? null, nameEl: item.nameEl ?? null, nameAr: item.nameAr ?? null }));
}

/**
 * Names for the typed letters, searched on the server. While an answer is on its way the last names are narrowed here;
 * without a connection there are none, and a typed name can still be sent. `fixed` (training) is searched on the device.
 */
export function useGridSuggestions(query: string, locale: Locale, { enabled = true, fixed }: { enabled?: boolean; fixed?: GridTypeaheadPreparedPlayer[] } = {}): GridTypeaheadPlayer[] {
  const key = fixed || !enabled ? null : keyOf(locale, query);
  /** The newest names that arrived, whichever letters they answered. */
  const [last, setLast] = useState<{ key: string; items: GridTypeaheadPlayer[] } | null>(null);
  useEffect(() => {
    if (!key || kept.has(key)) return;
    const abort = new AbortController();
    let limit = 0;
    const pause = window.setTimeout(() => {
      limit = window.setTimeout(() => abort.abort(), TIMEOUT_MS);
      fetchGridSuggestions(key.slice(key.indexOf('|') + 1), locale, abort.signal).then((items) => {
        if (kept.size >= KEPT) kept.delete(kept.keys().next().value!);
        kept.set(key, items);
        if (!abort.signal.aborted) setLast({ key, items });
      }).catch(() => undefined).finally(() => window.clearTimeout(limit));
    }, PAUSE_MS);
    return () => { window.clearTimeout(pause); window.clearTimeout(limit); abort.abort(); };
  }, [key, locale]);
  const answered = key ? (last?.key === key ? last.items : kept.get(key)) : undefined;
  return useMemo(() => {
    if (!enabled) return NONE;
    if (fixed) return searchGridPlayers(fixed, query, locale, LIMIT);
    if (!key) return NONE;
    if (answered) return answered;
    return last ? searchGridPlayers(prepareGridPlayers(last.items), query, locale, LIMIT) : NONE;
  }, [answered, enabled, fixed, key, last, locale, query]);
}
