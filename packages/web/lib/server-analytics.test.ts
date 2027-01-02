const capture = jest.fn();
const shutdown = jest.fn().mockResolvedValue(undefined);
let mockClient: unknown = { capture, shutdown };

jest.mock('@/lib/posthog', () => ({
  __esModule: true,
  default: () => mockClient,
}));

import { captureServerEvent } from './server-analytics';

describe('captureServerEvent', () => {
  beforeEach(() => {
    capture.mockClear();
    shutdown.mockClear();
    mockClient = { capture, shutdown };
  });

  it('captures a known user event and flushes', async () => {
    await captureServerEvent('plugin_account_created', { a: 1 }, 'user_1');
    expect(capture).toHaveBeenCalledWith({
      distinctId: 'user_1',
      event: 'plugin_account_created',
      properties: { a: 1 },
    });
    expect(shutdown).toHaveBeenCalled();
  });

  it('passes a fixed id and time through for events sent more than once', async () => {
    const dedupe = { uuid: 'id-1', timestamp: new Date(0) };
    await captureServerEvent('web_account_created', {}, 'user_1', dedupe);
    expect(capture).toHaveBeenCalledWith(expect.objectContaining(dedupe));
  });

  it('records anonymous events without a person profile', async () => {
    await captureServerEvent('plugin_signin_failed', { reason: 'wrong_password' });
    const arg = capture.mock.calls[0][0];
    expect(arg.distinctId).toMatch(/^anon-/);
    expect(arg.properties).toEqual({
      reason: 'wrong_password',
      $process_person_profile: false,
    });
  });

  it('does nothing when PostHog is not configured', async () => {
    mockClient = null;
    await expect(captureServerEvent('x')).resolves.toBeUndefined();
    expect(capture).not.toHaveBeenCalled();
  });

  it('never throws when PostHog fails', async () => {
    capture.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(captureServerEvent('x', {}, 'u')).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
