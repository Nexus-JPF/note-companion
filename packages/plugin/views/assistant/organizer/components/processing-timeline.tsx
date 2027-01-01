import * as React from "react";
import { tw } from "@/lib/utils";
import { Check, AlertCircle, Loader, Minus } from "lucide-react";
import { FileRecord } from "../../../../inbox/services/record-manager";
import {
  formatDuration,
  getRecordSteps,
  StepStatus,
} from "../../inbox-logs/record-steps";

interface ProcessingTimelineProps {
  record: FileRecord;
}

const StepIcon: React.FC<{ status: StepStatus }> = ({ status }) => {
  const size = "w-3 h-3 flex-shrink-0";
  switch (status) {
    case "completed":
      return <Check className={tw(size, "text-[--text-success]")} />;
    case "processing":
      return (
        <Loader className={tw(size, "text-[--interactive-accent] animate-spin")} />
      );
    case "error":
      return <AlertCircle className={tw(size, "text-[--text-error]")} />;
    case "skipped":
      return <Minus className={tw(size, "text-[--text-faint]")} />;
  }
};

/** One line per step: what ran, how long it took, when it finished. */
export const ProcessingTimeline: React.FC<ProcessingTimelineProps> = ({ record }) => {
  const steps = getRecordSteps(record);

  if (steps.length === 0) {
    return null;
  }

  const total = steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0);

  return (
    <div className={tw("text-xs")}>
      <div className={tw("flex items-center justify-between gap-2 pb-1 text-[--text-muted]")}>
        <span className={tw("font-semibold")}>Timeline</span>
        {record.status === "completed" && total > 0 && (
          <span className={tw("tabular-nums")}>{formatDuration(total)} total</span>
        )}
      </div>
      {steps.map(step => (
        <div key={step.action} className={tw("flex items-center gap-2 py-0.5")}>
          <StepIcon status={step.status} />
          <span
            className={tw(
              "flex-1 min-w-0 truncate",
              step.status === "error"
                ? "text-[--text-error]"
                : step.status === "skipped"
                ? "text-[--text-faint]"
                : "text-[--text-normal]"
            )}
          >
            {step.label}
            <span className={tw("sr-only")}> ({step.status})</span>
          </span>
          {step.durationMs && (
            <span className={tw("tabular-nums text-[--text-muted]")}>
              {formatDuration(step.durationMs)}
            </span>
          )}
          <span className={tw("w-16 text-right tabular-nums text-[--text-faint]")}>
            {step.status === "skipped"
              ? "Skipped"
              : window.moment(step.timestamp).format("HH:mm:ss")}
          </span>
        </div>
      ))}
    </div>
  );
};
