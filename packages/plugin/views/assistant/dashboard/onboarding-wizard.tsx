import React, { useEffect, useId, useState } from "react";
import FileOrganizer from "../../../index";
import { Notice, TFile, normalizePath } from "obsidian";
import { StyledContainer } from "../../../components/ui/utils";
import { tw } from "../../../lib/utils";
import { Inbox } from "../../../inbox";
import { authErrorText, shouldOfferSignInWaysOut } from "../../../lib/auth-failure";
import { requestAuth } from "../../../lib/auth-request";
import { connectLicenseKey } from "../../../lib/connect-license-key";
import { BrowserSignInSection } from "../../settings/browser-sign-in-section";
import { normalizeInboxPath } from "../../../inbox/inbox-path";
import { shouldResumeOwnNotes } from "../../../onboarding-gate";
import { OwnNotesStep } from "./own-notes-step";
import { withUtm } from "../../../lib/utm";

interface OnboardingWizardProps {
  plugin: FileOrganizer;
  /** Which assistant tab to land on: the inbox after a connected account, the organizer (setup prompt) after skipping. */
  onComplete: (tab: "inbox" | "organizer") => void;
}

const SAMPLE_NOTE_NAME = "Sample note - project kickoff.md";
const SAMPLE_NOTE_CONTENT = `Kickoff call with Sam and Priya, Tuesday.

Goal: ship the new onboarding by end of next month.
Sam will draft the user flow, Priya owns the copy.
Open question: do we offer a free tier to new users?
Next check-in: Friday 10am.

Ideas: short welcome video, checklist on first launch, email after day 3.
`;

type Step = "welcome" | "account" | "sample" | "ownNotes" | "done";

const inputClass =
  "w-full bg-[--background-modifier-form-field] border border-[--background-modifier-border] rounded px-2 py-1 text-[--text-normal]";

