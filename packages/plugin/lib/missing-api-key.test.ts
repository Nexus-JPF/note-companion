import {
  MISSING_API_KEY_MESSAGE,
  MissingApiKeyError,
  createThrottle,
  isApiKeyMissing,
  isMissingApiKeyError,
} from "./missing-api-key";

describe("isApiKeyMissing", () => {
  it("is missing for a blank or whitespace key on the cloud server", () => {
    expect(isApiKeyMissing({ API_KEY: "", enableSelfHosting: false })).toBe(true);
    expect(isApiKeyMissing({ API_KEY: "   ", enableSelfHosting: false })).toBe(true);
  });

  it("is present when a key is set", () => {
    expect(
      isApiKeyMissing({ API_KEY: "nc_live_1234567890", enableSelfHosting: false })
    ).toBe(false);
  });

  it("never blocks self-hosted servers, which may run without user management", () => {
    expect(isApiKeyMissing({ API_KEY: "", enableSelfHosting: true })).toBe(false);
  });
});

describe("isMissingApiKeyError", () => {
  it("recognises the error and plain errors that carry its message", () => {
    expect(isMissingApiKeyError(new MissingApiKeyError())).toBe(true);
    expect(
      isMissingApiKeyError(new Error(`Extraction failed: ${MISSING_API_KEY_MESSAGE}`))
    ).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isMissingApiKeyError(new Error("Unauthorized"))).toBe(false);
    expect(isMissingApiKeyError("nope")).toBe(false);
  });
});

describe("createThrottle", () => {
  it("allows one call per interval, so a batch of files shows one notice", () => {
    let t = 0;
    const allow = createThrottle(1000, () => t);
    expect(allow()).toBe(true);
    expect(allow()).toBe(false);
    t = 999;
    expect(allow()).toBe(false);
    t = 1000;
    expect(allow()).toBe(true);
  });
});
