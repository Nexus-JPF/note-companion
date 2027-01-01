import type { InboxNotificationLevel } from "./inbox/notification-level";
import type { SavedPauseReason } from "./lib/inbox-pause";

export class FileOrganizerSettings {

  API_KEY = "";
  isLicenseValid = false;
  useLogs = true;
  defaultDestinationPath = "_NoteCompanion/Processed";
  referencePath = "_NoteCompanion/References";
  attachmentsPath = "_NoteCompanion/Processed/Attachments";
  pathToWatch = "_NoteCompanion/Inbox";
  logFolderPath = "_NoteCompanion/Logs";
  backupFolderPath = "_NoteCompanion/Backups";
  templatePaths = "_NoteCompanion/Templates";
  bypassedFilePath = "_NoteCompanion/Bypassed";
  errorFilePath = "_NoteCompanion/Errors";
  syncFolderPath = "_NoteCompanion/Sync";
  recordingsFolderPath = "Recordings";

  // inbox settings
  useSimilarTags = true;
  enableDocumentClassification = false;
  /** Template applied to inbox audio instead of AI classification ("none" = off). */
  audioDefaultTemplate = "none";
  /** Save recorder output into the inbox so it is transcribed and formatted automatically. */
  sendRecordingsToInbox = false;
  /** Template used to also create a study note (e.g. flash_cards) from each transcribed recording ("none" = off). */
  studyNoteTemplate = "none";
  // not working atm
  enableFileRenaming = true;
  enableAttachmentProcessing = true;
  enableImageDescription = true;
  enableAudioTranscription = true;
  enablePdfTextExtraction = true;
  enableYouTubeTranscriptFetching = true;
  enableFolderRecommendation = true;
  enableBackupCreation = true;
  enableChatWebSearch = true;

  renameInstructions =
    "If document has a human readable name, use it. Otherwise, create a concise, descriptive name for the document based on its key content. Prioritize clarity and searchability, using specific terms that will make the document easy to find later. Avoid generic words and focus on unique, identifying elements.";
  usePro = true;
  useSimilarTagsInFrontmatter = false;
  enableAtomicNotes = false;
  ignoreFolders = [""];
  stagingFolder = ".notecompanion/staging";
  enableSelfHosting = false;
  selfHostingURL = "http://localhost:3010";

  useFolderEmbeddings = false;
  useVaultTitles = true;
  showLocalLLMInChat = false;
  customFolderInstructions = "";
  selectedModel: "gpt-4o-mini" | "llama3.2" = "gpt-4o-mini";
  customModelName = "llama3.2";
  tagScoreThreshold = 70;
  formatBehavior: "override" | "newFile" | "append" = "override";
  useInbox = true;
  /** @internal One-time migration flag; see loadSettings() in index.ts. */
  useInboxMigrated = false;
  /**
   * Why the server last refused the account, or null. Saved so a restart does
   * not send the first inbox file to Errors just to find out again.
   */
  inboxPauseReason: SavedPauseReason | null = null;
  imageInstructions =
    "For handwriting and whiteboards, preserve line breaks and list structure.";
  debugMode = false;
  enableTitleSuggestions = false;
  /**
   * Chat tool rounds (maxSteps hint to API). Server clamps by subscription tier and context size.
   * 'auto' = omit request field; use server tier default (free 3, paid 5).
   */
  chatMaxStepsPreference: 'auto' | 3 | 5 = 'auto';
  // use for sampling of the recommend fucntions
  contentCutoffChars = 1000;
  // use to prevent formatting of big file
  maxFormattingTokens = 100 * 1000;

  maxChatTokens = 100 * 1000;
  customTagInstructions =
    "Generate tags that capture the main topics, themes, and type of content in the document. Focus on specific, meaningful tags that will help with organization and retrieval.";
  hasCatalystAccess = null;
  hasRunOnboarding = false;
  /** Set once the onboarding wizard has been auto-opened, so it is never forced on the user twice. */
  hasShownOnboarding = false;
  /** The wizard's "your own notes" step was reached but not finished, so reopening the wizard returns to it. */
  isOwnNotesStepPending = false;
  /** Set once the user has answered the product-updates email prompt (the answer itself lives on the server). */
  marketingConsentAsked = false;
  /** Edited default templates the user chose to keep: template name -> fingerprint of the default text they kept theirs against. */
  templateUpdatesDismissed: Record<string, string> = {};
  pdfPageLimit = 10; // default to 10 pages
  /** @deprecated Use inboxNotificationLevel. Kept for settings migration only. */
  enableProcessingNotifications = true;
  inboxNotificationLevel: InboxNotificationLevel = "warning";
  showSyncTab = false; // Show Sync tab in assistant (experimental mobile sync feature)
  enableScreenpipe = false; // Enable ScreenPipe integration for screen activity search
  screenpipeApiUrl = "http://localhost:3030"; // ScreenPipe API URL
  screenpipeTimeRange = 4; // Default time range in hours for ScreenPipe searches (1-24)
  queryScreenpipeLimit = 10; // Default query limit for ScreenPipe searches (1-100)
  downloadedSyncFileIds: string[] = [];
}

export const DEFAULT_SETTINGS = new FileOrganizerSettings();
