"""Tests for scripts/wine_reg_override.py."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from wine_reg_override import add_override, remove_override

REG = (
    "WINE REGISTRY Version 2\n\n"
    "[Software\\\\Wine\\\\DllOverrides] 1794497076\n"
    "#time=1dd72b9ed0c72ba\n"
    '"api-ms-win-crt-heap-l1-1-0"="native,builtin"\n'
)
LINE = '"dwmapi"="native,builtin"'


def test_add_inserts_under_header_after_time_line() -> None:
    lines = add_override(REG, "dwmapi").splitlines()
    assert lines[lines.index("#time=1dd72b9ed0c72ba") + 1] == LINE


def test_add_twice_is_idempotent() -> None:
    once = add_override(REG, "dwmapi")
    assert add_override(once, "dwmapi") == once


def test_add_creates_missing_section() -> None:
    text = add_override("WINE REGISTRY Version 2\n", "dwmapi")
    assert "[Software\\\\Wine\\\\DllOverrides]\n" + LINE in text


def test_remove_undoes_add() -> None:
    assert remove_override(add_override(REG, "dwmapi"), "dwmapi") == REG
