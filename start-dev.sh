#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting LabQueue MVP stack..."
echo "  Backend API : http://0.0.0.0:8001"
echo "  Reverb WS   : ws://127.0.0.1:8081"
echo "  Frontend UI : http://localhost:3001"

(cd "$ROOT_DIR/backend" && php artisan serve --host=0.0.0.0 --port=8001) &
API_PID=$!

(cd "$ROOT_DIR/backend" && php artisan reverb:start --host=0.0.0.0 --port=8081) &
REVERB_PID=$!

(cd "$ROOT_DIR/frontend" && npm run dev -- --port 3001) &
WEB_PID=$!

trap 'kill $API_PID $REVERB_PID $WEB_PID 2>/dev/null || true' EXIT INT TERM
wait
