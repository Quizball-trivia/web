'use client';

/** Dev prototype: your grass keeps your goals. Guarded by NODE_ENV; browser-only (WebGL). */

import dynamic from 'next/dynamic';

const FanSheetLab = dynamic(() => import('@/features/stadium/FanSheetLab').then((m) => m.FanSheetLab), { ssr: false });

export default function DevFanSheetPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <FanSheetLab />;
}
