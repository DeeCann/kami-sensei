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
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] BŁĄD: brak pliku ${TOOL_DIR}/.env" | tee -a "${LOG_DIR}/radar-error.log" >&2
  exit 1
fi

LOG_FILE="${LOG_DIR}/radar-$(date +%Y-%m-%d).log"

# Prevent overlapping runs
if command -v flock >/dev/null 2>&1; then
  exec 9>"${LOCK_FILE}"
  if ! flock -n 9; then
    MSG="[$(date '+%Y-%m-%d %H:%M:%S')] Poprzednie uruchomienie nadal trwa — pomijam."
    echo "${MSG}" >> "${LOG_FILE}"
    [[ -t 1 ]] && echo "${MSG}"
    exit 0
  fi
fi

COMPOSE_FILES=(-f docker-compose.yml -f docker-compose.prod.yml)
if [[ -f "${REPO_DIR}/docker-compose.ovh.yml" ]]; then
  COMPOSE_FILES+=(-f docker-compose.ovh.yml)
fi

run_pipeline() {
  echo "============================================================"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Start Kami Sensei News Radar (OVH Docker cron)"
  cd "${REPO_DIR}"
  # Hard 10-minute safety cap.
  # Redirect stdin from /dev/null (fixes Docker Compose v2 hang waiting on stdin after container exit)
  # and close fd 9 (9>&-) so child processes never keep holding the flock descriptor.
  if command -v timeout >/dev/null 2>&1; then
    timeout --signal=TERM --kill-after=15 600 \
      docker compose "${COMPOSE_FILES[@]}" --profile radar run --rm -T --no-deps news-radar run "$@" < /dev/null 9>&-
  else
    docker compose "${COMPOSE_FILES[@]}" --profile radar run --rm -T --no-deps news-radar run "$@" < /dev/null 9>&-
  fi
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Zakończono pomyślnie"
}

# When invoked interactively from SSH, mirror output live to terminal AND log file;
# when invoked by cron (no TTY), write cleanly to log file only.
if [[ -t 1 ]]; then
  run_pipeline "$@" 2>&1 | tee -a "${LOG_FILE}"
else
  run_pipeline "$@" >> "${LOG_FILE}" 2>&1
fi

# Prune logs older than 30 days
find "${LOG_DIR}" -name 'radar-*.log' -type f -mtime +30 -delete 2>/dev/null || true
