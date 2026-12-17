/** Accept Arabic-Indic and Eastern Arabic-Indic keyboards without changing separators or signs. */
export function latinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
}
