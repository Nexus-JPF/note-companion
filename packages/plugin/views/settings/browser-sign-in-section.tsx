import React, { useEffect, useId, useState } from "react";
import FileOrganizer from "../../index";
import { StyledContainer } from "../../components/ui/utils";
import { tw } from "../../lib/utils";

interface BrowserSignInSectionProps {
  plugin: FileOrganizer;
  /** Called once the account is connected, whether by link or by pasted code. */
  onConnected: () => void;
}

/**
 * "Sign in with browser": the only way in for accounts made with Google or
 * another social login, and works for email accounts too. While waiting it
 * offers a field for the code shown on the page, for when Obsidian does not
 * open from the browser.
 */
export function BrowserSignInSection({ plugin, onConnected }: BrowserSignInSectionProps) {
  const [waiting, setWaiting] = useState(plugin.isWaitingForBrowserSignIn());
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const codeId = useId();

  useEffect(() => plugin.onAccountConnected(onConnected), [plugin, onConnected]);

  const start = async () => {
    setError("");
    await plugin.startBrowserSignIn();
    setWaiting(true);
  };

  const connectWithCode = async () => {
    if (!code.trim()) {
      setError("Paste the code from the browser page.");
      return;
    }
    setIsLoading(true);
    setError("");
    const result = await plugin.completeBrowserSignIn(code, null);
    setIsLoading(false);
    if (result.ok === false) setError(result.error);
  };

  return (
    <StyledContainer>
      <div className={tw("space-y-2")}>
        <button
          onClick={() => {
            void start();
          }}
          className="mod-cta"
          style={{ width: "100%" }}
        >
          {waiting ? "Open the browser page again" : "Sign in with browser"}
        </button>
        <p className={tw("m-0 text-xs text-[--text-muted]")}>
          {waiting
            ? "Finish signing in in your browser, then choose Open Obsidian."
            : "Works with Google and other social logins, and with email."}
        </p>

        {waiting && (
          <form
            className={tw("space-y-1")}
            onSubmit={e => {
              e.preventDefault();
              void connectWithCode();
            }}
          >
            <label htmlFor={codeId} className={tw("block text-xs text-[--text-muted]")}>
              Obsidian didn&apos;t open? Paste the code from the page
            </label>
            <div className={tw("flex gap-2")}>
              <input
                id={codeId}
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                className={tw(
                  "flex-1 min-w-0 px-2 py-1 bg-[--background-modifier-form-field] border border-[--background-modifier-border] rounded-[--radius-s] text-[--text-normal]"
                )}
              />
              <button type="submit" disabled={isLoading}>
                {isLoading ? "Connecting..." : "Connect"}
              </button>
            </div>
          </form>
        )}

        {error && <div className={tw("text-xs text-[--text-error]")}>{error}</div>}
      </div>
    </StyledContainer>
  );
}
