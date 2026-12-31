import 'server-only';
import type Stripe from 'stripe';

const ONE_DAY_SECONDS = 24 * 60 * 60;

/**
 * The user's active or trialing subscription, newest first if there are
 * several, or null. Past-due subscriptions don't count: checkout lets those
 * users subscribe again (see app/api/webhook/replaced-subscription.ts).
 */
export async function findRunningSubscription(
  stripe: Stripe,
  userId: string
): Promise<Stripe.Subscription | null> {
  const [existing, recent] = await Promise.all([
    // By user, not by customer: each checkout can create a new customer
    stripe.subscriptions.search({
      query: `metadata['userId']:'${userId}'`,
      limit: 100,
    }),
    // Search can lag behind new subscriptions; list never does, but it can't
    // filter by metadata
    stripe.subscriptions.list({
      created: { gte: Math.floor(Date.now() / 1000) - ONE_DAY_SECONDS },
      limit: 100,
    }),
  ]);
  const running = [...existing.data, ...recent.data].filter(
    (s) =>
      s.metadata?.userId === userId &&
      (s.status === 'active' || s.status === 'trialing')
  );
  return running.sort((a, b) => b.created - a.created)[0] ?? null;
}
