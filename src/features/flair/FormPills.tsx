export type FormResult = 'W' | 'D' | 'L';

const FORM_COLOR: Record<FormResult | '?', string> = { W: '#58CC02', D: '#8A94A6', L: '#FF4B4B', '?': 'rgba(138,148,166,0.75)' };

/** The last results as pills, oldest on the left, newest on the right. */
export function FormPills({ form, size }: { form: (FormResult | '?')[]; size: number }) {
  return (
    <span className="mt-1 flex items-center justify-center" style={{ gap: size * 0.22 }} data-fut-form>
      {form.slice(-3).map((r, i) => (
        <span
          key={i}
          className="grid place-items-center rounded-full font-black leading-none text-white"
          style={{ width: size, height: size, fontSize: size * 0.6, background: FORM_COLOR[r], boxShadow: '0 1px 2px rgba(0,0,0,0.45), inset 0 -1px 0 rgba(0,0,0,0.2)', textShadow: 'none' }}
        >
          {r}
        </span>
      ))}
    </span>
  );
}
