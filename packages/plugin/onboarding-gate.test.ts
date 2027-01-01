import { shouldAutoOpenOnboarding, shouldResumeOwnNotes } from "./onboarding-gate";

const fresh = {
  hasRunOnboarding: false,
  hasShownOnboarding: false,
  API_KEY: "",
  enableSelfHosting: false,
};

describe("shouldAutoOpenOnboarding", () => {
  it("opens for a brand-new install", () => {
    expect(shouldAutoOpenOnboarding(fresh)).toBe(true);
  });

  it("does not open once the wizard was shown (even if closed unfinished)", () => {
    expect(
      shouldAutoOpenOnboarding({ ...fresh, hasShownOnboarding: true })
    ).toBe(false);
  });

  it("does not open after onboarding was completed", () => {
    expect(
      shouldAutoOpenOnboarding({ ...fresh, hasRunOnboarding: true })
    ).toBe(false);
  });

  it("does not interrupt existing users who already have a license key", () => {
    expect(shouldAutoOpenOnboarding({ ...fresh, API_KEY: "abc123" })).toBe(
      false
    );
  });

  it("does not open for self-hosted setups", () => {
    expect(
      shouldAutoOpenOnboarding({ ...fresh, enableSelfHosting: true })
    ).toBe(false);
  });
});

describe("shouldResumeOwnNotes", () => {
  const pending = { ...fresh, isOwnNotesStepPending: true };

  it("returns to the step for a connected account that left it unfinished", () => {
    expect(shouldResumeOwnNotes({ ...pending, API_KEY: "abc123" })).toBe(true);
    expect(shouldResumeOwnNotes({ ...pending, enableSelfHosting: true })).toBe(true);
  });

  it("starts from the beginning when the key is gone", () => {
    expect(shouldResumeOwnNotes(pending)).toBe(false);
  });

  it("does not return once the step is finished", () => {
    expect(
      shouldResumeOwnNotes({ ...pending, API_KEY: "abc123", isOwnNotesStepPending: false })
    ).toBe(false);
  });
});
