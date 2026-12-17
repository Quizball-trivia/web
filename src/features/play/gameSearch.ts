import type { DemoModeCard } from "@/features/demos/demoModes";

// Accent- and case-insensitive so "Gol" finds "Golü" and "sut" finds "Şut" (Turkish ı folds to i).
function searchKey(value: string): string {
  return value.trim().toLowerCase().replace(/ς/g, "σ").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function matchesQuery(mode: DemoModeCard, query: string): boolean {
  const q = searchKey(query);
  if (!q) return true;
  return [mode.title, mode.description].flatMap((text) => [text.en, text.ka, text.es ?? "", text.tr ?? "", text.ru ?? "", text.pt ?? "", text.de ?? "", text.fr ?? "", text.el ?? "", text.it ?? "", text.id ?? ""]).concat(mode.slug)
    .some((text) => searchKey(text).includes(q));
}
