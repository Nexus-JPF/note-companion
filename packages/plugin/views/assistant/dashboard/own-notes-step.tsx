import React, { useEffect, useRef, useState } from "react";
import { FuzzySuggestModal, Notice, type App, type TFile } from "obsidian";
import FileOrganizer from "../../../index";
import { tw } from "../../../lib/utils";
import { getErrorMessage } from "../../../lib/api-json";
import type { PauseReason } from "../../../lib/missing-api-key";
import {
  MAX_OWN_NOTES,
  MAX_SUGGESTED_NOTES,
  PRESELECTED_NOTES,
  applyMoves,
  approvedMoves,
  findCandidateNotes,
  folderOf,
  noteName,
  planMoves,
  undoMove,
  type CompletedMove,
  type MovePlan,
  type MoveResult,
  type NotePlan,
} from "../../../lib/organize-own-notes";

interface OwnNotesStepProps {
  plugin: FileOrganizer;
  /** The wizard's sample note, which is not one of the user's own. */
  sampleNote: TFile | null;
  /** The user approved moves, so the step has served its purpose. */
  onMove: () => void;
  onDone: () => void;
}

type Phase =
  | { name: "pick" }
  | { name: "checking" }
  | { name: "review"; plans: NotePlan[]; problem: PauseReason | null }
  | { name: "moving" }
  | { name: "moved"; results: MoveResult[] };

const PROBLEM_TEXT: Record<PauseReason, string> = {
  missing_key:
    "No license key is saved. Add yours in Settings → Note Companion. Your notes have not been changed.",
  used_up_quota:
    "Your AI allowance is used up, so we could not check every note. Your notes have not been changed.",
  rejected_key:
    "Your license key was not accepted. Check it in Settings → Note Companion. Your notes have not been changed.",
  ended_plan:
    "Your plan has ended, so we could not check your notes. Your notes have not been changed.",
};

class NotePicker extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    private readonly notes: TFile[],
    private readonly onPick: (note: TFile) => void
  ) {
    super(app);
    this.setPlaceholder("Choose a note…");
  }

  getItems(): TFile[] {
    return this.notes;
  }

  getItemText(note: TFile): string {
    return note.path;
  }

  onChooseItem(note: TFile): void {
    this.onPick(note);
  }
}

const folderLabel = (folder: string) => folder || "Vault root";

function NoteRow({
  name,
  detail,
  checkbox,
  action,
}: {
  name: string;
  detail: React.ReactNode;
  /** Makes the whole row a label for a checkbox. */
  checkbox?: { checked: boolean; disabled?: boolean; onChange: () => void };
  action?: React.ReactNode;
}) {
  const Row = checkbox ? "label" : "div";
  return (
    <Row
      className={tw(
        "flex items-center gap-2 py-1 border-b border-[--background-modifier-border] text-sm"
      )}
    >
      {checkbox && <input type="checkbox" {...checkbox} />}
      <span className={tw("flex-1 min-w-0")}>
        <span className={tw("block truncate")}>{name}</span>
        <span className={tw("block text-[--text-muted] break-words")}>{detail}</span>
      </span>
      {action}
    </Row>
  );
}

function toggled<T>(set: Set<T>, item: T): Set<T> {
  const next = new Set(set);
  if (!next.delete(item)) next.add(item);
  return next;
}

