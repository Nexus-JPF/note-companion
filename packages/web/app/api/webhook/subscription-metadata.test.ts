const retrieve = jest.fn();
jest.mock('stripe', () =>
  jest.fn().mockImplementation(() => ({ subscriptions: { retrieve } }))
);

import { fetchInvoiceSubscriptionMetadata } from './subscription-metadata';

describe('fetchInvoiceSubscriptionMetadata', () => {
  beforeEach(() => retrieve.mockReset());

  it('returns the subscription metadata for either invoice shape', async () => {
    retrieve.mockResolvedValue({ metadata: { userId: 'u1' } });
    await expect(
      fetchInvoiceSubscriptionMetadata({ subscription: 'sub_1' })
    ).resolves.toEqual({ userId: 'u1' });
    await expect(
      fetchInvoiceSubscriptionMetadata({
        parent: { subscription_details: { subscription: 'sub_2' } },
      })
    ).resolves.toEqual({ userId: 'u1' });
    expect(retrieve).toHaveBeenNthCalledWith(1, 'sub_1');
    expect(retrieve).toHaveBeenNthCalledWith(2, 'sub_2');
  });

  it('does not call Stripe without a subscription id', async () => {
    await expect(fetchInvoiceSubscriptionMetadata({})).resolves.toBeUndefined();
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('swallows a Stripe failure', async () => {
    retrieve.mockRejectedValue(new Error('boom'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(
      fetchInvoiceSubscriptionMetadata({ subscription: 'sub_1' })
    ).resolves.toBeUndefined();
    warn.mockRestore();
  });
});
