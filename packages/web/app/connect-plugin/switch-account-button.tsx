"use client";

import { SignOutButton } from "@clerk/nextjs";

// Signs out and reopens the same plugin request; middleware.ts then asks for a
// sign-in and comes back. Signing out from the header menu would lose the request.
export function SwitchAccountButton({ returnPath }: { returnPath: string }) {
  return (
    <SignOutButton redirectUrl={returnPath}>
      <button type="button" className="text-violet-600 underline hover:text-violet-700">
        Use a different account
      </button>
    </SignOutButton>
  );
}
