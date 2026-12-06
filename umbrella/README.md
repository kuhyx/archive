# This app tells you if you need an umbrella

The app asks one thing each day: **take an umbrella or not?**
It also tells you how sure it is.
It does not show how hot or cold it gets.
It does not show the wind, the air pressure, or a week view.
It just shows the rain that falls in one span of time.
The app counts the rain from when you leave home until you come back.
We mark the time you leave with an `X`.
We mark the time you come back with a `Y`.

Only Android phones can run the app.
The app has the name `com.kuhy.umbrella` on the phone.
It builds with Flutter 3.47.5, and `.fvmrc` pins that version.

## The app makes its call in these steps

- The app takes the forecast from the [Open-Meteo](https://open-meteo.com) **ensemble** API.
- That API costs you nothing.
- It needs no key, and you do not need to sign up.
- The app picks the `icon_seamless` model.
- That model gives 40 forecast runs, and we call each run a "member".
- Of the Open-Meteo ensembles, just this one gives real rain for each hour.
- ECMWF and GFS spread each 3-hour sum out on its three hours.
- That spread hides short bursts of rain.
- For each member, the app adds `rain + showers` to get the rain.
- The app skips snow.
- The API puts sleet and rain that turns to ice in the `rain` field.
- The app marks a member as **wet** when it finds one wet hour.
- A wet hour brings 0.2 mm of rain or more in your trip.
- The API marks each value with the time at the *end* of its hour.
- So if you leave at 08:30, the app counts the hour with the 09:00 stamp first.
- That hour holds the rain from 08:00 to 09:00.
- Then the app adds each hour that comes next.
- To get the chance of rain, the app counts the wet members.
- Then it splits that count by the count of all members.
- At 30 % or more, the app says to take the **umbrella**.
- You can change that 30 % in the app.
- The app checks your home.
- If you set a place you go to, the app checks that place too.
- The place with more rain sets the call.

## The app sends you a note at these times

- You set a plan for each day of the week.
- By default, the plan holds the days from Monday to Friday.
- On those days, the plan sets 08:00 as the time you leave.
- It sets 17:00 as the time you come back.
- By default, the plan skips the weekends.
- The app sends you one note **30 min before you leave**.
- You can set that gap from 10 to 120 minutes.
- The app works out the call when the alarm fires.
- It never bakes the call the night before.
- The app checks the rain once more 5 min before you leave.
- It sends a new note **only if the call flipped**.
- With no network, the app shows the last saved forecast.
- It also tells you how old that forecast is.
- With no forecast at all, it shows `Couldn't check the rain` on the screen.
- So the app never skips a note.
- The app sets exact alarms through `USE_EXACT_ALARM`.
- At install, the phone gives the app that right.
- On each launch, the app sets the alarms once more.
- The app does the same each time an alarm fires.
- It also sets them once more each time the phone boots.

## These lines put the app on the phone

```bash
# This line puts a debug build on the phone.
~/.claude/scripts/phone_deploy.sh ~/src/umbrella
# This line puts a release build on the phone.
~/.claude/scripts/phone_deploy.sh ~/src/umbrella --release
```

The `--release` line needs the `android/key.properties` file.

## You can check a call on your own

`scripts/crosscheck_verdict.sh` works out the chance of rain once more.
It calls just `curl` and `jq`, and it shares no code with the app.

```bash
~/src/umbrella/scripts/crosscheck_verdict.sh 52.2342 20.9767 08:00 17:00
```

The script prints a line like this one:

`hours=9 usable=40 wet=39 share=98%`

## These lines test the app

```bash
# This line checks the code and runs the tests with coverage.
flutter analyze && flutter test --coverage
# This line does the same job as the line above.
bash scripts/ci_mirror.sh
```
