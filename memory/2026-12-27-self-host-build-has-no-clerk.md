# The self-host build has no ClerkProvider

**What happened:** #492 added `useUser()` to `components/pricing-cards.tsx`. Clerk's client hooks throw without `<ClerkProvider>`, and the root layout leaves it out when user management is off. `/onboarding` then failed to prerender, so every self-hosting image build failed from 2026-09-25 to 2026-12-27. The hosted site was fine, and CI built only the hosted configuration.

**How to apply:**

- Before a page renders anything that uses Clerk on the client, check `isUserManagementEnabled()` (`packages/web/lib/user-management.ts`) in its server `page.tsx`, and put the UI in `client-component.tsx`. See `app/onboarding/`.
- After changing a page or shared component in `packages/web`, run `pnpm --filter @file-organizer/web build:self-host` with no Clerk variables set.
- A passing build is not enough for pages rendered on demand: `/sign-in` built fine and returned a 500. Start the server and open them.
