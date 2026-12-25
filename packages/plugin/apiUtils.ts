import { Notice, RequestUrlResponse, requestUrl } from "obsidian";
import { logMessage } from "./someUtils";
import { logger } from "./services/logger";
import { getApiError, readRequestUrlJson } from "./lib/api-json";

/**
 * Validates an API key format before sending to server
 * Unkey API keys are typically 20+ characters, alphanumeric
 * @param key The API key to validate
 * @returns Object with isValid boolean and error message if invalid
 */
export function validateApiKey(key: string | null | undefined): {
  isValid: boolean;
  error?: string;
} {
  if (!key || typeof key !== "string") {
    return {
      isValid: false,
      error: "API key is required",
    };
  }

  const trimmedKey = key.trim();

  if (trimmedKey.length === 0) {
    return {
      isValid: false,
      error: "API key cannot be empty",
    };
  }

  // Minimum length check (server requires at least 10 characters)
  if (trimmedKey.length < 10) {
    return {
      isValid: false,
      error: `API key is too short (${trimmedKey.length} characters). Valid keys are at least 10 characters long.`,
    };
  }

  // Warn if key seems too short for a valid Unkey key (typically 20+)
  if (trimmedKey.length < 20) {
    return {
      isValid: true, // Still allow it, but it might be invalid
      error: `API key seems too short (${trimmedKey.length} characters). Valid Unkey keys are typically 20+ characters.`,
    };
  }

  return { isValid: true };
}

export async function makeApiRequest<T = unknown>(
  requestFn: () => Promise<RequestUrlResponse>
): Promise<T> {
  logMessage("Making API request", requestFn);
  const response: RequestUrlResponse = await requestFn();
  if (response.status >= 200 && response.status < 300) {
    return readRequestUrlJson<T>(response);
  }
  const apiError = getApiError(response.json);
  if (apiError) {
    new Notice(`File Organizer error: ${apiError}`, 6000);
    throw new Error(apiError);
  }
  throw new Error("Unknown error");
}

/** "unreachable": the server gave no verdict (offline, timeout, 5xx), so retrying may work. */
export type LicenseKeyCheck = "valid" | "rejected" | "unreachable";

export async function verifyLicenseKey(
  serverUrl: string,
  key: string
): Promise<LicenseKeyCheck> {
  let status: number | undefined;
  try {
    const response: RequestUrlResponse = await requestUrl({
      url: `${serverUrl}/api/check-key`,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
    });
    status = response.status;
  } catch (error) {
    logger.error("Error checking API key:", error);
    // requestUrl throws on 4xx and 5xx, with the status on the error
    status = (error as { status?: number } | null)?.status;
  }
  if (status === 200) return "valid";
  return status === 400 || status === 401 || status === 403
    ? "rejected"
    : "unreachable";
}

export async function checkLicenseKey(
  serverUrl: string,
  key: string
): Promise<boolean> {
  return (await verifyLicenseKey(serverUrl, key)) === "valid";
}
