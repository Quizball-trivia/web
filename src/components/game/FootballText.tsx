// In an RTL paragraph the Unicode bidi algorithm can display "3-0" as
// "0-3". Isolate the complete score, season or formation at render time.
// Never add control characters to stored answers or matching keys.
const figures = /([0-9٠-٩۰-۹]+(?:[ \u00a0]*[-–:／/][ \u00a0]*[0-9٠-٩۰-۹]+)+)/u;

export function footballText(text: string) {
  if (!figures.test(text)) return text;
  return text.split(figures).map((part, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" style={{ unicodeBidi: "isolate-override" }}>
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}
