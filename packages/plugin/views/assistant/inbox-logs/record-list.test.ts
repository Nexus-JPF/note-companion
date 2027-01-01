import moment from "moment";
import { Action, RecordManager } from "../../../inbox/services/record-manager";
import { createRecordsWatcher, filterRecords } from "./record-list";

const TODAY = "2026-12-25";
const YESTERDAY = "2026-12-24";
const on = (day: string) => ({ startDate: day, endDate: day });
const todayFilter = {
  searchQuery: "",
  status: "" as const,
  dateRange: on(TODAY),
};

let manager: RecordManager;

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(`${TODAY}T10:00:00`));
  (globalThis as unknown as { window: unknown }).window = Object.assign(
    Object.create(globalThis),
    { moment }
  );

  // The real manager, because changing records in place is what broke the list
  (RecordManager as unknown as { instance?: unknown }).instance = undefined;
  manager = RecordManager.getInstance({
    vault: {
      adapter: { exists: () => Promise.resolve(false) },
      getAbstractFileByPath: () => null,
    },
  } as never);
  await manager.loaded;
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

/** What the Inbox tab does every second: refilter only when told to. */
function openList(filter: Parameters<typeof filterRecords>[1]) {
  const haveRecordsChanged = createRecordsWatcher();
  let shown: string[] = [];
  const poll = () => {
    const records = manager.getAllRecords();
    const changed = haveRecordsChanged(records);
    if (changed) shown = filterRecords(records, filter).map(r => r.id);
    return changed;
  };
  return { poll, shown: () => shown };
}

const ids = Array.from({ length: 9 }, (_, i) => `file${i}`);

describe("Inbox list with more files than the queue runs at once", () => {
  it("lists files under Today before they start", () => {
    const list = openList(todayFilter);
    ids.forEach(id => manager.startTracking(id, id));
    ids.slice(0, 5).forEach(id => {
      manager.setStatus(id, "processing");
      manager.addAction(id, Action.VALIDATE);
    });
    list.poll();
    expect(list.shown()).toEqual(ids);
  });

  it("follows records that change in place", () => {
    const list = openList({ ...todayFilter, status: "completed" });
    ids.forEach(id => manager.startTracking(id, id));
    list.poll();
    expect(list.shown()).toEqual([]);

    ids.forEach(id => manager.setStatus(id, "completed"));
    list.poll();
    expect(list.shown()).toEqual(ids);
  });
});

describe("createRecordsWatcher", () => {
  it("reports each in-place change once, and nothing in between", () => {
    const { poll } = openList(todayFilter);
    manager.startTracking("a", "a");
    expect(poll()).toBe(true);
    expect(poll()).toBe(false);

    const changes = [
      () => manager.setStatus("a", "processing"),
      () => manager.addAction("a", Action.RENAME),
      () => manager.completeAction("a", Action.RENAME_DONE),
      () => manager.setNewName("a", "b"),
      () => manager.setNewName("a", "c"),
      () => manager.setTags("a", ["#x"]),
      () => manager.setTags("a", ["#y"]),
      () => manager.setFormatted("a", true),
      () => manager.markUndone("a", "Inbox/a.md"),
      () => manager.dismissRecord("a"),
    ];
    for (const change of changes) {
      change();
      expect(poll()).toBe(true);
      expect(poll()).toBe(false);
    }
  });

  it("copes with a TFile, which refers back to its folder", () => {
    const { poll } = openList(todayFilter);
    const folder: { children: unknown[] } = { children: [] };
    const file = { path: "a.md", basename: "a", parent: folder };
    folder.children.push(file);
    manager.startTracking("a", "a");
    poll();

    manager.setFile("a", file as never);
    expect(poll()).toBe(true);
    file.path = "Notes/a.md";
    expect(poll()).toBe(true);
    expect(poll()).toBe(false);
  });
});

describe("filterRecords", () => {
  const shown = (filter: Partial<Parameters<typeof filterRecords>[1]>) =>
    filterRecords(manager.getAllRecords(), { ...todayFilter, ...filter }).map(
      r => r.id
    );

  it("dates a file that has not started by when it was queued", () => {
    manager.startTracking("a", "a");
    jest.setSystemTime(new Date("2026-12-26T10:00:00"));
    expect(shown({ dateRange: on("2026-12-26") })).toEqual([]);
    expect(shown({ dateRange: on(TODAY) })).toEqual(["a"]);

    // Found again after a restart
    manager.startTracking("a", "a");
    expect(shown({ dateRange: on("2026-12-26") })).toEqual(["a"]);
  });

  it("dates older records by their logs", () => {
    manager.startTracking("a", "a");
    const record = manager.getRecord("a")!;
    record.queuedAt = undefined;
    record.logs[Action.COMPLETED] = { timestamp: `${YESTERDAY} 23:59:59` };
    expect(shown({})).toEqual([]);
    expect(shown({ dateRange: on(YESTERDAY) })).toEqual(["a"]);
    expect(shown({ dateRange: null })).toEqual(["a"]);
  });

  it("finds a file that has not started by name", () => {
    manager.startTracking("a", "Biology lecture");
    manager.startTracking("b", "Shopping");
    expect(shown({ searchQuery: "lect bio" })).toEqual(["a"]);
  });

  it("leaves undone runs out of a status filter", () => {
    manager.startTracking("a", "a");
    manager.setStatus("a", "completed");
    manager.markUndone("a", "Inbox/a.md");
    expect(shown({ status: "completed" })).toEqual([]);
    expect(shown({})).toEqual(["a"]);
  });
});
