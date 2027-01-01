import { create } from "zustand";
import { App, TFile } from "obsidian";
import { Vault } from "obsidian";

// Base types
interface BaseContextItem {
  id: string;
  reference: string;
  createdAt: number;
  ephemeral?: boolean; // If true, context is cleared after next AI message
}

// Specific item types
interface FileContextItem extends BaseContextItem {
  type: "file";
  path: string;
  title: string;
  content: string;
}

interface ProcessedFile {
  path: string;
  content: string;
}

interface FolderContextItem extends BaseContextItem {
  type: "folder";
  path: string;
  name: string;
  files: ProcessedFile[];
}

interface YouTubeContextItem extends BaseContextItem {
  type: "youtube";
  videoId: string;
  title: string;
  transcript: string;
}

interface TagContextItem extends BaseContextItem {
  type: "tag";
  name: string;
  files: ProcessedFile[];
}



// Add new search result type (reference-based, no full content)
interface SearchContextItem extends BaseContextItem {
  type: "search";
  query: string;
  resultCount: number;
  results: Array<{
    path: string;
    title: string;
    contentPreview: string; // Only preview, not full content
    contentLength: number;
    wordCount: number;
  }>;
}

// Add new type for text selection
interface TextSelectionContextItem extends BaseContextItem {
  type: "text-selection";
  content: string;
  sourceFile?: string;
}

type ContextCollections = {
  files: Record<string, FileContextItem>;
  folders: Record<string, FolderContextItem>;
  youtubeVideos: Record<string, YouTubeContextItem>;
  tags: Record<string, TagContextItem>;

  searchResults: Record<string, SearchContextItem>;
  textSelections: Record<string, TextSelectionContextItem>;
};

/** Persisted snapshot of chat context (optional fields for partial/legacy sessions). */
export type SavedContextItems = {
  [K in keyof ContextCollections]?: ContextCollections[K];
} & {
  currentFile?: FileContextItem | null;
};

interface ContextItemsState extends ContextCollections {
  // The open note. It is sent with every message, so its chip must always be shown (see ContextItems).
  currentFile: FileContextItem | null;
  // False after "Clear context": the open note stays out of this chat
  followsOpenNote: boolean;
  // The open note whose chip was removed: not attached again in this chat
  dismissedNotePath: string | null;
  // Paths added with "Chat about this note": never also shown as the current file (text would be sent twice)
  chatNotePaths: string[];
  isLightweightMode: boolean;

  // Actions for each type
  addFile: (file: FileContextItem) => void;
  addFolder: (folder: FolderContextItem) => void;
  addYouTubeVideo: (video: YouTubeContextItem) => void;
  addTag: (tag: TagContextItem) => void;

  addSearchResults: (search: SearchContextItem) => void;
  addTextSelection: (selection: TextSelectionContextItem) => void;

  // Generic actions
  removeItem: (type: ContextItemType, id: string) => void;
  setCurrentFile: (file: FileContextItem | null) => void;
  dismissCurrentFile: () => void;
  clearAll: () => void;
  clearByUser: () => void; // Like clearAll, and keeps the open note out of this chat
  clearEphemeral: () => void; // Clear all ephemeral context items
  toggleLightweightMode: () => void;

  // Processing methods
  processFolderFiles: (
    app: App,
    folderPath: string
  ) => Promise<ProcessedFile[]>;
  processTaggedFiles: (app: App, tagName: string) => Promise<ProcessedFile[]>;

  // Helper function to check and remove existing items with same reference
  removeByReference: (reference: string) => void;
}

// A note added with "Chat about this note" that is still in the context. If the user removed its chip, it may be the current file again.
const isChatNoteInContext = (
  state: Pick<ContextItemsState, "chatNotePaths" | "files">,
  path: string
) =>
  state.chatNotePaths.includes(path) &&
  Object.values(state.files).some(f => f.path === path);

