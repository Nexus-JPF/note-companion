import type { App, TFile } from "obsidian";
import { ensureFolderExists, sanitizeContent } from "../fileUtils";
import { getErrorMessage } from "./api-json";
import type { PauseReason } from "./inbox-pause";
import { isMissingApiKeyError } from "./missing-api-key";
import { MIN_NOTE_BODY_CHARS, TEXT_NOTE_TIMEOUT_MS } from "./text-note-limits";

/**
 * The onboarding step that files a few of the user's own notes.
 *
 * Notes are moved directly and never pass through the inbox: the inbox would
 * ask the AI again, could pick another folder, and would also rename and tag
 * the note. Here, the folder the user approved is the only thing that changes.
 */

/** How many notes the user can sort in one go. Each costs one small AI request. */
export const MAX_OWN_NOTES = 5;
export const PRESELECTED_NOTES = 3;
export const MAX_SUGGESTED_NOTES = 8;

/** Smaller files have nothing to judge a folder by. */
const MIN_NOTE_BYTES = 20;

/** Daily notes are found by name and folder, so moving one breaks the link to its day. */
const DAILY_NOTE_NAME = /^\d{4}-\d{2}-\d{2}$/;

type FolderSuggestion = { folder: string };

export type RecommendFolders = (
  content: string,
  filePath: string,
  options: { signal: AbortSignal }
) => Promise<FolderSuggestion[]>;

export type NotePlan =
  | { status: "move"; file: TFile; from: string; to: string; folder: string; isNewFolder: boolean }
  /** Nothing to approve for this note; `message` says why. */
  | { status: "stay"; file: TFile; from: string; message: string }
  /** The AI request failed; trying again may work. */
  | { status: "failed"; file: TFile; from: string };

export type MovePlan = Extract<NotePlan, { status: "move" }>;

export type CompletedMove = { status: "moved"; file: TFile; from: string; to: string };

export type MoveResult =
  | CompletedMove
  | { status: "failed"; from: string; message: string };

/** "" is the vault root. */
export function folderOf(path: string): string {
  return path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
}

export function noteName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/, "");
}

function cleanFolder(folder: string): string {
  return folder
    .split("/")
    .map(part => part.trim())
    .filter(Boolean)
    .join("/");
}

function isExcludedFolder(folder: string, excludedFolders: string[]): boolean {
  return excludedFolders.some(raw => {
    const excluded = cleanFolder(raw);
    if (!excluded) return false; // "" or "/": the root itself holds candidates
    return folder === excluded || folder.startsWith(`${excluded}/`);
  });
}

/** Notes the user may pick, best suggestions first: unfiled ones at the root, then the most recent. */
export function findCandidateNotes(
  files: TFile[],
  options: { excludedFolders: string[]; excludedPaths?: string[] }
): TFile[] {
  const { excludedFolders, excludedPaths = [] } = options;
  if (excludedFolders.includes("*")) return [];
  return files
    .filter(
      file =>
        file.extension === "md" &&
        file.stat.size >= MIN_NOTE_BYTES &&
        !excludedPaths.includes(file.path) &&
        !file.path.endsWith(".excalidraw.md") &&
        !DAILY_NOTE_NAME.test(noteName(file.path)) &&
        !isExcludedFolder(folderOf(file.path), excludedFolders)
    )
    .sort((a, b) => {
      const byRoot = Number(folderOf(a.path) !== "") - Number(folderOf(b.path) !== "");
      return byRoot || b.stat.mtime - a.stat.mtime;
    });
}

/**
 * The first suggested folder a note can safely go to, or null. The AI's answer
 * is free text: it may name the inbox (which would process the note all over
 * again), a hidden folder, or an existing folder in another letter case.
 */
export function pickTargetFolder(
  suggestions: FolderSuggestion[],
  existingFolders: string[],
  excludedFolders: string[]
): { folder: string; isNewFolder: boolean } | null {
  for (const suggestion of suggestions) {
    const folder = cleanFolder(suggestion.folder ?? "");
    if (!folder) continue;
    if (folder.split("/").some(part => part.startsWith("."))) continue;
    const existing = existingFolders.find(
      path => path.toLowerCase() === folder.toLowerCase()
    );
    const target = existing ?? folder;
    if (
      isExcludedFolder(
        target.toLowerCase(),
        excludedFolders.map(path => path.toLowerCase())
      )
    ) {
      continue;
    }
    return { folder: target, isNewFolder: existing === undefined };
  }
  return null;
}

