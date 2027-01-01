'use client';

import { AudioLines, Music2, Volume1, Volume2, VolumeX } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { setAudioChannel } from '@/lib/sounds/gameSounds';
import { useEffectsOn, useMusicOn } from '@/lib/sounds/useGameSounds';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/components/ui/utils';

interface AudioPreferenceRowProps {
  checked: boolean;
  description?: string;
  icon: typeof Music2;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

function AudioPreferenceRow({ checked, description, icon: Icon, label, onCheckedChange }: AudioPreferenceRowProps) {
  const { t } = useLocale();
  const status = checked ? t('auctionGame.audioOn') : t('auctionGame.audioOff');

  return (
    <div
      className={cn(
        'flex min-h-16 items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
        checked ? 'border-line bg-line/50' : 'border-line bg-black/15',
      )}
    >
      <div
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full transition-colors',
          checked ? 'bg-brand-yellow text-surface-page' : 'bg-black/25 text-white/50',
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1 font-poppins">
        <div className="text-sm font-black leading-4 text-white">{label}</div>
        {description && <div className="mt-0.5 line-clamp-2 text-xs font-semibold leading-4 text-white/70">{description}</div>}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <Switch
          checked={checked}
          onCheckedChange={onCheckedChange}
          aria-label={`${label}: ${status}`}
          className="h-7 w-12 border-2 border-line bg-black/30 data-[state=checked]:bg-brand-yellow"
        />
        <span
          className={cn(
            'font-poppins text-xs font-black ',
            checked ? 'text-brand-yellow' : 'text-white/50',
          )}
        >
          {status}
        </span>
      </div>
    </div>
  );
}

/**
 * The sound button of a match: music and effects, each on or off. The same two switches in every game and in Settings;
 * while the game is muted both read off, and switching one on brings back that one alone.
 */
export function SoundButton({ className, plain = false }: { className?: string; /** Without the descriptions, which speak of the auction. */ plain?: boolean }) {
  const { t } = useLocale();
  const soundEnabled = useEffectsOn();
  const musicEnabled = useMusicOn();
  const enabledCount = Number(soundEnabled) + Number(musicEnabled);
  const TriggerIcon = enabledCount === 0 ? VolumeX : enabledCount === 1 ? Volume1 : Volume2;

  return (
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" aria-label={t('auctionGame.audioControls')} data-sound-button className={className}>
            <TriggerIcon className="size-5" aria-hidden="true" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-[125] w-[min(18rem,calc(100vw-1.5rem))] rounded-xl border-line bg-raised p-3 text-white"
        >
          <div className="mb-3 px-1 font-poppins">
            <div className="text-xs font-black text-brand-yellow">
              {t('auctionGame.audioControls')}
            </div>
            {!plain && (
              <div className="mt-1 text-xs font-semibold leading-4 text-white/70">
                {t('auctionGame.audioControlsDescription')}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <AudioPreferenceRow
              checked={musicEnabled}
              description={plain ? undefined : t('auctionGame.backgroundMusicDescription')}
              icon={Music2}
              label={t('auctionGame.backgroundMusic')}
              onCheckedChange={(checked) => setAudioChannel('music', checked)}
            />
            <AudioPreferenceRow
              checked={soundEnabled}
              description={plain ? undefined : t('auctionGame.soundEffectsDescription')}
              icon={AudioLines}
              label={t('auctionGame.soundEffects')}
              onCheckedChange={(checked) => setAudioChannel('effects', checked)}
            />
          </div>
        </PopoverContent>
      </Popover>
  );
}

/**
 * Compact in-match audio controls. Mobile uses a split HUD (leave on the left,
 * audio on the right) so the controls never crowd the auction ribbon. Desktop
 * (and a phone held sideways while its right side has the bidding controls) keeps the familiar side-by-side controls on the left.
 * Hidden on a versus screen, where the corners hold the players' flags and clubs.
 */
export function AuctionAudioControl() {
  return (
    <div
      data-testid="auction-audio-control"
      className="fixed [body:has([data-auction-versus],[data-showdown-v2])_&]:hidden right-[calc(env(safe-area-inset-right)+0.75rem)] top-[calc(env(safe-area-inset-top)+0.25rem)] z-[60] sm:left-[calc(env(safe-area-inset-left)+3.75rem)] sm:right-auto sm:top-[calc(env(safe-area-inset-top)+0.75rem)] max-sm:[body:has([data-side-controls])_&]:left-[calc(env(safe-area-inset-left)+3.75rem)] max-sm:[body:has([data-side-controls])_&]:right-auto"
    >
      <SoundButton className="group flex size-10 items-center justify-center rounded-full bg-black/45 text-white/70 backdrop-blur-md transition hover:border-brand-yellow/60 hover:bg-black/65 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow data-[state=open]:border-brand-yellow data-[state=open]:bg-brand-yellow data-[state=open]:text-surface-page" />
    </div>
  );
}
