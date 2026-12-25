import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { _createStripeCheckoutSession, type CheckoutResult } from '../dashboard/pricing/actions'; // Import the internal helper

// Force dynamic rendering to avoid static generation issues with Clerk
export const dynamic = 'force-dynamic';

// This page acts as a server-side redirect handler
export default async function UpgradeFromMobilePage() {
  const { userId } = await auth();

  if (!userId) {
    // If no user, redirect to login, maybe passing a redirect URL back here?
    // For now, redirecting to the generic sign-in page.
    redirect('/sign-in?redirect_url=/upgrade-from-mobile');
    return null; // Necessary after redirect
  }

  // redirect() works by throwing, so it must stay outside the try block
  let result: CheckoutResult;
  try {
    // Generate the checkout session URL for the default (e.g., monthly) plan
    // You could add logic here to choose a plan based on query params if needed
    result = await _createStripeCheckoutSession(
      userId,
      'SubscriptionMonthly'
    );
  } catch (error) {
    console.error('Error creating Stripe session for mobile upgrade:', error);
    redirect('/dashboard/pricing?error=checkout_failed');
  }

  if (result.status === 'already_subscribed') {
    redirect('/dashboard?already_subscribed=1');
  }

  // Redirect the user to the Stripe Checkout page
  redirect(result.url);
}
