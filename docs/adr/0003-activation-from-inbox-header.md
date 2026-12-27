# Learn about activation from a header on inbox requests, not from a tracking call

Lifecycle emails need to know when an account becomes an activated account, meaning its first inbox file is processed. Only the plugin knows a request comes from the inbox, and Obsidian's developer policies forbid client-side telemetry. So new plugin versions add an `X-Note-Companion-Source: inbox` header to the requests the inbox already makes, and the server records the first successful one. The plugin makes no request just to report what the user did. The server stores the moment once, as `activatedAt` in our database, and only then sends `account_activated` to Loops and PostHog. Our database, not Loops, is the source of truth.

## Considered Options

- **A new endpoint the plugin calls when an inbox file finishes.** Rejected: it is a request whose only purpose is tracking, which the telemetry rule is about.
- **Guess from the endpoints called.** Rejected as the main rule: no endpoint is used only by the inbox. The organizer sidebar and the chat also call `/api/folders/v2` and `/api/classify`.
- **Keep activation only in Loops as a contact property.** Rejected: it could fire twice, and activation rates could not be measured without Loops.

## Consequences

- Plugin versions too old to send the header (the server tells them apart by `x-note-companion-version`) activate on their first successful `/api/folders/v2` call. That also counts sidebar and chat organizing, which is broader than the glossary's definition, until those users update. Without this fallback, they would get "finish setting up" emails while already using the plugin.
- Removing or renaming the header breaks activation for every new plugin version, so treat it as part of the API contract (see API Backward Compatibility in AGENTS.md).
- Self-hosted servers have no Loops audience and send no events.
- Activation is recorded when an inbox request passes authorization, not when the file finishes. A file that fails after its first step still activates the account; waiting for the end would need the tracking call this decision avoids.
- While an inbox file is being processed, sidebar and chat requests are marked too. That can only make the first activation happen a few seconds earlier, during an inbox run that activates the account anyway.
