import moment from "moment";
import { getToday, resolveDateRange } from "./date-range";

beforeAll(() => {
  (globalThis as unknown as { window: unknown }).window = { moment };
});

describe("resolveDateRange", () => {
  it("moves 'today' forward when the day changes", () => {
    const filter = { range: "today" } as const;
    expect(resolveDateRange(filter, "2026-12-25")).toEqual({
      startDate: "2026-12-25",
      endDate: "2026-12-25",
    });
    expect(resolveDateRange(filter, "2026-12-26")).toEqual({
      startDate: "2026-12-26",
      endDate: "2026-12-26",
    });
  });

  it("resolves relative ranges across a year boundary", () => {
    expect(resolveDateRange({ range: "yesterday" }, "2027-01-01")).toEqual({
      startDate: "2026-12-31",
      endDate: "2026-12-31",
    });
    expect(resolveDateRange({ range: "last7days" }, "2027-01-01")).toEqual({
      startDate: "2026-12-26",
      endDate: "2027-01-01",
    });
    expect(resolveDateRange({ range: "last30days" }, "2027-01-01")).toEqual({
      startDate: "2026-12-03",
      endDate: "2027-01-01",
    });
  });

  it("keeps a picked date fixed when the day changes", () => {
    const filter = { range: "custom", customDate: "2026-12-20" } as const;
    expect(resolveDateRange(filter, "2026-12-26")).toEqual({
      startDate: "2026-12-20",
      endDate: "2026-12-20",
    });
  });

  it("has no bounds for all time", () => {
    expect(resolveDateRange({ range: "all" }, "2026-12-25")).toBeNull();
  });
});

it("getToday returns the local day", () => {
  expect(getToday()).toBe(moment().format("YYYY-MM-DD"));
});
