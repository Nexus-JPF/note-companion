/** @jest-environment jsdom */
// Runs against the real posthog-js so a change in how it stores or merges ids
// shows up here.
import posthog from 'posthog-js';
import { syncAnalyticsIdentity } from './analytics-identity';

type Captured = { event: string; properties: Record<string, unknown> };
const sent: Captured[] = [];
const identifies = () => sent.filter((e) => e.event === '$identify');

describe('syncAnalyticsIdentity', () => {
  beforeAll(() => {
    posthog.init('phc_test', {
      api_host: 'http://localhost',
      person_profiles: 'identified_only',
      autocapture: false,
      capture_pageview: false,
      advanced_disable_flags: true,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      before_send: (event) => {
        if (event) sent.push(event as unknown as Captured);
        return null; // never leaves the test
      },
    });
  });

  beforeEach(() => {
    posthog.reset();
    sent.length = 0;
  });

  it('links the anonymous visitor to the account on sign-in', () => {
    const visitor = posthog.get_distinct_id();
    syncAnalyticsIdentity(posthog, 'user_1');
    expect(posthog.get_distinct_id()).toBe('user_1');
    expect(identifies()).toHaveLength(1);
    expect(identifies()[0].properties.$anon_distinct_id).toBe(visitor);
  });

  it('does nothing on later page loads', () => {
    syncAnalyticsIdentity(posthog, 'user_1');
    syncAnalyticsIdentity(posthog, 'user_1');
    expect(identifies()).toHaveLength(1);
  });

  it('starts a new visitor on sign-out', () => {
    syncAnalyticsIdentity(posthog, 'user_1');
    syncAnalyticsIdentity(posthog, null);
    expect(posthog.get_distinct_id()).not.toMatch(/^user_/);
  });

  it('keeps the same visitor while signed out', () => {
    const visitor = posthog.get_distinct_id();
    syncAnalyticsIdentity(posthog, null);
    expect(posthog.get_distinct_id()).toBe(visitor);
  });

  it('does not merge two accounts used in one browser', () => {
    syncAnalyticsIdentity(posthog, 'user_1');
    syncAnalyticsIdentity(posthog, 'user_2');
    expect(posthog.get_distinct_id()).toBe('user_2');
    expect(identifies()[1].properties.$anon_distinct_id).not.toBe('user_1');
  });

  it('does nothing when PostHog is not configured', () => {
    const client = {
      __loaded: false,
      get_distinct_id: jest.fn(),
      identify: jest.fn(),
      reset: jest.fn(),
    };
    syncAnalyticsIdentity(client, 'user_1');
    expect(client.identify).not.toHaveBeenCalled();
  });
});
