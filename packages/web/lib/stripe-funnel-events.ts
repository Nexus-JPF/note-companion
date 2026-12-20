import type Stripe from 'stripe';

export type FunnelEvent = {
  userId: string;
  event: string;
  properties: Record<string, string | number | boolean | null>;
};

type Metadata = Record<string, string> | null | undefined;

function userIdFrom(...sources: Metadata[]): string | undefined {
  for (const metadata of sources) {
    if (metadata?.userId) return metadata.userId;
  }
  return undefined;
}

type InvoiceWithParent = Stripe.Invoice & {
  parent?: {
    subscription_details?: {
      metadata?: Record<string, string>;
      subscription?: string | { id: string } | null;
    };
  } | null;
};

/**
 * The subscription id of an invoice. Older API versions put it on
 * `invoice.subscription`; newer ones (basil and later) moved it to
 * `invoice.parent.subscription_details.subscription`.
 */
export function invoiceSubscriptionId(invoice: unknown): string | undefined {
  const inv = invoice as InvoiceWithParent;
  const sub =
    inv.subscription ?? inv.parent?.subscription_details?.subscription;
  if (!sub) return undefined;
  return typeof sub === 'string' ? sub : sub.id;
}

/**
 * The user an invoice belongs to, from the invoice payload first, then from
 * the subscription metadata the caller fetched (if any).
 */
export function invoiceUserId(
  invoice: InvoiceWithParent,
  subscriptionMetadata: Metadata
): string | undefined {
  return userIdFrom(
    invoice.parent?.subscription_details?.metadata,
    invoice.subscription_details?.metadata,
    invoice.metadata,
    subscriptionMetadata
  );
}

function intervalOf(subscription: Stripe.Subscription): string | null {
  return subscription.items?.data?.[0]?.price?.recurring?.interval ?? null;
}

/**
 * Maps a verified Stripe webhook event to a first-run funnel event, or null
 * when the event is not part of the funnel or its user cannot be identified.
 *
 * Funnel meaning:
 * - `subscription_started`: checkout finished (a trial or a paid start).
 * - `invoice_paid`: `paid` is true only when money was collected, so a $0
 *   trial invoice has `paid: false` and the first real charge has `paid: true`.
 * - `invoice_payment_failed`: a charge was declined (for example at trial end).
 * - `subscription_canceled`: with the cancellation reason and whether it
 *   happened during the trial.
 *
 * Invoice events find the user in the invoice payload first, then in the
 * subscription metadata passed by the caller.
 */
export function stripeEventToFunnelEvent(
  event: { type: string; data: { object: unknown } },
  // Invoice webhooks often carry no user metadata; the caller can pass the
  // subscription's metadata (fetched from Stripe) for the retry.
  subscriptionMetadata?: Metadata
): FunnelEvent | null {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== 'subscription') return null;
      const userId = userIdFrom(session.metadata);
      if (!userId) return null;
      return {
        userId,
        event: 'subscription_started',
        properties: { mode: session.mode },
      };
    }

    // Stripe also sends invoice.payment_succeeded for the same payment (the
    // webhook route handles both). Only map invoice.paid so a payment is
    // counted once.
    case 'invoice.paid': {
      const invoice = event.data.object as InvoiceWithParent;
      const userId = invoiceUserId(invoice, subscriptionMetadata);
      if (!userId) return null;
      return {
        userId,
        event: 'invoice_paid',
        properties: {
          paid: (invoice.amount_paid ?? 0) > 0,
          amount_paid: invoice.amount_paid ?? 0,
          billing_reason: invoice.billing_reason ?? null,
        },
      };
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as InvoiceWithParent;
      const userId = invoiceUserId(invoice, subscriptionMetadata);
      if (!userId) return null;
      return {
        userId,
        event: 'invoice_payment_failed',
        properties: {
          billing_reason: invoice.billing_reason ?? null,
          attempt_count: invoice.attempt_count ?? 0,
        },
      };
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = userIdFrom(subscription.metadata);
      if (!userId) return null;
      const canceledAt = subscription.canceled_at ?? null;
      const trialEnd = subscription.trial_end ?? null;
      return {
        userId,
        event: 'subscription_canceled',
        properties: {
          reason: subscription.cancellation_details?.reason ?? null,
          feedback: subscription.cancellation_details?.feedback ?? null,
          during_trial:
            trialEnd !== null && canceledAt !== null && canceledAt <= trialEnd,
          interval: intervalOf(subscription),
        },
      };
    }

    default:
      return null;
  }
}
