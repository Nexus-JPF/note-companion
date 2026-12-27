import { readApiErrorMessage } from "../../../../lib/api-json";

/** The server refused a chat message. `message` is the server's reason. */
export class ChatRefusedError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ChatRefusedError";
  }
}

export async function toChatRefusedError(
  response: Response
): Promise<ChatRefusedError> {
  return new ChatRefusedError(
    await readApiErrorMessage(response),
    response.status
  );
}

/** The API key was refused. Errors without a status can only be judged by their text. */
export function isAuthError(error: Error): boolean {
  if (error instanceof ChatRefusedError) return error.status === 401;
  return ["Unauthorized", "401", "Authorization"].some(text =>
    error.message?.includes(text)
  );
}

/**
 * True when a status code is all the message says. A refusal with a reason is
 * never matched on digits: "Used 1401234/2000000 tokens" is not a 401.
 */
export function mentionsStatus(error: Error, status: number): boolean {
  if (error instanceof ChatRefusedError) {
    return error.message === `HTTP ${status}`;
  }
  return !!error.message?.includes(String(status));
}
