#!/usr/bin/env bash

set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${root}"

if ! command -v uv >/dev/null 2>&1; then
  echo "uv is required to generate Chrome Web Store assets" >&2
  exit 1
fi

uv run --with pillow python scripts/build-icons.py
uv run --with pillow python scripts/build-store-assets.py

echo "Built extension icons, Chrome Web Store promotional images, and screenshots"