export const useContextItems = create<ContextItemsState>((set, get) => ({
  // Initial state
  files: {},
  folders: {},
  youtubeVideos: {},
  tags: {},
  searchResults: {},
  textSelections: {},
  currentFile: null,
  followsOpenNote: true,
  dismissedNotePath: null,
  chatNotePaths: [],
  isLightweightMode: false,

  // Add toggle function
  toggleLightweightMode: () => set(state => ({ isLightweightMode: !state.isLightweightMode })),

  // Update addFile to handle lightweight mode
  addFile: file =>
    set(state => {
      const existingItemIndex = Object.values(state.files).findIndex(
        item => item.reference === file.reference
      );

      const lightweightFile = state.isLightweightMode ? {
        ...file,
        content: '', // Remove content in lightweight mode
      } : file;

      if (existingItemIndex !== -1) {
        return {
          files: {
            ...state.files,
            [file.id]: { ...lightweightFile, createdAt: Date.now() },
          },
        };
      }

      return {
        files: { ...state.files, [file.id]: lightweightFile },
      };
    }),

  // Update addFolder to handle lightweight mode
  addFolder: folder =>
    set(state => {
      const existingItemIndex = Object.values(state.folders).findIndex(
        item => item.reference === folder.reference
      );

      const lightweightFolder = state.isLightweightMode ? {
        ...folder,
        files: folder.files.map(f => ({ ...f, content: '' })), // Remove content in lightweight mode
      } : folder;

      if (existingItemIndex !== -1) {
        return {
          folders: {
            ...state.folders,
            [folder.id]: { ...lightweightFolder, createdAt: Date.now() },
          },
        };
      }

      return {
        folders: { ...state.folders, [folder.id]: lightweightFolder },
      };
    }),

  // Add YouTube video without lightweight mode
  addYouTubeVideo: video =>
    set(state => ({
      youtubeVideos: { ...state.youtubeVideos, [video.id]: video },
    })),



  // Update addTag to handle lightweight mode
  addTag: tag =>
    set(state => {
      const lightweightTag = state.isLightweightMode ? {
        ...tag,
        files: tag.files.map(f => ({ ...f, content: '' })), // Remove content in lightweight mode
      } : tag;

      return {
        tags: { ...state.tags, [tag.id]: lightweightTag },
      };
    }),

  // Update addSearchResults to handle lightweight mode
  addSearchResults: search =>
    set(state => {
      const lightweightSearch = state.isLightweightMode ? {
        ...search,
        results: search.results.map(r => ({ ...r, content: '' })), // Remove content in lightweight mode
      } : search;

      return {
        searchResults: { ...state.searchResults, [search.id]: lightweightSearch },
      };
    }),

  // Add text selection without lightweight mode
  addTextSelection: selection =>
    set(state => {
      const reference = selection.reference;
      get().removeByReference(reference);

      return {
        textSelections: {
          ...state.textSelections,
          [selection.id]: selection
        },
      };
    }),

  // Remove action
  removeItem: (type, id) =>
    set(state => {
      const collectionMap: Record<ContextItemType, keyof ContextCollections> = {
        file: "files",
        folder: "folders",
        youtube: "youtubeVideos",
        tag: "tags",

        search: "searchResults",
        "text-selection": "textSelections",
      };

      const collectionKey = collectionMap[type];
      const collection = { ...state[collectionKey] };
      delete collection[id];

      return { [collectionKey]: collection };
    }),

  setCurrentFile: file =>
    set(state => ({
      currentFile:
        file &&
        state.followsOpenNote &&
        state.dismissedNotePath !== file.path &&
        !isChatNoteInContext(state, file.path)
          ? { ...file, reference: "Current File", type: "file" }
          : null,
    })),

  dismissCurrentFile: () =>
    set(state => ({
      dismissedNotePath: state.currentFile?.path ?? state.dismissedNotePath,
      currentFile: null,
    })),

  clearAll: () =>
    set({
      files: {},
      folders: {},
      youtubeVideos: {},
      tags: {},
      searchResults: {},
      textSelections: {},
      followsOpenNote: true,
      dismissedNotePath: null,
      currentFile: null,
      chatNotePaths: [],
    }),

  clearByUser: () => {
    get().clearAll();
    set({ followsOpenNote: false });
  },

  // Clear only ephemeral context items
  clearEphemeral: () =>
    set(state => ({
      files: Object.fromEntries(
        Object.entries(state.files).filter(([_, item]) => !item.ephemeral)
      ),
      folders: Object.fromEntries(
        Object.entries(state.folders).filter(([_, item]) => !item.ephemeral)
      ),
      youtubeVideos: Object.fromEntries(
        Object.entries(state.youtubeVideos).filter(([_, item]) => !item.ephemeral)
      ),
      tags: Object.fromEntries(
        Object.entries(state.tags).filter(([_, item]) => !item.ephemeral)
      ),
      searchResults: Object.fromEntries(
        Object.entries(state.searchResults).filter(([_, item]) => !item.ephemeral)
      ),
      textSelections: Object.fromEntries(
        Object.entries(state.textSelections).filter(([_, item]) => !item.ephemeral)
      ),
    })),

  // Add new processing methods
  processFolderFiles: async (app, folderPath) => {
    const folderRef = app.vault.getFolderByPath(folderPath);
    if (!folderRef) return [];

    const files: TFile[] = [];
    Vault.recurseChildren(folderRef, file => {
      if (file instanceof TFile) {
        files.push(file);
      }
    });

    return Promise.all(
      files.map(async file => ({
        path: file.path,
        content: await app.vault.cachedRead(file),
      }))
    );
  },

  processTaggedFiles: async (app, tagName) => {
    const taggedFiles = app.vault.getFiles().filter(file => {
      const cache = app.metadataCache.getFileCache(file);
      return cache?.tags?.some(t => t.tag === `#${tagName}`);
    });

    return Promise.all(
      taggedFiles.map(async file => ({
        path: file.path,
        content: await app.vault.cachedRead(file),
      }))
    );
  },

  // Helper function to check and remove existing items with same reference
  removeByReference: (reference: string) =>
    set(state => {
      const collections: (keyof ContextCollections)[] = [
        "files",
        "folders",
        "youtubeVideos",
        "tags",

        "searchResults",
        "textSelections",
      ];

      const newState = { ...state };

type ContextItem = ContextCollections[keyof ContextCollections][string];

      collections.forEach(collection => {
        const items = state[collection];
        Object.entries(items).forEach(([id, item]) => {
          const contextItem = item as ContextItem;
          if (contextItem.reference === reference) {
            delete newState[collection][id];
          }
        });
      });

      return newState;
    }),
}));

