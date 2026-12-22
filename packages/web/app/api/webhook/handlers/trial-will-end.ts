import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { createWebhookHandler } from "../handler-factory";
import { db, UserUsageTable } from "@/drizzle/schema";
import { emitLifecycleEvent } from "@/lib/lifecycle-events";

/**
 * Stripe sends customer.subscription.trial_will_end 3 days before a trial
 * ends. Loops sends the "make the most of your trial" email only to accounts
 * that are not activated yet, so the event says whether this one is.
 */
export const handleTrialWillEnd = createWebhookHandler(
  async (event: Stripe.CustomerSubscriptionTrialWillEndEvent) => {
    const subscription = event.data.object;
    const userId = subscription.metadata?.userId;

    const rows = await db
      .select({ activatedAt: UserUsageTable.activatedAt })
      .from(UserUsageTable)
      .where(eq(UserUsageTable.userId, userId))
      .limit(1);

    await emitLifecycleEvent(userId, "trial_ending", {
      activated: rows[0]?.activatedAt != null,
      trialEndsAt: subscription.trial_end ?? 0,
    });

    return {
      success: true,
      message: `Sent trial_ending for ${userId}`,
    };
  },
  {
    requiredMetadata: ["userId"],
  }
);
