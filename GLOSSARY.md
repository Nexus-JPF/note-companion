# Note Companion

Turns recordings and other material into organized notes in an Obsidian vault, and from those notes into material for studying.

## Language

### Study notes

**Study note**:
A note generated from another note so the user can revise its content. It is the umbrella term for every study format and is always linked both ways with the note it came from.
_Avoid_: Study guide, revision note, review note

**Flashcards**:
A study note made of question-and-answer cards, one fact per card, where the answer is revealed on click.
_Avoid_: Cards note, flash cards (two words)

**Quiz**:
A study note made of multiple-choice questions, each with the correct option and a short explanation revealed on click. Not scored in its first version. Every wrong option is a real term, number or statement from the source note, used in the wrong place; a wrong option is never invented and never made wrong by a giveaway word. A wrong option that is a real term from a different concept may be easy to rule out, which is acceptable; one that is wrong only because of a giveaway word is not. Each explanation links back to the section of the source note the fact comes from, and has no link when that section cannot be verified.
_Avoid_: Test, exam, practice exam

**Mind map**:
A study note that shows the content of a note as a diagram of linked ideas, one central topic with at most seven branches from it. Every idea in it comes from the source note and is a short label, never a sentence.
_Avoid_: Concept map, brainstorm, outline

**Wrong option**:
An answer in a Quiz question that is not the correct one.
_Avoid_: Distractor, decoy, incorrect choice

**Range**:
A fact stated as two amounts and the word that joins them, such as "a few hours to a few days" or "quelques jours au lieu de plusieurs semaines". A study note keeps a range whole: both ends and the joining word, in the source's own words. One end alone reads as a different fact, so a Mind map label is kept longer, or shortened before the range, rather than cut inside it.
_Avoid_: Interval, span

### Templates

**Template**:
A note in the vault's templates folder holding instructions for the AI, used to format or generate a note.
_Avoid_: Prompt, preset

**Default template**:
A template the plugin ships and writes into the vault when it is missing.
_Avoid_: Bundled template, built-in template, stock template

**Custom template**:
A template the user made, renamed or copied. The plugin never changes it.
_Avoid_: User template

**Outdated template**:
A default template whose text is an unedited copy of an older release's default.
_Avoid_: Stale template

**Edited template**:
A default template whose text, ignoring line endings and trailing whitespace, matches no release's default.
_Avoid_: Modified template, customized template


### Account access

**License key**:
The key that connects the plugin to a Note Companion account. The user adds it in settings and removes it only on purpose, never by clearing the field.
_Avoid_: API key (in user-facing text), token

**Missing key**:
No license key is saved, so the server would refuse every request.
_Avoid_: Signed out (unless the user signed out on purpose), empty key

**Rejected key**:
A license key the server refuses because it is wrong, revoked or deleted. It stays saved, so Check again can succeed once the account is fixed; a network failure or a server error never counts as a rejected key.
_Avoid_: Invalid key (it may be well-formed), bad key

**Ended plan**:
The license key is accepted, but the account's subscription or trial has ended, so the server does no work for it.
_Avoid_: Expired key, inactive license

**Used-up quota**:
The account's tokens, including any top-ups, are spent, so the server does no work for it until the user upgrades or tops up, or the monthly quota resets. Trial tokens never reset.
_Avoid_: Rate limit (a short wait, not a used-up month), token limit error

**Paused inbox**:
The inbox while there is a missing key, a rejected key, an ended plan or a used-up quota. As soon as any processing request meets one of these, the inbox pauses for the files that have not started. Nothing in the inbox folder is touched, and the user sees a lasting notice saying why and how to fix it. It is not an error: no file goes to Errors because of it. A self-hosted server never pauses the inbox.
_Avoid_: Held inbox, blocked inbox, disabled inbox

**Waiting file**:
A file in the inbox folder while the inbox is paused. It has not started processing.
_Avoid_: Held file, queued file, pending file

**Remove key**:
The one way to take the license key out of the plugin. It asks first only when files are being processed, because those files go to Errors.
_Avoid_: Clear key, log out (unless the user signed in through an account)

**Check again**:
Asking the server whether a paused inbox can work again. The user can ask for it, and the plugin also does it when Obsidian comes back into focus, at most every 15 minutes, while the inbox is paused.
_Avoid_: Retry (that reprocesses one file from Errors), refresh

**Resume**:
What happens when a paused inbox can work again: every file in the inbox folder is processed, whether it arrived before or during the pause. A file that was already being processed when the pause began has gone to Errors and resumes only through Retry.
_Avoid_: Release, unpause, reprocess

### Growth and email

**Conversion**:
A free account becoming a paying subscription. The one number the growth emails try to move.
_Avoid_: Sign-up (that is only the first step), download, install

**Activated account**:
An account that has had at least one file processed through the inbox. Chat and other requests do not count. It is the step before conversion: an account that never gets an inbox file processed almost never pays.
_Avoid_: Active user (that counts recent use, not a first success), onboarded

**Lifecycle email**:
An email sent automatically because of something a person did or did not do, such as signing up, not processing a file, or using up their quota. Any contact who has not unsubscribed from all email can receive one.
_Avoid_: Drip, nurture email, transactional email (that is a receipt or password reset)

**Marketing email**:
An email about offers, news or content, sent to many people at once. Only contacts who agreed to marketing email receive it; declining it never stops lifecycle emails.
_Avoid_: Newsletter (one kind of marketing email), campaign (the Loops feature, not the kind of email)
