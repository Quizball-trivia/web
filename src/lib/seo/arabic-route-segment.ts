// Public slugs only contain letters, digits and hyphens. Escape Arabic
// characters in internal Next paths so Vercel cannot re-encode percent escapes.
// Decode only our own alphabet, never path separators or arbitrary URL escapes.
export function internalArabicSlug(slug: string) {
  return slug.replace(/[ء-غف-ي]/g, letter => "_" + letter.charCodeAt(0).toString(16));
}

export function publicArabicSlug(segment: string) {
  return segment.replace(/_([0-9a-f]{3})/g, (part, hex: string) => {
    const letter = String.fromCharCode(parseInt(hex, 16));
    return /[ء-غف-ي]/.test(letter) ? letter : part;
  });
}
