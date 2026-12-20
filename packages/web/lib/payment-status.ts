/**
 * Payment statuses that keep a paid plan active.
 *
 * The webhooks store several kinds of value in `paymentStatus`: our own
 * ('paid', 'succeeded', 'free'), a Stripe subscription status copied by the
 * subscription-updated handler ('active', 'trialing', 'past_due', ...), and a
 * Stripe invoice status. A subscription that Stripe still considers running
 * must count as active, or a paying or trialing user is refused with
 * "Subscription inactive" after any subscription update.
 *
 * 'past_due' stays active while Stripe retries a failed renewal, so a card
 * problem does not lock the user out before Stripe gives up.
 */
export const ACTIVE_PAYMENT_STATUSES = [
  'paid',
  'succeeded',
  'free',
  'active',
  'trialing',
  'past_due',
] as const;

/**
 * Subscription statuses that keep a paid plan active. The invoice-paid webhook
 * stores Stripe's invoice status ('paid'), and the subscription-updated webhook
 * stores Stripe's subscription status ('active', 'trialing', 'past_due').
 */
export const ACTIVE_SUBSCRIPTION_STATUSES = [
  'active',
  'paid',
  'succeeded',
  'trialing',
  'past_due',
] as const;

/**
 * Payment statuses that get the monthly token reset: every active status
 * except 'free', which is not a paid plan.
 */
export const RESETTABLE_PAYMENT_STATUSES = ACTIVE_PAYMENT_STATUSES.filter(
  (status) => status !== 'free'
);

export function isActiveSubscriptionStatus(
  status: string | null | undefined
): boolean {
  if (!status) return false;
  return (ACTIVE_SUBSCRIPTION_STATUSES as readonly string[]).includes(status);
}

export function isActivePaymentStatus(
  status: string | null | undefined
): boolean {
  if (!status) return false;
  return (ACTIVE_PAYMENT_STATUSES as readonly string[]).includes(status);
}