// Updated helper functions
export const addFileContext = (file: {
  path: string;
  title: string;
  content: string;
  ephemeral?: boolean; // Optional ephemeral flag
}) => {
  const store = useContextItems.getState();
  const reference = `File: ${file.path}`;

  // Remove any existing items with same reference first
  store.removeByReference(reference);

  store.addFile({
    id: file.path,
    type: "file",
    path: file.path,
    title: file.title,
    content: file.content,
    reference,
    createdAt: Date.now(),
    ephemeral: file.ephemeral,
  });
};

type ChatNote = { path: string; title: string; content: string };

/**
 * "Chat about this note": put the note's text in the chat context.
 * The note is remembered in `chatNotePaths`, so it is never also the current file (its text would be sent twice).
 */
export const addNoteToChatContext = (note: ChatNote) => {
  addFileContext(note);
  useContextItems.setState(state => ({
    chatNotePaths: state.chatNotePaths.includes(note.path)
      ? state.chatNotePaths
      : [...state.chatNotePaths, note.path],
    currentFile:
      state.currentFile?.path === note.path ? null : state.currentFile,
  }));
};

// Notes asked for before the chat has loaded its session. When the assistant view is created by the
// "Chat about this note" call, the chat clears the context once it loads a session, which would wipe
// the note. The chat consumes this queue right after that.
let chatSessionReady = false;
let pendingChatNotes: ChatNote[] = [];

/** The chat calls this once it has loaded a session (true) and when it unmounts (false). */
export const setChatSessionReady = (ready: boolean) => {
  chatSessionReady = ready;
  if (!ready) pendingChatNotes = [];
};

/** Add the note now if the chat is loaded, else queue it. Returns what happened. */
export const requestNoteInChat = (note: ChatNote): "added" | "queued" => {
  if (chatSessionReady) {
    addNoteToChatContext(note);
    return "added";
  }
  pendingChatNotes = [
    ...pendingChatNotes.filter(n => n.path !== note.path),
    note,
  ];
  return "queued";
};

