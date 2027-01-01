import { MissingApiKeyError } from "./missing-api-key";
import {
  REFUSAL_MESSAGE,
  ServerResponseError,
  classifyRefusal,
  isAccountError,
} from "./server-refusal";
import { isTokenLimitError } from "./token-limit-error";

const KEY = "nc_live_1234567890";

describe("classifyRefusal", () => {
  it("tells the account problems apart by status", () => {
    expect(classifyRefusal(401, KEY)).toBe("rejected_key");
    expect(classifyRefusal(403, KEY)).toBe("ended_plan");
    expect(classifyRefusal(429, KEY)).toBe("used_up_quota");
  });

  it("treats a 401 without a key as a missing key", () => {
    expect(classifyRefusal(401, "")).toBe("missing_key");
    expect(classifyRefusal(401, "  ")).toBe("missing_key");
  });

  it.each([0, 200, 400, 404, 413, 500, 502, 503, 504])(
    "never pauses for status %d",
    status => {
      expect(classifyRefusal(status, KEY)).toBeNull();
    },
  );

  it("only trusts the key check of routes that check nothing else", () => {
    // transcribe: 403 is a bad file key, 429 is the audio minutes allowance
    expect(classifyRefusal(401, KEY, "key-only")).toBe("rejected_key");
    expect(classifyRefusal(403, KEY, "key-only")).toBeNull();
    expect(classifyRefusal(429, KEY, "key-only")).toBeNull();
  });
});

describe("REFUSAL_MESSAGE", () => {
  it("says what is wrong with the account in the user's words", () => {
    expect(REFUSAL_MESSAGE.ended_plan).toBe("Your plan has ended.");
    for (const text of Object.values(REFUSAL_MESSAGE)) {
      expect(text).not.toMatch(/presigned|subscription inactive|unauthorized/i);
    }
  });
});

describe("isAccountError", () => {
  it("is true for a missing key and for a refused account", () => {
    expect(isAccountError(new MissingApiKeyError())).toBe(true);
    expect(
      isAccountError(new ServerResponseError("x", 403, "ended_plan")),
    ).toBe(true);
  });

  it("is false for other failures", () => {
    expect(isAccountError(new ServerResponseError("x", 500))).toBe(false);
    expect(isAccountError(new Error("network"))).toBe(false);
  });
});

describe("isTokenLimitError", () => {
  it("recognises a 429 from the server, whatever it counts", () => {
    expect(isTokenLimitError(new ServerResponseError("x", 429))).toBe(true);
    expect(isTokenLimitError(new ServerResponseError("x", 403))).toBe(false);
    expect(isTokenLimitError({ status: 429 })).toBe(false);
  });
});
