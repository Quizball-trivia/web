import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** Shared green CTA button for auction screens (Next round / Continue / Play
 *  again). Flat brand-green, uppercase, with a tap-scale. `size` covers the few
 *  width/height variants the screens use. */
export function AuctionPrimaryButton({
  disabled,
  onClick,
  children,
  size = 'full',
  variant = 'solid',
  className,
}: {
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  size?: 'full' | 'auto' | 'wide';
  variant?: 'solid' | 'outline';
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center rounded-xl font-poppins font-bold shadow-none transition-colors hover:shadow-none',
        variant === 'solid'
          ? 'bg-brand-yellow text-play-ink hover:bg-brand-yellow-deep'
          : 'bg-raised text-white hover:bg-line active:translate-y-[2px]',
        // `tracking-wide` only on the sizes that originally had it (Reveal/Formation).
        size === 'full' && 'h-14 w-full max-w-sm text-lg ',
        size === 'wide' && 'h-14 w-full text-xl',
        size === 'auto' && 'h-14 w-56 text-lg ',
        className,
      )}
    >
      {children}
    </motion.button>
  );
}
