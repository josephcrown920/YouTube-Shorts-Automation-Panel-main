#!/bin/bash

INTERVAL=3600

echo "[GitHub Sync] Starting hourly push to GitHub..."
echo "[GitHub Sync] Remote: $(git remote get-url origin 2>/dev/null)"

while true; do
  sleep $INTERVAL

  TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

  CHANGES=$(git status --porcelain 2>/dev/null | wc -l)

  if [ "$CHANGES" -gt 0 ]; then
    echo "[$TIMESTAMP] Found $CHANGES changed file(s). Pushing to GitHub..."

    git add -A 2>/dev/null
    git commit -m "Auto-sync: $TIMESTAMP" 2>/dev/null

    if git push origin main 2>&1; then
      echo "[$TIMESTAMP] Successfully pushed to GitHub."
    elif git push origin master 2>&1; then
      echo "[$TIMESTAMP] Successfully pushed to GitHub (master branch)."
    else
      echo "[$TIMESTAMP] Push failed. Will retry next hour."
    fi
  else
    echo "[$TIMESTAMP] No changes to push."
  fi
done
