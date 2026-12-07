#!/bin/bash
# Full test suite (runs in about a second): Lua logic tests plus Python helper tests.
set -euo pipefail
cd "$(dirname "$0")/.."
lua5.4 tests/test_hunter_presets.lua
python3 -m pytest -q tests
