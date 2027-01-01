// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import sharp, { type Sharp } from "sharp";
import { expect, it } from "vitest";
import { LOCALES } from "@/lib/i18n/locale-config";
import { LanguageFlag } from "../LanguageFlag";

const pixels = (image: Sharp) => image.resize(12, 9, { fit: "fill" }).removeAlpha().raw().toBuffer();

it.each(LOCALES.map((locale) => [locale.name, locale.countryCode]))("shows the right flag for %s", async (_name, code) => {
  const html = renderToStaticMarkup(<LanguageFlag code={code} />);
  const sheet = `public${html.match(/url\((?:&quot;|")(.+?)(?:&quot;|")\)/)![1]}`;
  const size = Number(html.match(/background-size:([\d.]+)%/)![1]) / 100;
  const position = Number(html.match(/background-position:([\d.]+)%/)![1]) / 100;
  const { width, height } = await sharp(sheet).metadata();
  const shown = Math.round(width / size);
  const drawn = await pixels(sharp(await sharp(sheet).extract({ left: Math.round((width - shown) * position), top: 0, width: shown, height }).png().toBuffer()));
  const real = await pixels(sharp(await sharp(`public/assets/football-grid/flags/${code}.svg`).resize(shown, height, { fit: "fill" }).png().toBuffer()));
  const difference = drawn.reduce((sum, value, index) => sum + Math.abs(value - real[index]), 0) / drawn.length;
  expect(difference).toBeLessThan(12);
});
