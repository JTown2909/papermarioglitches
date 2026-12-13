#!/bin/bash
# High Caps v22 / ChargeTime v275: compile the shake search kernel to WebAssembly (build_hc.py and build_page.py inline shake_kernel.wasm.b64).
# Needs clang with the wasm32 target and wasm-ld (as charge_live/build_kernel.sh).
set -e; cd "$(dirname "$0")"
clang --target=wasm32 -O3 -nostdlib -Wl,--no-entry -Wl,--export-all -Wl,--initial-memory=1048576 -Wl,--max-memory=1048576 -o /tmp/shake_kernel.wasm shake_kernel.c
base64 -w0 /tmp/shake_kernel.wasm > shake_kernel.wasm.b64; rm /tmp/shake_kernel.wasm; wc -c shake_kernel.wasm.b64
