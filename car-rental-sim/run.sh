#!/bin/bash

# ============================================================================
# run.sh — install the game's only dependency (Godot 4) and launch it.
#
#   ./run.sh                  install if missing, import once, launch the game
#   ./run.sh --install-only   deps + first-run import only, no window (vmbox/CI)
#   ./run.sh -- <args>        anything after `--` is forwarded to the game
#
# Arch-only: godot comes from pacman. Only what the probe cannot find gets
# installed, so an existing godot on PATH is left alone.
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly SCRIPT_DIR
SCRIPT_NAME="$(basename "$0")"
readonly SCRIPT_NAME

INSTALL_ONLY=0

usage() {
	echo "Usage: $SCRIPT_NAME [--install-only] [-- <game args>]"
	echo "  --install-only   install dependencies, do not launch"
	echo "  -h, --help       show this help"
}

die() {
	echo "Error: $*" >&2
	exit 1
}

validate_requirements() {
	[[ -r /etc/arch-release ]] || die "Arch Linux only (installs via pacman)"
	command -v pacman >/dev/null || die "pacman not found"
}

# Single pacman transaction for every missing package. --noconfirm only when
# nobody is at the keyboard (vmbox / CI); interactive runs see the transaction.
install_pkgs() {
	local -a pkgs=("$@")
	[[ ${#pkgs[@]} -gt 0 ]] || return 0
	echo "Installing: ${pkgs[*]}"
	local -a flags=(-S --needed)
	if [[ ! -t 0 ]]; then
		flags+=(--noconfirm)
		if ! sudo -n true 2>/dev/null; then
			echo "sudo needs a password and stdin is not a terminal. Run:" >&2
			echo "  sudo pacman -S --needed ${pkgs[*]}" >&2
			exit 1
		fi
	fi
	sudo pacman "${flags[@]}" "${pkgs[@]}"
}

# ensure_deps "command|package" ... — install every package whose command is missing.
ensure_deps() {
	local -a missing=()
	local pair
	for pair in "$@"; do
		command -v "${pair%%|*}" >/dev/null || missing+=("${pair##*|}")
	done
	install_pkgs "${missing[@]}"
}

# First editor run builds .godot/ (gitignored), registers every class_name in
# the global class cache and writes the .uid files — without it a fresh clone
# fails with "Could not find type X".
import_project() {
	if [[ ! -d "$SCRIPT_DIR/.godot" ]]; then
		echo "First run: importing project"
		godot --headless --editor --path "$SCRIPT_DIR" --quit-after 1
	fi
}

main() {
	validate_requirements
	ensure_deps "godot|godot"
	import_project
	if (( INSTALL_ONLY )); then
		echo "Dependencies installed; skipping launch (--install-only)"
		return 0
	fi
	if [[ $# -gt 0 ]]; then
		exec godot --path "$SCRIPT_DIR" -- "$@"
	fi
	exec godot --path "$SCRIPT_DIR"
}

# Parse arguments; everything after `--` belongs to the game.
while [[ $# -gt 0 ]]; do
	case $1 in
		--install-only)
			INSTALL_ONLY=1
			shift
			;;
		-h|--help)
			usage
			exit 0
			;;
		--)
			shift
			break
			;;
		*)
			echo "Unknown option: $1" >&2
			usage >&2
			exit 1
			;;
	esac
done

main "$@"
