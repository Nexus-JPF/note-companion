import { redirect } from 'next/navigation';
import { isUserManagementEnabled } from '@/lib/user-management';
import { PlanSelectionClient } from './client-component';

export default function PlanSelectionPage() {
  // Self-hosted: there are no plans to buy
  if (!isUserManagementEnabled()) {
    redirect('/dashboard/self-hosted');
  }

  return <PlanSelectionClient />;
}
