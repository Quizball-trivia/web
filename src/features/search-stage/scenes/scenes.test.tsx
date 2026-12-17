import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { StageApi } from '../stageApi';
import { searchSceneFor } from './index';
import { passScene } from './pass';

let runHalf: (api: StageApi) => Promise<void>;
vi.mock('../stageApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../stageApi')>()),
  useSceneLoop: (_api: StageApi, _running: boolean, body: typeof runHalf) => { runHalf = body; },
}));

describe('search scenes', () => {
  it.each(['unknown', 'toString', 'constructor', '__proto__'])('uses the default for %s', (id) => {
    expect(searchSceneFor(id)).toBe(passScene);
  });

  it.each(['draft', 'tenable'])('can restart %s after a cancelled last pause', async (id) => {
    const { Prop } = searchSceneFor(id);
    let cancel = false;
    const api = {
      wait: async (ms: number) => {
        if (cancel && ms === 500) throw new Error('cancelled');
      },
      kick: vi.fn(async () => {}),
      act: async () => {},
      celebrate: async () => {},
      emote: vi.fn(), cheer: vi.fn(), sulk: vi.fn(), ball: vi.fn(),
    } as unknown as StageApi;
    const view = render(<Prop api={api} running reduced={false} found={false} countdown={null} />);
    await act(async () => {
      await runHalf(api);
      cancel = true;
      await expect(runHalf(api)).rejects.toThrow('cancelled');
      cancel = false;
      vi.mocked(api.kick).mockClear();
      await runHalf(api);
      expect(api.kick).toHaveBeenCalled();
    });
    view.unmount();
  });
});
