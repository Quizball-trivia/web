import { beforeAll, afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';

let avatars: typeof import('@/lib/avatars');
let parts: typeof import('@/lib/avatars/parts');
let Local: typeof import('../localStorePreview');
let AvatarLayers: typeof import('@/components/AvatarLayers')['AvatarLayers'];
beforeAll(async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.resetModules();
  avatars = await import('@/lib/avatars');
  parts = await import('@/lib/avatars/parts');
  Local = await import('../localStorePreview');
  AvatarLayers = (await import('@/components/AvatarLayers')).AvatarLayers;
});
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

describe('expanded local wardrobe', () => {
  it('keeps every additional slot and the selected hair colour through reload', () => {
    let state = Local.freshLocalStore();
    const ids = ['hair_ronaldinho', 'headwear_cech', 'earwear_hoop'];
    for (const id of ids) {
      const part = parts.getAvatarPart(id)!;
      state = Local.purchaseLocalPart(state, part.productSlug!);
      state = { ...state, customization: { ...state.customization, [part.slot]: id, hairColor: 'pink_streaks' } };
    }
    expect(Local.readLocalStore(Local.serializeLocalStore(state))).toEqual(state);
    expect(avatars.resolveAvatarCustomization({ skin: state.customization.skin, base: avatars.encodeAvatarCustomization(state.customization), ...state.customization })).toMatchObject(state.customization);
  });
  it('rejects a valid part placed in the wrong extra slot', () => {
    const decoded = avatars.decodeAvatarCustomization('qb-avatar:skin_male_white?headwear=earwear_hoop&hairColor=invalid');
    expect(decoded?.headwear).toBeUndefined();
    expect(decoded?.hairColor).toBeUndefined();
  });
  it('supports clearing all optional slots without restoring defaults', () => {
    const empty = avatars.resolveAvatarCustomization({ skin: 'skin_male_dark' });
    const { container } = render(<AvatarLayers customization={empty} />);
    expect(container.querySelectorAll('[data-avatar-slot]')).toHaveLength(0);
  });
});
