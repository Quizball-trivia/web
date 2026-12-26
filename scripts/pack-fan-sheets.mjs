/**
 * Packs the crowd's sheets saved from /dev/fan-sheet: node scripts/pack-fan-sheets.mjs <folder> <version>
 * (fans.webp and fans-posed.webp in, public/assets/stadium/*-<version>.webp out; then change SHEETS in fanAtlas.ts).
 * Alpha is cut to the levels the shaders ask for (nothing, skin, shirt), which halves the files.
 */
import path from 'node:path';
import sharp from 'sharp';

const [folder, version] = process.argv.slice(2);
if (!folder || !version) throw new Error('Usage: node scripts/pack-fan-sheets.mjs <folder> <version>');
for (const name of ['fans', 'fans-posed']) {
  const { data, info } = await sharp(path.join(folder, `${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    data[i + 3] = a < 110 ? 0 : name === 'fans-posed' && a < 236 ? 204 : 255;
    if (!data[i + 3]) data.fill(0, i, i + 3);
  }
  const out = path.join('public/assets/stadium', `${name}-${version}.webp`);
  const { size } = await sharp(data, { raw: info }).webp({ quality: 65, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(out);
  console.log(out, `${Math.round(size / 1024)} KB`);
}
