# `leisure-watch` signs facts on how you use the desktop

**We shut `leisure-watch` down on 2026-11-16.**
`earned_time` 0.22.0 drops the budget for games and leisure.
In it, `leisure_active()` always gives false, and `go-live` says no.
So no code reads these facts now.

`./install.sh --uninstall` turns off the `systemd` job.
It drops the browser add-on from `Helium`, with its `conf` file.
It also drops the root wrap script of that add-on.
It also drops the add-on from `LibreWolf`.
It drops the root switch file too.
It keeps the `pip` package, since the guard needs `leisure_watch.procscan`.
It also keeps the day logs and the `LibreWolf` `prefs`.
You should not run `install.sh` or `scripts/deploy.sh` with no `--uninstall` flag.
You run them bare just to bring the watch back.

`leisure-watch` puts out signed facts on how you use the desktop.
It marks your time as **leisure**: games, clips, the web, and chat.
It marks your time as **free** when you get work done.
It marks your time as **paused** when a lock holds its grab.
It also marks **paused** time when `i3lock` runs.
This tool forms Phase 1 of the roll out for the leisure budget.
`TODO-leisure-rollout.md` lays out that roll out.
In this phase, it just *counts* the time.
The root guard (`steam-backlog-enforcer`) stays the one tool that keeps the books.

## The tool checks five things each `5 s`

- **Focus**: the tool reads the `X11` `_NET_ACTIVE_WINDOW`.
  From there, it reads `_NET_WM_PID`, `WM_CLASS`, and the name of the window.
  It skips the focus when `xprintidle` shows `180 s` or more.
- **Sound**: it counts each `pipewire` sink stream that plays now.
  `pactl -f json list sink-inputs` lists those streams.
  It also counts each browser tab that makes a sound, with focus or not.
- **Games**: it reads `Steam` (`SteamAppId`) and the game launch apps.
  It also reads each task that the tool should count.
  `leisure_watch.procscan` does this work.
  This repo got the code from the guard.
- **Pause**: it sees each `gatelock` claim that holds its grab, or a live `i3lock`.
- **Browsers**: two browsers, `Helium` and `LibreWolf`, send the front tab.
  They also send each tab with sound.
  Our add-on (`extension/`) sends them to `http://127.0.0.1:8775/report`.
  A browser with focus and an old note counts its time as leisure.
  The tool counts a note as old past `15 s`.
  Each other browser counts its time as leisure too.
  This rule makes the tool fail closed.

`leisure_watch/default_allowlist.toml` holds the base `allowlist`.
`~/.config/leisure-watch/allowlist.toml` adds rows to it, with the same tables.
The tool loads them fresh on each change.

## The tool writes two files

- `$XDG_RUNTIME_DIR/leisure-watch/now.json` keeps the rules of `contract C3`.
  The key in `/etc/workout-locker/hmac.key` signs the file with `HMAC-SHA256`.
- `~/.local/share/leisure-watch/<YYYY-MM-DD>.jsonl` counts the seconds per `(state, source, key)`.
  You read that file to check the `allowlist`.
  The log starts each new day at 06:00.

## These steps run the tool

```sh
./install.sh                                  # it sets up the package, the add-on, and the user job
python3 -m leisure_watch status --json        # it shows the live state
python3 -m leisure_watch report [--day D]     # it lists the top leisure keys of a day
leisure-watch go-live --dry-run               # it checks Phase 2 first, and it writes nothing
leisure-watch go-live [--force] [--date D]    # it turns on Phase 2 from the next day; it needs root
leisure-watch go-live --undo                  # it brings back the old budget
```

## You start Phase 2 with the `go-live` command

`go-live` first checks these facts:

- The watch runs and writes a fresh `now.json`.
- The tool saw both add-ons in the last `24 h`.
- Each add-on runs the build that this package ships, or a later one.
- `~/.local/state/leisure-watch/ext.json` keeps both of those facts.
- The guard runs, and its `shadow` fields hold fresh data.
- Each live `gatelock` claim has `grab_held`.

Then it writes the next game day into `/etc/leisure-watch/leisure_from` with `sudo install`.
The `--date` flag picks a day up to 14 days out instead.
If the day is live by now, the tool gives back `exit 0`.
The watch turns off `kuhytrack-budget.timer` on the first tick of that day.
Per `Q13`, `kuhytrack-budget.timer` runs its job until Phase 2 takes charge.
`--undo` turns that job on once more.
Just `earned_time.leisure_active(gaming_day)` tells if Phase 2 is on.

A `GET` on `http://127.0.0.1:8775/status` gives back these keys.

```json
{"active", "spent", "allow", "local_hosts", "deny_ports",
"internal_schemes", "used_seconds", "budget_seconds", "day"}
```

The guard sets `spent` once it counts `seconds >= budget_seconds`.
The guard counts that on the game day that starts at 06:00 this day.
Phase 2 at rest never marks the day as `spent`.
The tool may see `active` and still fail to read the state.
Or the `last_tick_at` stamp may show an age of more than `60 s`.
Then the tool fails closed and marks the day as `spent`.
A new `day_key` shows that you used no time yet.

The add-on acts once the state shows both `active` and `spent`.
It sends each tab that is not free to its own `spent.html`.
A site that the `allowlist` lacks makes its tab not free.
Each of `file:`, `view-source:`, `blob:`, `data:`, and `ftp:` makes its tab not free.
The add-on keeps each tab on a built-in scheme of the browser.
It runs the same match code as `Python`, with lists from `/status`.
The add-on keeps the last `/status` that it got.
The add-on may fail to reach the `daemon`.
Then a last known `active` state blocks the tabs, the same as `spent`.
Each note from the add-on holds its `version`.
`GET /now` now gives the full doc that the tool builds.

In `now.json`, each `reasons[]` entry with a `pid` can hold an optional `start`.
That `start` holds field 22 of `/proc/<pid>/stat`, in raw ticks.
So a kill tool can spare a `pid` that a new task got.
`facts.Reason(source, key, pid, label, start=None)` builds such an entry.

The root guard calls this `API` with just the `stdlib`.
The API holds `leisure_watch.procscan` and `leisure_watch.lockstate.paused_by()`.
It also holds `leisure_watch.facts.read_now(path, now, max_age=15)` and `leisure_watch.daylog.gaming_day(ts)`.

`kuhytrack/` holds the `kuhytrack` store of past use.
`git subtree` brought it in with its whole past.
It keeps its own gates and its own file tree.
