'use client';

/**
 * Shared presentational bits for the Guess the Goal screens (demo + live).
 * Pure UI: contains no goal data and no answers, so the live route's bundle
 * stays clean of the demo's client-side answer set.
 */

import type { CSSProperties } from 'react';
import type { TacticsStepKind, TacticsStrike } from '../lib/tacticsEngine';
import { useMiniLocale } from '../lib/i18n';
import type { MiniLocale } from '../lib/i18n';

export type GgtOptionState = 'idle' | 'locked' | 'correct' | 'wrong' | 'dim';

/** Ranked-match answer card look (PossessionQuestionPanel). */
export function ggtOptionStyle(state: GgtOptionState): CSSProperties {
  return {
    backgroundColor:
      state === 'correct' ? '#4BC81E' : state === 'locked' ? 'rgba(255,229,0,0.14)' : 'transparent',
    border:
      state === 'correct'
        ? '2px solid transparent'
        : state === 'wrong'
          ? '2px solid #FF6660'
          : '2px solid #FFE500',
    color: state === 'wrong' ? '#FF6660' : '#FFFFFF',
    boxShadow:
      state === 'correct'
        ? '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)'
        : state === 'wrong'
          ? '0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)'
          : state === 'locked'
            ? '0 0 10px 2px rgba(255,229,0,0.45)'
            : '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
    opacity: state === 'dim' ? 0.4 : 1,
  };
}

export const GGT_OPTION_CLASS =
  'flex min-h-[52px] items-center justify-center rounded-xl px-4 py-2.5 text-center font-poppins text-sm font-bold leading-[1.15] transition-shadow duration-150 sm:min-h-[56px] sm:text-sm';

/** Bilingual inline (NOT the mini-games dict — 'Run'/'Pass' collide with other
 *  games' entries there). */
export const GGT_ACTION_META: Record<
  TacticsStepKind,
  { label: Record<MiniLocale | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar', string>; color: string }
> = {
  carry: { label: { en: 'Dribble', ka: 'დრიბლინგი', es: 'Regate', tr: 'Dribling', ru: 'Дриблинг', pt: 'Drible', de: 'Dribbling', id: "Giring bola", ar: "مراوغة", it: "Dribbling", fr: 'Dribble', el: 'Ντρίμπλα' }, color: '#1c2b21' },
  run: { label: { en: 'Run', ka: 'შერბენა', es: 'Carrera', tr: 'Koşu', ru: 'Рывок', pt: 'Corrida', de: 'Lauf', id: "Lari", ar: "ركض", it: "Corsa", fr: 'Course', el: 'Τρέξιμο' }, color: '#1c2b21' },
  pass: { label: { en: 'Pass', ka: 'პასი', es: 'Pase', tr: 'Pas', ru: 'Пас', pt: 'Passe', de: 'Pass', id: "Operan", ar: "تمريرة", it: "Passaggio", fr: 'Passe', el: 'Πάσα' }, color: '#ffffff' },
  shot: { label: { en: 'Shot!', ka: 'დარტყმა!', es: '¡Tiro!', tr: 'Şut!', ru: 'Удар!', pt: 'Chute!', de: 'Schuss!', id: "Tembakan!", ar: "تسديدة!", it: "Tiro!", fr: 'Tir !', el: 'Σουτ!' }, color: '#FFE500' },
};

/** How the ball was struck, said after the shot. */
export const GGT_STRIKE_WORDS: Record<Exclude<TacticsStrike, 'foot'>, Record<MiniLocale | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar', string>> = {
  volley: { en: 'Volley', ka: 'ჰაერიდან დარტყმა', es: 'Volea', tr: 'Vole', ru: 'Удар с лёта', pt: 'Voleio', de: 'Volley', fr: 'Volée', el: 'Βολέ', it: 'Tiro al volo', id: 'Tendangan voli', ar: 'تسديدة طائرة' },
  header: { en: 'Header', ka: 'თავით დარტყმა', es: 'Cabezazo', tr: 'Kafa', ru: 'Удар головой', pt: 'Cabeceio', de: 'Kopfball', fr: 'Tête', el: 'Κεφαλιά', it: 'Colpo di testa', id: 'Sundulan', ar: 'ضربة رأسية' },
  bicycle: { en: 'Bicycle kick', ka: 'მაკრატელა', es: 'Chilena', tr: 'Rövaşata', ru: 'Удар через себя', pt: 'Bicicleta', de: 'Fallrückzieher', fr: 'Retourné', el: 'Ανάποδο ψαλίδι', it: 'Rovesciata', id: 'Tendangan salto', ar: 'ضربة مقصية' },
  freekick: { en: 'Free kick', ka: 'საჯარიმო დარტყმა', es: 'Tiro libre', tr: 'Frikik', ru: 'Штрафной удар', pt: 'Cobrança de falta', de: 'Freistoß', fr: 'Coup franc', el: 'Χτύπημα φάουλ', it: 'Calcio di punizione', id: 'Tendangan bebas', ar: 'ركلة حرة' },
  chip: { en: 'Chip', ka: 'პარაშუტი', es: 'Vaselina', tr: 'Aşırtma', ru: 'Парашют', pt: 'Cavadinha', de: 'Lupfer', fr: 'Ballon piqué', el: 'Σκαφτό', it: 'Pallonetto', id: 'Cungkilan', ar: 'تسديدة ساقطة' },
};

export function GgtActionGlyph({ kind, color }: { kind: TacticsStepKind; color: string }) {
  if (kind === 'pass') {
    return (
      <svg width="26" height="8" viewBox="0 0 26 8">
        <path d="M1 4h19" stroke={color} strokeWidth="1.2" />
        <circle cx="22.5" cy="4" r="2.6" fill="none" stroke={color} strokeWidth="1.2" />
      </svg>
    );
  }
  if (kind === 'run') {
    return (
      <svg width="26" height="8" viewBox="0 0 26 8">
        <path d="M1 4h20" stroke={color} strokeWidth="1.6" strokeDasharray="3 3" />
        <path d="M18 1l6 3-6 3z" fill={color} />
      </svg>
    );
  }
  return (
    <svg width="26" height="8" viewBox="0 0 26 8">
      <path d="M1 4h20" stroke={color} strokeWidth="2.4" />
      <path d="M18 1l6 3-6 3z" fill={color} />
    </svg>
  );
}

export function GgtLegend() {
  const locale = useMiniLocale();
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 font-poppins text-xs font-bold">
      {(['carry', 'pass', 'shot'] as const).map((kind) => (
        <span
          key={kind}
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.22)', color: '#FFFFFF' }}
        >
          {/* Board-accurate glyph colors, except the near-black carry
              arrow which vanishes on the translucent chip. */}
          <GgtActionGlyph
            kind={kind}
            color={kind === 'carry' ? '#FFFFFF' : GGT_ACTION_META[kind].color}
          />
          {GGT_ACTION_META[kind].label[locale].replace('!', '')}
        </span>
      ))}
    </div>
  );
}
