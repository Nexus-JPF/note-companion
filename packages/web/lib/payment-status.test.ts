import { isActivePaymentStatus } from './payment-status';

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