/** Called by the chat right after it loads or resets a session. */
export const consumePendingChatNotes = () => {
  const notes = pendingChatNotes;
  pendingChatNotes = [];
  notes.forEach(addNoteToChatContext);
};

/** Keep attached notes pointing at the right file when one is renamed or moved. */
export const renameNoteInContext = (
  oldPath: string,
  file: { path: string; basename: string }
) => {
  useContextItems.setState(state => {
    const renamed = (item: FileContextItem): FileContextItem => ({
      ...item,
      id: item.id === oldPath ? file.path : item.id,
      path: file.path,
      title: file.basename,
      reference:
        item.reference === `File: ${oldPath}`
          ? `File: ${file.path}`
          : item.reference,
    });
    const isAttached =
      state.currentFile?.path === oldPath ||
      Object.values(state.files).some(f => f.path === oldPath);
    if (!isAttached && state.dismissedNotePath !== oldPath) return state;

    return {
      currentFile:
        state.currentFile?.path === oldPath
          ? renamed(state.currentFile)
          : state.currentFile,
      files: Object.fromEntries(
        Object.entries(state.files).map(([id, item]) => {
          if (item.path !== oldPath) return [id, item];
          const next = renamed(item);
          return [next.id, next];
        })
      ),
      chatNotePaths: state.chatNotePaths.map(p =>
        p === oldPath ? file.path : p
      ),
      dismissedNotePath:
        state.dismissedNotePath === oldPath
          ? file.path
          : state.dismissedNotePath,
    };
  });
};

/**
 * Re-read attached notes from the vault, so a message is sent with their current text.
 * Search references (ephemeral) hold a preview on purpose and are left alone. A note that
 * can no longer be read keeps the text it had.
 */
export const refreshNotesInContext = async (app: App) => {
  const { currentFile, files, isLightweightMode } = useContextItems.getState();
  if (isLightweightMode) return; // only metadata is sent

  const paths = new Set(
    [currentFile, ...Object.values(files)]
      .filter((f): f is FileContextItem => !!f && !f.ephemeral)
      .map(f => f.path)
  );
  const latest = new Map<string, string>();
  await Promise.all(
    Array.from(paths).map(async path => {
      const file = app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile) || file.extension !== "md") return;
      try {
        latest.set(path, await app.vault.cachedRead(file));
      } catch (error) {
        console.warn("[Chat] Could not re-read attached note:", path, error);
      }
    })
  );

  useContextItems.setState(state => {
    const isStale = (item: FileContextItem) =>
      !item.ephemeral &&
      latest.has(item.path) &&
      latest.get(item.path) !== item.content;
    const refreshed = (item: FileContextItem) =>
      isStale(item) ? { ...item, content: latest.get(item.path) ?? "" } : item;
    const filesChanged = Object.values(state.files).some(isStale);
    const currentChanged = !!state.currentFile && isStale(state.currentFile);
    if (!filesChanged && !currentChanged) return state;

    return {
      currentFile: state.currentFile && refreshed(state.currentFile),
      files: filesChanged
        ? Object.fromEntries(
            Object.entries(state.files).map(([id, f]) => [id, refreshed(f)])
          )
        : state.files,
    };
  });
};

// New helper: Add file reference WITHOUT full content (metadata-only, ephemeral)
export const addFileReference = (file: {
  path: string;
  title: string;
  contentPreview?: string;
  contentLength?: number;
  wordCount?: number;
  modified?: number;
  modifiedDate?: string;
}) => {
  const store = useContextItems.getState();
  const reference = `File: ${file.path}`;

  // Remove any existing items with same reference first
  store.removeByReference(reference);

  // Store metadata only, mark as ephemeral
  store.addFile({
    id: file.path,
    type: "file",
    path: file.path,
    title: file.title,
    content: file.contentPreview || "", // Only preview stored
    reference,
    createdAt: Date.now(),
    ephemeral: true, // Always ephemeral for references
  });
};

