import { verifyLicenseKey, type LicenseKeyCheck } from "../apiUtils";

type KeyStore = {
  settings: { API_KEY: string; isLicenseValid: boolean };
  saveSettings: () => Promise<void>;
};

/**
 * Checks a pasted license key and saves it only when the server accepts it.
 *
 * Saving a first key releases the inbox files that waited for one, so a
 * mistyped key must never be saved, not even briefly. A rejected or unchecked
 * key leaves the settings as they were.
 */
export async function connectLicenseKey(
  store: KeyStore,
  serverUrl: string,
  key: string
): Promise<LicenseKeyCheck> {
  const check = await verifyLicenseKey(serverUrl, key);
  if (check === "valid") {
    store.settings.API_KEY = key;
    store.settings.isLicenseValid = true;
    await store.saveSettings();
  }
  return check;
}
