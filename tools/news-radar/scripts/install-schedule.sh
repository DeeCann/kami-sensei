#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOL_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
RUN_SCRIPT="${SCRIPT_DIR}/run-daily.sh"
HOUR="${1:-7}"
MINUTE="${2:-0}"

chmod +x "${RUN_SCRIPT}"

PLIST_LABEL="com.kamisensei.news-radar"
PLIST_PATH="${HOME}/Library/LaunchAgents/${PLIST_LABEL}.plist"

echo "=== Kami Sensei News Radar · Konfiguracja codziennego harmonogramu ==="
echo ""
echo "Opcja A — Klasyczny CRON (wpisz w: crontab -e):"
echo "${MINUTE} ${HOUR} * * * \"${RUN_SCRIPT}\""
echo ""
echo "Opcja B — macOS LaunchAgent (działa również po wybudzeniu Maca):"
echo "Aby zainstalować automatycznie, uruchom:"
echo "  $0 ${HOUR} ${MINUTE} --install-launchd"
echo ""

if [[ "${3:-}" == "--install-launchd" ]]; then
  mkdir -p "${HOME}/Library/LaunchAgents" "${TOOL_DIR}/logs"
  cat > "${PLIST_PATH}" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${RUN_SCRIPT}</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>${HOUR}</integer>
    <key>Minute</key>
    <integer>${MINUTE}</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${TOOL_DIR}/logs/launchd.out.log</string>
  <key>StandardErrorPath</key>
  <string>${TOOL_DIR}/logs/launchd.err.log</string>
  <key>RunAtLoad</key>
  <false/>
</dict>
</plist>
EOF
  launchctl unload "${PLIST_PATH}" 2>/dev/null || true
  launchctl load "${PLIST_PATH}"
  echo "✅ Zainstalowano LaunchAgent: ${PLIST_PATH}"
  echo "   Będzie uruchamiany codziennie o $(printf '%02d:%02d' "${HOUR}" "${MINUTE}")."
  echo "   Aby odinstalować: launchctl unload \"${PLIST_PATH}\" && rm \"${PLIST_PATH}\""
fi
