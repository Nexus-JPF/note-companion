'use client';

import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import posthog from 'posthog-js';
import { syncAnalyticsIdentity } from '@/lib/analytics-identity';
import { isNewAccount } from '@/lib/new-account';

/** Links website visits to the signed-in account and reports new accounts. */
export function AccountAnalytics() {
  const { user, isLoaded } = useUser();
  const userId = user?.id ?? null;
  const isNew = isNewAccount(user?.createdAt);

  useEffect(() => {
    if (isLoaded) syncAnalyticsIdentity(posthog, userId);
  }, [isLoaded, userId]);

  useEffect(() => {
    if (!userId || !isNew) return;
    // Repeat calls are harmless: the server sends the same event id every time
    fetch('/api/account-created', { method: 'POST', keepalive: true }).catch(
      () => {}
    );
  }, [userId, isNew]);

  return null;
}
