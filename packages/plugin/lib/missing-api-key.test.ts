import {
  MISSING_API_KEY_MESSAGE,
  MissingApiKeyError,
  filesAre,
  onActivateKey,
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

describe("filesAre", () => {
  it("agrees the verb with the count", () => {
    expect(filesAre(1)).toBe("1 file is");
    expect(filesAre(3)).toBe("3 files are");
  });
});

describe("onActivateKey", () => {
  it("runs the action on Enter and Space only", () => {
    const action = jest.fn();
    const preventDefault = jest.fn();
    const handler = onActivateKey(action);
    handler({ key: "Enter", preventDefault });
    handler({ key: " ", preventDefault });
    handler({ key: "a", preventDefault });
    expect(action).toHaveBeenCalledTimes(2);
    expect(preventDefault).toHaveBeenCalledTimes(2);
  });
});
