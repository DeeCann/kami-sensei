#!/usr/bin/env bash
set -euo pipefail

# Cron-safe wrapper for Kami Sensei News Radar
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOL_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${TOOL_DIR}/logs"
mkdir -p "${LOG_DIR}"

# Ensure node & npm are in PATH even inside minimal cron/launchd environments
export PATH="/opt/homebrew/bin:/usr/local/bin:${HOME}/.nvm/versions/node/$(ls -1 "${HOME}/.nvm/versions/node" 2>/dev/null | tail -n 1)/bin:${PATH}"

LOG_FILE="${LOG_DIR}/radar-$(date +%Y-%m-%d).log"

{
  echo "============================================================"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Start Kami Sensei News Radar"
  cd "${TOOL_DIR}"
  if [ ! -f "${TOOL_DIR}/dist/index.js" ]; then
    npm run build
  fi
  node dist/index.js run "$@"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Zakończono pomyślnie"
} >> "${LOG_FILE}" 2>&1
