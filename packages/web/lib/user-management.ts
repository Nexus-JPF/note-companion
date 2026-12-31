/**
 * Whether the root layout mounts <ClerkProvider>. It does not when self-hosting,
 * where user management is off. Clerk's client hooks and components (useUser,
 * SignIn, ...) throw without the provider, which also stops the self-host build.
 * A page that renders one must check this first.
 */
export function isUserManagementEnabled(): boolean {
  return (
    process.env.ENABLE_USER_MANAGEMENT === 'true' &&
    !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );
}
