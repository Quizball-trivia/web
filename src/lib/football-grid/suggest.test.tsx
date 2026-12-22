import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { forgetGridSuggestions, useGridSuggestions } from './suggest';
import type { Locale } from '@/lib/i18n/messages';

const people = [{ id: 'a', nameEn: 'Ivo Quill' }, { id: 'b', nameEn: 'Ivana Vask', nameKa: 'ივანა ვასკი' }];
const fetchMock = vi.fn();
const reply = (items: object[]) => Promise.resolve({ ok: true, json: async () => ({ items }) });
const settle = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const typing = (query: string, locale: Locale = 'en') => renderHook(({ q }) => useGridSuggestions(q, locale), { initialProps: { q: query } });

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('fetch', fetchMock); fetchMock.mockReset(); forgetGridSuggestions(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('asks once the typing pauses, with the letters and the language alone', async () => {
  fetchMock.mockImplementation(() => reply(people));
  const { result, rerender } = typing('i');
  await settle(500);
  expect(fetchMock).not.toHaveBeenCalled();
  rerender({ q: 'iv' });
  await settle(60);
  rerender({ q: 'IVO' });
  await settle(200);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/football-grid\/suggest\?q=ivo&locale=en$/);
  expect(result.current.map((row) => row.id)).toEqual(['a', 'b']);
});

it('narrows the names it has while the next ones come, and never asks twice for the same letters', async () => {
  fetchMock.mockImplementationOnce(() => reply(people)).mockImplementation(() => new Promise(() => undefined));
  const { result, rerender } = typing('iv');
  await settle(200);
  rerender({ q: 'iva' });
  expect(result.current.map((row) => row.id)).toEqual(['b']);
  await settle(200);
  rerender({ q: 'iv' });
  await settle(200);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.current).toHaveLength(2);
});

it('drops an answer to letters no longer typed, and shows nothing when the server cannot be reached', async () => {
  let late: (value: unknown) => void = () => undefined;
  fetchMock.mockImplementationOnce(() => new Promise((resolve) => { late = resolve; })).mockImplementation(() => Promise.reject(new Error('offline')));
  const { result, rerender } = typing('quil');
  await settle(200);
  rerender({ q: 'vask' });
  late({ ok: true, json: async () => ({ items: people }) });
  await settle(300);
  expect(result.current).toEqual([]);
});
