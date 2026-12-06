#!/usr/bin/env python3
"""Test runner that auto-creates .venv if missing, then runs pytest under xvfb."""

import logging
import os
import subprocess
import sys
import venv


_log = logging.getLogger(__name__)


def ensure_venv():
    """Create .venv and install package if it doesn't exist or is incomplete."""
    venv_path = ".venv"
    pip = os.path.join(venv_path, "bin", "pip")
    python = os.path.join(venv_path, "bin", "python")

    if not os.path.exists(venv_path):
        _log.warning("Creating virtual environment...")
        venv.create(venv_path, with_pip=True)
        subprocess.check_call([pip, "install", "--upgrade", "pip"])
        subprocess.check_call([pip, "install", "-e", ".[dev]"])
    else:
        # Check if focus_guard is importable; if not, reinstall
        try:
            subprocess.check_call(
                [python, "-c", "import focus_guard"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except subprocess.CalledProcessError as exc:
            _log.warning("Reinstalling package: import focus_guard failed: %s", exc)
            subprocess.check_call([pip, "install", "-e", ".[dev]"])
    return python


def main():
    python = ensure_venv()
    # Run pytest under xvfb
    cmd = [
        "xvfb-run",
        "-a",
        python,
        "-m",
        "pytest",
        "-p",
        "no:cacheprovider",
        "-q",
    ] + sys.argv[1:]
    env = os.environ.copy()
    env.pop("DISPLAY", None)  # unset DISPLAY like "env -u DISPLAY"
    result = subprocess.run(cmd, env=env)
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
