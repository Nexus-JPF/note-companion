import Stripe from 'stripe';

export function subscriptionBillingCycle(
  subscription: Stripe.Subscription
): 'monthly' | 'yearly' {
  const interval = subscription.items.data[0]?.price?.recurring?.interval;
  return interval === 'year' ? 'yearly' : 'monthly';
}

/**
 * The plan name checkout stores for this billing cycle (see PRODUCTS in
 * srm.config). It comes from the price, not from the subscription's metadata:
 * the metadata is written once at checkout, so it is stale after a plan change
 * and missing on some migrated subscriptions.
 */
export function subscriptionPlan(subscription: Stripe.Subscription): string {
  return subscriptionBillingCycle(subscription) === 'yearly'
    ? 'subscription_yearly'
    : 'monthly';
}
