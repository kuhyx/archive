#!/usr/bin/env python3
"""Add or remove one DLL override in a Wine prefix's user.reg.

UE4SS ships as dwmapi.dll; Wine/Proton prefers its own builtin dwmapi unless
the prefix says "native,builtin". Editing the prefix (instead of a Steam launch
option) keeps the setup scriptable. Run only while the game is closed: Wine
rewrites user.reg on exit.
"""

from __future__ import annotations

import sys
from pathlib import Path

SECTION = "[Software\\\\Wine\\\\DllOverrides]"


def override_line(dll: str) -> str:
    """Return the registry value line that makes Wine load the native DLL."""
    return f'"{dll}"="native,builtin"'


def add_override(text: str, dll: str) -> str:
    """Return text with the override present, creating the section if needed."""
    line = override_line(dll)
    lines = text.splitlines()
    if line in lines:
        return text
    for index, current in enumerate(lines):
        if current.startswith(SECTION):
            # Skip the "#time=" line Wine writes right under the header.
            insert_at = index + 1
            if insert_at < len(lines) and lines[insert_at].startswith("#time="):
                insert_at += 1
            lines.insert(insert_at, line)
            return "\n".join(lines) + "\n"
    return text.rstrip("\n") + f"\n\n{SECTION}\n{line}\n"


def remove_override(text: str, dll: str) -> str:
    """Return text without the override line."""
    line = override_line(dll)
    kept = [current for current in text.splitlines() if current != line]
    return "\n".join(kept) + "\n"


def main(argv: list[str]) -> int:
    """CLI: wine_reg_override.py add|remove <user.reg> <dll>."""
    if len(argv) != 4 or argv[1] not in {"add", "remove"}:
        sys.stderr.write("usage: wine_reg_override.py add|remove <user.reg> <dll>\n")
        return 2
    action, path, dll = argv[1], Path(argv[2]), argv[3]
    text = path.read_text(encoding="utf-8")
    change = add_override if action == "add" else remove_override
    path.write_text(change(text, dll), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
