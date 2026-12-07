#!/bin/bash
# Install the built release into this PC's Steam copy of Oh Deer (Linux,
# Proton). Also sets the per-game Wine DLL override UE4SS needs under Proton,
# so no Steam launch option is required. --uninstall removes both.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
readonly REPO_DIR
readonly APP_ID="2708450"
readonly STEAM_APPS="${STEAM_APPS:-${HOME}/.local/share/Steam/steamapps}"
readonly GAME_DIR="${STEAM_APPS}/common/Oh Deer"
readonly BIN_DIR="${GAME_DIR}/OhDeer/Binaries/Win64"
readonly USER_REG="${STEAM_APPS}/compatdata/${APP_ID}/pfx/user.reg"
readonly ZIP="${REPO_DIR}/dist/OhDeer-HunterPresets.zip"
readonly OVERRIDE_LINE='"dwmapi"="native,builtin"'

refuse_if_running() {
    # Wine rewrites user.reg on exit, and swapping DLLs under a live game is
    # unsafe, so only touch anything while the game is closed.
    if pgrep -f 'OhDeer-Win64-Shipping' >/dev/null; then
        echo "Oh Deer is running; close it first" >&2
        exit 1
    fi
}

set_override() {
    [[ -f "${USER_REG}" ]] || { echo "no Proton prefix; launch the game once first" >&2; exit 1; }
    grep -qF "${OVERRIDE_LINE}" "${USER_REG}" && return 0
    python3 "${REPO_DIR}/scripts/wine_reg_override.py" add "${USER_REG}" dwmapi
}

install() {
    [[ -f "${ZIP}" ]] || "${REPO_DIR}/scripts/build_release.sh"
    unzip -qo "${ZIP}" 'OhDeer/*' -d "${GAME_DIR}"
    set_override
    echo "installed into ${BIN_DIR}"
}

uninstall() {
    rm -rf "${BIN_DIR}/ue4ss" "${BIN_DIR}/dwmapi.dll"
    [[ -f "${USER_REG}" ]] && python3 "${REPO_DIR}/scripts/wine_reg_override.py" remove "${USER_REG}" dwmapi
    echo "removed"
}

main() {
    refuse_if_running
    case "${1:-}" in
        --uninstall) uninstall ;;
        "") install ;;
        *) echo "usage: $0 [--uninstall]" >&2; exit 2 ;;
    esac
}

main "$@"
