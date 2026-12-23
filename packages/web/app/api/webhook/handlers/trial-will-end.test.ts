const mockLimit = jest.fn();

jest.mock('@/drizzle/schema', () => ({
  UserUsageTable: { userId: 'userId', activatedAt: 'activatedAt' },
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: mockLimit }) }) }),
  },
}));

const mockEmitLifecycleEvent = jest.fn().mockResolvedValue(undefined);
jest.mock('@/lib/lifecycle-events', () => ({
  emitLifecycleEvent: (...args: unknown[]) => mockEmitLifecycleEvent(...args),
}));

import { handleTrialWillEnd } from './trial-will-end';

const trialEvent = (metadata: Record<string, string>) =>
  ({
    id: 'evt_1',
    type: 'customer.subscription.trial_will_end',
    data: { object: { id: 'sub_1', metadata, trial_end: 1_800_000_000 } },
  }) as any;

describe('handleTrialWillEnd', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('tells Loops the account is not activated yet', async () => {
    mockLimit.mockResolvedValueOnce([{ activatedAt: null }]);
    const result = await handleTrialWillEnd(trialEvent({ userId: 'user_1' }));
    expect(result.success).toBe(true);
    expect(mockEmitLifecycleEvent).toHaveBeenCalledWith('user_1', 'trial_ending', {
      activated: false,
      trialEndsAt: 1_800_000_000,
    });
  });

  it('marks an activated account', async () => {
    mockLimit.mockResolvedValueOnce([{ activatedAt: new Date() }]);
    await handleTrialWillEnd(trialEvent({ userId: 'user_1' }));
    expect(mockEmitLifecycleEvent.mock.calls[0][2].activated).toBe(true);
  });

  it('sends nothing without a user id', async () => {
    const result = await handleTrialWillEnd(trialEvent({}));
    expect(result.success).toBe(false);
    expect(mockEmitLifecycleEvent).not.toHaveBeenCalled();
  });
});
