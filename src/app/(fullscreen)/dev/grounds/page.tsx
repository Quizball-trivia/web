'use client';

/** Dev prototype: every home stadium from the inside. Guarded by NODE_ENV; browser-only (WebGL). */

import dynamic from 'next/dynamic';

const GroundsLab = dynamic(() => import('@/features/stadium/ground/lab/GroundsLab').then((m) => m.GroundsLab), { ssr: false });

export default function DevGroundsPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <GroundsLab />;
}
