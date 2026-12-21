'use client';

/** Dev: the dailies that only open signed in, on their demo questions. */

import { DemoDailyChallenge } from '@/features/demos/DemoDailyChallenge';
import type { DailyChallengeType } from '@/lib/domain/dailyChallenge';

export const DailyDemo = ({ type }: { type: DailyChallengeType }) => <DemoDailyChallenge type={type} backHref="/dev/five" />;
