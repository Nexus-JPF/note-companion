"use client";

import { SignOutButton } from "@clerk/nextjs";

export function SwitchAccountButton({ returnPath }: { returnPath: string }) {
  return (
    <SignOutButton redirectUrl={returnPath}>
      <button type="button" className="text-violet-600 underline hover:text-violet-700">
        Use a different account
      </button>
    </SignOutButton>
  );
}
