import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queries/queryKeys';
import { getMilestones } from '../mock-data';
import { useWlKickoffTimes } from '../wlTime';

const current = (qualifier: string | null, final: string | null, entryCloses: string | null = null, status = 'entry_open') => ({
  tournament: { id: 't1', status, entry_closes_at: entryCloses, qualifier_starts_at: qualifier, final_starts_at: final },
});

function Probe() {
  const { qualifierMs, finalMs, fromRow } = useWlKickoffTimes();
  return <output data-from-row={String(fromRow)}>{new Date(qualifierMs).toISOString()} {new Date(finalMs).toISOString()}</output>;
}

describe('useWlKickoffTimes', () => {
  it('reads the tournament already in the query cache and follows it when the row moves', () => {
    const client = new QueryClient();
    client.setQueryData(queryKeys.weekendLeague.current(), current('2026-10-10T10:00:00Z', '2026-10-11T10:00:00Z'));
    render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>);
    expect(screen.getByRole('status').textContent).toBe('2026-10-10T10:00:00.000Z 2026-10-11T10:00:00.000Z');

    act(() => {
      client.setQueryData(queryKeys.weekendLeague.current(), current('2026-10-10T18:00:00Z', '2026-10-11T18:00:00Z'));
    });
    expect(screen.getByRole('status').textContent).toBe('2026-10-10T18:00:00.000Z 2026-10-11T18:00:00.000Z');
  });

  it('falls back to the weekly calendar with no cached row, a row without timestamps, or no query client', () => {
    const calendar = getMilestones(Date.now());
    const expected = `${new Date(calendar.qualifier.targetMs).toISOString()} ${new Date(calendar.playoffs.targetMs).toISOString()}`;
    const expectCalendar = () => {
      expect(screen.getByRole('status').textContent).toBe(expected);
      expect(screen.getByRole('status').dataset.fromRow).toBe('false');
    };

    const empty = render(<QueryClientProvider client={new QueryClient()}><Probe /></QueryClientProvider>);
    expectCalendar();
    empty.unmount();

    const client = new QueryClient();
    client.setQueryData(queryKeys.weekendLeague.current(), current(null, 'not a date'));
    const blank = render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>);
    expectCalendar();
    blank.unmount();

    render(<Probe />);
    expectCalendar();
  });

  it.each(['cancelled'])('ignores a %s row, like the live screen does', (status) => {
    const calendar = getMilestones(Date.now());
    const client = new QueryClient();
    client.setQueryData(queryKeys.weekendLeague.current(), current('2026-09-26T10:00:00Z', '2026-09-27T10:00:00Z', null, status));
    render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>);

    expect(screen.getByRole('status').textContent).toContain(new Date(calendar.qualifier.targetMs).toISOString());
    expect(screen.getByRole('status').dataset.fromRow).toBe('false');
  });
});
