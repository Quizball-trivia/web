import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Locale } from "../locale";
import { useDocumentLanguage } from "../useDocumentLanguage";

it("updates direction and language together on in-place language changes", () => {
  const root = document.documentElement;
  const original = { dir: root.dir, lang: root.lang };
  try {
    const { rerender } = renderHook(({ locale }: { locale: Locale }) => useDocumentLanguage(locale), {
      initialProps: { locale: "ar" as Locale },
    });
    expect(root.lang).toBe("ar");
    expect(root.dir).toBe("rtl");
    rerender({ locale: "id" });
    expect(root.lang).toBe("id");
    expect(root.dir).toBe("ltr");
  } finally {
    Object.assign(root, original);
  }
});
