'use client';

import { SignIn } from '@clerk/nextjs';
import { useSearchParams } from 'next/navigation';
import { isSwitchingAccount } from '@/lib/switch-account';

/** The sign-in form signed-out visitors see on every page. */
export function SignInForm() {
  const switching = isSwitchingAccount(useSearchParams().get('redirect_url'));
  return <SignIn oidcPrompt={switching ? 'select_account' : undefined} />;
}
