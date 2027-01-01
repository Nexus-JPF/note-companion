import type { NextRequest } from 'next/server';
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
  /** True when nobody could be identified and a new account was made. */
  isNewAccount: boolean;
};

/** The key could not be checked, which says nothing about whether it is valid. */
export class KeyCheckUnavailableError extends Error {
  constructor() {
    super('Could not check your license key. Please try again in a moment.');
    this.name = 'KeyCheckUnavailableError';
  }
}

/**
 * The account a top-up is bought for: always the caller's own when we can tell
 * who they are, even with a used-up quota or an ended plan. Do not use
 * handleAuthorizationV2 here: it refuses exactly the people who need a top-up.
 *
 * Only a caller with no key, or with a key that is definitely not valid, gets
 * a new account.
 */
export async function resolveTopUpAccount(
  req: NextRequest
): Promise<TopUpAccount> {
  const sentKey = getToken(req);

  const userId = await authenticateUser(req);
  if (userId) {
    // Does nothing when the account already has a usage record
    await createEmptyUserUsage(userId);
    return { userId, licenseKey: sentKey, isNewAccount: false };
  }

  if (sentKey) {
    // authenticateUser also returns null when the key service is down. A new
    // account would then replace a working key in the plugin.
    const { result, error } = await verifyUnkeyApiKey(sentKey);
    if (error || !result || result.valid) throw new KeyCheckUnavailableError();
    console.warn('Top-up with an invalid license key: creating a new account');
  }

  const user = await createAnonymousUser();
  await createEmptyUserUsage(user.id);
  const created = await createLicenseKeyFromUserId(user.id);
  if ('error' in created) throw new Error(created.error);
  return { userId: user.id, licenseKey: created.key.key, isNewAccount: true };
}
