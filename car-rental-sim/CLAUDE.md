# CLAUDE.md — car-rental-sim

Top-down car rental sim (pick up tourists, deliver them, take damage, repair
or buy a better car). Godot 4 (GDScript), GL Compatibility renderer for wide
hardware support.

- Git remote: `origin` → `github.com/kuhyx/car-rental-sim`.
- No image/audio assets: every visual is `_draw()` primitives or a themed
  `Label`/`Button`, so the repo stays plain text. Keep it that way unless art
  is explicitly added under `~/data/car-rental-sim_binaries/`,
  per the global binary-files rule.
- **Palette is locked to Lospec AYY4** (`scripts/palette.gd`): INK `#00303b`,
  CORAL `#ff7777`, PEACH `#ffce96`, CREAM `#f1f2da`. Never introduce a fifth
  colour; pick from `Palette.*` only.

## Commands

- Headless syntax/parse check (no window): `godot --headless --path . --quit`
- Publish to itch.io (https://kuhyx.itch.io/car-rental-sim, public, free):
  `tools/publish_itch.sh` — export (preset "Web", single-threaded) →
  `tools/web_smoke.py` headless-Chromium check → butler push. CI runs the
  same export + smoke test, and `.github/workflows/deploy-itch.yml` runs
  `tools/publish_itch.sh` automatically once `ci` is green on `main` and
  game files changed since the live build (docs/`.github`-only commits are
  skipped). Force a redeploy: `gh workflow run deploy-itch.yml -f force=true`.
- **After adding a `class_name` script** the global class cache must be
  rebuilt or the headless run fails with "Could not find type X":
  `godot --headless --editor --path . --quit-after 1`. This also writes the
  `.uid` file next to the script — commit it.
- No test framework — `tools/check_text_free.gd` is a plain headless
  `SceneTree` guard (no words on any Label/Button, every event fires its
  cue). It needs a throwaway `XDG_DATA_HOME` so `user://save.json` is never
  touched (it refuses to run without one). Otherwise verified by playing
  (Xvfb + xdotool). If real coverage is added later, prefer GUT.
- run: `godot --path .`
- test: `XDG_DATA_HOME="$(mktemp -d)" godot --headless --path . --script tools/check_text_free.gd`
- test-changed: `XDG_DATA_HOME="$(mktemp -d)" godot --headless --path . --script tools/check_text_free.gd`
- lint: `godot --headless --path . --quit`
- coverage: n/a: no automated tests yet
- coverage-gaps: n/a: no automated tests yet

## Architecture

- `project.godot` — autoloads `GameState`, fixes the window to the world size
  (960x640) so no camera is needed, cream clear colour.
- **No text anywhere the player sees** (kuhy's textgate rule): events are
  cues (`scripts/cue.gd` `Cue.Kind`; `Hud.last_cue` / `Car.last_cue` expose
  the latest), numbers are digits only, no `$` or `%`. Colour is never the
  only channel; no alpha. Old wording lives only in code comments.
  `CarModel.display_name` is never rendered (accessibility name only).
- `scripts/palette.gd` — the four colours.
- `scripts/glyphs.gd` — static `_draw()` pictograms (coin, pip, check, lock,
  wrench, crack, hatch, garage sign, keycaps, digits). `car_art.gd` draws a
  car model (driving `Car` and garage cards share it).
- `scripts/glyph_button.gd` — text-less clickable `Control` with explicit min
  size; `car_card.gd` / `repair_button.gd` extend it (never `disabled`, so an
  unavailable click can still fire the BLOCKED cue).
- `scripts/readout.gd` + `damage_bar.gd` — HUD coin/number, seat pips, damage
  bar (cracks at 33 % and 66 %). `cue_fx.gd` — palette frame blink + shake.
  `float_text.gd` — rising coin + number. `keycap_hint.gd` — first-run keycaps
  (seen flags persist in `save.json` under `hints`).
- `scripts/save_store.gd` — `user://save.json` read/write; corrupt or missing
  file reads as an empty dict.
- `scripts/game_state.gd` — money, current car, damage, catalog (`CarModel`:
  id/name/price/max_health/capacity/size/body/trim), `speed_factor()` (lerps
  1.0 → 0.4 with damage), `repair()` ($2 per point), `buy_car()`. Persists
  after every mutation and restores in `_ready`.
- `scripts/car.gd` — `CharacterBody2D`; arrow movement scaled by
  `speed_factor()`, rotates to face velocity, applies damage on hard
  collisions, draws body/wheels/windows/passenger heads/dents.
- `scripts/pickup_point.gd` / `destination_point.gd` — `Area2D` markers.
  Pickup checks `passengers < capacity`; destination carries its `fare`.
- `scripts/garage.gd` — `Area2D` zone (bottom-left, clear of the HUD).
- `scripts/ground.gd` — road grid, `z_index = -1`.
- `scripts/hud.gd` — `CanvasLayer`; readout + garage panel. Emits
  `buy_requested`/`repair_requested`; `main.gd` decides.
- `scripts/main.gd` — builds the world, keeps three tourists waiting (never
  under the HUD corner or on the garage), prices fares by distance, wires
  every signal.

Every entity is built via a static `create()` factory instead of a `.tscn`
scene file, so adding a new entity type means one new script, not a scene +
script pair.

## Pitfalls

- Never `queue_free()` inside a `body_entered` handler — the physics server
  is mid-flush and crashes. Use `call_deferred("queue_free")`.
- The HUD has no `Button`/`Label` any more; new controls extend
  `GlyphButton` and draw themselves from palette colours.
- Adding an `Area2D` from a physics callback errors ("flushing queries"):
  use `add_child.call_deferred(...)`.

## Conventions

- Tabs for indentation (Godot/GDScript convention), typed GDScript
  (`var x: int`, typed function returns) throughout.
- One responsibility per script; `main.gd` orchestrates but game objects own
  their own behavior.
- Work directly on `main`, commit and push without asking (per global
  git-rules). End commits with
  `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.
