#!/bin/bash
# Run tests under xvfb, ensuring .venv exists with dev dependencies.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

# Ensure .venv exists with dev dependencies
if [[ ! -d .venv ]]; then
    ./scripts/setup_dev.sh
fi

# Run tests under xvfb
exec env -u DISPLAY xvfb-run -a .venv/bin/python -m pytest -p no:cacheprovider -q "$@"
