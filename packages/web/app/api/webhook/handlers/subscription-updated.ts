import { createWebhookHandler } from '../handler-factory';
import { CustomerData } from '../types';
import { updateClerkMetadata } from '@/lib/services/clerk';
import { updateUserSubscriptionData } from '../utils';
import Stripe from 'stripe';
import { trackLoopsEvent } from '@/lib/services/loops';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

function getBillingCycle(subscription: Stripe.Subscription): 'monthly' | 'yearly' {
  const interval = subscription.items.data[0]?.price?.recurring?.interval;
  return interval === 'year' ? 'yearly' : 'monthly';
}

/**
 * The plan name checkout stores for this billing cycle (see PRODUCTS in
 * srm.config). It comes from the price, not from the subscription's metadata:
 * the metadata is written once at checkout, so it is stale after a plan change
 * and missing on some migrated subscriptions.
 */
function getPlan(subscription: Stripe.Subscription): string {
  return getBillingCycle(subscription) === 'yearly'
    ? 'subscription_yearly'
    : 'monthly';
}

export const handleSubscriptionUpdated = createWebhookHandler(
  async (event) => {
    const { id, metadata } = event.data.object as Stripe.Subscription;
    const userId = metadata.userId;

    // Stripe does not deliver events in order and retries failed ones for days,
    // so the event can describe an older state. Store the current one.
    const subscription = await stripe.subscriptions.retrieve(id);

    // customer.subscription.deleted handles the end of the plan. A late update
    // must not write over what it stored.
    if (subscription.status === 'canceled') {
      return {
        success: true,
        message: `Skipped update for the canceled subscription of ${userId}`,
      };
    }

    const customerData: CustomerData = {
      userId,
      customerId: subscription.customer as string,
      status: subscription.status,
      paymentStatus: subscription.status,
      billingCycle: getBillingCycle(subscription),
      product: 'subscription',
      plan: getPlan(subscription),
      lastPayment: new Date(),
    };

    await updateUserSubscriptionData(customerData);
    await updateClerkMetadata(customerData);

    const customer = await stripe.customers.retrieve(
      subscription.customer as string
    );
    const email = 'email' in customer ? customer.email : null; // no email once deleted

    if (email) {
      await trackLoopsEvent({
        email,
        userId,
        eventName: 'subscription_updated',
        data: {
          product: customerData.product,
          plan: customerData.plan,
          billingCycle: customerData.billingCycle,
          status: subscription.status,
        },
      });
    }

    return {
      success: true,
      message: `Successfully processed subscription update for ${userId}`,
    };
  },
  {
    requiredMetadata: ['userId'],
  }
);
