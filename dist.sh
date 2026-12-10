#!/bin/bash
set -euo pipefail

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Building dist..." >&2
rm -rf ./dist
mkdir -p ./dist
npx tsc --noEmit

sed '/DEBUG_START/,/DEBUG_END/d' ./src/utils.wat > "$TMP_DIR/utils.wat"
sed '/DEBUG_START/,/DEBUG_END/d' ./src/wasmcomp.wat > "$TMP_DIR/wasmcomp.wat"
npx wat2wasm --enable-all "$TMP_DIR/utils.wat" -o "$TMP_DIR/utils.wasm"
npx wat2wasm --enable-all "$TMP_DIR/wasmcomp.wat" -o "$TMP_DIR/wasmcomp.wasm"
npx wasm-merge -all --disable-compact-imports \
  "$TMP_DIR/utils.wasm" utils \
  "$TMP_DIR/wasmcomp.wasm" wasmcomp \
  -o "$TMP_DIR/merged.wasm"
npx wasm-opt -O3 -all --disable-compact-imports "$TMP_DIR/merged.wasm" -o ./dist/wasmcomp.wasm

npx esbuild ./src/wasmcomp.ts --bundle --splitting --minify --format=esm --outdir=dist
npx html-minifier-terser --collapse-whitespace --remove-comments --minify-js true ./src/index.html -o ./dist/index.html
echo "Done." >&2
