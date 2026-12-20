// UTM tags for links that leave the plugin for the Note Companion website.
// The website's PostHog pageviews read them, so the plugin itself sends no
// tracking. `campaign` says why the user is leaving (upgrade, sign-up...) and
// `placement` says which button or link they clicked.

const UTM_SOURCE = "obsidian";
const UTM_MEDIUM = "in-app";

export type UtmCampaign =
  | "upgrade"
  | "signup"
  | "license-key"
  | "dashboard"
  | "catalyst-upgrade"
  | "support-us";

function isNoteCompanionHost(hostname: string): boolean {
  return hostname === "notecompanion.ai" || hostname.endsWith(".notecompanion.ai");
}

// Self-hosted servers and other sites are returned unchanged: their owners
// have no use for our tags. Tags already on the URL are kept.
export function withUtm(
  url: string,
  campaign: UtmCampaign,
  placement?: string
): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!isNoteCompanionHost(parsed.hostname)) return url;

  const tags: Record<string, string | undefined> = {
    utm_source: UTM_SOURCE,
    utm_medium: UTM_MEDIUM,
    utm_campaign: campaign,
    utm_content: placement,
  };
  for (const [key, value] of Object.entries(tags)) {
    if (value && !parsed.searchParams.has(key)) {
      parsed.searchParams.set(key, value);
    }
  }
  return parsed.toString();
}
