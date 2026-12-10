#!/bin/bash
set -euo pipefail

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Building..." >&2
mkdir -p ./lib
npx tsc

for i in ./src/*.wat; do
  file="$(basename "$i" .wat)"
  if [ ! -e "./lib/$file.wasm" ] || [ "./lib/$file.wasm" -ot "$i" ]; then
    tmp_wasm="$TMP_DIR/$file.wasm"
    npx wat2wasm --enable-all "$i" -o "$tmp_wasm"
    npx wasm-opt -O3 -all --disable-compact-imports "$tmp_wasm" -o "./lib/$file.wasm"
  fi
done

cp ./src/index.html ./lib/index.html
echo "Done." >&2
