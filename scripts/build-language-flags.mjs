// Packs the language-menu flags into one small picture: node scripts/build-language-flags.mjs
// /assets pictures are cached for a year, so a changed picture needs a new file name (v2, v3…)
// here and in src/components/i18n/LanguageFlag.tsx. The order must match FLAGS there.
import sharp from "sharp";

const FLAGS = ["gb", "ge", "es", "tr", "ru", "br", "de", "fr", "gr", "it", "id", "sa"];
const WIDTH = 84;
const HEIGHT = 63;
// Repeats each flag's edge pixels, so a scaled flag never shows a line of its neighbour.
const GUTTER = 4;
const OUT = "public/assets/flags/languages-v1.webp";

const cells = await Promise.all(FLAGS.map((code) =>
  sharp(`public/assets/football-grid/flags/${code}.svg`, { density: 300 })
    .resize(WIDTH, HEIGHT, { fit: "fill" })
    .extend({ left: GUTTER, right: GUTTER, extendWith: "copy" })
    .png()
    .toBuffer()));

const cellWidth = WIDTH + GUTTER * 2;
const { size } = await sharp({ create: { width: cellWidth * FLAGS.length, height: HEIGHT, channels: 3, background: "#000" } })
  .composite(cells.map((input, index) => ({ input, left: index * cellWidth, top: 0 })))
  .webp({ quality: 88, effort: 6, smartSubsample: true })
  .toFile(OUT);
console.log(`${OUT} ${size} bytes`);
