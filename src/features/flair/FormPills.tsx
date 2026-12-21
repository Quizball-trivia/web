'use client';

import { Check, Minus, X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';

export type FormResult = 'W' | 'D' | 'L';

const FORM_COLOR: Record<FormResult | '?', string> = { W: '#58CC02', D: '#8A94A6', L: '#FF4B4B', '?': 'rgba(138,148,166,0.75)' };
const FORM_ICON = { W: Check, D: Minus, L: X } as const;
const FORM_KEY = { W: 'profileScreen.win', D: 'profileScreen.draw', L: 'profileScreen.lose' } as const;

/** One result: a mark every language reads (no W/D/L letters), its name on hover and for screen readers. */
export function FormMark({ r, size, className, style }: { r: FormResult | '?'; size: number; className?: string; style?: React.CSSProperties }) {
  const { t } = useLocale();
  const Icon = r === '?' ? null : FORM_ICON[r];
  const label = r === '?' ? undefined : t(FORM_KEY[r]);
  return (
    <span role={label ? 'img' : undefined} aria-label={label} title={label} className={className}
      style={{ width: size, height: size, background: FORM_COLOR[r], display: 'grid', placeItems: 'center', ...style }}>
      {Icon && <Icon strokeWidth={3.25} style={{ width: size * 0.62, height: size * 0.62 }} className="text-white" aria-hidden />}
    </span>
  );
}

/** The last results as pills, oldest on the left, newest on the right. */
export function FormPills({ form, size }: { form: (FormResult | '?')[]; size: number }) {
  return (
    <span className="mt-1 flex items-center justify-center" style={{ gap: size * 0.22 }} data-fut-form>
      {form.slice(-3).map((r, i) => (
        <FormMark key={i} r={r} size={size} className="rounded-full"
          style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.45), inset 0 -1px 0 rgba(0,0,0,0.2)' }} />
      ))}
    </span>
  );
}
