# Pause the inbox instead of failing files when the account cannot be used

When the server will do no work for the account (a missing key, a rejected key, an ended plan or a used-up quota), the plugin pauses the inbox: files stay in the inbox folder untouched, a lasting notice says why and how to fix it, and every file in the folder is processed once the account works again. Before, each file ran into the same refusal, went to Errors and showed its own error toast, so a batch of files or a multi-page PDF produced a stack of identical errors. A trial user cancelled on 12 December 2026 with "keeps bugging" minutes after such a burst. None of these four problems can be fixed by retrying a file; each needs one action from the user (add a key, fix billing, wait for the reset or top up), so Errors would only add cleanup work.

## Considered Options

- **Keep failing files into Errors with a clearer message.** Rejected: the user still has to move every file back by hand, and one problem still shows up once per file.
- **Pause only for a missing key.** Rejected: a rejected key, an ended plan and a used-up quota fail every file the same way, and the user's fix is just as single.

## Consequences

- The inbox folder is the list of waiting files. There is no separate record of held files to keep in sync, so a resume always scans the whole folder, and the queue must skip a file already waiting or running.
- A file already being processed when the pause begins still goes to Errors, because its attachment has moved and its note exists; Retry handles it.
- The plugin tells the four causes apart by HTTP status (401 with a key sent, 403, 429), so server calls must read the status instead of letting Obsidian's request function throw. The server is unchanged and older plugin versions keep working.
- The transcribe endpoint checks only the key, so only its 401 pauses the inbox. Its 429 means the separate allowance of audio minutes is spent: other files can still be processed, and Check again cannot see it, so pausing on it would resume and pause again without end.
- The plugin finds out the account works again by calling the existing usage endpoint (Check again), which runs the same key, subscription and quota checks as the AI routes.
- A self-hosted server never pauses the inbox: it may run without accounts or keys.
- A network failure or a server error (5xx) is never a cause for a pause.
