"use server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import Stripe from "stripe";
import { getUrl } from "@/lib/getUrl";
import { findRunningSubscription } from "@/lib/running-subscription";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});

const FALLBACK_URL = process.env.NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL_URL;

function customerIdOf({ customer }: Stripe.Subscription): string {
  return typeof customer === "string" ? customer : customer.id;
}

async function findStripeCustomerId(userId: string): Promise<string | null> {
  // The running subscription is the one to manage. The customer in Clerk can be
  // an older one: cancelling stores it, and a new trial doesn't replace it.
  const running = await findRunningSubscription(stripe, userId).catch((err) => {
    console.error("findStripeCustomerId:", err);
    return null;
  });
  if (running) return customerIdOf(running);

  // Nothing running (canceled, past due): written by the subscription webhooks.
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const fromClerk = (user.publicMetadata as { stripe?: { customerId?: unknown } })
    .stripe?.customerId;
  if (typeof fromClerk === "string" && fromClerk.startsWith("cus_")) {
    return fromClerk;
  }

  // Fallback for users whose metadata predates the webhook write.
  const subs = await stripe.subscriptions.search({
    query: `metadata['userId']:'${userId}'`,
    limit: 1,
  });
  return subs.data[0] ? customerIdOf(subs.data[0]) : null;
}

/**
 * Returns a URL to the Stripe billing portal for the signed-in user (no email
 * login step). Falls back to the generic portal link if we can't resolve a
 * Stripe customer, so users always have a way to cancel.
 */
export async function getBillingPortalUrl(): Promise<string | null> {
  const { userId } = await auth();
  if (!userId) return null;

  try {
    const customerId = await findStripeCustomerId(userId);
    if (!customerId) return FALLBACK_URL ?? null;

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${getUrl()}dashboard/settings`,
    });
    return session.url;
  } catch (err) {
    console.error("getBillingPortalUrl:", err);
    return FALLBACK_URL ?? null;
  }
}
