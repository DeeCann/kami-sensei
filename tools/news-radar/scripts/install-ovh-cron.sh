#!/usr/bin/env bash
set -euo pipefail

# Idempotent daily crontab installer for OVH Linux VPS.
# Usage: bash tools/news-radar/scripts/install-ovh-cron.sh [HOUR] [MINUTE]
# Default: 07:00 Europe/Warsaw daily.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_SCRIPT="${SCRIPT_DIR}/run-ovh-cron.sh"
HOUR="${1:-7}"
MINUTE="${2:-0}"
CRON_TAG="# kami-sensei-news-radar"

chmod +x "${RUN_SCRIPT}"

CRON_LINE="${MINUTE} ${HOUR} * * * TZ=Europe/Warsaw \"${RUN_SCRIPT}\" ${CRON_TAG}"

EXISTING_CRON="$(crontab -l 2>/dev/null || true)"
FILTERED_CRON="$(printf '%s\n' "${EXISTING_CRON}" | grep -v "${CRON_TAG}" || true)"

{
  if [[ -n "${FILTERED_CRON}" ]]; then
    printf '%s\n' "${FILTERED_CRON}"
  fi
  printf '%s\n' "${CRON_LINE}"
} | crontab -

echo "✅ Dodano/zaktualizowano wpis w crontabie:"
echo "   ${CRON_LINE}"
echo ""
echo "Aktualny crontab:"
crontab -l
