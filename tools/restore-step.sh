#!/usr/bin/env bash
# "One in the oven": put the app back to a prepared step, then publish.
#   tools/restore-step.sh step-2-test-demo
# The prepared steps are the folders in oven/. This restores only the app's files
# (index.html, test/, docs/, tests/, package.json, kit/). CLAUDE.md, the meeting material,
# the tools and oven/ itself are left alone.
set -euo pipefail
cd "$(dirname "$0")/.."
step="${1:?Give a step, for example step-2-test-demo}"
[ -d "oven/$step" ] || { echo "No prepared step $step. Steps: $(ls oven | tr '\n' ' ')"; exit 1; }
for p in index.html test docs tests package.json kit; do
  rm -rf "$p"
  if [ -e "oven/$step/$p" ]; then cp -R "oven/$step/$p" "$p"; fi
done
git add -A -- index.html test docs tests package.json kit
git commit -q -m "Restore the prepared step $step" && echo "Restored $step. Now push to publish."
