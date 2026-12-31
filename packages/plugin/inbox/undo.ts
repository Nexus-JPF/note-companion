import { App, TFile } from "obsidian";
import { normalizeInboxPath } from "./inbox-path";
import type { FileRecord, RecordManager } from "./services/record-manager";

/** A reason the user can act on; shown as is. */
export class UndoError extends Error {}

/**
 * Puts a processed note back in the inbox under its original name, and holds it
 * there: without the hold the inbox would pick it up as a new file and process
 * it all over again.
 */
export async function undoProcessing({
  app,
  recordManager,
  record,
  pathToWatch,
}: {
  app: App;
  recordManager: RecordManager;
  record: FileRecord;
  pathToWatch: string;
}): Promise<void> {
  const file = record.file;
  if (!(file instanceof TFile)) {
    throw new UndoError("file information missing");
  }

  const name = record.originalName.endsWith(".md")
    ? record.originalName
    : `${record.originalName}.md`;
  const targetPath = `${normalizeInboxPath(pathToWatch)}/${name}`;
  if (app.vault.getAbstractFileByPath(targetPath)) {
    throw new UndoError(`a file already exists at ${targetPath}`);
  }

  // Hold first: the move itself is what the inbox watcher reacts to
  recordManager.markUndone(record.id, targetPath);
  try {
    await app.fileManager.renameFile(file, targetPath);
  } catch (error) {
    recordManager.clearUndone(record.id);
    throw error;
  }

  // Remove the frontmatter tags line, if tags were written there
  if (record.tags?.length > 0) {
    const content = await app.vault.read(file);
    const tagPattern = new RegExp(
      `tags:\\s*\\[${record.tags.map(t => `"${t}"`).join(", ")}\\]`
    );
    const kept = content.split("\n").filter(line => !tagPattern.test(line));
    await app.vault.modify(file, kept.join("\n"));
  }
}
