#!/bin/sh
# Backup D1 before big changes
# Usage in Termux: sh scripts/backup.sh
npx wrangler d1 export hefge-sensitivity-lab-db --remote --output=backup-$(date +%Y%m%d-%H%M).sql
echo "Backup done. Keep file safe, never commit secrets."
