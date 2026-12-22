const returning = jest.fn();
const where = jest.fn(() => ({ returning }));
const set = jest.fn(() => ({ where }));
const update = jest.fn(() => ({ set }));

jest.mock('../drizzle/schema', () => ({
  db: { update: () => update() },
  UserUsageTable: {
    userId: 'userId',
    activatedAt: 'activatedAt',
    quotaUsedUpNotifiedAt: 'quotaUsedUpNotifiedAt',
    tier: 'tier',
  },
}));

const captureServerEvent = jest.fn().mockResolvedValue(undefined);
jest.mock('./server-analytics', () => ({
  captureServerEvent: (...args: unknown[]) => captureServerEvent(...args),
}));

const getPrimaryEmail = jest.fn();
jest.mock('./marketing-consent-server', () => ({
  getPrimaryEmail: (...args: unknown[]) => getPrimaryEmail(...args),
}));

const sendLoopsLifecycleEvent = jest.fn().mockResolvedValue(true);
jest.mock('./services/loops', () => ({
  sendLoopsLifecycleEvent: (...args: unknown[]) => sendLoopsLifecycleEvent(...args),
}));

import type { NextRequest } from 'next/server';
import {
  REQUEST_SOURCE_HEADER,
  isActivationRequest,
  isOlderVersion,
  recordActivationIfFirst,
  recordQuotaUsedUp,
} from './lifecycle-events';
import { PLUGIN_VERSION_HEADER } from './capture-api-exception';

function makeRequest(path: string, headers: Record<string, string> = {}) {
  return {
    headers: new Headers(headers),
    nextUrl: new URL(`https://app.notecompanion.ai${path}`),
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  getPrimaryEmail.mockResolvedValue('person@example.com');
});

describe('isOlderVersion', () => {
  it('compares dotted versions number by number', () => {
    expect(isOlderVersion('3.6.55', '3.6.56')).toBe(true);
    expect(isOlderVersion('3.6.56', '3.6.56')).toBe(false);
    expect(isOlderVersion('3.10.0', '3.6.56')).toBe(false);
    expect(isOlderVersion('4', '3.6.56')).toBe(false);
  });

  it('treats a missing or odd version as older', () => {
    expect(isOlderVersion(null, '3.6.56')).toBe(true);
    expect(isOlderVersion('dev-build', '3.6.56')).toBe(true);
  });
});

describe('isActivationRequest', () => {
  it('accepts any request the plugin marks as coming from the inbox', () => {
    expect(
      isActivationRequest(
        makeRequest('/api/format', {
          [REQUEST_SOURCE_HEADER]: 'inbox',
          [PLUGIN_VERSION_HEADER]: '3.6.56',
        })
      )
    ).toBe(true);
  });

  it('ignores unmarked requests from plugins that can mark them', () => {
    expect(
      isActivationRequest(makeRequest('/api/folders/v2', { [PLUGIN_VERSION_HEADER]: '3.6.56' }))
    ).toBe(false);
    expect(
      isActivationRequest(makeRequest('/api/chat', { [PLUGIN_VERSION_HEADER]: '3.7.0' }))
    ).toBe(false);
  });

  it('falls back to folder suggestions for plugins too old to mark requests', () => {
    expect(
      isActivationRequest(makeRequest('/api/folders/v2', { [PLUGIN_VERSION_HEADER]: '3.6.55' }))
    ).toBe(true);
    expect(isActivationRequest(makeRequest('/api/folders/v2'))).toBe(true);
    expect(
      isActivationRequest(makeRequest('/api/chat', { [PLUGIN_VERSION_HEADER]: '3.6.55' }))
    ).toBe(false);
  });
});

describe('recordActivationIfFirst', () => {
  it('sends account_activated to PostHog and Loops the first time', async () => {
    returning.mockResolvedValueOnce([{ tier: 'free' }]);
    await recordActivationIfFirst('user_1');

    expect(captureServerEvent).toHaveBeenCalledWith(
      'account_activated',
      { tier: 'free' },
      'user_1'
    );
    expect(sendLoopsLifecycleEvent).toHaveBeenCalledWith({
      email: 'person@example.com',
      userId: 'user_1',
      eventName: 'account_activated',
      eventProperties: { tier: 'free' },
      contactProperties: { activated: true },
    });
  });

  it('sends nothing when the account was already activated', async () => {
    returning.mockResolvedValueOnce([]);
    await recordActivationIfFirst('user_1');
    expect(captureServerEvent).not.toHaveBeenCalled();
    expect(sendLoopsLifecycleEvent).not.toHaveBeenCalled();
  });

  it('still records PostHog when the user has no email', async () => {
    returning.mockResolvedValueOnce([{ tier: 'free' }]);
    getPrimaryEmail.mockResolvedValueOnce(null);
    await recordActivationIfFirst('user_1');
    expect(captureServerEvent).toHaveBeenCalled();
    expect(sendLoopsLifecycleEvent).not.toHaveBeenCalled();
  });

  it('never throws when the database fails', async () => {
    returning.mockRejectedValueOnce(new Error('db down'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(recordActivationIfFirst('user_1')).resolves.toBeUndefined();
    error.mockRestore();
  });
});

describe('recordQuotaUsedUp', () => {
  it('sends quota_used_up with whether the account is activated', async () => {
    returning.mockResolvedValueOnce([{ activatedAt: new Date() }]);
    await recordQuotaUsedUp('user_2');
    expect(sendLoopsLifecycleEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: 'quota_used_up',
        eventProperties: { activated: true },
      })
    );
  });

  it('sends nothing when already sent this month or the account is paid', async () => {
    returning.mockResolvedValueOnce([]);
    await recordQuotaUsedUp('user_2');
    expect(captureServerEvent).not.toHaveBeenCalled();
  });
});
