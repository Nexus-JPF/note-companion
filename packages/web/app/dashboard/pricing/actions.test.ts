const mockAuth = jest.fn();
const mockSearchSubscriptions = jest.fn();
const mockListSubscriptions = jest.fn();
const mockCreateSession = jest.fn();
const mockRedirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

jest.mock('@clerk/nextjs/server', () => ({
  auth: () => mockAuth(),
  clerkClient: async () => ({
    users: { getUser: async () => ({ emailAddresses: [] }) },
  }),
}));
jest.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}));
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    subscriptions: { search: mockSearchSubscriptions, list: mockListSubscriptions },
    checkout: { sessions: { create: mockCreateSession } },
  })),
}));

import {
  createMonthlySubscriptionCheckout,
  createYearlySubscriptionCheckout,
  hasActiveSubscription,
} from './actions';

const CHECKOUT_URL = 'https://checkout.stripe.test/session';

const subscription = (status: string, userId = 'user_1') => ({
  status,
  metadata: { userId },
});

describe('subscription checkout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.mockResolvedValue({ userId: 'user_1' });
    mockSearchSubscriptions.mockResolvedValue({ data: [] });
    mockListSubscriptions.mockResolvedValue({ data: [] });
    mockCreateSession.mockResolvedValue({ url: CHECKOUT_URL });
  });

  // Returned, not thrown: production hides thrown messages from the browser
  it.each(['active', 'trialing'])(
    'returns already_subscribed for a user with an %s subscription',
    async (status) => {
      mockSearchSubscriptions.mockResolvedValue({ data: [subscription(status)] });

      const expected = { status: 'already_subscribed' };
      await expect(createMonthlySubscriptionCheckout()).resolves.toEqual(expected);
      await expect(createYearlySubscriptionCheckout()).resolves.toEqual(expected);
      expect(mockCreateSession).not.toHaveBeenCalled();
      await expect(hasActiveSubscription()).resolves.toBe(true);
    }
  );

  it('searches by user, so the number of other subscribers does not matter', async () => {
    await hasActiveSubscription();

    expect(mockSearchSubscriptions).toHaveBeenCalledWith(
      expect.objectContaining({ query: "metadata['userId']:'user_1'" })
    );
  });

  it('finds a new subscription that search has not indexed yet', async () => {
    mockListSubscriptions.mockResolvedValue({ data: [subscription('active')] });

    await expect(createMonthlySubscriptionCheckout()).resolves.toEqual({
      status: 'already_subscribed',
    });
  });

  it('refuses checkout when Stripe cannot be checked', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    mockSearchSubscriptions.mockRejectedValue(new Error('Stripe is down'));

    await expect(createMonthlySubscriptionCheckout()).rejects.toThrow('Unable to verify');
    expect(mockCreateSession).not.toHaveBeenCalled();
  });

  it('sends everyone else to Stripe Checkout', async () => {
    mockSearchSubscriptions.mockResolvedValue({ data: [subscription('canceled')] });
    mockListSubscriptions.mockResolvedValue({ data: [subscription('active', 'someone_else')] });

    await expect(hasActiveSubscription()).resolves.toBe(false);
    await expect(createMonthlySubscriptionCheckout()).rejects.toThrow('NEXT_REDIRECT');
    expect(mockRedirect).toHaveBeenCalledWith(CHECKOUT_URL);
  });

  it('reports no subscription when signed out', async () => {
    mockAuth.mockResolvedValue({ userId: null });

    await expect(hasActiveSubscription()).resolves.toBe(false);
    expect(mockSearchSubscriptions).not.toHaveBeenCalled();
    expect(mockListSubscriptions).not.toHaveBeenCalled();
  });
});
