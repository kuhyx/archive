"""Night lockdown (23:00-05:00 GUI teardown) is not leisure time.

The shadow week billed every lockdown night as ``failclosed:display``
(6 h a day). Only that one reason is dropped, and only while the display is
really gone AND night-lockdown's root state file reads ``LOCKED``: a stuck
``LOCKED`` with a live display still bills, and games and media always do.
"""

from __future__ import annotations

from dataclasses import replace
from typing import TYPE_CHECKING

import pytest

from leisure_watch import lockstate
from leisure_watch._sensors import SinkInput, Window
from leisure_watch.classify import classify
from leisure_watch.extserver import ReportStore
from leisure_watch.watcher import gather
from tests.test_classify import BASE, SETTINGS
from tests.test_watcher import _cfg

if TYPE_CHECKING:
    from pathlib import Path

DARK = replace(BASE, display_ok=False, idle=None)


@pytest.mark.parametrize(
    ("text", "locked"),
    [("LOCKED\n", True), ("LOCKED", True), ("UNLOCKED\n", False), ("", False)],
)
def test_state_file(tmp_path: Path, text: str, *, locked: bool) -> None:
    path = tmp_path / "state"
    path.write_text(text, encoding="utf-8")
    assert lockstate.night_locked(path) is locked


def test_missing_state_file_is_unlocked(tmp_path: Path) -> None:
    assert not lockstate.night_locked(tmp_path / "nope")


def test_dark_display_during_lockdown_is_free() -> None:
    now = classify(replace(DARK, night_locked=True), SETTINGS)
    assert (now.state, now.reasons) == ("free", ())


def test_dark_display_outside_lockdown_still_fails_closed() -> None:
    now = classify(DARK, SETTINGS)
    assert [r.key for r in now.reasons] == ["failclosed:display"]


def test_stuck_locked_state_with_live_display_still_bills() -> None:
    snap = replace(BASE, night_locked=True, window=Window(5, "mpv", "mpv", "x"))
    assert [r.key for r in classify(snap, SETTINGS).reasons] == ["app:mpv"]


def test_media_during_lockdown_still_bills() -> None:
    sink = SinkInput(7, "mpv", "mpv")
    now = classify(replace(DARK, night_locked=True, sinks=(sink,)), SETTINGS)
    assert [r.source for r in now.reasons] == ["media"]


def test_gather_reads_the_state_file(tmp_path: Path) -> None:
    cfg = replace(_cfg(tmp_path), night_state=tmp_path / "night")
    assert not gather(cfg, ReportStore(), lambda _argv: None).night_locked
    (tmp_path / "night").write_text("LOCKED\n", encoding="utf-8")
    assert gather(cfg, ReportStore(), lambda _argv: None).night_locked