export function OnboardingWizard({ plugin, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState<Step>(() =>
    shouldResumeOwnNotes(plugin.settings) ? "ownNotes" : "welcome"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSignup, setIsSignup] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showWaysOut, setShowWaysOut] = useState(false);
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [licenseKey, setLicenseKey] = useState("");
  const [keyError, setKeyError] = useState("");
  const [sampleNote, setSampleNote] = useState<TFile | null>(null);
  const fieldId = useId();

  const switchTab = (signup: boolean) => {
    setIsSignup(signup);
    setError("");
    setKeyError("");
    setShowWaysOut(false);
    setShowKeyForm(false);
  };

  // Checks the key, stores it and moves on, for social-login accounts that have no password
  const connectWithLicenseKey = async () => {
    const key = licenseKey.trim();
    if (!key) {
      setKeyError("Paste your license key from the dashboard.");
      return;
    }
    setIsLoading(true);
    setKeyError("");
    try {
      const check = await connectLicenseKey(plugin, plugin.getServerUrl(), key);
      if (check !== "valid") {
        setKeyError(
          check === "rejected"
            ? "That license key was not accepted. Copy it again from the dashboard."
            : "Could not check the license key. Check your connection and try again."
        );
        return;
      }
      new Notice("Your account is now connected.", 5000);
      setStep("sample");
    } catch (err) {
      console.error("Error validating license key:", err);
      setKeyError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuth = async () => {
    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!email || !password) {
      setError("Email and password are required");
      return;
    }

    setIsLoading(true);
    setError("");
    setShowWaysOut(false);

    try {
      const { status, data } = await requestAuth(
        plugin.getServerUrl(),
        isSignup,
        { email, password }
      );

      if (!data.success || !data.licenseKey) {
        setError(authErrorText(isSignup, status, data.error));
        setShowWaysOut(shouldOfferSignInWaysOut(isSignup, status));
        return;
      }

      // Store the key first so a retry from the organizer works even if validation fails now
      plugin.settings.API_KEY = data.licenseKey;
      await plugin.saveSettings();

      const isValid = await plugin.isLicenseKeyValid(data.licenseKey);
      if (!isValid) {
        setError(
          "Your account is connected, but we could not verify your license yet. Check your connection and try again."
        );
        return;
      }

      new Notice(
        `Successfully ${isSignup ? "signed up" : "signed in"}! Your account is now connected.`,
        5000
      );
      setStep("sample");
    } catch (err) {
      console.error(`Error during ${isSignup ? "signup" : "login"}:`, err);
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const markComplete = async () => {
    plugin.settings.hasRunOnboarding = true;
    await plugin.saveSettings();
  };

  const openOwnNotesStep = async () => {
    plugin.settings.isOwnNotesStepPending = true;
    await markComplete();
    setStep("ownNotes");
  };

  const settleOwnNotesStep = () => {
    plugin.settings.isOwnNotesStepPending = false;
    // The "Run setup wizard" command clears the completed flag, also when it resumes here
    void markComplete();
  };

  useEffect(() => {
    if (step !== "ownNotes") return;
    return () => {
      if (!plugin.settings.isOwnNotesStepPending) return;
      new Notice(
        "To sort your own notes later, run the setup wizard again from the command palette.",
        8000
      );
    };
  }, [step, plugin]);

  const createSampleNote = async () => {
    setIsLoading(true);
    try {
      await plugin.checkAndCreateRequiredFolders();

      const path = normalizePath(
        `${plugin.settings.pathToWatch}/${SAMPLE_NOTE_NAME}`
      );
      const existing = plugin.app.vault.getAbstractFileByPath(path);
      if (existing instanceof TFile) setSampleNote(existing);
      if (!existing) {
        const file = await plugin.app.vault.create(path, SAMPLE_NOTE_CONTENT);
        // Obsidian updates this file's path when the inbox renames and moves it
        setSampleNote(file);
        // The inbox watcher picks up new files when the inbox is on; otherwise queue it directly
        if (!plugin.settings.useInbox && file instanceof TFile) {
          Inbox.getInstance().enqueueFiles([file]);
        }
      }
      await openOwnNotesStep();
    } catch (err) {
      console.error("Failed to create sample note:", err);
      new Notice("Could not create the sample note. You can still add notes to the inbox folder.", 6000);
      await openOwnNotesStep();
    } finally {
      setIsLoading(false);
    }
  };

  const skipAccount = async () => {
    await plugin.checkAndCreateRequiredFolders();
    await markComplete();
    onComplete("organizer");
  };

  return (
    <StyledContainer>
      <div className={tw("w-full max-w-xl mx-auto p-3 text-[--text-normal]")}>
        {step === "welcome" && (
          <div className={tw("space-y-3")}>
            <div
              className={tw(
                "text-[--font-ui-smaller] font-semibold text-[--text-muted] uppercase"
              )}
            >
              Welcome to Note Companion
            </div>
            <p className={tw("m-0")}>
              Drop notes in your Inbox and Note Companion renames, tags and
              files them for you.
            </p>
            <ul className={tw("list-disc pl-5 space-y-1 m-0")}>
              <li>Moves each note into the right folder</li>
              <li>Gives each note tags and a clear name</li>
              <li>Works with PDFs and images (voice memos need a paid plan)</li>
            </ul>
            <p className={tw("m-0 text-[--text-muted]")}>
              Create a free account to start. It includes free AI usage, no
              card needed. You can start a 7-day free trial of the full plan
              later.
            </p>
            <button onClick={() => setStep("account")} className="mod-cta w-full">
              Get started
            </button>
          </div>
        )}

        {step === "account" && (
          <div className={tw("space-y-3")}>
            <div
              className={tw(
                "text-[--font-ui-smaller] font-semibold text-[--text-muted] uppercase"
              )}
            >
              {isSignup ? "Create your free account" : "Sign in"}
            </div>
            <div
              role="tablist"
              className={tw("flex border-b border-[--background-modifier-border]")}
            >
              {([true, false] as const).map(signupTab => {
                const active = isSignup === signupTab;
                return (
                  <button
                    key={signupTab ? "signup" : "signin"}
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchTab(signupTab)}
                    // Inline styles: Obsidian's default button styling overrides utility classes
                    style={{
                      flex: 1,
                      background: "transparent",
                      boxShadow: "none",
                      borderRadius: 0,
                      border: "none",
                      borderBottom: active
                        ? "2px solid var(--interactive-accent)"
                        : "2px solid transparent",
                      color: active
                        ? "var(--text-normal)"
                        : "var(--text-muted)",
                      fontWeight: active ? 600 : 400,
                      cursor: "pointer",
                    }}
                  >
                    {signupTab ? "Sign up" : "Sign in"}
                  </button>
                );
              })}
            </div>

            <BrowserSignInSection
              plugin={plugin}
              onConnected={() => setStep("sample")}
            />

            <div className={tw("text-xs text-[--text-muted] text-center")}>
              or with email and password
            </div>

            {error && (
              <div className={tw("text-[--text-error] text-sm")}>{error}</div>
            )}

            <form
              className={tw("space-y-3")}
              noValidate
              onSubmit={e => {
                e.preventDefault();
                void handleAuth();
              }}
            >
              <div className={tw("space-y-1")}>
                <label htmlFor={`${fieldId}-email`} className={tw("block text-sm text-[--text-muted]")}>
                  Email
                </label>
                <input
                  id={`${fieldId}-email`}
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className={tw(inputClass)}
                />
              </div>

              <div className={tw("space-y-1")}>
                <label htmlFor={`${fieldId}-password`} className={tw("block text-sm text-[--text-muted]")}>
                  Password
                </label>
                <input
                  id={`${fieldId}-password`}
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={tw(inputClass)}
                />
              </div>

              {isSignup && (
                <div className={tw("space-y-1")}>
                  <label htmlFor={`${fieldId}-confirm-password`} className={tw("block text-sm text-[--text-muted]")}>
                    Confirm password
                  </label>
                  <input
                    id={`${fieldId}-confirm-password`}
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className={tw(inputClass)}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mod-cta w-full"
              >
                {isLoading ? "Processing..." : isSignup ? "Sign up" : "Sign in"}
              </button>
            </form>

            {!isSignup && (
              <div className={tw("space-y-2 text-sm text-[--text-muted]")}>
                {showWaysOut && (
                  <div>
                    New here?{" "}
                    <button className="nc-link-button" onClick={() => switchTab(true)}>
                      Create a free account
                    </button>
                  </div>
                )}
                <div>
                  Signed up with Google? Sign in with browser above, or{" "}
                  <button
                    className="nc-link-button"
                    aria-expanded={showKeyForm}
                    onClick={() => setShowKeyForm(open => !open)}
                  >
                    use a license key
                  </button>
                </div>
              </div>
            )}

            {!isSignup && showKeyForm && (
              <form
                className={tw("space-y-1")}
                onSubmit={e => {
                  e.preventDefault();
                  void connectWithLicenseKey();
                }}
              >
                <label htmlFor={`${fieldId}-license-key`} className={tw("block text-sm text-[--text-muted]")}>
                  Copy your license key from the{" "}
                  <a
                    href={withUtm(
                      "https://app.notecompanion.ai/dashboard",
                      "license-key",
                      "onboarding-wizard"
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    dashboard
                  </a>
                </label>
                <div className={tw("flex gap-2")}>
                  <input
                    id={`${fieldId}-license-key`}
                    type="password"
                    value={licenseKey}
                    onChange={e => setLicenseKey(e.target.value)}
                    className={tw(inputClass)}
                  />
                  <button type="submit" disabled={isLoading}>
                    Connect
                  </button>
                </div>
                {keyError && (
                  <div className={tw("text-[--text-error] text-sm")}>{keyError}</div>
                )}
              </form>
            )}

            <button
              onClick={() => {
                void skipAccount();
              }}
              className="nc-link-button is-muted"
            >
              Skip for now
            </button>
          </div>
        )}

        {step === "sample" && (
          <div className={tw("space-y-3")}>
            <div
              className={tw(
                "text-[--font-ui-smaller] font-semibold text-[--text-muted] uppercase"
              )}
            >
              Try it on a note
            </div>
            <p className={tw("m-0")}>
              You&apos;re connected. We&apos;ll add a short sample note to your
              Inbox so you can watch Note Companion organize it.
            </p>
            <div
              className={tw(
                "border border-[--background-modifier-border] p-2 text-sm"
              )}
            >
              <div className={tw("font-semibold mb-1")}>
                Folders we&apos;ll create:
              </div>
              <div>
                <strong>_NoteCompanion/Inbox</strong>: notes waiting to be
                processed
              </div>
              <div>
                <strong>_NoteCompanion/Processed</strong>: original PDFs,
                images and recordings
              </div>
              <div>
                <strong>_NoteCompanion/References</strong>: reference material
              </div>
            </div>
            <button
              onClick={() => {
                void createSampleNote();
              }}
              disabled={isLoading}
              className="mod-cta w-full"
            >
              {isLoading ? "Setting up..." : "Organize a sample note"}
            </button>
          </div>
        )}

        {step === "ownNotes" && (
          <OwnNotesStep
            plugin={plugin}
            sampleNote={sampleNote}
            onMove={settleOwnNotesStep}
            onDone={() => {
              settleOwnNotesStep();
              setStep("done");
            }}
          />
        )}

        {step === "done" && (
          <div className={tw("space-y-3")}>
            <div
              className={tw(
                "text-[--font-ui-smaller] font-semibold text-[--text-muted] uppercase"
              )}
            >
              You&apos;re set up
            </div>
            <p className={tw("m-0")}>
              To keep going, drop notes into{" "}
              <strong>{normalizeInboxPath(plugin.settings.pathToWatch)}</strong>.
              Note Companion renames each one, tags it and moves it to a folder
              that fits.
            </p>
            <p className={tw("m-0 text-[--text-muted]")}>
              In the Inbox tab, click a note&apos;s arrow to see where it went,
              or undo it.
              {sampleNote && " Your sample note is there already."}
            </p>
            <button onClick={() => onComplete("inbox")} className="mod-cta w-full">
              Open Inbox
            </button>
          </div>
        )}
      </div>
    </StyledContainer>
  );
}
