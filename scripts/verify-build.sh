#!/bin/bash

DIST_DIR="${1:-dist}"
CHECKSUM_FILE="$DIST_DIR/checksums.sha256"

if [ ! -d "$DIST_DIR" ]; then
  echo "[verify-build] ERROR: dist directory '$DIST_DIR' does not exist." >&2
  exit 1
fi

if [ "${VERIFY:-0}" = "1" ]; then
  if [ ! -f "$CHECKSUM_FILE" ]; then
    echo "[verify-build] ERROR: Checksum file '$CHECKSUM_FILE' not found. Cannot verify." >&2
    exit 1
  fi

  echo "[verify-build] Verifying SHA-256 checksums against '$CHECKSUM_FILE'..."

  FAILED=0
  while IFS= read -r line; do
    EXPECTED_HASH="${line:0:64}"
    RELATIVE_PATH="${line:66}"

    FILE_PATH="$DIST_DIR/$RELATIVE_PATH"

    if [ ! -f "$FILE_PATH" ]; then
      echo "[verify-build] MISSING: $RELATIVE_PATH" >&2
      FAILED=$((FAILED + 1))
      continue
    fi

    ACTUAL_HASH=$(sha256sum "$FILE_PATH" | awk '{print $1}')

    if [ "$ACTUAL_HASH" = "$EXPECTED_HASH" ]; then
      echo "[verify-build] OK: $RELATIVE_PATH"
    else
      echo "[verify-build] MISMATCH: $RELATIVE_PATH" >&2
      echo "  Expected: $EXPECTED_HASH" >&2
      echo "  Actual:   $ACTUAL_HASH" >&2
      FAILED=$((FAILED + 1))
    fi
  done < "$CHECKSUM_FILE"

  if [ "$FAILED" -gt 0 ]; then
    echo "[verify-build] FAILED: $FAILED file(s) did not pass verification." >&2
    exit 1
  else
    echo "[verify-build] All files verified successfully."
  fi
else
  echo "[verify-build] Generating SHA-256 checksums for '$DIST_DIR'..."

  > "$CHECKSUM_FILE"

  find "$DIST_DIR" -type f ! -name "checksums.sha256" | sort | while IFS= read -r FILE; do
    RELATIVE="${FILE#$DIST_DIR/}"
    HASH=$(sha256sum "$FILE" | awk '{print $1}')
    printf '%s  %s\n' "$HASH" "$RELATIVE" >> "$CHECKSUM_FILE"
  done

  COUNT=$(wc -l < "$CHECKSUM_FILE")
  echo "[verify-build] Generated checksums for $COUNT file(s) -> $CHECKSUM_FILE"
fi
