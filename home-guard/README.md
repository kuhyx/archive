# `home-guard` locks your PC until you clear a zone of your home

The tool locks your PC until you clear the due zone of your home.
A photo proves the work, not a claim.
It joins four tools of the same kind as the fifth:

- [`screen-locker`](https://github.com/kuhyx/screen-locker) guards your gym work.
- [`diet-guard`](https://github.com/kuhyx/diet-guard) guards your meals.
- [`leetcode-guard`](https://github.com/kuhyx/leetcode-guard) guards your code drills.
- [`wake-alarm`](https://github.com/kuhyx/wake-alarm) guards the start of your day.

All five tools share the [`gatelock`](https://github.com/kuhyx/utils/tree/main/gatelock) code as their back end.
It gives them the lock window and the judge that rules on all gates.

## These rules pick the zone and judge the proof

The tool gives you one zone at a fixed slot each day.
It takes its form from `diet-guard`: a slot with no log locks the PC.
Zones like the desk, the kitchen counter, or the front hall take turns.
When you clear it, the tool picks the next zone.
The tool loops the same list, so you never clear a zone for good.

**A photo proves the work, but no one grades the photo.**
No model, of sight or of text, grades the room in the photo.
That would let an LLM judge pass or fail in a loop.
This group of tools keeps the LLM out of it as a rule.
The tool takes these steps in its place:

1. When a slot is due, the PC makes a token for one use.
   It posts the token to Firebase RTDB, which just moves it and stores none.
2. The phone app gets the token and shows the zone that is due.
   You take a photo with the camera **in the app, and just that camera**.
   The app has no way to pick a saved shot.
   So no one can send an old photo.
   The app sends the photo up with the same token, word for word.
3. The PC checks that the token fits the one that it made.
   It checks that no one has used that token yet.
   If both checks pass, the PC takes the photo.
   It turns the photo back to a file and saves it as proof.
   Then it wipes the RTDB node at once.

The phone never gets a shared key.
This plan posts a token and waits for the phone to send it back.
The file [`docs/DOCS-marker-protocol.md`](docs/DOCS-marker-protocol.md) tells why this plan beats a key on the phone.

**A true sync break never gives you a free pass with no cap.**
The gate still arms the lock on time, with or without the net.
A PC with no net gets the same lock as the other gates.
If the tool can't check a slot, you get one way to pass it.
That way caps how much you may use it in a span of days.
Each use adds time to the next lock.
You must write a note that says why you need it.
The tool takes the same "sick mode" that `gatelock.EscapePolicy` and `EscapeTracker` give `screen-locker`.
It lets that one slot pass.
It does not pick the next zone.
It does not mark the zone as cleared.

## These steps install the tool

```bash
bash install.sh
```

The script puts the code in the user `site-packages` of the PC's own Python.
The `systemd` job runs the Python at `/usr/bin/python`, with no `venv`.
The script also adds the gate's `systemd` user timer and seeds the zone list.
It does **not** run a thing with `sudo`.
For the HMAC key step, it just prints the command for you to run.
You need that key just if you want signed lines in the log.
If you skip it, the gate still does its job and writes plain lines.

**The script won't start the timer if the PC lacks a Firebase session.**
A file at `~/.config/home_guard/firebase_auth.json` holds that session.
A gate that can't post its test can't let a photo meet it.
So each slot would burn your sick mode cap.
You should seed a session first, with one Google sign-in.
Google asks you to say yes, then sends you back.
We built this step to seed each app on the PC at once.

```bash
python3 ~/src/utils/crdt-sync/tool/seed_session.py
```

## These commands run the tool

```bash
python -m home_guard init            # it seeds or shows the zone list; a new run does no harm
python -m home_guard status          # it shows if the gate is due, and for which zone, and writes nothing
python -m home_guard gate            # the timer runs this one about once each half hour
python -m home_guard gate --demo     # it shows a soft lock that you can close, so you can try it
```

## The phone app takes the photo

The `app/` folder holds the Flutter half (`com.kuhy.home_guard`, for Android).
It has one screen with the zone that the PC waits on.
The screen has one **Take photo** button, which starts the camera in the app.
The app has no way to pick saved shots, by plan.
After the send, it checks the proof node until the PC wipes it.
Then it shows the word `accepted`.
It sends its data to Firebase and to no one else.
The shared Sync page signs you in as `321krzychu@gmail.com` with Google one-tap.

```bash
~/.claude/scripts/phone_deploy.sh ~/src/home-guard/app --release   # it builds the app and puts it on the phone
scripts/deploy.sh                  # it ships to the PC and the phone; a new run does no harm
scripts/register_oauth_client.sh   # you run it once: it makes the Android OAuth client on the Google site
scripts/set_release_secrets.sh     # you run it once: it sets the CI keys that sign the app
```

You test the app with `cd app && flutter analyze && flutter test --coverage`.
The tests must reach 100% line coverage.
The camera and key store parts call the phone's own code.
A `coverage:ignore` tag skips them, and the phone tests them for real.
CI (`release-apk.yml`) runs the checks and the tests.
If both pass, it posts a signed APK for each commit.

## These steps test the code

```bash
python3 -m pytest home_guard/tests/ -q --cov=home_guard --cov-report=term-missing
```

Each part of the code has 100% coverage, but the Tk lock window does not.
The files `_lock.py` and `_view.py` hold the lock window.
The test in `tests/test_lock_integration.py` checks it in a new way.
That test runs the real lock from end to end on its own.
It gets its own Xvfb screen and a fresh `GATELOCK_RUNTIME_DIR`.
So it never moves your real screen or the judge's real shared state.
Your live gates still use that state.
The doc string of `_lock.py` tells why its coverage shows too low.
The test runs in a child task, so the count does not see it.

## The MCP server lets Claude Code read the state

Like the one in `screen-locker`, the server reads data but never writes it.
It gives four tools: `get_status`, `get_zone_rotation`, `get_clear_history`, and `explain_lock`.
**It has no tool that writes at all.**
The `diet-guard` app has one `log_meal` tool, with a gate on it.
This tool must never take a claim on its own as proof.
That rule also bars a claim that an MCP client makes for you.

```bash
./scripts/setup_mcp.sh
```

You then start Claude Code in this repo once more.
It asks if you trust the MCP server of this repo.
You then give that prompt your yes.

Each MCP tool has a CLI twin that works without Claude.
These twins help you once you have spent your use cap.

- For `get_status` and `explain_lock`, you run the `python -m home_guard status` command.
- For `get_zone_rotation`, you run the `python -m home_guard zones` command.
- For `get_clear_history`, you run the `python -m home_guard history [--limit N]` command.
