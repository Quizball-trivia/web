import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import { GoalFiguresLab, type LabGoal } from './GoalFiguresLab';

/** Dev only: Guess the Goal with the Auction match's players, beside the strikes one by one. The goals are a local pack, never committed. */
export const dynamic = 'force-dynamic';
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  const pack = join(process.cwd(), '.dev-data/goal-figures.json');
  return <GoalFiguresLab goals={existsSync(pack) ? (JSON.parse(readFileSync(pack, 'utf8')) as LabGoal[]) : []} />;
}
