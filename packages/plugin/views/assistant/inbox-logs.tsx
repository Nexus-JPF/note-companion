import * as React from "react";
import {
  Action,
  FileRecord,
  FileStatus,
} from "../../inbox/services/record-manager";
import { Search, ChevronDown, ChevronRight } from "lucide-react";

import { usePlugin } from "./provider";
import { Inbox } from "../../inbox";
import { TFile, Notice } from "obsidian";
import { ProcessingTimeline } from "./organizer/components/processing-timeline";
import { UndoButton } from "./organizer/components/undo-button";
import { RecentIssuesPanel } from "./inbox-logs/recent-issues-panel";
import { MissingKeyBanner } from "./inbox-logs/missing-key-banner";
import {
  DateFilter,
  DateRange,
  getToday,
  resolveDateRange,
} from "./inbox-logs/date-range";
import { getMediaKind, getStepDoneAt } from "./inbox-logs/record-steps";
import { tw } from "../../lib/utils";

// Add this helper component for the filename display
const FileNameDisplay: React.FC<{ record: FileRecord }> = ({ record }) => {
  // Undo gives the note its original name back
  const hasNewName =
    !record.undone && record.newName && record.originalName !== record.newName;

  if (!hasNewName) {
    return (
      <span className="text-[--text-accent]">
        {record.originalName || "No file"}
      </span>
    );
  }

  return (
    // Plain inline text, so a long name wraps across the full width instead of
    // being squeezed into a column beside the old one
    <span className={tw("min-w-0 break-words")}>
      <span className="text-[--text-muted] line-through">
        {record.originalName}
      </span>
      <span className="text-[--text-muted]"> → </span>
      <span className="text-[--text-accent]">{record.newName}</span>
    </span>
  );
};

// Helper function to extract error summary from FileRecord
const getErrorSummary = (record: FileRecord): string | null => {
  if (record.status !== "error") {
    return null;
  }

  // Search through logs for entries with error property
  for (const logEntry of Object.values(record.logs)) {
    if (logEntry.error) {
      const errorMessage = logEntry.error.message;
      // Truncate to ~50 characters if needed
      if (errorMessage.length > 50) {
        return errorMessage.substring(0, 47) + "...";
      }
      return errorMessage;
    }
  }

  return null;
};

