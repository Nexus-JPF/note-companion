import { createWebhookHandler } from '../handler-factory';
import { db, UserUsageTable } from '@/drizzle/schema';
import { eq, sql } from 'drizzle-orm';
import { trackLoopsEvent } from '@/lib/services/loops';
import { keepLifetimeBillingCycle, keepLifetimeValue } from '../lifetime';
import { subscriptionBillingCycle, subscriptionPlan } from '../subscription-plan';
import { invoiceSubscriptionId } from '@/lib/stripe-funnel-events';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

async function resetUserUsageAndSetLastPayment(userId: string) {
  console.log('resetUserUsageAndSetLastPayment', userId);
  // Reset usage to 0 but set max tokens and audio transcription to monthly allotment
  // Preserve remaining top-up tokens (one-time purchases that deplete when used)
  const monthlyTokenLimit = 5000 * 1000; // 5M tokens per month
  await db
    .update(UserUsageTable)
    .set({
      tokenUsage: 0,
      maxTokenUsage: sql`
        ${monthlyTokenLimit} + GREATEST(
          GREATEST(${UserUsageTable.maxTokenUsage} - ${monthlyTokenLimit}, 0) -
          GREATEST(${UserUsageTable.tokenUsage} - ${monthlyTokenLimit}, 0),
          0
        )
      `,
      audioTranscriptionMinutes: 0,
      maxAudioTranscriptionMinutes: 300, // 300 minutes per month for paid users
      lastPayment: new Date(),
    })
    .where(eq(UserUsageTable.userId, userId));
}

