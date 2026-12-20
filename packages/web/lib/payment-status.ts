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

export function isActivePaymentStatus(
  status: string | null | undefined
): boolean {
  if (!status) return false;
  return (ACTIVE_PAYMENT_STATUSES as readonly string[]).includes(status);
}
