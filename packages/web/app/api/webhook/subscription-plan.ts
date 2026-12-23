import Stripe from 'stripe';

/** Undefined for an interval we do not sell, so callers keep the saved value. */
export function subscriptionBillingCycle(
  subscription: Stripe.Subscription
): 'monthly' | 'yearly' | undefined {
  const interval = subscription.items.data[0]?.price?.recurring?.interval;
  if (interval === 'year') return 'yearly';
  if (interval === 'month') return 'monthly';
  return undefined;
}

/**
 * The plan name checkout stores for this billing cycle (see PRODUCTS in
 * srm.config). It comes from the price, not from the subscription's metadata:
 * the metadata is written once at checkout, so it is stale after a plan change
 * and missing on some migrated subscriptions.
 */
export function subscriptionPlan(
  subscription: Stripe.Subscription
): string | undefined {
  const billingCycle = subscriptionBillingCycle(subscription);
  return billingCycle === 'yearly' ? 'subscription_yearly' : billingCycle;
}
