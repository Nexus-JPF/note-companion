import * as React from "react";
import { tw } from "@/lib/utils";
import { RotateCcw, Undo2 } from "lucide-react";
import {
  FileRecord,
  RecordManager,
} from "../../../../inbox/services/record-manager";
import { undoProcessing, UndoError } from "../../../../inbox/undo";
import { Inbox } from "../../../../inbox";
import { Notice, TFile } from "obsidian";
import FileOrganizer from "../../../../index";

interface UndoButtonProps {
  record: FileRecord;
  plugin: FileOrganizer;
  /** Called after the record changed, so the row can redraw. */
  onChange: () => void;
}

/** Undo for a processed note; "Process again" once it has been undone. */
export const UndoButton: React.FC<UndoButtonProps> = ({ record, plugin, onChange }) => {
  const [isUndoing, setIsUndoing] = React.useState(false);

  const handleUndo = async () => {
    setIsUndoing(true);
    try {
      await undoProcessing({
        app: plugin.app,
        recordManager: RecordManager.getInstance(plugin.app),
        record,
        pathToWatch: plugin.settings.pathToWatch,
      });
      new Notice(
        `Moved ${record.originalName} back to the inbox. It stays there until you choose "Process again".`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (error instanceof UndoError) {
        new Notice(`Cannot undo: ${message}`);
      } else {
        console.error("Error undoing file movement:", error);
        new Notice(`Failed to undo: ${message}`);
      }
    } finally {
      setIsUndoing(false);
      onChange();
    }
  };

  const handleProcessAgain = () => {
    const file =
      record.undonePath &&
      plugin.app.vault.getAbstractFileByPath(record.undonePath);
    if (file instanceof TFile) {
      Inbox.getInstance().enqueueFile(file);
    } else {
      new Notice("The note is no longer in the inbox");
    }
    onChange();
  };

  // The row behind these buttons expands on click
  const onClick = (action: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    action();
  };

  if (record.undone) {
    if (!record.undonePath) return null;
    return (
      <button
        onClick={onClick(handleProcessAgain)}
        className="nc-quiet-button"
        title="Run this note through the inbox again"
      >
        <RotateCcw className={tw("w-3 h-3")} />
        Process again
      </button>
    );
  }

  if (!RecordManager.getInstance(plugin.app).canUndo(record)) {
    return null;
  }

  return (
    <button
      onClick={onClick(() => { void handleUndo(); })}
      disabled={isUndoing}
      className="nc-quiet-button"
      title="Move the note back to the inbox without processing it again"
    >
      <Undo2 className={tw("w-3 h-3", isUndoing && "animate-spin")} />
      {isUndoing ? "Undoing..." : "Undo"}
    </button>
  );
};
