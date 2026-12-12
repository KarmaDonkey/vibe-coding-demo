#!/usr/bin/env bash
# "One in the oven": put the app back to a prepared step, then publish.
#   tools/restore-step.sh step-2-test-demo
# Restores only the app's files (index.html, test/, docs/, tests/, package.json, kit/).
# CLAUDE.md, the meeting material and the tools are left alone.
set -euo pipefail
tag="${1:?Give a tag, for example step-2-test-demo}"
git fetch --tags --quiet origin || true
git rev-parse -q --verify "refs/tags/$tag" >/dev/null || { echo "No tag $tag. Tags: $(git tag -l 'step-*' | tr '\n' ' ')"; exit 1; }
for p in index.html test docs tests package.json kit; do
  git rm -r -q --ignore-unmatch -- "$p" >/dev/null
  if git cat-file -e "$tag:$p" 2>/dev/null; then git checkout "$tag" -- "$p"; fi
done
git add -A -- index.html test docs tests package.json kit 2>/dev/null || true
git commit -q -m "Restore the prepared step $tag" && echo "Restored $tag. Now push to publish."
