import type { PostHog } from 'posthog-js';

type AnalyticsClient = Pick<
  PostHog,
  '__loaded' | 'get_distinct_id' | 'identify' | 'reset'
>;

// Clerk user ids start with this; PostHog's anonymous ids are plain UUIDs.
const isAccountId = (id: string | undefined) => !!id?.startsWith('user_');

/**
 * Keeps the PostHog visitor in step with the signed-in account. Signing in ties
 * this browser's earlier visits to the account id, which the server events
 * already use. Signing out, or switching account, starts a new visitor so two
 * people sharing a browser are not merged. Only the id is sent: no email or name.
 */
export function syncAnalyticsIdentity(
  client: AnalyticsClient,
  userId: string | null
): void {
  if (!client.__loaded) return; // no PostHog key configured
  const current = client.get_distinct_id();
  if (current === userId) return;
  if (isAccountId(current)) client.reset();
  if (userId) client.identify(userId);
}
