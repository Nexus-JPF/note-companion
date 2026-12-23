import Stripe from 'stripe';

/**
 * True when the user has a newer running subscription. Checkout only blocks a
 * second purchase while the first is active or trialing, so someone whose
 * payment is past due can subscribe again. What then happens to the old
 * subscription must not write over the new one.
 */
export async function isReplacedByNewerSubscription(
  stripe: Stripe,
  userId: string,
  subscription: Pick<Stripe.Subscription, 'id' | 'created'>
): Promise<boolean> {
  // By user, not by customer: a second checkout can create a new customer
  const { data } = await stripe.subscriptions.search({
    query: `metadata['userId']:'${userId}'`,
    limit: 100,
  });
  return data.some(
    (other) =>
      other.id !== subscription.id &&
      other.created > subscription.created &&
      (other.status === 'active' || other.status === 'trialing')
  );
}
