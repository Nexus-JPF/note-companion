import { db, UserUsageTable } from '@/drizzle/schema';
import { eq, and, or, sql, inArray } from 'drizzle-orm';
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  RESETTABLE_PAYMENT_STATUSES,
} from '@/lib/payment-status';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

async function resetTokenUsage() {
  const monthlyTokenLimit = 5000 * 1000; // 5M tokens
  const monthlyAudioTranscriptionLimit = 300; // 300 minutes per month for paid users

  // Reset tokens and audio transcription minutes for active subscribers with valid plans
  // Preserve remaining top-up tokens (one-time purchases that deplete when used)
  const result = await db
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
      maxAudioTranscriptionMinutes: monthlyAudioTranscriptionLimit, // 300 minutes for paid users
    })
    .where(
      and(
        // Same statuses the API treats as active, so trialing and past_due
        // subscribers get their monthly quota back too
        inArray(UserUsageTable.subscriptionStatus, [
          ...ACTIVE_SUBSCRIPTION_STATUSES,
        ]),
        inArray(UserUsageTable.paymentStatus, [...RESETTABLE_PAYMENT_STATUSES]),
        or(
          eq(UserUsageTable.billingCycle, 'monthly'),
          eq(UserUsageTable.billingCycle, 'yearly'),
          eq(UserUsageTable.billingCycle, 'subscription'),
          eq(UserUsageTable.billingCycle, 'default')
        )
      )
    );

  // Also reset audio transcription for free tier users (set to 0)
  const freeTierResult = await db
    .update(UserUsageTable)
    .set({
      audioTranscriptionMinutes: 0,
      maxAudioTranscriptionMinutes: 0, // Free tier gets 0 minutes
    })
    .where(
      and(
        or(
          eq(UserUsageTable.subscriptionStatus, 'inactive'),
          eq(UserUsageTable.paymentStatus, 'unpaid')
        ),
        eq(UserUsageTable.tier, 'free')
      )
    );

  const affectedRows = (result as unknown as { count: number }).count || 0;
  const freeTierAffectedRows = (freeTierResult as unknown as { count: number }).count || 0;

  // return amount of users reset
  return {
    success: true,
    message: 'Token and audio transcription usage reset successful',
    usersReset: affectedRows,
    freeTierUsersReset: freeTierAffectedRows,
  };
}

export async function GET(request: Request) {
  try {
    // Verify that the request is coming from Vercel Cron
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const result = await resetTokenUsage();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error resetting token usage:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to reset token usage' },
      { status: 500 }
    );
  }
}
