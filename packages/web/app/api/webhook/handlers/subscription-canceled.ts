import { createWebhookHandler } from "../handler-factory";
import { CustomerData } from "../types";
import { updateClerkMetadata } from "@/lib/services/clerk";
import { updateLoopsContactBillingCycle } from "@/lib/services/loops";
import { emitLifecycleEvent } from "@/lib/lifecycle-events";
import { db, UserUsageTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { updateUserSubscriptionData } from "../utils";
import { keepLifetimeBillingCycle, clearCatalystUnlessLifetime } from "../lifetime";
import { isReplacedByNewerSubscription } from "../replaced-subscription";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});

function getSubscriptionProduct(subscription: any): string | null {
  const productKey =
    subscription.items?.data?.[0]?.price?.product?.metadata?.srm_product_key;
  return productKey || null;
}

function getSubscriptionPrice(subscription: any): string | null {
  return subscription.items?.data?.[0]?.price?.metadata?.srm_price_key || null;
}

/** True when the subscription ended before or at the end of its trial, so it was never paid. */
export function endedDuringTrial(subscription: Stripe.Subscription): boolean {
  const { trial_end, ended_at } = subscription;
  return trial_end != null && ended_at != null && ended_at <= trial_end;
}

async function deleteUserSubscriptionData(userId: string) {
  // Catalyst means "currently paying", so cancelling a subscription clears it.
  // Lifetime owners keep access and their 'lifetime' billing cycle. One atomic
  // UPDATE: every CASE reads the row as it was before this statement.
  await db
    .update(UserUsageTable)
    .set({
      subscriptionStatus: "canceled",
      paymentStatus: "canceled",
      billingCycle: keepLifetimeBillingCycle("none"), // 'none' satisfies the NOT NULL constraint
      hasCatalystAccess: clearCatalystUnlessLifetime(),
    })
    .where(eq(UserUsageTable.userId, userId));
}

export const handleSubscriptionCanceled = createWebhookHandler(
  async (event: Stripe.CustomerSubscriptionDeletedEvent) => {
    const subscription = event.data.object;
    const userId = subscription.metadata?.userId;

    if (await isReplacedByNewerSubscription(stripe, userId, subscription)) {
      return {
        success: true,
        message: `Skipped cancellation of the replaced subscription of ${userId}`,
      };
    }

    await deleteUserSubscriptionData(userId);

    const customerData: CustomerData = {
      userId,
      customerId:
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id,
      status: "canceled",
      paymentStatus: "canceled",
      billingCycle: "none", // Set to 'none' when subscription is canceled
      product: getSubscriptionProduct(subscription) || "none",
      plan: getSubscriptionPrice(subscription) || "none",
      lastPayment: new Date(),
    };

    await updateUserSubscriptionData(customerData);
    await updateClerkMetadata(customerData);

    const customer = await stripe.customers.retrieve(
      subscription.customer as string
    ) as Stripe.Customer;
    const email = typeof customer === "string" ? "" : customer.email ?? "";
    if (email) {
      await updateLoopsContactBillingCycle(email, "none", userId);
    }
    // Starts the "why did you leave?" email (see GLOSSARY "Ended plan")
    await emitLifecycleEvent(
      userId,
      "plan_ended",
      { wasTrial: endedDuringTrial(subscription) },
      email || null
    );

    return {
      success: true,
      message: `Successfully processed cancellation for ${userId}`,
    };
  },
  {
    requiredMetadata: ["userId"],
  }
);
