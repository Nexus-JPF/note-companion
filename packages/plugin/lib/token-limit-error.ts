export type TokenLimitError = Error & { status: 429 };

export function isTokenLimitError(error: unknown): error is TokenLimitError {
  return (
    error instanceof Error &&
    (error as { status?: unknown }).status === 429
  );
}

export function getTokenLimitErrorMessage(error: TokenLimitError): string {
  return (
    error.message ||
    "Token limit exceeded. Please upgrade your plan for more tokens."
  );
}
