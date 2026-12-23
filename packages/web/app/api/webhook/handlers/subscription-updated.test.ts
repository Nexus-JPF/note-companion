import { handleSubscriptionUpdated } from './subscription-updated';

const mockUpdateUser = jest.fn();
const mockUpdateClerk = jest.fn();
const mockTrackLoops = jest.fn();
const mockRetrieveSubscription = jest.fn();
const mockRetrieveCustomer = jest.fn();

jest.mock('../utils', () => ({
  updateUserSubscriptionData: (...args: unknown[]) => mockUpdateUser(...args),
}));

jest.mock('@/lib/services/clerk', () => ({
  updateClerkMetadata: (...args: unknown[]) => mockUpdateClerk(...args),
}));

jest.mock('@/lib/services/loops', () => ({
  trackLoopsEvent: (...args: unknown[]) => mockTrackLoops(...args),
}));

jest.mock('stripe', () =>
  jest.fn().mockImplementation(() => ({
    subscriptions: {
      retrieve: (...args: unknown[]) => mockRetrieveSubscription(...args),
    },
    customers: {
      retrieve: (...args: unknown[]) => mockRetrieveCustomer(...args),
    },
  }))
);

// Shaped like the live subscriptions: neither price nor product has metadata
const subscription = (overrides: Record<string, unknown> = {}) => ({
  id: 'sub_1',
  customer: 'cus_1',
  status: 'active',
  metadata: { userId: 'user_1', type: 'subscription', plan: 'monthly' },
  items: {
    data: [
      {
        price: {
          metadata: {},
          product: 'prod_1',
          recurring: { interval: 'month' },
        },
      },
    ],
  },
  ...overrides,
});

const yearlyItems = {
  data: [
    {
      price: {
        metadata: {},
        product: 'prod_1',
        recurring: { interval: 'year' },
      },
    },
  ],
};

const updatedEvent = (object: Record<string, unknown> = subscription()) =>
  ({ id: 'evt_1', type: 'customer.subscription.updated', data: { object } }) as any;

describe('handleSubscriptionUpdated', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockRetrieveSubscription.mockResolvedValue(subscription());
    mockRetrieveCustomer.mockResolvedValue({ email: 'a@b.com' });
  });

  it('stores the checkout plan name for a monthly subscription, not "default"', async () => {
    const result = await handleSubscriptionUpdated(updatedEvent());

    expect(result.success).toBe(true);
    const expected = expect.objectContaining({
      userId: 'user_1',
      status: 'active',
      paymentStatus: 'active',
      billingCycle: 'monthly',
      product: 'subscription',
      plan: 'monthly',
    });
    expect(mockUpdateUser).toHaveBeenCalledWith(expected);
    expect(mockUpdateClerk).toHaveBeenCalledWith(expected);
  });

  it('follows the price after a switch to yearly, when the metadata is stale', async () => {
    mockRetrieveSubscription.mockResolvedValue(
      subscription({ items: yearlyItems })
    );
    await handleSubscriptionUpdated(updatedEvent());
    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        billingCycle: 'yearly',
        plan: 'subscription_yearly',
      })
    );
  });

  it('names the plan of a migrated subscription that has no plan metadata', async () => {
    mockRetrieveSubscription.mockResolvedValue(
      subscription({ metadata: { userId: 'user_1' }, items: yearlyItems })
    );
    await handleSubscriptionUpdated(updatedEvent());
    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        product: 'subscription',
        plan: 'subscription_yearly',
      })
    );
  });

  it('stores the current status when a late event carries an older one', async () => {
    mockRetrieveSubscription.mockResolvedValue(
      subscription({ status: 'past_due' })
    );
    await handleSubscriptionUpdated(updatedEvent(subscription({ status: 'active' })));
    expect(mockRetrieveSubscription).toHaveBeenCalledWith('sub_1');
    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'past_due', paymentStatus: 'past_due' })
    );
  });

  it('does not bring back a plan that has been canceled since the event', async () => {
    mockRetrieveSubscription.mockResolvedValue(
      subscription({ status: 'canceled' })
    );
    const result = await handleSubscriptionUpdated(updatedEvent());
    expect(result.success).toBe(true);
    expect(mockUpdateUser).not.toHaveBeenCalled();
    expect(mockUpdateClerk).not.toHaveBeenCalled();
    expect(mockTrackLoops).not.toHaveBeenCalled();
  });

  it('fails without writing when Stripe cannot be read, so Stripe retries', async () => {
    mockRetrieveSubscription.mockRejectedValue(new Error('Stripe is down'));
    const result = await handleSubscriptionUpdated(updatedEvent());
    expect(result.success).toBe(false);
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('still updates the account when the Stripe customer was deleted', async () => {
    mockRetrieveCustomer.mockResolvedValue({ id: 'cus_1', deleted: true });
    const result = await handleSubscriptionUpdated(updatedEvent());
    expect(result.success).toBe(true);
    expect(mockUpdateUser).toHaveBeenCalled();
    expect(mockTrackLoops).not.toHaveBeenCalled();
  });

  it('writes nothing when the subscription has no user id', async () => {
    const result = await handleSubscriptionUpdated(
      updatedEvent(subscription({ metadata: {} }))
    );
    expect(result.success).toBe(false);
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});