export const handleInvoicePaid = createWebhookHandler(
  async (event) => {
    const invoice = event.data.object as Stripe.Invoice;
    console.log('invoice paid', invoice);

    // Try multiple sources for userId metadata:
    // 1. invoice.parent.subscription_details.metadata (newer Stripe API structure)
    // 2. Fetch subscription directly if we have subscription ID
    // 3. invoice.metadata (fallback)
    let userId: string | undefined;
    let metadata: Record<string, string> | undefined;
    let subscription: Stripe.Subscription | undefined;
    const subscriptionId = invoiceSubscriptionId(invoice);

    // Check parent.subscription_details.metadata first (where it actually is)
    // Note: parent is not in Stripe.Invoice type but exists in webhook payloads
    const invoiceWithParent = invoice as Stripe.Invoice & {
      parent?: {
        subscription_details?: {
          metadata?: Record<string, string>;
        };
      };
    };
    if (invoiceWithParent.parent?.subscription_details?.metadata) {
      metadata = invoiceWithParent.parent.subscription_details.metadata;
      userId = metadata.userId;
    }

    // If not found, try fetching the subscription directly
    if (!userId && subscriptionId) {
      try {
        subscription = await stripe.subscriptions.retrieve(subscriptionId);
        if (subscription.metadata?.userId) {
          metadata = subscription.metadata;
          userId = subscription.metadata.userId;
        }
      } catch (error) {
        console.warn('Failed to fetch subscription metadata:', error);
      }
    }

    // Fallback to invoice.metadata
    if (!userId && invoice.metadata) {
      metadata = invoice.metadata;
      userId = metadata.userId;
    }

    if (!userId) {
      console.warn(
        'No userId found in invoice metadata, parent.subscription_details.metadata, or subscription metadata'
      );
      return {
        success: true,
        message: 'Skipped invoice without userId',
      };
    }

    // Fetch subscription if we haven't already (needed for the plan and billingCycle)
    if (!subscription && subscriptionId) {
      try {
        subscription = await stripe.subscriptions.retrieve(subscriptionId);
      } catch (error) {
        console.warn('Failed to fetch subscription:', error);
      }
    }

    // Events can arrive late: an invoice paid before the plan ended must not
    // give access back after it.
    if (subscription?.status === 'canceled') {
      return {
        success: true,
        message: `Skipped invoice for the canceled subscription of ${userId}`,
      };
    }

    // Determine billingCycle: prefer metadata.type, fallback to subscription interval
    let billingCycle: 'monthly' | 'yearly' | 'lifetime' = 'monthly'; // Safe default
    if (metadata?.type) {
      billingCycle = metadata.type as 'monthly' | 'yearly' | 'lifetime';
    } else if (subscription) {
      billingCycle = subscriptionBillingCycle(subscription) ?? billingCycle;
      console.log(
        `Derived billingCycle from subscription interval: ${billingCycle}`
      );
    } else {
      console.warn(
        `No billingCycle found in metadata and no subscription available, defaulting to 'monthly'`
      );
    }

    // The metadata keeps the plan chosen at checkout, so prefer the current price
    const plan =
      (subscription && subscriptionPlan(subscription)) ?? metadata?.plan;

    // Checkout sets the tier too, but migrated subscriptions never went through
    // it. One-off invoices leave the tier alone.
    const paidTier = subscriptionId ? { tier: 'paid' } : {};

    // Note: This sets subscription tokens but preserves remaining top-up tokens
    // Top-up tokens are one-time purchases that deplete when used
    const monthlyTokenLimit = 5000 * 1000; // 5M tokens per month
    await db
      .insert(UserUsageTable)
      .values({
        userId: userId,
        subscriptionStatus: invoice.status,
        paymentStatus: invoice.status,
        billingCycle: billingCycle,
        maxTokenUsage: monthlyTokenLimit, // For new users, set to subscription limit
        maxAudioTranscriptionMinutes: 300, // 300 minutes per month for paid users
        lastPayment: new Date(),
        currentProduct: metadata?.product,
        currentPlan: plan,
        ...paidTier,
        hasCatalystAccess: true,
      })
      .onConflictDoUpdate({
        target: [UserUsageTable.userId],
        set: {
          subscriptionStatus: invoice.status,
          paymentStatus: invoice.status,
          maxTokenUsage: sql`
            ${monthlyTokenLimit} + GREATEST(
              GREATEST(${UserUsageTable.maxTokenUsage} - ${monthlyTokenLimit}, 0) -
              GREATEST(${UserUsageTable.tokenUsage} - ${monthlyTokenLimit}, 0),
              0
            )
          `,
          maxAudioTranscriptionMinutes: 300, // 300 minutes per month for paid users
          billingCycle: keepLifetimeBillingCycle(billingCycle), // Always set billingCycle to avoid null constraint violation; a lifetime owner keeps 'lifetime'
          lastPayment: new Date(),
          currentProduct: keepLifetimeValue(
            UserUsageTable.currentProduct,
            metadata?.product
          ),
          currentPlan: keepLifetimeValue(UserUsageTable.currentPlan, plan),
          ...paidTier,
          hasCatalystAccess: true,
        },
      });

    // Only reset usage for monthly subscriptions
    // Yearly subscriptions get reset by the monthly cron job (they need monthly resets)
    // Lifetime subscriptions don't need resets
    if (billingCycle === 'monthly') {
      await resetUserUsageAndSetLastPayment(userId);
    } else {
      // For yearly/lifetime, just update lastPayment without resetting usage
      // Yearly subscriptions will be reset by the monthly cron on the 1st
      await db
        .update(UserUsageTable)
        .set({
          lastPayment: new Date(),
        })
        .where(eq(UserUsageTable.userId, userId));
    }

    await trackLoopsEvent({
      email: invoice.customer_email || '',
      userId: userId,
      eventName: 'invoice_paid',
      data: {
        amount: invoice.amount_paid,
        product:
          invoice.lines.data[0].price?.metadata?.srm_product_key || 'default',
        plan: plan || 'default',
      },
    });

    return {
      success: true,
      message: 'Invoice paid',
    };
  },
  {
    requiredMetadata: [],
  }
);
