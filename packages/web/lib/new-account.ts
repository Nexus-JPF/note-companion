const NEW_ACCOUNT_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Set as Clerk private metadata on accounts made through POST /api/sign-up.
 * They are already counted by `plugin_account_created`.
 */
export const PLUGIN_ACCOUNT_METADATA = { createdVia: 'plugin' } as const;

/** Whether an account is recent enough to still be reported as created. */
export function isNewAccount(
  createdAt: number | Date | null | undefined,
  now: number = Date.now()
): boolean {
  if (!createdAt) return false;
  return now - Number(createdAt) < NEW_ACCOUNT_WINDOW_MS;
}
