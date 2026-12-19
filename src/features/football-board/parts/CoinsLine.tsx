/** "Top 2 win coins: 1st 500 · 2nd 300": when it needs two lines it breaks after the colon, never inside an amount. */
export function CoinsLine({ text }: { text: string }) {
  const cut = text.indexOf(": ") + 1;
  if (cut === 0) return <>{text}</>;
  return <><span className="inline-block">{text.slice(0, cut)}</span> <span className="inline-block">{text.slice(cut + 1)}</span></>;
}