// Add this component for essential information display
const EssentialInfoDisplay: React.FC<{ record: FileRecord }> = ({ record }) => {
  const plugin = usePlugin();
  const hasRename = record.newName && record.originalName !== record.newName;
  const hasMove = record.newPath;

  const formatTimestamp = (ts: string | null): string =>
    ts ? window.moment(ts).format("HH:mm:ss") : "";

  // Extraction also counts as done when it is turned off, so check the setting
  const mediaKind = getMediaKind(record);
  const extractedAt = getStepDoneAt(record, Action.EXTRACT);
  const hasTranscribedAudio =
    mediaKind === "audio" &&
    !!extractedAt &&
    plugin.settings.enableAudioTranscription;
  const hasProcessedImage =
    mediaKind === "image" &&
    !!extractedAt &&
    plugin.settings.enableImageDescription;

  const youtubeTimestamp = getStepDoneAt(record, Action.FETCH_YOUTUBE);
  const hasYouTubeTranscript = !!youtubeTimestamp;

  const hasFormatted = record.formatted;

  if (
    !hasRename &&
    !hasMove &&
    !hasTranscribedAudio &&
    !hasProcessedImage &&
    record.tags.length === 0 &&
    !hasYouTubeTranscript &&
    !hasFormatted
  ) {
    return null;
  }

  return (
    <div className={tw("space-y-1 text-xs")}>
      {hasRename && (
        <div>
          Renamed as{" "}
          <span
            className="text-[--text-accent] cursor-pointer hover:underline"
            onClick={() => {
              if (record.file) {
                void plugin.app.workspace.getLeaf().openFile(record.file);
              } else {
                const filePath = record.newPath
                  ? `${record.newPath}/${record.newName || record.originalName}`
                  : record.newName || record.originalName;
                const file = plugin.app.vault.getAbstractFileByPath(filePath);
                if (file instanceof TFile) {
                  void plugin.app.workspace.getLeaf().openFile(file);
                } else {
                  new Notice("File not found");
                }
              }
            }}
          >
            {record.newName}
          </span>{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(getStepDoneAt(record, Action.RENAME))}
          </span>
        </div>
      )}

      {hasMove && (
        <div>
          Moved to{" "}
          <span
            className="text-[--text-accent] cursor-pointer hover:underline"
            onClick={() => {
              if (record.file) {
                void plugin.app.workspace.getLeaf().openFile(record.file);
              } else {
                // Try to construct path from newPath and newName/originalName
                const fileName = record.newName || record.originalName;
                const filePath = record.newPath
                  ? `${record.newPath}/${fileName}${
                      fileName.endsWith(".md") ? "" : ".md"
                    }`
                  : fileName;
                const file = plugin.app.vault.getAbstractFileByPath(filePath);
                if (file instanceof TFile) {
                  void plugin.app.workspace.getLeaf().openFile(file);
                } else {
                  new Notice("File not found");
                }
              }
            }}
          >
            {record.newPath}
          </span>{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(getStepDoneAt(record, Action.MOVING))}
          </span>
        </div>
      )}

      {hasTranscribedAudio && (
        <div>
          Transcribed audio{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(extractedAt)}
          </span>
        </div>
      )}

      {hasProcessedImage && (
        <div>
          Processed image{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(extractedAt)}
          </span>
        </div>
      )}

      {hasFormatted && (
        <div>
          Note formatted as{" "}
          <span
            className="text-[--text-accent] cursor-pointer hover:underline"
            onClick={() => {
              // Open the template file when clicked
              if (record.classification) {
                const templatePath = `${plugin.settings.templatePaths}/${record.classification}.md`;
                const templateFile =
                  plugin.app.vault.getAbstractFileByPath(templatePath);
                if (templateFile instanceof TFile) {
                  void plugin.app.workspace
                    .getLeaf()
                    .openFile(templateFile);
                } else {
                  // If template file not found, show notification
                  new Notice(`Template file not found: ${templatePath}`);
                }
              }
            }}
          >
            {record.classification || "document"}
          </span>{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(getStepDoneAt(record, Action.FORMATTING))}
          </span>
        </div>
      )}

      {record.tags.length > 0 && (
        <div>Added tags: {record.tags.join(", ")}</div>
      )}

      {hasYouTubeTranscript && (
        <div>
          Extracted YouTube transcript{" "}
          <span className="text-[--text-faint] tabular-nums">
            {formatTimestamp(youtubeTimestamp)}
          </span>
        </div>
      )}
    </div>
  );
};

// Helper function to get queue position
function getQueuePosition(record: FileRecord): { position: number; total: number } | null {
  try {
    const inbox = Inbox.getInstance();
    const allRecords = inbox.getAllFiles();
    const queued = allRecords.filter((r) => r.status === "queued");
    const processing = allRecords.filter((r) => r.status === "processing");

    if (record.status === "queued") {
      const position = queued.findIndex((r) => r.id === record.id) + 1;
      const total = queued.length + processing.length;
      return total > 1 ? { position, total } : null;
    }
    if (record.status === "processing") {
      const position = queued.length + processing.findIndex((r) => r.id === record.id) + 1;
      const total = queued.length + processing.length;
      return total > 1 ? { position, total } : null;
    }
    return null;
  } catch {
    // Silently handle errors (Inbox might not be initialized)
    return null;
  }
}

