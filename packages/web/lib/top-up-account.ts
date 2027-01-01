import { NextResponse, type NextRequest } from 'next/server';
import { createAnonymousUser } from '@/app/api/anon';
import { createEmptyUserUsage } from '@/drizzle/schema';
import { createLicenseKeyFromUserId } from '@/lib/account-server';
import { authenticateUser } from '@/lib/authenticate-user';
import { getToken } from '@/lib/handleAuthorization';
import { verifyUnkeyApiKey } from '@/lib/unkey-client';

export type TopUpAccount = {
  userId: string;
  /** The key the plugin should keep using. */
  licenseKey: string | null;
  /** Why a new account was made, or null when it is the caller's own. */
  newAccount: 'no-key' | 'rejected-key' | null;
};

/** A top-up that stops before anything is created or sold. */
class TopUpRefusedError extends Error {
  constructor(
    message: string,
    readonly status: 403 | 503
  ) {
    super(message);
    this.name = 'TopUpRefusedError';
  }
}

/**
 * Throws unless the key service says this key does not exist. Any other answer
 * is about a key that belongs to someone, or says nothing about the key.
 */
async function assertKeyDoesNotExist(key: string): Promise<void> {
  const { result, error } = await verifyUnkeyApiKey(key);
  const code = result?.code;

  if (!error && code === 'NOT_FOUND') return;
  if (error || !code || code === 'VALID' || code === 'RATE_LIMITED') {
    throw new TopUpRefusedError(
      'Could not check your license key. Please try again in a moment.',
      503
    );
  }
  // Disabled, expired, out of uses...
  throw new TopUpRefusedError(
    'This license key can no longer be used. Sign in again to get a new one, then top up.',
    403
  );
}

/**
 * The account a top-up is bought for: always the caller's own when we can tell
 * who they are, even with a used-up quota or an ended plan. Do not use
 * handleAuthorizationV2 here: it refuses exactly the people who need a top-up.
 *
 * Only a caller with no key, or with a key that does not exist, gets a new
 * account.
 */
export async function resolveTopUpAccount(
  req: NextRequest
): Promise<TopUpAccount> {
  const sentKey = getToken(req);

  const userId = await authenticateUser(req);
  if (userId) {
    // Self-hosting has one shared user and no usage records
    if (process.env.ENABLE_USER_MANAGEMENT === 'true') {
      // Does nothing when the account already has a usage record
      await createEmptyUserUsage(userId);
    }
    return { userId, licenseKey: sentKey, newAccount: null };
  }

  if (sentKey) {
    // authenticateUser also returns null when the key service is down. A new
    // account would then replace a working key in the plugin.
    await assertKeyDoesNotExist(sentKey);
    console.warn('Top-up with a rejected key: creating a new account');
  }

  const user = await createAnonymousUser();
  await createEmptyUserUsage(user.id);
  const created = await createLicenseKeyFromUserId(user.id);
  if ('error' in created) throw new Error(created.error);
  return {
    userId: user.id,
    licenseKey: created.key.key,
    newAccount: sentKey ? 'rejected-key' : 'no-key',
  };
}

/**
 * The answer when resolveTopUpAccount throws. An unexpected error is an outage
 * on our side, so it must not read as a problem with the user's key.
 */
export function topUpErrorResponse(error: unknown): NextResponse {
  if (error instanceof TopUpRefusedError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error('Top-up could not find or create the account:', error);
  return NextResponse.json(
    { error: 'Could not start the top-up. Please try again in a moment.' },
    { status: 503 }
  );
}
