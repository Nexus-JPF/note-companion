import Stripe from "stripe";
import { invoiceSubscriptionId } from "@/lib/stripe-funnel-events";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});

/**
 * Invoice webhooks usually carry no user metadata, so the funnel mapper cannot
 * tell whose invoice it is. The subscription does. Failures return undefined:
 * analytics must never fail a webhook.
 */
export async function fetchInvoiceSubscriptionMetadata(
  invoice: unknown
): Promise<Record<string, string> | undefined> {
  const id = invoiceSubscriptionId(invoice);
  if (!id) return undefined;
  try {
    return (await stripe.subscriptions.retrieve(id)).metadata ?? undefined;
  } catch (error) {
    console.warn("Failed to fetch subscription metadata for funnel event:", error);
    return undefined;
  }
}
