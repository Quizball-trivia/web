'use client';

import { FaDiscord, FaFacebookF, FaInstagram, FaLinkedinIn, FaTiktok } from 'react-icons/fa';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { SOCIAL_LINKS } from '@/lib/social-links';

/** Discord first, feedback second: both full buttons. The other profiles are small icons below them. */
const communityButton =
  'flex h-10 w-full items-center justify-center gap-2 rounded-xl px-3 font-poppins text-sm font-bold text-white transition-colors';
export const feedbackButtonClass = cn(communityButton, 'bg-raised hover:bg-line');

const PROFILES = [
  { name: 'Instagram', href: SOCIAL_LINKS.instagram, Icon: FaInstagram },
  { name: 'TikTok', href: SOCIAL_LINKS.tiktok, Icon: FaTiktok },
  { name: 'Facebook', href: SOCIAL_LINKS.facebook, Icon: FaFacebookF },
  { name: 'LinkedIn', href: SOCIAL_LINKS.linkedin, Icon: FaLinkedinIn },
] as const;

export function DiscordButton() {
  const { t } = useLocale();
  return (
    <a
      href={SOCIAL_LINKS.discord}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(communityButton, 'hover:brightness-110')}
      style={{ background: '#5865F2' }}
    >
      <FaDiscord className="size-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{t('feedback.joinDiscord')}</span>
    </a>
  );
}

/** Small, quiet icons of the other profiles. */
export function SocialLinks({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-1', className)}>
      {PROFILES.map(({ name, href, Icon }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={name}
          title={name}
          className="flex size-10 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-raised hover:text-white"
        >
          <Icon className="size-4" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
