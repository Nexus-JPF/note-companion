import {
  MISSING_API_KEY_MESSAGE,
  MissingApiKeyError,
  createKeyTransitionTracker,
  createPauseNotifier,
  describePausedInbox,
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

describe("createPauseNotifier", () => {
  it("notifies once for a pause, however many files are blocked", () => {
    const notifier = createPauseNotifier();
    expect(notifier.shouldNotify("missing_key")).toBe(true);
    expect(notifier.shouldNotify("missing_key")).toBe(false);
    expect(notifier.shouldNotify("missing_key")).toBe(false);
  });

  it("notifies again when the reason changes", () => {
    const notifier = createPauseNotifier();
    notifier.shouldNotify("missing_key");
    expect(notifier.shouldNotify("ended_plan")).toBe(true);
    expect(notifier.shouldNotify("ended_plan")).toBe(false);
  });

  it("notifies again after the inbox resumed and paused once more", () => {
    const notifier = createPauseNotifier();
    notifier.shouldNotify("missing_key");
    notifier.clear();
    expect(notifier.shouldNotify("missing_key")).toBe(true);
  });
});

describe("describePausedInbox", () => {
  it("counts waiting files", () => {
    expect(describePausedInbox(1)).toBe(
      "Inbox paused: 1 file is waiting for your license key."
    );
    expect(describePausedInbox(3)).toBe(
      "Inbox paused: 3 files are waiting for your license key."
    );
  });

  it("still explains the pause with an empty inbox", () => {
    expect(describePausedInbox(0)).toContain("add your license key");
  });
});

describe("createKeyTransitionTracker", () => {
  it("fires once when the key appears", () => {
    const tracker = createKeyTransitionTracker(true);
    expect(tracker.update(true)).toBe(false);
    expect(tracker.update(false)).toBe(true);
    expect(tracker.update(false)).toBe(false);
  });

  it("fires again after the key is removed and added back", () => {
    const tracker = createKeyTransitionTracker(false);
    expect(tracker.update(true)).toBe(false);
    expect(tracker.update(false)).toBe(true);
  });

  it("never fires while a key stays present", () => {
    const tracker = createKeyTransitionTracker(false);
    expect(tracker.update(false)).toBe(false);
  });
});