/** Lets the user sort a few of their own notes. Nothing moves until they approve it. */
export function OwnNotesStep({ plugin, sampleNote, onMove, onDone }: OwnNotesStepProps) {
  const { app } = plugin;

  const [excludedFolders] = useState(() => plugin.getFoldersOffLimitsForSorting());

  // Read once: the list must not shuffle under the user while the sample is being filed
  const [candidates] = useState(() =>
    findCandidateNotes(app.vault.getMarkdownFiles(), {
      excludedFolders,
      excludedPaths: sampleNote ? [sampleNote.path] : [],
    })
  );
  const [listed, setListed] = useState(() => candidates.slice(0, MAX_SUGGESTED_NOTES));
  const [picked, setPicked] = useState(
    () => new Set(candidates.slice(0, PRESELECTED_NOTES))
  );
  const [phase, setPhase] = useState<Phase>({ name: "pick" });
  /** Notes the user unticked in the preview. They stay unticked if we ask for folders again. */
  const [declined, setDeclined] = useState<Set<TFile>>(new Set());

  const checking = useRef<AbortController | null>(null);
  useEffect(() => () => checking.current?.abort(), []);

  const checkNotes = async () => {
    const controller = new AbortController();
    checking.current = controller;
    setPhase({ name: "checking" });
    const { plans, problem } = await planMoves({
      app,
      files: listed.filter(note => picked.has(note)),
      recommendFolders: (content, path, options) =>
        plugin.recommendFolders(content, path, options),
      excludedFolders,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;
    setPhase({ name: "review", plans, problem });
  };

  const moveNotes = async (moves: MovePlan[]) => {
    onMove();
    setPhase({ name: "moving" });
    setPhase({ name: "moved", results: await applyMoves(app, moves) });
  };

  const undo = async (move: CompletedMove) => {
    try {
      await undoMove(app, move);
      setPhase(current =>
        current.name === "moved"
          ? { ...current, results: current.results.filter(r => r !== move) }
          : current
      );
      new Notice(`Moved ${noteName(move.from)} back to ${folderLabel(folderOf(move.from))}.`);
    } catch (error) {
      new Notice(`Cannot undo: ${getErrorMessage(error)}`);
    }
  };

  const togglePicked = (note: TFile) => {
    setPicked(current => toggled(current, note));
    // Picking a note again is a fresh start for it
    setDeclined(current => (current.has(note) ? toggled(current, note) : current));
  };

  const pickAnother = () => {
    new NotePicker(
      app,
      candidates.filter(note => !listed.includes(note)),
      note => {
        setListed(current => (current.includes(note) ? current : [...current, note]));
        setPicked(current =>
          current.size < MAX_OWN_NOTES ? new Set(current).add(note) : current
        );
      }
    ).open();
  };

  const heading = (text: string) => (
    <div
      className={tw(
        "text-[--font-ui-smaller] font-semibold text-[--text-muted] uppercase"
      )}
    >
      {text}
    </div>
  );

  const skip = (label = "Skip for now") => (
    <button onClick={onDone} className={tw("nc-link-button is-muted")}>
      {label}
    </button>
  );

  if (candidates.length === 0) {
    return (
      <div className={tw("space-y-3")}>
        {heading("Now try it on your own notes")}
        <p className={tw("m-0")}>
          We found no notes to sort. Ignored folders, daily notes, drawings
          and very short notes are left out.
        </p>
        <button onClick={onDone} className={tw("mod-cta w-full")}>
          Continue
        </button>
      </div>
    );
  }

  if (phase.name === "pick" || phase.name === "checking") {
    const busy = phase.name === "checking";
    const full = picked.size >= MAX_OWN_NOTES;
    return (
      <div className={tw("space-y-3")}>
        {heading("Now try it on your own notes")}
        <p className={tw("m-0")}>
          Pick up to {MAX_OWN_NOTES} notes. We&apos;ll suggest a folder for
          each one, and nothing moves until you approve it.
        </p>
        <div>
          {listed.map(note => (
            <NoteRow
              key={note.path}
              name={noteName(note.path)}
              detail={folderLabel(folderOf(note.path))}
              checkbox={{
                checked: picked.has(note),
                disabled: busy || (full && !picked.has(note)),
                onChange: () => togglePicked(note),
              }}
            />
          ))}
        </div>
        {candidates.length > listed.length && (
          <button
            onClick={pickAnother}
            disabled={busy || full}
            className={tw("nc-quiet-button")}
          >
            Choose another note
          </button>
        )}
        <button
          onClick={() => {
            void checkNotes();
          }}
          disabled={busy || picked.size === 0}
          className={tw("mod-cta w-full")}
        >
          {busy ? "Finding folders..." : "Suggest folders"}
        </button>
        {skip()}
      </div>
    );
  }

  if (phase.name === "review") {
    const { plans, problem } = phase;
    const anyFailed = plans.some(p => p.status === "failed");
    const approved = approvedMoves(plans, declined);
    const anyMove = plans.some(p => p.status === "move");
    return (
      <div className={tw("space-y-3")}>
        {heading(anyMove ? "Check before anything moves" : "Nothing to move")}
        {anyMove && (
          <p className={tw("m-0")}>
            Untick any note you want to leave where it is. Notes keep their
            names. If a link depends on where a note is, Obsidian may update
            it.
          </p>
        )}
        {(problem || anyFailed) && (
          <div role="alert" className={tw("text-[--text-error] text-sm")}>
            {problem
              ? PROBLEM_TEXT[problem]
              : "We could not get a suggestion for every note. Check your connection and try again. Your notes have not been changed."}
          </div>
        )}
        <div>
          {plans.map(plan =>
            plan.status === "move" ? (
              <NoteRow
                key={plan.from}
                name={noteName(plan.from)}
                detail={
                  <>
                    {folderLabel(folderOf(plan.from))} →{" "}
                    <span className={tw("text-[--text-normal]")}>{plan.folder}</span>
                    {plan.isNewFolder && " (new folder)"}
                  </>
                }
                checkbox={{
                  checked: !declined.has(plan.file),
                  onChange: () => setDeclined(current => toggled(current, plan.file)),
                }}
              />
            ) : (
              <NoteRow
                key={plan.from}
                name={noteName(plan.from)}
                detail={plan.status === "stay" ? `${plan.message}. Stays where it is.` : "No suggestion"}
              />
            )
          )}
        </div>
        {anyMove && (
          <button
            onClick={() => {
              void moveNotes(approved);
            }}
            disabled={approved.length === 0}
            className={tw("mod-cta w-full")}
          >
            {approved.length === 1 ? "Move 1 note" : `Move ${approved.length} notes`}
          </button>
        )}
        <div className={tw("flex gap-2")}>
          {(problem === "used_up_quota" || problem === "ended_plan") && (
            <button onClick={() => plugin.openUpgradePlanModal("onboarding-wizard")}>Upgrade plan</button>
          )}
          {anyFailed && !problem && (
            <button
              onClick={() => {
                void checkNotes();
              }}
            >
              Try again
            </button>
          )}
          <button onClick={() => setPhase({ name: "pick" })}>Pick other notes</button>
        </div>
        {skip(anyMove ? "Skip without moving anything" : "Continue")}
      </div>
    );
  }

  if (phase.name === "moving") {
    return (
      <div className={tw("space-y-3")}>
        {heading("Moving your notes")}
      </div>
    );
  }

  const movedCount = phase.results.filter(r => r.status === "moved").length;
  return (
    <div className={tw("space-y-3")}>
      {heading(
        movedCount === 0
          ? "No notes were moved"
          : movedCount === 1
            ? "1 note moved"
            : `${movedCount} notes moved`
      )}
      <div>
        {phase.results.map(result => (
          <NoteRow
            key={result.from}
            name={noteName(result.from)}
            detail={
              result.status === "moved" ? (
                <>Now in {folderOf(result.to)}</>
              ) : (
                <span className={tw("text-[--text-error]")}>
                  Not moved. {result.message}.
                </span>
              )
            }
            action={
              result.status === "moved" && (
                <button
                  onClick={() => {
                    void undo(result);
                  }}
                  className={tw("nc-quiet-button")}
                >
                  Undo
                </button>
              )
            }
          />
        ))}
      </div>
      {movedCount > 0 && (
        <p className={tw("m-0 text-[--text-muted]")}>
          Undo works until you leave this screen.
        </p>
      )}
      <button onClick={onDone} className={tw("mod-cta w-full")}>
        Continue
      </button>
    </div>
  );
}
