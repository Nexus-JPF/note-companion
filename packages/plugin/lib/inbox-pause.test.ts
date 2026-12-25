import {
  AUTO_CHECK_INTERVAL_MS,
  InboxPause,
  PAUSE_TEXT,
  createPauseNotifier,
  type PauseReason,
  type PauseSettings,
} from "./inbox-pause";

const KEY = "nc_live_1234567890";
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup(initial: Partial<PauseSettings> = {}) {
  const settings: PauseSettings = {
    API_KEY: KEY,
    enableSelfHosting: false,
    useInbox: true,
    inboxPauseReason: null,
    ...initial,
  };
  const state = { now: 1_000_000 };
  const host = {
    getSettings: () => settings,
    saveSettings: jest.fn(async () => {
      pause.beforeSave();
      await Promise.resolve();
      pause.afterSave();
    }),
    fetchAccountStatus: jest.fn(async (_key: string) => 200),
    showToast: jest.fn(),
    resume: jest.fn(),
    now: () => state.now,
  };
  const pause: InboxPause = new InboxPause(host);
  return { settings, host, pause, state };
}

describe("PAUSE_TEXT", () => {
  it.each<[PauseReason, string, string, string, boolean]>([
    [
      "missing_key",
      "Inbox paused: add your license key.",
      "Note Companion: inbox paused (2 waiting), add license key",
      "Add key",
      false,
    ],
    [
      "rejected_key",
      "Inbox paused: your license key was rejected.",
      "Note Companion: license key rejected (2 waiting)",
      "Add key",
      true,
    ],
    [
      "ended_plan",
      "Inbox paused: your plan has ended.",
      "Note Companion: plan ended (2 waiting)",
      "Manage plan",
      true,
    ],
    [
      "used_up_quota",
      "Inbox paused: monthly limit reached. Resets on the 1st.",
      "Note Companion: monthly limit reached (2 waiting)",
      "Top up",
      true,
    ],
  ])(
    "%s names the problem and its fix",
    (reason, message, bar, label, check) => {
      const text = PAUSE_TEXT[reason];
      expect(text.message).toBe(message);
      expect(text.statusBar(2)).toBe(bar);
      expect(text.action.label).toBe(label);
      expect(text.canCheckAgain).toBe(check);
    },
  );

  it("leaves the count out when no file waits", () => {
    expect(PAUSE_TEXT.ended_plan.statusBar(0)).toBe(
      "Note Companion: plan ended",
    );
  });
});

describe("createPauseNotifier", () => {
  it("notifies once for a pause, however many files are blocked", () => {
    const notifier = createPauseNotifier();
    expect(notifier.shouldNotify("missing_key")).toBe(true);
    expect(notifier.shouldNotify("missing_key")).toBe(false);
  });

  it("notifies again when the reason changes or after a resume", () => {
    const notifier = createPauseNotifier();
    notifier.shouldNotify("missing_key");
    expect(notifier.shouldNotify("ended_plan")).toBe(true);
    notifier.clear();
    expect(notifier.shouldNotify("ended_plan")).toBe(true);
  });
});

describe("InboxPause: starting a pause", () => {
  it.each(["rejected_key", "ended_plan", "used_up_quota"] as const)(
    "%s pauses at once, is saved, and shows one toast",
    async reason => {
      const { settings, host, pause } = setup();
      pause.report(reason, KEY);
      expect(pause.getReason()).toBe(reason); // before the save finishes
      pause.report(reason, KEY);
      pause.notify();
      await flush();
      expect(settings.inboxPauseReason).toBe(reason);
      expect(settings.API_KEY).toBe(KEY);
      expect(host.saveSettings).toHaveBeenCalledTimes(1);
      expect(host.showToast.mock.calls).toEqual([[PAUSE_TEXT[reason].toast]]);
      expect(host.resume).not.toHaveBeenCalled();
    },
  );

  it("shows another toast when the reason changes", () => {
    const { host, pause } = setup();
    pause.report("used_up_quota", KEY);
    pause.report("ended_plan", KEY);
    expect(host.showToast).toHaveBeenCalledTimes(2);
  });

  it("ignores a late refusal of a key that was since replaced", () => {
    const { pause } = setup();
    pause.report("rejected_key", "nc_live_old_key");
    expect(pause.getReason()).toBeNull();
  });

  it("never pauses a self-hosted server or an inbox that is off", () => {
    for (const off of [{ enableSelfHosting: true }, { useInbox: false }]) {
      const { host, pause } = setup(off);
      pause.report("ended_plan", KEY);
      expect(pause.getReason()).toBeNull();
      expect(host.showToast).not.toHaveBeenCalled();
    }
  });

  it("puts a missing key before any saved reason", () => {
    const { pause } = setup({ API_KEY: "", inboxPauseReason: "ended_plan" });
    expect(pause.getReason()).toBe("missing_key");
    expect(pause.needsCheck()).toBe(false);
  });

  it("ignores a saved reason it does not know", () => {
    const { pause } = setup({ inboxPauseReason: "from_the_future" as never });
    expect(pause.getReason()).toBeNull();
  });
});

