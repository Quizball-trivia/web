'use client';

/** Makes the crowd's sheets (see fanAtlas): draw, look, save both files, then run scripts/pack-fan-sheets.mjs. */

import { useEffect, useState } from 'react';
import { drawFanAtlas, drawPosedFanAtlas } from './fanAtlas.draw';

export function FanSheetLab() {
  const [files, setFiles] = useState<{ name: string; url: string; kb: number }[]>([]);
  useEffect(() => {
    void (async () => {
      const made = [];
      for (const [name, draw] of [['fans', drawFanAtlas], ['fans-posed', drawPosedFanAtlas]] as const) {
        const url = (await draw()).toDataURL('image/webp', 1);
        made.push({ name, url, kb: Math.round((url.length * 0.75) / 1024) });
      }
      setFiles(made);
    })();
  }, []);
  return (
    <main className="min-h-dvh space-y-6 bg-surface-page p-4 text-white">
      {files.map((f) => (
        <figure key={f.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a href={f.url} download={`${f.name}.webp`} data-sheet={f.name}><img src={f.url} alt="" className="max-w-full bg-black/40" /></a>
          <figcaption className="mt-1 text-[14px]">{f.name}, {f.kb} KB</figcaption>
        </figure>
      ))}
    </main>
  );
}
