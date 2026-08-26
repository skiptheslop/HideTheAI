#!/usr/bin/env bash

set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${root}"

version="$(python3 -c 'import json, pathlib; print(json.loads(pathlib.Path("manifest.json").read_text())["version"])' 2>/dev/null)"
name="HideTheAI-${version}"
destination="${root}/downloads/${name}.zip"
staging="$(mktemp -d)"

cleanup() {
  rm -rf "${staging}"
}
trap cleanup EXIT

mkdir -p downloads "${staging}/${name}/images"

cp \
  manifest.json \
  ai-image-blocklist.js \
  settings.js \
  content.js \
  options.html \
  options.css \
  options.js \
  LICENSE \
  "${staging}/${name}/"

cp \
  images/icon-16.png \
  images/icon-32.png \
  images/icon-48.png \
  images/icon-128.png \
  "${staging}/${name}/images/"

rm -f "${destination}"
(cd "${staging}" && /usr/bin/zip -q -r -X "${destination}" "${name}")

echo "Built downloads/${name}.zip"
