#!/usr/bin/env bash
# Fails when plugin UI code uses a hardcoded colour instead of an Obsidian CSS
# variable. AGENTS.md ("No Hardcoded Colors") explains why: palette colours
# break user themes. Use e.g. bg-[--interactive-accent], text-[--text-error].
#
# Run from anywhere: bash packages/plugin/scripts/check-theme-colours.sh
set -euo pipefail

cd "$(dirname "$0")/.."

palette='red|green|blue|gray|grey|slate|zinc|neutral|stone|yellow|amber|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose'
utility='text|bg|border|ring|fill|stroke|from|via|to|divide|outline|decoration|placeholder|caret|accent|shadow'

# Tailwind palette shades (bg-green-600), white/black (text-white, bg-black/80),
# and hex in arbitrary values (bg-[#fff]). Hex inside plain CSS strings is not
# matched, so code that styles exported files (export-to-format-handler.tsx)
# can keep its own colours.
pattern="\\b(${utility})-((${palette})-[0-9]{2,3}|white|black)\\b|\\b(${utility})-\\[#[0-9a-fA-F]{3,8}\\]"

hits=$(grep -rnIE "$pattern" --include='*.tsx' --include='*.ts' \
  --exclude-dir=node_modules --exclude-dir=dist . || true)

if [ -n "$hits" ]; then
  echo "Hardcoded colours found in packages/plugin (see AGENTS.md, \"No Hardcoded Colors\"):"
  echo "$hits"
  echo
  echo "Use Obsidian CSS variables instead, e.g. bg-[--interactive-accent] text-[--text-on-accent],"
  echo "text-[--text-error], border-[--background-modifier-border], bg-[--color-red]."
  exit 1
fi
echo "No hardcoded colours in packages/plugin."
