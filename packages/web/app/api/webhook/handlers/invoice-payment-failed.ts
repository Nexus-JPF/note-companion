import { db, UserUsageTable } from "@/drizzle/schema";
import { createWebhookHandler } from "../handler-factory";
import { updateClerkMetadata } from "@/lib/services/clerk";
import { trackLoopsEvent } from "@/lib/services/loops";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import {
  invoiceSubscriptionId,
  invoiceUserId,
} from "@/lib/stripe-funnel-events";
import { fetchInvoiceSubscriptionMetadata } from "../subscription-metadata";

async function notifyPaymentFailed(invoice: Stripe.Invoice, userId: string) {
  if (!invoice.customer_email) return;
  await trackLoopsEvent({
    email: invoice.customer_email,
    userId,
    eventName: "invoice_payment_failed",
    data: {
      amount: invoice.amount_due,
      status: invoice.status,
    },
  });
}

export const handleInvoicePaymentFailed = createWebhookHandler(
  async (event) => {
    const invoice = event.data.object as Stripe.Invoice;
    const subscriptionId = invoiceSubscriptionId(invoice);

    // Subscription invoices usually carry no user metadata; the subscription
    // does. Same lookup as the funnel events.
    let userId = invoiceUserId(invoice, undefined);
    if (!userId && subscriptionId) {
      userId = invoiceUserId(
        invoice,
        await fetchInvoiceSubscriptionMetadata(invoice)
      );
    }

    if (!userId) {
      console.warn("No userId found in invoice or subscription metadata");
      return { success: true, message: "Skipped invoice without userId" };
    }
    // A failed renewal is not the end of the plan: Stripe retries the card and
    // reports the real state through customer.subscription.updated
    // (past_due while retrying, then unpaid or canceled if it gives up).
    // Zeroing the quota here would lock out users who are about to pay.
    if (subscriptionId) {
      await notifyPaymentFailed(invoice, userId);
      return {
        success: true,
        message: `Kept access for ${userId} while Stripe retries the payment`,
      };
    }

    // Not a subscription invoice: nothing will retry it, so end access
    await db
      .update(UserUsageTable)
      .set({
        paymentStatus: "payment_failed",
        maxTokenUsage: 0,
        maxAudioTranscriptionMinutes: 0, // Reset to 0 when payment fails
      })
      .where(eq(UserUsageTable.userId, userId));

    await updateClerkMetadata({
      userId,
      customerId: invoice.customer?.toString() || "",
      status: "payment_failed",
      paymentStatus: invoice.status,
      product: "subscription",
      plan: "none",
      lastPayment: new Date(),
    });

    await notifyPaymentFailed(invoice, userId);

    return {
      success: true,
      message: `Successfully processed failed payment for ${userId}`,
    };
  }
);
