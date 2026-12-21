#!/usr/bin/env bash
set -euo pipefail

# Private daily cron runner for Kami Sensei News Radar on OVH VPS.
# Runs the isolated Docker image with ZERO exposed ports and uploads reports to Google Drive.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOL_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_DIR="$(cd "${TOOL_DIR}/../.." && pwd)"
LOG_DIR="${TOOL_DIR}/logs"
LOCK_FILE="${LOG_DIR}/radar-ovh.lock"

mkdir -p "${LOG_DIR}" "${TOOL_DIR}/data" "${TOOL_DIR}/reports"

export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${PATH}"

if [[ ! -f "${TOOL_DIR}/.env" ]]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] BŁĄD: brak pliku ${TOOL_DIR}/.env" >> "${LOG_DIR}/radar-error.log"
  exit 1
fi

# Prevent overlapping runs
if command -v flock >/dev/null 2>&1; then
  exec 9>"${LOCK_FILE}"
  if ! flock -n 9; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Poprzednie uruchomienie nadal trwa — pomijam." >> "${LOG_DIR}/radar-$(date +%Y-%m-%d).log"
    exit 0
  fi
fi

LOG_FILE="${LOG_DIR}/radar-$(date +%Y-%m-%d).log"

COMPOSE_FILES=(-f docker-compose.yml -f docker-compose.prod.yml)
if [[ -f "${REPO_DIR}/docker-compose.ovh.yml" ]]; then
  COMPOSE_FILES+=(-f docker-compose.ovh.yml)
fi

{
  echo "============================================================"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Start Kami Sensei News Radar (OVH Docker cron)"
  cd "${REPO_DIR}"
  docker compose "${COMPOSE_FILES[@]}" --profile radar run --rm --no-deps news-radar run "$@"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Zakończono pomyślnie"
} >> "${LOG_FILE}" 2>&1

# Prune logs older than 30 days
find "${LOG_DIR}" -name 'radar-*.log' -type f -mtime +30 -delete 2>/dev/null || true
