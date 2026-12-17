#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

COMPOSE_FILES=(-f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.ovh.yml)

if [[ ! -f docker-compose.ovh.yml ]]; then
  echo "Błąd: brak pliku docker-compose.ovh.yml w $(pwd)." >&2
  exit 1
fi

echo "==> Pobieram najnowsze zmiany z GitHuba (main)..."
git pull --ff-only origin main

SERVICE="${1:-}"
if [[ -n "$SERVICE" ]]; then
  echo "==> Przebudowuję i restartuję tylko usługę: $SERVICE..."
  docker compose "${COMPOSE_FILES[@]}" up -d --build --no-deps "$SERVICE"
else
  echo "==> Przebudowuję i uruchamiam kontenery produkcyjne..."
  docker compose "${COMPOSE_FILES[@]}" up -d --build
fi

if docker ps --format '{{.Names}}' | grep -qx 'aurelium_frontend'; then
  echo "==> Odświeżam Nginx w aurelium_frontend..."
  docker exec aurelium_frontend nginx -s reload || true
fi

echo "==> Status kontenerów:"
docker compose "${COMPOSE_FILES[@]}" ps
echo "==> Gotowe!"
