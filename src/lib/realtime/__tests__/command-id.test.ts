import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRealtimeCommandId } from '../command-id';

describe('createRealtimeCommandId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a valid v4 UUID when randomUUID is unavailable on plain HTTP', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(17);
        return bytes;
      },
    });

    expect(createRealtimeCommandId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
