# The `game-research` app shoots games for design research

The app films a game while you play it, for design research.
This desktop app helps you learn from the games you look up to.
You pick a Steam game that you have installed, then you press Start.
Then Steam starts the game.
The app films the screen of the game and grabs the game sound too.
While you play, you drop marks: good, bad, `confusing`, or note.
You drop them with the buttons or with hot keys.
Only a live session takes the hot keys.

When you press Stop, the app starts a check job.
The job cuts the film into scenes and finds the parts that stay still.
It picks some frames and writes a caption for each frame.
A chain of models writes the captions, eight frames per call.
If one model fails, the next model in the chain takes its place.
Then one call to Claude Opus fills a research form.
The repo you aim at holds that form.
That form holds the `research questions` of the repo.
That call writes its text in English.

The command `game_research_analyze --finish <slug>` starts a last run for one game.
That run joins the drafts of all the sessions of the game.
Then it writes a report.
You set up a `systemd` user timer with `install.sh --step resume`.
The timer starts a job again after a crash or use cap stopped it.
It does the same when the PC shuts down mid job.

The screen of the app shows no text.
It shows icons, `capsule` images, and counts.
Flutter web runs the app in a Chrome `--app` window.
A local Dart program wraps the app.
It owns `ffmpeg`, the files, the hot keys, and the check jobs.

## These steps install and run the app on `Arch`, `i3`, and `X11`

```bash
# it gets the tools from `pacman` and builds the app
# it adds a tick sound, an icon, and a desktop file
./install.sh
gtk-launch game-research        # you can also start it from `dmenu` as `PlayStudy`
```

The flag `install.sh --step deps|build|tick|desktop|hooks` runs one step.

## The buttons and hot keys drop marks

- The play button starts the game, and no hot key does that.
- The thumbs up button or `Mod+F1` marks a good part.
- The thumbs down button or `Mod+F2` marks a bad part.
- The `?` button or `Mod+F3` marks a part that leaves you lost.
- The note button shows a field for one line.
The `Enter` key saves the note.
- The key `Mod+F4` shows a `dmenu` line for a note.
- The stop button or `Mod+Shift+F4` stops the film.
- When you quit the game, that stops the film too.
- The app takes hot keys only while it films.

Each mark plays a short tick.
It also lights up the edge of the game screen for `300 ms`.
The light shows green, red, `yellow`, or blue, one per mark.

## Each session gets its own folder

The app puts each session in its own folder at `~/data/game-research/<stamp>-<game>/`.

- The film goes in `recording.mkv`, and it has one chapter per mark.
- The film has `HEVC NVENC` frames at `near-lossless` and `FLAC` sound.
- `markers.jsonl` holds the marks.
- `session.json` holds the facts of the session.
- `analysis/` holds scenes, stills, frames, clips, and `contact sheets`.
- That folder also holds the captions and the state of the job.

Each session writes its own draft to this file:
`<target>/docs/research/games/<game>/DOCS-research-<game>-<stamp>.md`.
The app does not commit the draft.
It adds one `todo` task that asks you to read the draft.

## The app needs these tools

- The app needs `ffmpeg` with `NVENC`.
- If `HEVC NVENC` fails, the app tries `H.264 NVENC` and then `libx264` instead.
- It needs PipeWire or `Pulse`, `sxhkd`, `dmenu`, and `xrandr`.
- The flash tool needs the `Tk` kit.
- The app needs a browser from the Chrome line.
- Flutter `3.50.1` builds the app.

Three tools write the captions.

- The app calls the `claude` CLI on your paid plan.
- The OmniRoute gate at `127.0.0.1:20128` serves more models.
- The app reads the key from `~/.config/omniroute/api_key` at run time.
- The `ollama` tool runs the `qwen3-vl:30b-a3b-instruct` model.

## These steps test the app

```bash
scripts/test.sh core|desktop|analysis|app   # it runs the Dart tests of one folder per call
scripts/test.sh coverage                    # it checks that the tests run each line in `lib/`
scripts/test.sh py                          # it tests the flash tool in `xvfb-run`
e2e/run.sh build && e2e/run.sh up && e2e/run.sh F1 && e2e/run.sh F1-check
e2e/screenshot.sh <dir>                     # it takes shots of the app at `2560x1440` and `3840x2160`
```

The `E2E` test brings its own private `Xvfb` screen.
It sets up a fake Steam, fake models, and a fake `todo` CLI.
It does not touch the real screen, the real sound, or the real Steam.
