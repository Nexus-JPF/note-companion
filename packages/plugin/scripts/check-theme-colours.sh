#!/usr/bin/env bash
# Fails when plugin UI code uses a hardcoded colour instead of an Obsidian CSS
# variable. AGENTS.md ("No Hardcoded Colors") explains why: palette colours
# break user themes. Use e.g. bg-[--interactive-accent], text-[--text-error].
#
# Run from anywhere: bash packages/plugin/scripts/check-theme-colours.sh
set -euo pipefail

cd "$(dirname "$0")/.."

palette='red|green|blue|gray|grey|slate|zinc|neutral|stone|yellow|amber|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose'
# Colour utilities, including side variants (border-t-, border-x-) and ring-offset-.
utility='text|bg|border(-[trblxyse])?|ring(-offset)?|fill|stroke|from|via|to|divide|outline|decoration|placeholder|caret|accent|shadow'
literal='#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\('

# What counts as a hardcoded colour:
patterns=(
  # Tailwind palette shades and white/black: bg-green-600, border-t-gray-200, text-white, bg-black/80
  "\\b(${utility})-((${palette})-[0-9]{2,3}|white|black)\\b"
  # Arbitrary values with a literal colour: bg-[#fff], text-[rgb(0,0,0)], text-[red]
  "\\b(${utility})-\\[(${literal}|(${palette}|white|black)\\])"
  # SVG/JSX attributes: fill="#000", stroke='rgb(...)', color="#fff"
  "\\b(fill|stroke|color|stopColor|stop-color)=[\"'](${literal})"
  # Style objects: style={{ color: "#fff" }}, backgroundColor: 'rgb(...)'
  "\\b(color|background|backgroundColor|borderColor|fill|stroke|outlineColor)[\"']?[[:space:]]*:[[:space:]]*[\"'\`](${literal})"
)
# Plain CSS inside template strings (color: #333;) is not matched, so code that
# styles exported files (export-to-format-handler.tsx) can keep its own colours.

grep_args=()
for p in "${patterns[@]}"; do grep_args+=(-e "$p"); done

# grep exits 1 when nothing matches; anything above 1 is an error, which must
# fail the check rather than read as "no colours found".
status=0
hits=$(grep -rnIE "${grep_args[@]}" --include='*.tsx' --include='*.ts' \
  --exclude-dir=node_modules --exclude-dir=dist .) || status=$?
if [ "$status" -gt 1 ]; then
  echo "check-theme-colours: grep failed (exit $status); not treating this as a pass." >&2
  exit "$status"
fi

if [ -n "$hits" ]; then
  echo "Hardcoded colours found in packages/plugin (see AGENTS.md, \"No Hardcoded Colors\"):"
  echo "$hits"
  echo
  echo "Use Obsidian CSS variables instead, e.g. bg-[--interactive-accent] text-[--text-on-accent],"
  echo "text-[--text-error], border-[--background-modifier-border], bg-[--color-red]."
  exit 1
fi
echo "No hardcoded colours in packages/plugin."
