/** Fills {placeholders}; an unknown one stays as written. */
export function fill(template: string, params: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = params[key];
    return value === undefined || value === null || value === "" ? whole : String(value);
  });
}
