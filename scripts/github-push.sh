#!/bin/bash

INTERVAL=3600

echo "[GitHub Sync] Starting hourly push to GitHub..."

if [ -z "$GITHUB_TOKEN" ]; then
  echo "[GitHub Sync] ERROR: GITHUB_TOKEN is not set. Push will be skipped."
  exit 1
fi

REPO_URL=$(git remote get-url origin 2>/dev/null | sed 's|https://[^@]*@||' | sed 's|https://||')
AUTHENTICATED_URL="https://x-access-token:${GITHUB_TOKEN}@${REPO_URL}"
git remote set-url origin "$AUTHENTICATED_URL"

echo "[GitHub Sync] Remote configured (credentials injected)."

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
