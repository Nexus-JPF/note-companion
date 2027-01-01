import * as React from "react";
import { Notice } from "obsidian";
import FileOrganizer from "../../../../index";
import { StyledContainer } from "../../../../components/ui/utils";
import { tw } from "../../../../lib/utils";
import { logger } from "../../../../services/logger";
import {
  dismissTemplateUpdate,
  findTemplateUpdatesOffered,
  installCurrentDefaultTemplate,
} from "../../../../fileUtils";

/**
 * Heads-up for default templates the user has edited while a newer default
 * exists. Update saves their copy to _previous and installs the new default;
 * Keep mine stays quiet until that default changes again.
 */
export const TemplateUpdateNotice: React.FC<{ plugin: FileOrganizer }> = ({ plugin }) => {
  const [offered, setOffered] = React.useState<string[]>([]);

  const refresh = React.useCallback(async () => {
    try {
      setOffered(await findTemplateUpdatesOffered(plugin.app, plugin.settings));
    } catch (error) {
      logger.warn("Could not check for template updates:", error);
    }
  }, [plugin]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const update = async (name: string) => {
    try {
      const backup = await installCurrentDefaultTemplate(plugin.app, plugin.settings, name);
      new Notice(`Updated ${name.replace(/\.md$/i, "")}. Your version is saved at ${backup}`, 6000);
    } catch (error) {
      logger.error("Could not update template:", error);
      new Notice(`Could not update ${name}`, 4000);
    }
    await refresh();
  };

  const keep = async (name: string) => {
    dismissTemplateUpdate(plugin.settings, name);
    await plugin.saveSettings();
    await refresh();
  };

  if (offered.length === 0) return null;

  return (
    <StyledContainer>
      <div className={tw("mt-3 text-[--font-ui-smaller]")}>
        {offered.map(name => (
          <div
            key={name}
            className={tw(
              "flex flex-col gap-1 py-2 border-b border-[--background-modifier-border] last:border-b-0"
            )}
          >
            <div className={tw("text-[--text-normal]")}>
              A newer <b>{name.replace(/\.md$/i, "")}</b> template is available. Yours has been edited, so it was left as it is.
            </div>
            <div className={tw("flex gap-3")}>
              <button type="button" className={tw("p-0 h-auto bg-transparent shadow-none text-[--text-accent] cursor-pointer")} onClick={() => { void update(name); }}>
                Update (saves yours to _previous)
              </button>
              <button type="button" className={tw("p-0 h-auto bg-transparent shadow-none text-[--text-muted] cursor-pointer")} onClick={() => { void keep(name); }}>
                Keep mine
              </button>
            </div>
          </div>
        ))}
      </div>
    </StyledContainer>
  );
};
