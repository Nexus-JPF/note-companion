import { normalizePath, TFile } from "obsidian";
import type FileOrganizer from "../index";
import { logger } from "../services/logger";
import {
  buildStudySource,
  countSkippedQuizQuestions,
  finishStudyContent,
  findStudyNoteLinkTarget,
  studyNoteSource,
  withStudyNoteLink,
  hasEnoughToStudy,
  isMindMapTemplate,
  studyNoteBasename,
  withSourceProperty,
  withStudyLimits,
} from "../inbox/study-note";
import { limitMindMapBranches } from "./mind-map";
import { studyNoteProgress } from "./study-note-progress";
import { measureFormatContentTokens } from "../inbox/services/youtube-service";

/**
 * Generates a study note (flashcards, quiz...) from a lecture note and links
 * the two. Writes the new note next to the lecture, with no split view and no
 * audio embed or transcript. Returns null when there is too little to study
 * from; throws with a user-readable message when generation fails.
 */
export async function createStudyNote(
  plugin: FileOrganizer,
  sourceFile: TFile,
  template: string,
  options: {
    replace?: TFile;
    /** Called while the answer streams in, with what it holds so far ("3 branches"); empty before the first one. */
    onProgress?: (detail: string) => void;
  } = {}
): Promise<TFile | null> {
  const { app, settings } = plugin;

  const source = buildStudySource(await app.vault.read(sourceFile));
  if (!hasEnoughToStudy(source)) {
    logger.info("Skipping study note: not enough content", { file: sourceFile.path });
    return null;
  }

  const tokens = await measureFormatContentTokens(source);
  if (tokens > settings.maxFormattingTokens) {
    throw new Error(
      `the content is too large (${tokens} tokens). Increase the formatting token limit in settings`
    );
  }

  const instructions = await plugin.getTemplateInstructions(template);
  if (!instructions) {
    throw new Error(`the template "${template}" was not found`);
  }

  let lastProgress = "";
  const reportProgress = (partial: string) => {
    if (!options.onProgress) return;
    const detail = studyNoteProgress(template, partial, sourceFile.basename);
    if (detail === lastProgress) return;
    lastProgress = detail;
    try {
      options.onProgress(detail);
    } catch (error: unknown) {
      // Progress is cosmetic: a failing notice must not fail the note.
      logger.warn("Study note progress update failed", { file: sourceFile.path, error });
    }
  };
  const generate = (extra = "") => {
    reportProgress("");
    return plugin.formatStream(
      source,
      withStudyLimits(instructions, template, source) + extra,
      plugin.getServerUrl(),
      settings.API_KEY,
      reportProgress,
      { purpose: "study-note" }
    );
  };
  let generated = await generate();
  if (isMindMapTemplate(template)) {
    generated = await limitMindMapBranches({
      outline: plugin.cleanupTagsInContent(generated).trim(),
      title: sourceFile.basename,
      regenerate: async message => plugin.cleanupTagsInContent(await generate(`\n\n${message}`)).trim(),
      onWarn: (message, detail) => logger.warn(message, { file: sourceFile.path, detail }),
    });
  }
  const cleaned = plugin.cleanupTagsInContent(generated).trim();
  const skipped = countSkippedQuizQuestions(cleaned);
  if (skipped > 0) {
    logger.warn("Quiz questions left in the model's option order", { file: sourceFile.path, skipped });
  }
  const content = finishStudyContent(cleaned, template, {
    title: sourceFile.basename,
    quizSource: {
      source,
      sourceBasename: sourceFile.basename,
      onError: error =>
        logger.warn("Quiz source links failed; questions kept without links", { file: sourceFile.path, error }),
      onLinks: ({ kept, dropped }) => {
        if (kept + dropped > 0) logger.info("Quiz source links", { file: sourceFile.path, kept, dropped });
      },
    },
  });
  if (!content) throw new Error("the AI returned an empty note");

  if (options.replace) {
    // Regenerate in place so the link and any backlinks stay valid.
    await app.vault.modify(options.replace, withSourceProperty(content, sourceFile.basename));
    return options.replace;
  }

  const basename = studyNoteBasename(sourceFile.basename, template);
  const folder = sourceFile.parent?.path ?? "";
  const pathFor = (suffix: string) =>
    normalizePath(`${folder === "/" ? "" : folder}/${basename}${suffix}.md`);
  let path = pathFor("");
  for (let n = 2; await app.vault.adapter.exists(path); n++) {
    if (n > 100) throw new Error("could not find a free file name");
    path = pathFor(` ${n}`);
  }

  const created = await app.vault.create(
    path,
    withSourceProperty(content, sourceFile.basename)
  );

  await app.vault.process(sourceFile, data => withStudyNoteLink(data, template, created.basename));

  return created;
}

/**
 * The study note of this format already linked from the source note, or null
 * when there is no link, it points at a file that no longer exists, or that
 * file was not generated from this note.
 */
export async function findExistingStudyNote(
  plugin: FileOrganizer,
  sourceFile: TFile,
  template: string
): Promise<TFile | null> {
  const { app } = plugin;
  const target = findStudyNoteLinkTarget(await app.vault.read(sourceFile), template);
  if (!target) return null;
  const file = app.metadataCache.getFirstLinkpathDest(target, sourceFile.path);
  if (!file) return null;
  // The link resolves by name across the vault, so make sure the file really
  // was generated from this note before offering to overwrite it.
  return studyNoteSource(await app.vault.read(file)) === sourceFile.basename ? file : null;
}
