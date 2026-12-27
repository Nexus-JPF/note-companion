import { obsidianFetch } from "./obsidian-fetch";
import { readResponseJson } from "./api-json";

export interface AuthResponse {
  success: boolean;
  licenseKey?: string;
  error?: string;
}

/**
 * Signs in or signs up with an email and password.
 *
 * `throw: false` matters: without it Obsidian throws on a refused sign-in, and
 * the form shows a generic error instead of the server's message.
 */
export async function requestAuth(
  serverUrl: string,
  isSignup: boolean,
  credentials: { email: string; password: string }
): Promise<{ status: number; data: AuthResponse }> {
  const response = await obsidianFetch(
    `${serverUrl}${isSignup ? "/api/sign-up" : "/api/sign-in"}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
      throw: false,
    }
  );
  return {
    status: response.status,
    data: await readResponseJson<AuthResponse>(response),
  };
}
