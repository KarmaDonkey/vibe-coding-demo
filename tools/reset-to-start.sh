#!/usr/bin/env bash
# Back to the very start (before a dry run or the meeting):
#   tools/reset-to-start.sh [firebase-project-id]
# 1. Restores the prepared step step-0-start ("coming soon", nothing built yet).
# 2. Pushes it to the current branch AND makes main the same, so the site shows the start
#    and a new session that starts from main starts from zero.
# 3. With the Firebase project id (never written into the repository): empties the shared
#    booking lists, so the first phone that opens the app starts again with the sample bookings.
set -euo pipefail
cd "$(dirname "$0")/.."
db="${1:-}"
branch="$(git rev-parse --abbrev-ref HEAD)"

tools/restore-step.sh step-0-start || echo "Already at the start."

push() { for i in 1 2 3 4; do git push -q origin "$1" && return 0; sleep $((i * 2)); done; return 1; }
push "$branch:$branch"
if [ "$branch" != "main" ]; then
  git fetch -q origin main
  tmp="$(mktemp -d)"
  git worktree add -q "$tmp" FETCH_HEAD
  ( cd "$tmp" && git read-tree -u --reset "$branch" \
      && { git diff --cached --quiet || git commit -q -m "Reset to the start (step-0-start)"; } )
  ( cd "$tmp" && push HEAD:main )
  git worktree remove --force "$tmp"
fi
echo "Site and main are back at the start. Publishing takes about a minute."

if [ -n "$db" ]; then
  base="https://firestore.googleapis.com/v1/projects/$db/databases/(default)/documents"
  for app in committee-radar committee-radar-test; do
    names="$(curl -sf "$base/$app?pageSize=300&mask.fieldPaths=updated" \
      | python3 -c 'import sys,json; [print(d["name"]) for d in json.load(sys.stdin).get("documents",[])]' || true)"
    n=0
    for name in $names; do curl -sf -X DELETE "https://firestore.googleapis.com/v1/$name" >/dev/null && n=$((n + 1)); done
    echo "Shared list $app: removed $n records."
  done
else
  echo "Shared lists not touched (give the Firebase project id to empty them)."
fi
