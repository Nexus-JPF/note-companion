import { PgDialect } from 'drizzle-orm/pg-core';
import { handleInvoicePaid } from './invoice-paid';

const mockInsertValues = jest.fn();
const mockConflictSet = jest.fn();
const mockUpdateSet = jest.fn();

jest.mock('@/drizzle/schema', () => ({
  UserUsageTable: {
    userId: 'userId',
    billingCycle: 'billingCycle',
    maxTokenUsage: 'maxTokenUsage',
    tokenUsage: 'tokenUsage',
    currentPlan: 'currentPlan',
    currentProduct: 'currentProduct',
  },
  db: {
    insert: jest.fn(() => ({
      values: (v: any) => {
        mockInsertValues(v);
        return {
          onConflictDoUpdate: (c: any) => {
            mockConflictSet(c.set);
            return Promise.resolve();
          },
        };
      },
    })),
    update: jest.fn(() => ({
      set: (s: any) => {
        mockUpdateSet(s);
        return { where: jest.fn().mockResolvedValue(undefined) };
      },
    })),
  },
}));

jest.mock('@/lib/services/loops', () => ({
  trackLoopsEvent: jest.fn().mockResolvedValue(undefined),
}));

const mockRetrieveSubscription = jest.fn();
jest.mock('stripe', () =>
  jest.fn().mockImplementation(() => ({
    subscriptions: {
      retrieve: (...args: unknown[]) => mockRetrieveSubscription(...args),
    },
  }))
);

const invoiceEvent = (metadata: Record<string, string>) =>
  ({
    id: 'evt_1',
    type: 'invoice.paid',
    data: {
      object: {
        id: 'in_1',
        status: 'paid',
        customer_email: 'a@b.com',
        amount_paid: 1500,
        subscription: null,
        metadata,
        lines: { data: [{ price: { metadata: {} } }] },
      },
    },
  }) as any;

describe('handleInvoicePaid', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('grants catalyst access when a new user record is created', async () => {
    const result = await handleInvoicePaid(
      invoiceEvent({ userId: 'user_1', type: 'monthly' })
    );
    expect(result.success).toBe(true);
    expect(mockInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user_1', hasCatalystAccess: true })
    );
  });

  it('grants catalyst access when an existing user record is updated', async () => {
    await handleInvoicePaid(invoiceEvent({ userId: 'user_1', type: 'yearly' }));
    expect(mockConflictSet).toHaveBeenCalledWith(
      expect.objectContaining({ paymentStatus: 'paid', hasCatalystAccess: true })
    );
  });

  it('does not overwrite a lifetime billing cycle on renewal', async () => {
    await handleInvoicePaid(invoiceEvent({ userId: 'user_1', type: 'monthly' }));
    // Inserted rows get the plain value; the conflict update goes through the CASE guard.
    expect(mockInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({ billingCycle: 'monthly' })
    );
    const set = mockConflictSet.mock.calls[0][0];
    expect(typeof set.billingCycle).toBe('object'); // SQL CASE, not the raw string
  });

  it('skips invoices without a user id and writes nothing', async () => {
    const result = await handleInvoicePaid(invoiceEvent({}));
    expect(result.success).toBe(true);
    expect(mockInsertValues).not.toHaveBeenCalled();
  });

  describe('plan name and tier', () => {
    // Where the live API version puts the subscription; `invoice.subscription`
    // no longer exists there
    const renewalEvent = (metadata: Record<string, string>) => {
      const event = invoiceEvent({});
      delete event.data.object.subscription;
      event.data.object.parent = {
        subscription_details: { subscription: 'sub_1', metadata },
      };
      return event;
    };
    const subscriptionBilled = (interval: string) => ({
      id: 'sub_1',
      metadata: {},
      items: { data: [{ price: { recurring: { interval } } }] },
    });
    // The plan goes through the lifetime CASE guard; its ELSE value comes last
    const updatedPlan = () =>
      new PgDialect()
        .sqlToQuery(mockConflictSet.mock.calls[0][0].currentPlan)
        .params.at(-1);
    const checkoutMetadata = {
      userId: 'user_1',
      type: 'subscription',
      plan: 'monthly',
    };

    it('follows the price after a switch to yearly, when the metadata is stale', async () => {
      mockRetrieveSubscription.mockResolvedValue(subscriptionBilled('year'));
      await handleInvoicePaid(renewalEvent(checkoutMetadata));

      expect(mockRetrieveSubscription).toHaveBeenCalledWith('sub_1');
      expect(mockInsertValues).toHaveBeenCalledWith(
        expect.objectContaining({ currentPlan: 'subscription_yearly' })
      );
      expect(updatedPlan()).toBe('subscription_yearly');
    });

    it('marks the account as paid tier, even when Stripe cannot be read', async () => {
      mockRetrieveSubscription.mockRejectedValue(new Error('Stripe is down'));
      await handleInvoicePaid(renewalEvent(checkoutMetadata));

      const expected = expect.objectContaining({ tier: 'paid' });
      expect(mockInsertValues).toHaveBeenCalledWith(expected);
      expect(mockConflictSet).toHaveBeenCalledWith(expected);
    });

    it('falls back to the metadata when Stripe cannot be read', async () => {
      mockRetrieveSubscription.mockRejectedValue(new Error('Stripe is down'));
      const result = await handleInvoicePaid(renewalEvent(checkoutMetadata));

      expect(result.success).toBe(true);
      expect(updatedPlan()).toBe('monthly');
    });

    it('does not bring back a plan that was canceled before the event arrived', async () => {
      mockRetrieveSubscription.mockResolvedValue({
        ...subscriptionBilled('month'),
        status: 'canceled',
      });
      const result = await handleInvoicePaid(renewalEvent(checkoutMetadata));

      expect(result.success).toBe(true);
      expect(mockInsertValues).not.toHaveBeenCalled();
      expect(mockUpdateSet).not.toHaveBeenCalled();
    });

    it('keeps the plan and tier of a one-off invoice', async () => {
      await handleInvoicePaid(
        invoiceEvent({ userId: 'user_1', type: 'pay-once', plan: 'lifetime_license' })
      );
      expect(mockRetrieveSubscription).not.toHaveBeenCalled();
      expect(updatedPlan()).toBe('lifetime_license');
      expect(mockConflictSet.mock.calls[0][0]).not.toHaveProperty('tier');
    });
  });
});
