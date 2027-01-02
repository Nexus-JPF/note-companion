'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { SIGN_UP_URL } from '@/lib/site-url';

// Campaign pages (/obsidian) have a single install CTA, so the sign-up shortcut is hidden there.
const HIDDEN_ON = ['/obsidian'];

export function HeaderStartButton() {
  const pathname = usePathname() ?? '';
  // Match the page and anything under it, including a trailing slash
  if (HIDDEN_ON.some(path => pathname === path || pathname.startsWith(`${path}/`))) {
    return null;
  }

  return (
    <Link href={SIGN_UP_URL}>
      <Button variant="default" size="sm">
        Start
      </Button>
    </Link>
  );
}
