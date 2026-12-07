#!/bin/bash
# Build dist/OhDeer-HunterPresets.zip: UE4SS (pinned, checksum-verified) plus
# the HunterPresets mod, laid out so a player unzips it straight into the
# "Oh Deer" game folder (Steam > Manage > Browse local files).
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
readonly REPO_DIR
readonly UE4SS_TAG="v4.0.0"
readonly UE4SS_ZIP="UE4SS_v4.0.0.zip"
readonly UE4SS_SHA256="251ad0d1381a241750e036f5918cbf2b5d7ec58ebc608cb2dd09d459d0c81e45"
readonly CACHE_DIR="${REPO_DIR}/.tools/dl"
readonly OUT_ZIP="${REPO_DIR}/dist/OhDeer-HunterPresets.zip"
# UE4SS loads from next to the game executable.
readonly GAME_BIN="OhDeer/Binaries/Win64"

need() { command -v "$1" >/dev/null || { echo "missing tool: $1" >&2; exit 1; }; }

fetch_ue4ss() {
    mkdir -p "${CACHE_DIR}"
    if [[ ! -f "${CACHE_DIR}/${UE4SS_ZIP}" ]]; then
        gh release download "${UE4SS_TAG}" -R UE4SS-RE/RE-UE4SS \
            -p "${UE4SS_ZIP}" -D "${CACHE_DIR}"
    fi
    echo "${UE4SS_SHA256}  ${CACHE_DIR}/${UE4SS_ZIP}" | sha256sum -c --quiet
}

main() {
    need gh; need unzip; need zip; need sha256sum
    fetch_ue4ss
    # Global, not local: the EXIT trap runs after main returns.
    STAGE="$(mktemp -d)"
    trap 'rm -rf "${STAGE}"' EXIT
    local bin="${STAGE}/${GAME_BIN}"
    mkdir -p "${bin}"
    # Only the loader, its settings, licence and shared helpers: the bundled
    # cheat/console example mods stay out of a friends' release.
    unzip -q "${CACHE_DIR}/${UE4SS_ZIP}" dwmapi.dll 'ue4ss/UE4SS.dll' \
        'ue4ss/UE4SS-settings.ini' 'ue4ss/LICENSE' 'ue4ss/Mods/shared/*' -d "${bin}"
    mkdir -p "${bin}/ue4ss/Mods/HunterPresets"
    cp -r "${REPO_DIR}/HunterPresets/Scripts" "${REPO_DIR}/HunterPresets/HunterPresets.default.txt" \
        "${bin}/ue4ss/Mods/HunterPresets/"
    printf 'HunterPresets : 1\n' > "${bin}/ue4ss/Mods/mods.txt"
    cp "${REPO_DIR}/README.md" "${STAGE}/HunterPresets-README.md"
    mkdir -p "$(dirname "${OUT_ZIP}")"
    rm -f "${OUT_ZIP}"
    (cd "${STAGE}" && zip -qr "${OUT_ZIP}" .)
    echo "built ${OUT_ZIP}"
}

main "$@"
