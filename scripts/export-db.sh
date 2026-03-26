#!/bin/bash
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL environment variable is not set."
  exit 1
fi

TIMESTAMP=$(date '+%Y%m%d_%H%M%S')
OUTPUT_FILE="db_export_${TIMESTAMP}.sql"

echo "Exporting database to ${OUTPUT_FILE}..."
pg_dump "$DATABASE_URL" > "$OUTPUT_FILE"

echo "Done. Database exported to: ${OUTPUT_FILE}"
echo "Import into Railway with:"
echo "  psql YOUR_RAILWAY_DATABASE_URL < ${OUTPUT_FILE}"
