import { useState } from "react";
import { Button } from "../assistant/ai-chat/button";
import FileOrganizer from "../..";
import { Notice } from "obsidian";
import { validateApiKey } from "../../apiUtils";
import { obsidianFetch } from "../../lib/obsidian-fetch";
import { readApiErrorMessage, readResponseJson } from "../../lib/api-json";

type TopUpMinutesResponse = {
  anonymousUserCreated?: boolean;
  invalidKeyDetected?: boolean;
  url?: string;
  licenseKey?: string;
};

export function TopUpMinutes({
  plugin,
  onLicenseKeyChange,
}: {
  plugin: FileOrganizer;
  onLicenseKeyChange: (licenseKey: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleTopUp = async () => {
    // Validate API key before making request
    const validation = validateApiKey(plugin.settings.API_KEY);
    if (!validation.isValid) {
      new Notice(validation.error || "Invalid API key", 5000);
      return;
    }

    // Warn if key seems too short but still allow attempt
    if (validation.error) {
      console.warn("API key validation warning:", validation.error);
    }

    try {
      setLoading(true);
      const response = await obsidianFetch(
        `${plugin.getServerUrl()}/api/top-up-minutes`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${plugin.settings.API_KEY}`,
          },
        }
      );

      if (!response.ok) {
        new Notice(
          `Top-up failed: ${await readApiErrorMessage(response)}`,
          6000
        );
        return;
      }

      const data = await readResponseJson<TopUpMinutesResponse>(response);

      // Check if anonymous user was created due to invalid key
      if (data.anonymousUserCreated && data.invalidKeyDetected) {
        new Notice(
          "Your API key was invalid. A new key has been generated and saved. Please use this key for future requests.",
          8000
        );
      } else if (data.anonymousUserCreated) {
        new Notice(
          "A new account was created for this purchase. Your new API key has been saved.",
          6000
        );
      }

      if (data.url) {
        window.location.href = data.url;
      }

      // Save the new license key if provided
      if (data.licenseKey) {
        onLicenseKeyChange(data.licenseKey);
      }
    } catch (error) {
      console.error("Top-up minutes error:", error);
      new Notice("Failed to process top-up request", 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={() => { void handleTopUp(); }} disabled={loading} className="w-full">
      {loading ? "Processing..." : "Top Up 300 Minutes ($10)"}
    </Button>
  );
}
