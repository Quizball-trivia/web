import { Copy, Share2 } from 'lucide-react';

type Props = {
  labels: { whatsapp: string; share: string; copy: string; copied: string };
  copied: boolean;
  onWhatsApp: () => void;
  onShare?: () => void;
  onCopy: () => void;
};

// Keep whole words together. If both labels cannot fit, flex-wrap gives
// each action a separate row instead of splitting a word inside the button.
const secondary =
  'flex min-h-11 max-w-full flex-[1_1_max-content] items-center justify-center gap-1.5 rounded-full bg-white/10 px-2 py-1 text-sm font-bold uppercase leading-tight text-white hover:bg-white/15';

export function ResultShareButtons({ labels, copied, onWhatsApp, onShare, onCopy }: Props) {
  return (
    <div className="mt-4 flex flex-wrap gap-2 font-poppins">
      <button
        type="button"
        onClick={onWhatsApp}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand-green text-base font-black uppercase tracking-wide text-white hover:bg-brand-green-deep"
      >
        <Share2 className="size-5" /> {labels.whatsapp}
      </button>
      {onShare && (
        <button type="button" onClick={onShare} className={secondary}>
          <Share2 className="size-4 shrink-0" /> <span>{labels.share}</span>
        </button>
      )}
      <button type="button" onClick={onCopy} className={secondary}>
        <Copy className="size-4 shrink-0" /> <span>{copied ? labels.copied : labels.copy}</span>
      </button>
    </div>
  );
}
