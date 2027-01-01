import { verifyLicenseKey } from "../apiUtils";
import { connectLicenseKey } from "./connect-license-key";

jest.mock("../apiUtils", () => ({ verifyLicenseKey: jest.fn() }));

const verify = verifyLicenseKey as jest.Mock;

describe("connectLicenseKey", () => {
  const store = (API_KEY = "") => ({
    settings: { API_KEY, isLicenseValid: API_KEY !== "" },
    saveSettings: jest.fn().mockResolvedValue(undefined),
  });

  it("saves an accepted key", async () => {
    verify.mockResolvedValue("valid");
    const s = store();
    await expect(connectLicenseKey(s, "https://x.test", "good-key")).resolves.toBe("valid");
    expect(s.settings).toEqual({ API_KEY: "good-key", isLicenseValid: true });
    expect(s.saveSettings).toHaveBeenCalledTimes(1);
  });

  // Saving releases waiting inbox files, so a bad key must not reach saveSettings
  it.each(["rejected", "unreachable"])("never saves a key that is %s", async result => {
    verify.mockResolvedValue(result);
    const s = store("old-key");
    await expect(connectLicenseKey(s, "https://x.test", "other-key")).resolves.toBe(result);
    expect(s.settings).toEqual({ API_KEY: "old-key", isLicenseValid: true });
    expect(s.saveSettings).not.toHaveBeenCalled();
  });
});