/** The account problem behind an error, in the inbox's terms; null for anything a retry might fix. */
export function accountProblem(error: unknown): PauseReason | null {
  if (isMissingApiKeyError(error)) return "missing_key";
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? error.status
      : undefined;
  if (status === 429) return "used_up_quota";
  if (status === 401) return "rejected_key";
  if (status === 403) return "ended_plan";
  return null;
}

async function withTimeout<T>(
  signal: AbortSignal,
  request: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener("abort", abort);
  const timer = window.setTimeout(abort, TEXT_NOTE_TIMEOUT_MS);
  try {
    return await request(controller.signal);
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

/** Asks where each note belongs. Reads the vault, never writes to it. */
export async function planMoves(options: {
  app: App;
  files: TFile[];
  recommendFolders: RecommendFolders;
  excludedFolders: string[];
  signal: AbortSignal;
}): Promise<{ plans: NotePlan[]; problem: PauseReason | null }> {
  const { app, files, recommendFolders, excludedFolders, signal } = options;
  let problem: PauseReason | null = null;

  const planOne = async (file: TFile): Promise<NotePlan> => {
    const from = file.path;
    const stay = (message: string): NotePlan => ({ status: "stay", file, from, message });
    try {
      const content = await sanitizeContent(await app.vault.read(file));
      const body = content.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();
      if (body.length < MIN_NOTE_BODY_CHARS) return stay("Too short to sort");

      const suggestions = await withTimeout(signal, requestSignal =>
        recommendFolders(content, from, { signal: requestSignal })
      );
      const existingFolders = app.vault.getAllFolders().map(folder => folder.path);
      const target = pickTargetFolder(suggestions, existingFolders, excludedFolders);
      if (!target) return stay("No fitting folder found");
      if (target.folder === folderOf(from)) return stay("Already in the right folder");

      const to = `${target.folder}/${from.slice(from.lastIndexOf("/") + 1)}`;
      if (await app.vault.adapter.exists(to)) {
        return stay(`${target.folder} already has a note with this name`);
      }
      return { status: "move", file, from, to, ...target };
    } catch (error) {
      problem = accountProblem(error) ?? problem;
      return { status: "failed", file, from };
    }
  };

  const plans = await Promise.all(files.map(planOne));
  return { plans, problem };
}

/** The moves the user has not declined. Asking again for folders never revives a declined note. */
export function approvedMoves(plans: NotePlan[], declined: ReadonlySet<TFile>): MovePlan[] {
  return plans.filter(
    (plan): plan is MovePlan => plan.status === "move" && !declined.has(plan.file)
  );
}

/** Moves a note, or throws a reason the user can read. Never overwrites and never picks another name. */
async function moveExactly(app: App, file: TFile, from: string, to: string): Promise<void> {
  if (file.path !== from || app.vault.getAbstractFileByPath(from) !== file) {
    throw new Error("The note was moved, renamed or deleted in the meantime");
  }
  if (await app.vault.adapter.exists(to)) {
    throw new Error("A note with this name is already there");
  }
  const folder = folderOf(to);
  if (folder) await ensureFolderExists(app, folder);
  await app.fileManager.renameFile(file, to);
}

/** Carries out the plans the user approved, exactly as shown. One failure does not stop the rest. */
export async function applyMoves(app: App, approved: MovePlan[]): Promise<MoveResult[]> {
  const results: MoveResult[] = [];
  for (const { file, from, to } of approved) {
    try {
      await moveExactly(app, file, from, to);
      results.push({ status: "moved", file, from, to });
    } catch (error) {
      results.push({ status: "failed", from, message: getErrorMessage(error) });
    }
  }
  return results;
}

/** Puts a moved note back where it was. Throws a readable reason if it cannot. */
export async function undoMove(app: App, move: CompletedMove): Promise<void> {
  await moveExactly(app, move.file, move.to, move.from);
}