describe("InboxPause: Check again", () => {
  it("keeps the reason across a restart until the server says otherwise", async () => {
    const { settings, host, pause } = setup({ inboxPauseReason: "ended_plan" });
    await host.saveSettings(); // the plugin saves its settings while loading
    expect(pause.getReason()).toBe("ended_plan");
    expect(pause.needsCheck()).toBe(true);
    expect(host.resume).not.toHaveBeenCalled();

    await expect(pause.checkAgain()).resolves.toBe("resumed");
    expect(host.fetchAccountStatus).toHaveBeenCalledWith(KEY);
    expect(settings.inboxPauseReason).toBeNull();
    expect(host.resume).toHaveBeenCalledTimes(1);
  });

  it("stays paused silently for the same reason", async () => {
    const { host, pause } = setup();
    pause.report("ended_plan", KEY);
    host.fetchAccountStatus.mockResolvedValue(403);
    await expect(pause.checkAgain()).resolves.toBe("paused");
    expect(host.showToast).toHaveBeenCalledTimes(1);
    expect(host.resume).not.toHaveBeenCalled();
  });

  it("switches to the new reason when the account has another problem", async () => {
    const { settings, host, pause } = setup({ inboxPauseReason: "ended_plan" });
    host.fetchAccountStatus.mockResolvedValue(429);
    await expect(pause.checkAgain()).resolves.toBe("paused");
    expect(settings.inboxPauseReason).toBe("used_up_quota");
    expect(host.showToast).toHaveBeenCalledWith(PAUSE_TEXT.used_up_quota.toast);
  });

  it("changes nothing on a server error or without a network", async () => {
    const { host, pause } = setup({ inboxPauseReason: "ended_plan" });
    host.fetchAccountStatus.mockResolvedValueOnce(503);
    await expect(pause.checkAgain()).resolves.toBe("unreachable");
    host.fetchAccountStatus.mockRejectedValueOnce(new Error("offline"));
    await expect(pause.checkAgain()).resolves.toBe("unreachable");
    expect(pause.getReason()).toBe("ended_plan");
    expect(host.resume).not.toHaveBeenCalled();
  });

  it("runs one check at a time", async () => {
    const { host, pause } = setup({ inboxPauseReason: "ended_plan" });
    await Promise.all([pause.checkAgain(), pause.checkAgain()]);
    expect(host.fetchAccountStatus).toHaveBeenCalledTimes(1);
    expect(host.resume).toHaveBeenCalledTimes(1);
  });

  it("asks again when the key is replaced during the check", async () => {
    const { settings, host, pause } = setup({
      inboxPauseReason: "rejected_key",
    });
    host.fetchAccountStatus.mockImplementation(async key => {
      if (key !== KEY) return 200;
      settings.API_KEY = "nc_live_new_key";
      return 401;
    });
    await expect(pause.checkAgain()).resolves.toBe("resumed");
    expect(host.fetchAccountStatus).toHaveBeenLastCalledWith("nc_live_new_key");
  });

  it("checks automatically at most every 15 minutes, and only while paused", async () => {
    const { host, pause, state } = setup();
    pause.autoCheck();
    expect(host.fetchAccountStatus).not.toHaveBeenCalled();

    host.fetchAccountStatus.mockResolvedValue(403);
    pause.report("ended_plan", KEY);
    pause.autoCheck();
    await flush();
    state.now += AUTO_CHECK_INTERVAL_MS - 1;
    pause.autoCheck();
    await flush();
    expect(host.fetchAccountStatus).toHaveBeenCalledTimes(1);
    state.now += 1;
    pause.autoCheck();
    expect(host.fetchAccountStatus).toHaveBeenCalledTimes(2);
  });
});

describe("InboxPause: saving settings", () => {
  it("resumes once when a missing key is added", async () => {
    const { settings, host } = setup({ API_KEY: "" });
    settings.API_KEY = KEY;
    await host.saveSettings();
    await host.saveSettings();
    expect(host.resume).toHaveBeenCalledTimes(1);
    expect(host.fetchAccountStatus).not.toHaveBeenCalled();
  });

  it("checks a new key before resuming when the old one was refused", async () => {
    const { settings, host } = setup({ inboxPauseReason: "rejected_key" });
    settings.API_KEY = "nc_live_new_key";
    await host.saveSettings();
    await flush();
    expect(host.fetchAccountStatus).toHaveBeenCalledWith("nc_live_new_key");
    expect(host.resume).toHaveBeenCalledTimes(1);
  });

  it("forgets the reason with the key it belonged to", async () => {
    const { settings, host, pause } = setup({
      inboxPauseReason: "rejected_key",
    });
    settings.API_KEY = "";
    await host.saveSettings();
    expect(settings.inboxPauseReason).toBeNull();
    expect(pause.getReason()).toBe("missing_key");
    expect(host.resume).not.toHaveBeenCalled();
  });

  it("resumes when the user switches to a self-hosted server", async () => {
    const { settings, host } = setup({ inboxPauseReason: "ended_plan" });
    settings.enableSelfHosting = true;
    await host.saveSettings();
    expect(settings.inboxPauseReason).toBeNull();
    expect(host.resume).toHaveBeenCalledTimes(1);
  });
});
