import 'server-only';
import { after, type NextRequest } from 'next/server';
import { and, eq, isNull, lt, or, sql } from 'drizzle-orm';
import { db, UserUsageTable } from '../drizzle/schema';
import { PLUGIN_VERSION_HEADER } from './capture-api-exception';
import { captureServerEvent } from './server-analytics';
import { getPrimaryEmail } from './marketing-consent-server';
import { sendLoopsLifecycleEvent } from './services/loops';

// Events that start lifecycle emails in Loops and feed the PostHog funnel
// (sign-up → activated → trial → paid). See GLOSSARY "Growth and email" and
// docs/adr/0003-activation-from-inbox-header.md.

/** Set by the plugin on requests made while an inbox file is processed. */
export const REQUEST_SOURCE_HEADER = 'x-note-companion-source';

/** First plugin release that sends REQUEST_SOURCE_HEADER. */
export const FIRST_VERSION_WITH_SOURCE_HEADER = '3.6.56';

// Older plugins cannot mark inbox requests. For them, folder suggestions
// (used by the inbox, the sidebar and chat) are the closest signal.
const LEGACY_ACTIVATION_PATH = '/api/folders/v2';

export type LifecycleEvent =
  | 'account_activated'
  | 'quota_used_up'
  | 'trial_ending'
  | 'plan_ended';

/** True when `version` is a dotted number below `minimum`. Unknown counts as older. */
export function isOlderVersion(version: string | null, minimum: string): boolean {
  if (!version || !/^\d+(\.\d+)*$/.test(version)) return true;
  const a = version.split('.').map(Number);
  const b = minimum.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
}

/** Whether an authorized request can be the one that activates the account. */
export function isActivationRequest(req: NextRequest): boolean {
  if (req.headers.get(REQUEST_SOURCE_HEADER)?.toLowerCase() === 'inbox') {
    return true;
  }
  const version = req.headers.get(PLUGIN_VERSION_HEADER);
  return (
    isOlderVersion(version, FIRST_VERSION_WITH_SOURCE_HEADER) &&
    req.nextUrl.pathname === LEGACY_ACTIVATION_PATH
  );
}

/** Sends one lifecycle event to PostHog and, when the user has an email, to Loops. */
export async function emitLifecycleEvent(
  userId: string,
  event: LifecycleEvent,
  properties: Record<string, string | number | boolean> = {},
  email?: string | null,
  contactProperties: Record<string, string | number | boolean> = {}
): Promise<void> {
  await captureServerEvent(event, properties, userId);
  try {
    const address = email ?? (await getPrimaryEmail(userId));
    if (!address) return;
    await sendLoopsLifecycleEvent({
      email: address,
      userId,
      eventName: event,
      eventProperties: properties,
      contactProperties,
    });
  } catch (error) {
    console.error('Lifecycle event not sent to Loops:', event, error);
  }
}

/**
 * Sets activatedAt the first time and only then sends `account_activated`.
 * The conditional update makes concurrent requests send it at most once.
 */
export async function recordActivationIfFirst(userId: string): Promise<void> {
  try {
    const updated = await db
      .update(UserUsageTable)
      .set({ activatedAt: new Date() })
      .where(
        and(eq(UserUsageTable.userId, userId), isNull(UserUsageTable.activatedAt))
      )
      .returning({ tier: UserUsageTable.tier });
    if (updated.length === 0) return;
    // The `activated` contact property lets Loops workflows skip setup
    // emails for this person from now on
    await emitLifecycleEvent(
      userId,
      'account_activated',
      { tier: updated[0].tier },
      null,
      { activated: true }
    );
  } catch (error) {
    console.error('Error recording account activation:', error);
  }
}

/**
 * Sends `quota_used_up` the first time in a calendar month (UTC) that a free
 * account is refused for its quota. Paid accounts are left to a later email.
 */
export async function recordQuotaUsedUp(userId: string): Promise<void> {
  try {
    const startOfMonth = sql`date_trunc('month', now() at time zone 'utc')`;
    const updated = await db
      .update(UserUsageTable)
      .set({ quotaUsedUpNotifiedAt: new Date() })
      .where(
        and(
          eq(UserUsageTable.userId, userId),
          eq(UserUsageTable.tier, 'free'),
          or(
            isNull(UserUsageTable.quotaUsedUpNotifiedAt),
            lt(UserUsageTable.quotaUsedUpNotifiedAt, startOfMonth)
          )
        )
      )
      .returning({ activatedAt: UserUsageTable.activatedAt });
    if (updated.length === 0) return;
    await emitLifecycleEvent(userId, 'quota_used_up', {
      activated: updated[0].activatedAt !== null,
    });
  } catch (error) {
    console.error('Error recording used-up quota:', error);
  }
}

/** Runs `task` after the response is sent; outside a request, runs it now. */
export function runAfterResponse(task: () => Promise<void>): void {
  try {
    after(task);
  } catch {
    void task();
  }
}
