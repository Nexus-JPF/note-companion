import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { v5 as uuidv5 } from 'uuid';
import { isNewAccount, PLUGIN_ACCOUNT_METADATA } from '@/lib/new-account';
import { captureServerEvent } from '@/lib/server-analytics';
import { isUserManagementEnabled } from '@/lib/user-management';

// Fixed namespace, so an account always gets the same event id
const EVENT_ID_NAMESPACE = '6f0c1f0e-3b52-4c0e-9a55-0d6f4f1b7a21';

/**
 * Records `web_account_created` for the signed-in account. Accounts made on
 * Clerk's hosted sign-up page never reach our server, so the dashboard calls
 * this on every load during an account's first day. The event id and time come
 * from the account, so PostHog keeps one event however often it is called.
 */
export async function POST() {
  if (!isUserManagementEnabled()) {
    return new NextResponse(null, { status: 204 });
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const madeInPlugin =
    user.privateMetadata?.createdVia === PLUGIN_ACCOUNT_METADATA.createdVia;
  if (isNewAccount(user.createdAt) && !madeInPlugin) {
    await captureServerEvent('web_account_created', {}, user.id, {
      uuid: uuidv5(user.id, EVENT_ID_NAMESPACE),
      timestamp: new Date(user.createdAt),
    });
  }

  return new NextResponse(null, { status: 204 });
}
