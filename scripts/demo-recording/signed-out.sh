#!/usr/bin/env bash
# Puts the demo vault's Note Companion plugin in the state of a fresh install,
# signed out, so the onboarding wizard opens by itself, and puts it back after.
#
#   signed-out.sh sign-out   back up data.json, then clear the key and the
#                            onboarding flags
#   signed-out.sh restore    put the backed-up data.json back
#   signed-out.sh status     say which state the vault is in (never prints the key)
#
# Quit Obsidian (Cmd+Q) before sign-out and before restore. Obsidian keeps the
# settings in memory and writes them back over data.json.
#
# The backup is data.json.signed-in-backup in the plugin folder, which the
# demo vault's .gitignore already covers. sign-out refuses to run while a backup
# exists, so a second run can never replace the signed-in copy with a
# signed-out one. restore moves the backup back, so after it the vault is
# exactly as before.
#
# Signing in again during a take creates a new license key on the account. The
# old key in the backup is not revoked by that, so restore brings back a key
# that still works.

set -euo pipefail

VAULT="${DEMO_VAULT:-$HOME/Developer/GitHub/note-companion/demo-vault}"
PLUGIN_DIR="$VAULT/.obsidian/plugins/fileorganizer2000"
DATA="$PLUGIN_DIR/data.json"
BACKUP="$PLUGIN_DIR/data.json.signed-in-backup"

die() { echo "$*" >&2; exit 1; }

require_obsidian_quit() {
  if pgrep -xq Obsidian; then
    die "Obsidian is running. Quit it fully (Cmd+Q), then run this again."
  fi
}

[[ -f "$DATA" ]] || die "No plugin settings at $DATA"

case "${1:-}" in
  sign-out)
    require_obsidian_quit
    [[ -e "$BACKUP" ]] && die "A backup already exists at $BACKUP. Run 'restore' first, or check it by hand. Nothing changed."
    cp -p "$DATA" "$BACKUP"
    python3 - "$DATA" <<'PY'
import json, sys
path = sys.argv[1]
with open(path) as f:
    settings = json.load(f)
# What a fresh install has: no key, and the wizard never shown or finished
# (see shouldAutoOpenOnboarding in packages/plugin/onboarding-gate.ts).
settings.update(
    API_KEY="",
    isLicenseValid=False,
    hasRunOnboarding=False,
    hasShownOnboarding=False,
    isOwnNotesStepPending=False,
)
with open(path, "w") as f:
    json.dump(settings, f, indent=2)
PY
    echo "Signed out. Backup kept at $BACKUP"
    echo "After the take, quit Obsidian and run: $0 restore"
    ;;
  restore)
    require_obsidian_quit
    [[ -f "$BACKUP" ]] || die "No backup at $BACKUP. Nothing to restore."
    mv "$BACKUP" "$DATA"
    echo "Restored the signed-in settings to $DATA"
    ;;
  status)
    python3 - "$DATA" <<'PY'
import json, sys
s = json.load(open(sys.argv[1]))
print("key saved:        ", "yes" if s.get("API_KEY") else "no")
print("hasRunOnboarding: ", s.get("hasRunOnboarding"))
print("hasShownOnboarding:", s.get("hasShownOnboarding"))
PY
    if [[ -e "$BACKUP" ]]; then echo "backup:            $BACKUP"; else echo "backup:            none"; fi
    ;;
  *)
    die "Usage: $0 sign-out | restore | status"
    ;;
esac
