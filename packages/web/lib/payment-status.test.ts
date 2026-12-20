import {
  isActivePaymentStatus,
  isActiveSubscriptionStatus,
  RESETTABLE_PAYMENT_STATUSES,
} from './payment-status';

describe('isActivePaymentStatus', () => {
  it.each(['paid', 'succeeded', 'free'])('keeps our own status %s active', status => {
    expect(isActivePaymentStatus(status)).toBe(true);
  });

  it.each(['active', 'trialing', 'past_due'])(
    'keeps the running Stripe subscription status %s active',
    status => {
      expect(isActivePaymentStatus(status)).toBe(true);
    }
  );

  it.each([
    'canceled',
    'unpaid',
    'incomplete',
    'incomplete_expired',
    'paused',
    'payment_failed',
    'open',
    'void',
    'uncollectible',
  ])('treats %s as an ended plan', status => {
    expect(isActivePaymentStatus(status)).toBe(false);
  });

  it('treats a missing status as an ended plan', () => {
    expect(isActivePaymentStatus(null)).toBe(false);
    expect(isActivePaymentStatus(undefined)).toBe(false);
    expect(isActivePaymentStatus('')).toBe(false);
  });
});

describe('isActiveSubscriptionStatus', () => {
  it.each(['active', 'paid', 'succeeded', 'trialing', 'past_due'])(
    'keeps %s active',
    status => {
      expect(isActiveSubscriptionStatus(status)).toBe(true);
    }
  );

  it.each(['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'inactive', null, undefined, ''])(
    'treats %p as ended',
    status => {
      expect(isActiveSubscriptionStatus(status as any)).toBe(false);
    }
  );
});

describe('RESETTABLE_PAYMENT_STATUSES', () => {
  it('gives trialing and past_due subscribers the monthly reset', () => {
    expect(RESETTABLE_PAYMENT_STATUSES).toEqual(
      expect.arrayContaining(['paid', 'succeeded', 'active', 'trialing', 'past_due'])
    );
  });

  it('leaves out the free tier', () => {
    expect(RESETTABLE_PAYMENT_STATUSES).not.toContain('free');
  });
});
