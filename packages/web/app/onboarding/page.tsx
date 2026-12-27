import { redirect } from 'next/navigation';
import { isUserManagementEnabled } from '@/lib/user-management';
import { OnboardingClient } from './client-component';

export default function OnboardingPage() {
  // Self-hosted: there is no account or plan to set up
  if (!isUserManagementEnabled()) {
    redirect('/dashboard/self-hosted');
  }

  return <OnboardingClient />;
}
