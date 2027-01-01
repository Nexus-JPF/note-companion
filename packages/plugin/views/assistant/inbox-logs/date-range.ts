export type DateRange =
  | "today"
  | "yesterday"
  | "last7days"
  | "last30days"
  | "all"
  | "custom";

/**
 * What the user picked, not the dates it stands for. "Today" has to be worked
 * out when it is used: the panel can stay open for days.
 */
export interface DateFilter {
  range: DateRange;
  /** YYYY-MM-DD, only used when `range` is "custom". */
  customDate?: string;
}

/** First and last YYYY-MM-DD day, both included. */
export interface DayRange {
  startDate: string;
  endDate: string;
}

const DAY_FORMAT = "YYYY-MM-DD";

export function getToday(): string {
  return window.moment().format(DAY_FORMAT);
}

/**
 * The days covered by the filter, or null for all time.
 * `today` is a YYYY-MM-DD day in local time.
 */
export function resolveDateRange(
  { range, customDate }: DateFilter,
  today: string
): DayRange | null {
  const daysAgo = (days: number) =>
    window.moment(today).subtract(days, "days").format(DAY_FORMAT);

  switch (range) {
    case "today":
      return { startDate: today, endDate: today };
    case "yesterday":
      return { startDate: daysAgo(1), endDate: daysAgo(1) };
    case "last7days":
      return { startDate: daysAgo(6), endDate: today };
    case "last30days":
      return { startDate: daysAgo(29), endDate: today };
    case "custom": {
      const day = customDate || today;
      return { startDate: day, endDate: day };
    }
    case "all":
      return null;
  }
}
