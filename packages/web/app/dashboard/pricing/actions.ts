"use server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Stripe from "stripe";
import { PRODUCTS, PRICES, ProductMetadata } from "../../../srm.config";
import { getUrl } from "@/lib/getUrl";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});

// Helper to get URLs
const getUrls = () => {
  const origin = getUrl();
  return {
    // Consistent success/cancel URLs simplify things
    success: `${origin}/dashboard?checkout=success`,
    cancel: `${origin}/dashboard/pricing?checkout=cancel`,
  };
};

const ONE_DAY_SECONDS = 24 * 60 * 60;

async function hasExistingActiveOrTrialingSubscription(userId: string): Promise<boolean> {
  try {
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
    return [...existing.data, ...recent.data].some(
      (s) =>
        s.metadata?.userId === userId &&
        (s.status === "active" || s.status === "trialing")
    );
  } catch (err) {
    console.error("hasExistingActiveOrTrialingSubscription:", err);
    throw new Error("Unable to verify subscription status. Please try again later.");
  }
}

// Expected outcomes are returned, not thrown: Next.js hides the message of an
// error thrown by a Server Action in production, so the browser can't read it.
export type CheckoutResult =
  | { status: "ready"; url: string }
  | { status: "already_subscribed" };

/**
 * Whether checkout would refuse the signed-in user a new subscription. Uses the
 * same check as checkout itself; our database also marks top-up buyers as
 * active, and they can still subscribe.
 */
export async function hasActiveSubscription(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;
  return hasExistingActiveOrTrialingSubscription(userId);
}

// Internal helper to create Stripe Session without redirecting
export async function _createStripeCheckoutSession(userId: string, plan: keyof typeof PRODUCTS): Promise<CheckoutResult> {
  // Authenticate first, before looking at anything the caller supplied
  const authResult = await auth(); // Get the full auth object
  if (!authResult.userId || authResult.userId !== userId) throw new Error("User mismatch or not authenticated");

  const { success, cancel } = getUrls();
  const productConfig = PRODUCTS[plan];

  if (!productConfig) {
    throw new Error(`Invalid plan specified: ${plan}`);
  }

  // Fetch user details using clerkClient for email prefill
  const clerk = await clerkClient();
  const clerkUser = await clerk.users.getUser(userId);
  const userEmail = clerkUser.emailAddresses.find(e => e.id === clerkUser.primaryEmailAddressId)?.emailAddress;

  const metadata = {
    userId,
    type: productConfig.metadata.type,
    plan: productConfig.metadata.plan,
  };

  // Determine mode and line items based on product config
  const mode = productConfig.metadata.type === "subscription" ? "subscription" : "payment";
  const priceInfo = Object.values(productConfig.prices)[0]; // Assumes one price per product for simplicity here

  if (!priceInfo) {
    throw new Error(`No price info found for plan: ${plan}`);
  }

  if (productConfig.metadata.type === "subscription") {
    if (await hasExistingActiveOrTrialingSubscription(userId)) {
      return { status: "already_subscribed" };
    }
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      price_data: {
        currency: "usd",
        product_data: {
          name: productConfig.name,
          metadata: {
            plan_type: productConfig.metadata.type,
            plan_name: productConfig.metadata.plan,
          },
        },
        unit_amount: priceInfo.amount,
        ...(mode === "subscription" && priceInfo.interval && priceInfo.interval !== 'one_time'
            ? { recurring: { interval: priceInfo.interval } }
            : {}),
      },
      quantity: 1,
    },
  ];

  const sessionCreateParams: Stripe.Checkout.SessionCreateParams = {
    mode,
    payment_method_types: ["card"],
    metadata,
    line_items: lineItems,
    success_url: success,
    cancel_url: cancel,
    allow_promotion_codes: true,
    ...(userEmail ? { customer_email: userEmail } : {}),
  };

  // Add subscription-specific data if applicable
  if (mode === "subscription") {
    sessionCreateParams.subscription_data = {
      metadata,
      ...(priceInfo.type === 'recurring' && priceInfo.trialPeriodDays
          ? { trial_period_days: priceInfo.trialPeriodDays }
          : {}),
    };
  }
  // Add payment_intent_data if applicable (for one-time payments)
  else if (mode === "payment") {
      sessionCreateParams.payment_intent_data = { metadata };
  }

  const session = await stripe.checkout.sessions.create(sessionCreateParams);

  if (!session.url) {
      throw new Error("Stripe session creation failed, no URL returned.");
  }

  return { status: "ready", url: session.url };
}


// --- Existing Actions Refactored ---

export async function createMonthlySubscriptionCheckout() {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");
  const result = await _createStripeCheckoutSession(userId, 'SubscriptionMonthly');
  if (result.status === 'already_subscribed') return result;
  redirect(result.url);
}

// Modified to just return URL for direct use if needed, but primarily redirects
export async function createYearlySubscriptionCheckout() {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");
  const result = await _createStripeCheckoutSession(userId, 'SubscriptionYearly');
  if (result.status === 'already_subscribed') return result;
  redirect(result.url);
}

// Add action for Top Up if needed
export async function createTopUpCheckout() {
    const { userId } = await auth();
    if (!userId) throw new Error("Not authenticated");
    const result = await _createStripeCheckoutSession(userId, 'PayOnceTopUp');
    if (result.status === 'already_subscribed') return result;
    redirect(result.url);
}
