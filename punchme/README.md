# The `punchme` app tracks the hours you work

The app logs the start of your work day when you check in.
It logs the end of the day when you check out.
It shows if you owe hours to your job deal.
It also shows if you have hours to spare.

The home screen shows one huge button.
A tap starts a wait of three seconds, and you can stop it.
You tap once more to stop the wait.
The button then shows `CHECK OUT` in place of `CHECK IN`.
The `CHECK OUT` look gives the exact flip of the `CHECK IN` look.
The app logs the time of the *first* tap.
It never logs the end time of the wait.

Only Android phones run the app.
The app keeps all its data on the device.
The app has no sync.

## The app has four screens

- `Home` shows the button, the times of this day, and the sum so far.
- `Statistics` shows the hours you lack or have spare per week, month, and year.
- `History` lists each day that the app logged.
- A tap on a day in `History` lets you fix its times.
- In `History`, you can also add a day that you did not log.
- `Settings` sets the hours per work day and your work days of the week.
- `Settings` also holds a calendar of free days and the exports.

## The app sets a goal for the day

When you check in, the app works out how long this day should last.
It picks the length so that no card on `Statistics` stays red.
The goal takes the full work day.
It adds a slice from the first card that shows a gap.
The app can hand that clock time to the `Clock` app as an alarm.
It shows the time below the button while the day runs.

- If the **week** shows a gap, the app adds that gap to this day.
- For one case, you log `7h56m` on the first day of the week.
- That gap sets the goal for day two to **`8h04m`**.
- So a check in at `09:00` needs a check out at `17:04`.
- If only the **month** shows a gap, the app splits that gap.
- It spreads the parts on the work days left in the week.
- That list of days holds this day too.
- If only the **year** shows a gap, the app splits that gap.
- It spreads the parts on the work days left in the month.
- That list of days holds this day too.

The app takes the same sums that the `Statistics` cards show.
So the alarm and the red chip always show the same thing.
Spare hours never cut the length of a day.
The goal always has at least the length of the full work day.
The app caps the check out at `23:59`.
The `Clock` alarm holds just an hour and a minute.
An alarm for a time past `00:00` would wake you at the wrong hour.
A box then tells you how much of the gap the goal can't fill.

## The app writes three kinds of files

An export writes a file in `CSV`, JSON, or `iCalendar` form.
The `iCalendar` file has a name that ends in `.ics`.
The app hands each file to the share sheet of Android.
The `.ics` file gives each day a fixed `UID` that comes from its date.
So a second load of an export just **sets** the old events right.
It does not add a twin of each past day.

## These rules shape the sums

- A day holds just one check in and one check out.
- The **check in** date picks the day for the pair.
- So the start day owns a night shift from `22:00` to `02:00`.
- That day counts the whole shift.
- The app adds owed hours just for **done** work days.
- The app skips the day of a check in with no check out yet.
- It keeps that day out of both sides of the sum.
- The `Home` screen shows it on its own as the sum so far.
- So `Statistics` shows `0` at dawn on the first day of the week.
- It does not show a gap of a full day.
- Once you check out, the app counts the hours of that day.
- The app then adds the hours of that day to the owed sum.
- The app counts no owed time from days before the **first day you logged**.
- So the app shows `On track` right after a fresh install.
- It does not owe each work day since `1 January`.
- The app counts **`0` hours** for a past day with no check out.
- It never counts the time that has passed since then.
- `History` puts the `missing check-out` mark on that day.
- You fix the day there.
- The app writes each time stamp as local `ISO-8601` text.
- Each stamp *also* holds its shift from `UTC`.
- It steps dates with a new `DateTime` each time.
- It does not add a `Duration` of `24` hours.
- So a `DST` day of `23` or `25` hours gets the right sum.

## These steps build and test the app

```sh
flutter pub get
# The script runs the `analyze`, `format`, and `test` steps.
# It also runs the coverage gates and builds the `APK`.
bash scripts/ci_mirror.sh
```

`scripts/ci_mirror.sh` holds the whole gate.
It runs the same steps as CI, in the exact same way.
It needs **`100%` line coverage**.
It also checks that each file in `lib/` has a test.
If no test loads a `lib/` file, `lcov.info` leaves that file out.
`lcov.info` gives it no `0%` line.
So a gate that reads just `lcov.info` would let such files pass.
`flutter_test` can't run a few lines.
Such a line gets `// coverage:ignore-line` and a note on why.
The repo has just one such line, on `main()`.

You set up the hooks with `scripts/install_hooks.sh`.

## The code takes the `MIT` terms

[The `LICENSE` file](LICENSE) holds the full `MIT` text.
