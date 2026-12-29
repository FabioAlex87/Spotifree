#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "A iniciar Spotifree (apenas local em 127.0.0.1)..."

cd "$ROOT_DIR/backend"
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt
python server.py &
BACKEND_PID=$!

trap "kill $BACKEND_PID 2>/dev/null || true" EXIT

cd "$ROOT_DIR/frontend"
if [ ! -d "node_modules" ]; then
  yarn install
fi
yarn start
