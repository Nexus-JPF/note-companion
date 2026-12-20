import { App, Modal } from "obsidian";

/**
 * Asks before removing the license key while inbox files are being processed:
 * those files will stop and go to Errors, where Retry picks them up later.
 * Resolves false when the user cancels or closes the dialog.
 */
export function confirmRemoveKey(
  app: App,
  processingCount: number
): Promise<boolean> {
  return new Promise(resolve => {
    let answered = false;
    const answer = (value: boolean, modal: Modal) => {
      answered = true;
      resolve(value);
      modal.close();
    };

    class RemoveKeyModal extends Modal {
      onOpen() {
        const { contentEl } = this;
        contentEl.empty();
        this.setTitle("Remove license key?");
        const files =
          processingCount === 1 ? "1 file is" : `${processingCount} files are`;
        contentEl.createEl("p", {
          text: `${files} being processed right now. They will stop and move to Errors, where you can retry them once you add a key again. Other inbox files wait until then.`,
        });
        const buttons = contentEl.createDiv({ cls: "modal-button-container" });
        buttons
          .createEl("button", { text: "Remove key", cls: "mod-warning" })
          .addEventListener("click", () => answer(true, this));
        buttons
          .createEl("button", { text: "Cancel" })
          .addEventListener("click", () => answer(false, this));
      }

      onClose() {
        this.contentEl.empty();
        if (!answered) resolve(false);
      }
    }

    new RemoveKeyModal(app).open();
  });
}
