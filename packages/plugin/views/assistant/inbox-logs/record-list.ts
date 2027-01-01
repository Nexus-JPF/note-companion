import type {
  FileRecord,
  FileStatus,
} from "../../../inbox/services/record-manager";

export interface RecordFilter {
  searchQuery: string;
  status: FileStatus | "";
  /** First and last YYYY-MM-DD day, both included, or null for all time. */
  dateRange: { startDate: string; endDate: string } | null;
}

/**
 * Tells whether the records differ from the last call. RecordManager changes
 * its records in place, so an array kept from an earlier poll always looks the
 * same as the new one. This keeps a serialized copy to compare with instead.
 */
export function createRecordsWatcher(): (records: FileRecord[]) => boolean {
  let previous: string | undefined;
  return records => {
    const current = JSON.stringify(
      // A TFile points back at the whole vault; its path is what the list uses
      records.map(record => ({ ...record, file: record.file?.path }))
    );
    const changed = current !== previous;
    previous = current;
    return changed;
  };
}

function matchesSearch(record: FileRecord, searchQuery: string): boolean {
  const searchable = [
    // A waiting file has no `file` yet, only the name it was queued with
    record.originalName,
    record.newName,
    record.file?.basename,
    record.classification,
    ...record.tags,
    ...Object.keys(record.logs),
  ].map(text => text?.toLowerCase() ?? "");

  return searchQuery
    .toLowerCase()
    .split(" ")
    .every(term => searchable.some(text => text.includes(term)));
}

/** Days on which something happened to the file, being queued included. */
function getActiveDays(record: FileRecord): string[] {
  // Log timestamps are local time, "YYYY-MM-DD HH:mm:ss"
  const days = Object.values(record.logs).map(log => log.timestamp.slice(0, 10));
  if (record.queuedAt) {
    days.push(window.moment(record.queuedAt).format("YYYY-MM-DD"));
  }
  return days;
}

export function filterRecords(
  records: FileRecord[],
  { searchQuery, status, dateRange }: RecordFilter
): FileRecord[] {
  return records.filter(
    record =>
      matchesSearch(record, searchQuery) &&
      // Undone runs are not counted as completed, so do not list them as such
      (!status || (record.status === status && !record.undone)) &&
      (!dateRange ||
        getActiveDays(record).some(
          day => day >= dateRange.startDate && day <= dateRange.endDate
        ))
  );
}