// Main file card component - compressed, dense list item
function FileCard({ record }: { record: FileRecord }) {
  const plugin = usePlugin();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [, redraw] = React.useReducer((n: number) => n + 1, 0);
  const errorSummary = getErrorSummary(record);
  const queuePosition = getQueuePosition(record);

  // Check if there's content to show when expanded
  const hasExpandableContent =
    record.status === "processing" ||
    record.status === "completed" ||
    record.status === "error";

  return (
    <div className="border-b border-[--background-modifier-border] hover:bg-[--background-modifier-hover]">
      <div
        className="px-3 py-2 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* Compact header - single line */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* Expand/collapse chevron - only show if there's expandable content */}
            {hasExpandableContent && (
              <div className="flex-shrink-0">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-[--text-muted]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[--text-muted]" />
                )}
              </div>
            )}
            <div
              className="cursor-pointer flex items-center gap-2 flex-1 min-w-0"
              onClick={e => {
                e.stopPropagation();
                if (record.file) {
                  // Open the actual file if it exists
                  void plugin.app.workspace.getLeaf().openFile(record.file);
                } else {
                  // Fallback: try to open by path if file reference is missing
                  const filePath = record.newPath
                    ? `${record.newPath}/${
                        record.newName || record.originalName
                      }`
                    : record.originalName;
                  const file = plugin.app.vault.getAbstractFileByPath(filePath);
                  if (file instanceof TFile) {
                    void plugin.app.workspace.getLeaf().openFile(file);
                  } else {
                    new Notice("File not found or has been moved");
                  }
                }
              }}
            >
              <StatusBadge status={record.undone ? "undone" : record.status} />
              <FileNameDisplay record={record} />
              {queuePosition && (
                <span className="text-[--text-muted] text-xs">
                  (Queue: {queuePosition.position}/{queuePosition.total})
                </span>
              )}
              {errorSummary && (
                <span className="text-[--text-error] text-xs truncate">
                  • {errorSummary}
                </span>
              )}
              {/* While it can be processed again, the button says it */}
              {record.undone && !record.undonePath && (
                <span className="text-[--text-faint] text-xs flex-shrink-0">
                  undone
                </span>
              )}
              {record.dismissed && (
                <span className="text-[--text-faint] text-xs flex-shrink-0">
                  dismissed
                </span>
              )}
            </div>
          </div>
          <UndoButton record={record} plugin={plugin} onChange={redraw} />
        </div>

        {/* Essential info - only when expanded */}
        {isExpanded && (
          <div
            // Lines up with the file name; clicks in here do not fold the row
            className={tw("mt-2 pl-6 space-y-3 cursor-default")}
            onClick={e => e.stopPropagation()}
          >
            <EssentialInfoDisplay record={record} />

            {/* Processing Timeline */}
            {(record.status === "processing" ||
              record.status === "completed" ||
              record.status === "error") && (
              <ProcessingTimeline record={record} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const getStatusColor = (status: FileStatus | "undone"): string => {
  switch (status) {
    case "completed":
      return "bg-[--text-success]";
    case "error":
      return "bg-[--text-error]";
    case "processing":
      return "bg-[--text-accent]";
    default:
      return "bg-[--text-muted]";
  }
};

// Status badge component
const StatusBadge: React.FC<{ status: FileStatus | "undone" }> = ({ status }) => (
  <span className="inline-flex items-center">
    <span className="sr-only">{status}</span>
    <span
      className={tw("w-2 h-2 rounded-full", getStatusColor(status))}
      aria-hidden="true"
    />
  </span>
);

const SUMMARY_STATUSES: FileStatus[] = [
  "queued",
  "processing",
  "completed",
  "error",
  "bypassed",
];

// One line of counts. The dots match the ones in the file list below, and
// statuses with nothing in them fade back.
const InboxAnalytics: React.FC<{
  analytics: ReturnType<typeof Inbox.prototype.getAnalytics>;
}> = ({ analytics }) => (
  <div className={tw("flex flex-wrap gap-x-4 gap-y-1 px-3 py-2 text-xs")}>
    {SUMMARY_STATUSES.map(status => {
      const count = analytics.byStatus[status] || 0;
      return (
        <div
          key={status}
          className={tw("flex items-center gap-1.5 whitespace-nowrap")}
        >
          <span
            className={tw(
              "w-2 h-2 rounded-full",
              count > 0
                ? getStatusColor(status)
                : "bg-[--background-modifier-border]"
            )}
            aria-hidden="true"
          />
          <span className={tw("capitalize text-[--text-muted]")}>{status}</span>
          <span
            className={tw(
              "tabular-nums",
              count > 0
                ? "font-semibold text-[--text-normal]"
                : "text-[--text-muted]"
            )}
          >
            {count}
          </span>
        </div>
      );
    })}
  </div>
);

// Enhanced date filter component
const DateFilterSelect: React.FC<{
  value: DateFilter;
  onChange: (filter: DateFilter) => void;
  today: string;
}> = ({ value, onChange, today }) => {
  const ranges: Array<{ value: DateRange; label: string }> = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "last7days", label: "Last 7 days" },
    { value: "last30days", label: "Last 30 days" },
    { value: "custom", label: "Pick date" },
    { value: "all", label: "All time" },
  ];

  return (
    <>
      <select
        value={value.range}
        onChange={e => {
          const range = e.target.value as DateRange;
          // A picked date stays put; only the named ranges follow today
          onChange(range === "custom" ? { range, customDate: today } : { range });
        }}
        className="dropdown"
        aria-label="Filter by date"
      >
        {ranges.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {/* Calendar picker - only shown when 'custom' is selected */}
      {value.range === "custom" && (
        <input
          type="date"
          value={value.customDate ?? today}
          onChange={e =>
            onChange({ range: "custom", customDate: e.target.value })
          }
          max={today}
          aria-label="Date"
        />
      )}
    </>
  );
};

// Update SearchBar props
interface SearchBarProps {
  onSearch: (query: string) => void;
  onStatusFilter: (status: FileStatus | "") => void;
  onDateFilter: (filter: DateFilter) => void;
  selectedStatus: FileStatus | "";
  dateFilter: DateFilter;
  today: string;
}

// Update SearchBar component
const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onStatusFilter,
  onDateFilter,
  selectedStatus,
  dateFilter,
  today,
}) => {
  const [searchQuery, setSearchQuery] = React.useState("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch(query);
  };

  const statuses: Array<FileStatus | ""> = [
    "",
    "queued",
    "processing",
    "completed",
    "error",
    "bypassed",
  ];

  return (
    <div className={tw("space-y-2")}>
      <div className={tw("flex items-center gap-2")}>
        <Search className={tw("w-4 h-4 flex-shrink-0 text-[--text-muted]")} />
        <input
          type="text"
          placeholder="Search files, tags, or actions..."
          aria-label="Search files, tags, or actions"
          value={searchQuery}
          onChange={handleSearchChange}
          className={tw("flex-1 min-w-0")}
        />
      </div>

      {/* "dropdown" is Obsidian's own select style, arrow included */}
      <div className={tw("flex flex-wrap items-center gap-2")}>
        <select
          value={selectedStatus}
          onChange={e => onStatusFilter(e.target.value as FileStatus | "")}
          className="dropdown"
          aria-label="Filter by status"
        >
          {statuses.map(status => (
            <option key={status} value={status}>
              {status
                ? status.charAt(0).toUpperCase() + status.slice(1)
                : "All statuses"}
            </option>
          ))}
        </select>
        <DateFilterSelect
          value={dateFilter}
          onChange={onDateFilter}
          today={today}
        />
      </div>
    </div>
  );
};

// Main component
export const InboxLogs: React.FC = () => {
  const plugin = usePlugin();
  const [records, setRecords] = React.useState<FileRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = React.useState<FileRecord[]>(
    []
  );
  const [analytics, setAnalytics] =
    React.useState<ReturnType<typeof Inbox.prototype.getAnalytics>>();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<FileStatus | "">("");
  const [dateFilter, setDateFilter] = React.useState<DateFilter>({
    range: "today",
  });
  // Refreshed by the poll below, so "Today" rolls over at midnight
  const [today, setToday] = React.useState(getToday);
  const dateRange = React.useMemo(
    () => resolveDateRange(dateFilter, today),
    [dateFilter, today]
  );

  // Memoize filterRecords to prevent recreation on every render
  const filterRecords = React.useCallback(
    (records: FileRecord[]) => {
      return records.filter(record => {
        const matchesSearch = searchQuery
          .toLowerCase()
          .split(" ")
          .every(
            term =>
              record.file?.basename.toLowerCase().includes(term) ||
              record?.tags.some(tag => tag.toLowerCase().includes(term)) ||
              Object.keys(record.logs).some(action =>
                action.toLowerCase().includes(term)
              ) ||
              record.classification?.toLowerCase().includes(term)
          );

        // Undone runs are not counted as completed, so do not list them as such
        const matchesStatus =
          !statusFilter || (record.status === statusFilter && !record.undone);

        const matchesDate =
          !dateRange ||
          Object.values(record.logs).some(log => {
            const logDate = window.moment(log.timestamp);
            return logDate.isBetween(
              window.moment(dateRange.startDate).startOf("day"),
              window.moment(dateRange.endDate).endOf("day"),
              "day",
              "[]"
            );
          });

        return matchesSearch && matchesStatus && matchesDate;
      });
    },
    [searchQuery, statusFilter, dateRange]
  );

  // Add a function to check if records have changed
  const haveRecordsChanged = (
    oldRecords: FileRecord[],
    newRecords: FileRecord[]
  ) => {
    if (oldRecords.length !== newRecords.length) return true;

    return newRecords.some((newRecord, index) => {
      const oldRecord = oldRecords[index];
      return (
        newRecord.status !== oldRecord.status ||
        newRecord.tags.length !== oldRecord.tags.length ||
        Object.keys(newRecord.logs).length !==
          Object.keys(oldRecord.logs).length ||
        newRecord.newName !== oldRecord.newName ||
        newRecord.newPath !== oldRecord.newPath
      );
    });
  };

  // Update filtered records when filters change
  React.useEffect(() => {
    setFilteredRecords(filterRecords(records));
  }, [filterRecords, records]);

  // Fetch data periodically
  React.useEffect(() => {
    const fetchData = () => {
      setToday(getToday());

      const newFiles = plugin.inbox.getAllFiles();
      const newAnalytics = plugin.inbox.getAnalytics();

      // Only update if something has changed
      if (haveRecordsChanged(records, newFiles)) {
        setRecords(newFiles);
      }

      // Update analytics only if they've changed
      if (JSON.stringify(analytics) !== JSON.stringify(newAnalytics)) {
        setAnalytics(newAnalytics);
      }
    };

    fetchData();
    const intervalId = window.setInterval(fetchData, 1000);
    return () => window.clearInterval(intervalId);
  }, [plugin.inbox, records, analytics]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleStatusFilter = (status: FileStatus | "") => {
    setStatusFilter(status);
  };

  const handleDateFilter = (filter: DateFilter) => {
    setDateFilter(filter);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Analytics - compact, no padding */}
      {analytics && (
        <div className="border-b border-[--background-modifier-border]">
          <InboxAnalytics analytics={analytics} />
        </div>
      )}

      <MissingKeyBanner plugin={plugin} />

      {/* Recent Issues Panel - NEW */}
      <RecentIssuesPanel plugin={plugin} />

      {/* Search bar - flush */}
      <div className="border-b border-[--background-modifier-border] px-3 py-2">
        <SearchBar
          onSearch={handleSearch}
          onStatusFilter={handleStatusFilter}
          onDateFilter={handleDateFilter}
          selectedStatus={statusFilter}
          dateFilter={dateFilter}
          today={today}
        />
      </div>

      {/* Date indicator - minimal */}
      {dateRange && (
        <div className="text-xs text-[--text-muted] px-3 py-1 border-b border-[--background-modifier-border]">
          {dateFilter.range === "custom" ? (
            <>{window.moment(dateRange.startDate).format("MMM D, YYYY")}</>
          ) : (
            <>
              {window.moment(dateRange.startDate).format("MMM D")}
              {dateRange.startDate !== dateRange.endDate &&
                ` - ${window.moment(dateRange.endDate).format("MMM D")}`}
            </>
          )}
        </div>
      )}

      {/* File list - dense, flush edges */}
      <div className="flex-1 overflow-y-auto">
        {filteredRecords.map(record => (
          <FileCard key={record.id} record={record} />
        ))}
        {filteredRecords.length === 0 && (
          <div className="flex items-center justify-center h-32 text-xs text-[--text-muted]">
            {records.length === 0 ? "No records found" : "No matching records"}
          </div>
        )}
      </div>
    </div>
  );
};
