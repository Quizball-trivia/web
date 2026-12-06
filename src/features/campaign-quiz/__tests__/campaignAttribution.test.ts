import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  appendCampaignAttribution,
  bindCampaignAttributionToUser,
  clearCampaignAttribution,
  getCampaignAttributionAnalyticsProperties,
  getCampaignAttributionHeader,
  hydrateCampaignAttributionFromUrl,
  rememberCampaignAttribution,
  rememberCampaignAttributionFromSignupUrl,
} from '../campaignAttribution';

describe('campaign attribution handoff', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    vi.spyOn(window.crypto, 'randomUUID').mockReturnValue('11111111-1111-4111-8111-111111111111');
  });

  it('persists score, CTA placement, and a conversion ID', () => {
    rememberCampaignAttribution({
      quizSlug: 'manchester-city',
      placement: 'score',
      score: 12,
      totalQuestions: 15,
    });

    const encoded = getCampaignAttributionHeader();
    expect(encoded).toBeTruthy();
    const decoded = JSON.parse(
      window.atob(encoded!.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded!.length / 4) * 4, '=')),
    );
    expect(decoded).toMatchObject({
      source: 'campaign_quiz',
      quiz_slug: 'manchester-city',
      cta_placement: 'score',
      campaign_conversion_id: '11111111-1111-4111-8111-111111111111',
      quiz_score: 12,
      quiz_total_questions: 15,
    });
  });

  it('round-trips attribution through an OAuth/email callback URL', () => {
    rememberCampaignAttribution({ quizSlug: 'liverpool', placement: 'footer' });
    const callback = appendCampaignAttribution('https://quizball.io/auth/callback');

    clearCampaignAttribution();
    expect(getCampaignAttributionHeader()).toBeNull();
    hydrateCampaignAttributionFromUrl(new URL(callback));

    expect(getCampaignAttributionAnalyticsProperties()).toMatchObject({
      source: 'campaign_quiz',
      quiz_slug: 'liverpool',
      cta_placement: 'footer',
    });
  });

  it('recovers attribution from the existing campaign signup deep link', () => {
    rememberCampaignAttributionFromSignupUrl(
      new URL('https://quizball.io/en?signup=1&source=arsenal-quiz-header'),
    );

    expect(getCampaignAttributionAnalyticsProperties()).toMatchObject({
      quiz_slug: 'arsenal',
      cta_placement: 'header',
    });
  });

  it('keeps attribution account-bound for onboarding and the first match', () => {
    rememberCampaignAttribution({ quizSlug: 'liverpool', placement: 'score' });

    bindCampaignAttributionToUser('user-1');

    expect(getCampaignAttributionHeader()).toBeNull();
    expect(getCampaignAttributionAnalyticsProperties()).toMatchObject({
      source: 'campaign_quiz',
      quiz_slug: 'liverpool',
      campaign_conversion_id: '11111111-1111-4111-8111-111111111111',
    });
  });

  it('does not let a different account inherit authenticated attribution', () => {
    rememberCampaignAttribution({ quizSlug: 'liverpool', placement: 'score' });
    bindCampaignAttributionToUser('user-1');

    bindCampaignAttributionToUser('user-2');

    expect(getCampaignAttributionAnalyticsProperties()).toEqual({});
  });
});