export const addYouTubeContext = (video: {
  videoId: string;
  title: string;
  transcript: string;
}) => {
  console.debug("[addYouTubeContext] Adding video to store:", {
    videoId: video.videoId,
    title: video.title,
    transcriptLength: video.transcript.length,
  });

  const store = useContextItems.getState();
  console.debug("[addYouTubeContext] Store state before add:", {
    hasYoutubeVideos: !!store.youtubeVideos,
    youtubeVideosType: typeof store.youtubeVideos,
    youtubeVideosKeys: store.youtubeVideos ? Object.keys(store.youtubeVideos) : [],
  });

  store.addYouTubeVideo({
    id: `youtube-${video.videoId}`,
    type: "youtube",
    videoId: video.videoId,
    title: video.title,
    transcript: video.transcript,
    reference: `YouTube Video: ${video.title}`,
    createdAt: Date.now(),
    ephemeral: false, // CRITICAL: Explicitly set to false so it's NOT cleared by clearEphemeral
  });

  // Verify it was added
  const storeAfter = useContextItems.getState();
  const addedVideo = storeAfter.youtubeVideos?.[`youtube-${video.videoId}`];
  console.debug("[addYouTubeContext] Store state after add:", {
    hasYoutubeVideos: !!storeAfter.youtubeVideos,
    youtubeVideosKeys: storeAfter.youtubeVideos ? Object.keys(storeAfter.youtubeVideos) : [],
    videoAdded: !!addedVideo,
    videoId: addedVideo?.videoId,
  });
};

export const addFolderContext = async (
  folderPath: string,
  app: App
): Promise<void> => {
  const store = useContextItems.getState();
  const files = await store.processFolderFiles(app, folderPath);
  const reference = `Folder: ${folderPath}`;

  // Remove any existing items with same reference first
  store.removeByReference(reference);

  store.addFolder({
    id: folderPath,
    type: "folder",
    path: folderPath,
    name: folderPath.split("/").pop() || folderPath,
    reference,
    createdAt: Date.now(),
    files,
  });
};

export const addTagContext = async (
  tagName: string,
  app: App
): Promise<void> => {
  const store = useContextItems.getState();
  const files = await store.processTaggedFiles(app, tagName);

  store.addTag({
    id: `tag-${tagName}`,
    type: "tag",
    name: tagName,
    reference: `Tag: ${tagName}`,
    createdAt: Date.now(),
    files, // Store processed files with the tag
  });
};



export const addSearchContext = (
  query: string,
  results: Array<{
    path: string;
    title: string;
    contentPreview: string;
    contentLength: number;
    wordCount: number;
  }>
) => {
  useContextItems.getState().addSearchResults({
    id: `search-${Date.now()}`,
    type: "search",
    query,
    resultCount: results.length,
    results,
    reference: `Search: "${query}"`,
    createdAt: Date.now(),
    ephemeral: true, // Search results are ephemeral - cleared after next message
  });
};

export const addTextSelectionContext = (params: {
  content: string;
  sourceFile?: string;
}) => {
  const store = useContextItems.getState();
  const reference = `Selection: ${params.content.slice(0, 30)}...`;

  store.addTextSelection({
    id: `text-selection-${Date.now()}`,
    type: "text-selection",
    content: params.content,
    sourceFile: params.sourceFile,
    reference,
    createdAt: Date.now(),
  });
};

// Add export for types
export type ContextItemType =
  | "file"
  | "folder"
  | "youtube"
  | "tag"

  | "search"
  | "text-selection";
export type {
  FileContextItem,
  FolderContextItem,
  YouTubeContextItem,
  TagContextItem,

  BaseContextItem,
  SearchContextItem,
  ProcessedFile,
  TextSelectionContextItem,
};

// Export helper to clear ephemeral context
export const clearEphemeralContext = () => {
  useContextItems.getState().clearEphemeral();
};

// Add this helper function
export const getUniqueReferences = () => {
  const store = useContextItems.getState();
  const collections = {
    files: store.files,
    folders: store.folders,
    youtubeVideos: store.youtubeVideos,
    tags: store.tags,

    searchResults: store.searchResults,
    textSelections: store.textSelections,
  };

  const references = new Set<string>();

  Object.values(collections).forEach(collection => {
    Object.values(collection).forEach(item => {
      references.add((item as BaseContextItem).reference);
    });
  });
  const referencesArray = Array.from(references);
  if (store.currentFile) {
    referencesArray.push(store.currentFile.reference);
  }
  return referencesArray;
};
