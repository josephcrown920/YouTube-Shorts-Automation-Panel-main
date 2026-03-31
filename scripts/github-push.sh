#!/bin/bash

INTERVAL=3600
REPO_URL="https://github.com/josephcrown920/NBAs-YouTube-Shorts-Automation-Panel-main-one"

echo "[GitHub Sync] Starting hourly push to GitHub..."

if [ -n "$GITHUB_PERSONAL_ACCESS_TOKEN" ]; then
  git remote set-url origin "https://josephcrown920:${GITHUB_PERSONAL_ACCESS_TOKEN}@github.com/josephcrown920/NBAs-YouTube-Shorts-Automation-Panel-main-one" 2>/dev/null
  echo "[GitHub Sync] Remote: $REPO_URL (authenticated)"
else
  echo "[GitHub Sync] WARNING: GITHUB_PERSONAL_ACCESS_TOKEN not set. Pushes will fail."
  echo "[GitHub Sync] Remote: $(git remote get-url origin 2>/dev/null)"
fi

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
