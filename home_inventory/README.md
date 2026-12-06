# `home_inventory` tracks each thing in the house

`home_inventory` lists each thing in the house, and it works offline first.
It tracks books, PC parts, cords, food, and clothes.
It also tracks beds, desks, chairs, and the stuff you clean with.
It tells you four things.

1. **What you have:** the app lists each item, and you can search that list.
2. **What runs low:** each item has its own low mark.
   The app may have seen a lot of use of that item.
   Then it also shows a guess like "~9 days left".
3. **Where it sits:** the app keeps a tree of places of any depth.
   One path in it reads `korytarz › szafka z lewej › najwyższa półka › sekcja przy drzwiach`.
4. **What you need and what you can sell:** two flags track this.
   The app names these flags `wanted` and `sellable`.

We build the app with Flutter, **only for Android and the web**.
The desktop app runs the web build in a Chrome `--app` window.
A small wrap server on the PC hands out that build.
Flutter's own Linux build draws `~20fps` at `4K`.
The same Dart code in Chrome holds `~144fps`.
So you must never run `flutter create --platforms linux` here.

Each device shares its data with the rest, peer to peer.
Each sync reads and writes the private `kuhyx/syncs` repo on GitHub.
That repo just holds the files; it does not read them.
Each file path there has `inventory-sync/` at the front.
The shared [`crdt_sync`](https://github.com/kuhyx/utils) code does the sync.

## This part shows how the data works

The app keeps each item as a `CRDT` entry.
Each field keeps the last write and drops the rest.
So a phone can cut the count of an item by one.
At the same time, the desktop app can fix the place of that item.
The merge keeps both of those writes.

But that rule keeps only the last value.
So a write to `quantity` wipes out its own past.
So each change of the count also adds an `adjustment` entry to the log.
No code can change these entries once it writes them.
So the merge can't get these entries wrong.
Each `id` holds a `uuid`.
So the merge just keeps each `id` from both sides.
The app reads these entries to guess how fast you use each item.

Each `adjustment` notes why the count moved.
It holds one of four tags: `use`, `restock`, `correction`, or `initial`.
The app reads the tag from the spot that the user touched.
That tag does real work.
You might count a shelf again and find 6, but the app said 10.
Without the tag, the app can't tell that drop from four days of use.
Then the app would guess a burn rate near four times too high.
Only `use` feeds the rate.

The app drops each `adjustment` once it turns 180 days old.
The trim code reads just the fixed fields of each entry, and no more.
So each device makes the same choice, and all devices reach one state.
The `decode` hook of `syncLog` must run the trim.
A trim just at load time would miss the point.
The app might trim on this device and not in the sync.
Then a peer's old file could bring the entry back.
Then the app would push that entry right back out.
Each sync would then add a `commit` of waste, with no end.

## The app has three screens

An `IndexedStack` holds the three screens.
So each screen keeps its scroll spot and its search when you switch tabs.

- **Items** shows a search box, a filter sheet, and a sort list.
  It also shows a strip of sums.
  It also has a round add button (`FAB`).
  The badge on the filter shows the count of filters that you set.
- **Locations** shows the tree of places with counts, as deep as you like.
  You can add a place, change its name, move it, or drop it.
  A tap on a row sets the filter on the Items tab.
  So `HomeShell` owns that filter, not `ItemsScreen`.
  The tree keeps just the rows in view, in one flat list.
  Then it feeds them to a `ListView.builder`.
  It does not nest `ExpansionTile` rows.
  Each `ExpansionTile` would build a part for each node at each depth.
  It would do that for shut nodes too.
- **Shopping** shows two lists: *To buy* and *To sell*.
  *To buy* holds each item with too low a stock.
  It also holds each item with the `wanted` flag.
  That list joins two sets, so `ItemRepository` builds it, not an `ItemFilter`.
  One tap logs a `restock` of one ("bought one").
  You can take that tap back.

## These commands build and test the app

```bash
bash scripts/ci_mirror.sh        # it runs all the checks that CI runs; the push hook runs it too
bash scripts/check_file_length.sh --all   # it checks the cap of 250 lines
flutter test --coverage          # this gate needs 100% line coverage
lcov --summary coverage/lcov.info
flutter analyze --fatal-infos --fatal-warnings
dart format lib/ test/ tool/ bin/
flutter build apk --release      # it builds the phone app
flutter build web --release      # it builds the desktop app, and the wrap server serves it
```

The coverage gate wants tests to reach 100% of the lines.
And `ci_mirror.sh` checks that each file in `lib/` shows up in `lcov.info`.
Without that check, the first gate lets a gap through.
A file may have no test that loads it.
Then `lcov.info` does not list that file at all.
It does not list the file at 0%.
So the drop of a test file can raise the coverage score.
That script keeps a `COVERAGE_EXEMPT` list.
That list names the only files that may stay out.
That list holds three files with no lines that run.
It also holds two files that run only in the browser.
The `VM` can't load those two in a test.
An entry in that list can lose its point.
Its file may gain coverage, or we may drop that file.
Such an entry fails the build too.

## These steps run the desktop app

```bash
./run.sh                         # it builds the web build and starts the app window
./install_arch.sh                # it builds, packs, and installs the app through `pacman`
bash desktop/install_desktop_entry.sh   # it adds only the launch icon and the `.desktop` entry
```

`bin/home_inventory_desktop.dart` just runs the steps.
It starts each child process, writes to `stdout`, and sets the exit codes.
`lib/desktop/launcher.dart` holds each choice that it makes, so tests can reach them.
That file reads the flags and picks the browser to launch.
It also sets the paths of the profile and of the log.
No one may change those paths.
That profile's `IndexedDB` holds all the data.
The app takes the port from `lib/sync/desktop_wrapper.dart`.
It does not keep a second copy of that port.
So no one can change one port and miss the other.

`run.sh` installs no `GTK` tool chain, and we mean it that way.
This repo has no `linux/` folder for a Linux build, and it never will.
We draw the icons in `desktop/icons/` first and commit them.
This command draws them again.

```bash
PYTHONPATH=~/src/testsAndMisc python3 -m python_pkg.app_icons \
    generate --app home_inventory --linux-out desktop/icons
```

The shared script below deploys the app to the phone.
You must never take the app off the phone, since that wipes its data.

```bash
bash ~/.claude/scripts/phone_deploy.sh ~/src/home_inventory --release --shot /tmp/shot.png
```

## The app keeps a tree of places

Each place has its own `CRDT` entry (`kTypeLocation`).
An item does not hold its place as a string.
So the tree can hold a room before the room holds a thing.
And a new name costs one write.
The app does not touch each item in that place.
Each item has a `location_id`.
The app still writes the old `room` and `container` strings.
So a device on an old build still shows places.
Those strings help the old build while the new build spreads.
We will drop those strings once each device runs the new build.

**Both item forms put an item right in a place from the tree.**
The forms have no free text "Room" box.
They also have no second box for "Where in the room?".
A place at any depth fills one field.
The tree already shows which shelf sits where.
You can type a name that the tree does not have.
Then the form makes that place in the one that you picked.
It also tells you where the new place went.
The app works out the `id` from the name.
So you might type `Korytarz` next to a `korytarz` that the tree has.
Then the form picks the old place, and it does not make a twin.
You might add an item from a list with a filter.
Then the place of that list fills the field by default.
In the filter's branch, that place has the `id` next to the root.
With no filter, the form picks the place with the most items.
The app saved some items before it had the tree.
You might load such an item.
Then the next save files it in a real place.
It gets the same `id` that `planLocationMigration` would have picked.

**The app works out each `id`; it never mints a fresh one.**
`derivedLocationId(parentId, name)` makes a `uuid v5` in a fixed name space.
Two devices may each fold `room: 'Kitchen'` into an entry.
Or the user may type `"Garage"` on both while they are offline.
Each way, the two devices make the same `id`.
So the merge has no work to do.
A `v4` key on each side would yield two `Kitchen` places.
Then nothing would show that they stand for one room.
The app keys the `id` to the name that a place got at birth.
So a new name does not change the `id`.
So the `id` tracks the birth name, not the name in use now.
This has a cost.
Two child places with the same name and parent would share one entry.
So the add form turns down a child name that its parent already holds.

**The app turns down loops on write, and it breaks them on read too.**
`moveLocation` turns down a move of a place into its own branch.
But that guard can't see a move on a second device at that time.
This device puts `A` in `B`, and the other device puts `B` in `A`.
Each write wins its own field, and the merged graph forms a loop.
So `locationTree()` walks the tree down from the roots.
It notes each place that it sees.
Then it makes a root of each place that it did not reach.
This step has no chance in it, so each device gets the same tree.
A drop never takes the child places with it.
No one can take a drop back.
Each drop might take the child places too.
Then one wrong tap would wipe a whole branch on each device for good.
So the tree puts the child places back at the top.
Items in a dropped place show no place at all.

One step moves the old place strings into place entries.
The app runs it at the start and after each sync.
A peer on an old build can push items with the old strings.
But the `decode` hook of `syncLog` does **not** run this step.
The trim drops entries, but this step *adds* them.
New entries in that hook would make the merge read more on each tick.

## The repo keeps these rules

- **No file may pass 250 lines**, and that holds for code and for text.
  `scripts/check_file_length.sh` checks it in `pre-commit`, in `ci_mirror.sh`, and in the `file-length` job.
  So `ItemRepository` spans a set of `part` files.
  These files bear the names `item_repository_{reads,writes,locations,location_writes,barcodes,history,sync,suggestions,mapping}.dart`.
  Each file holds a public `extension` on the class.
  So call sites still read `repository.locationTree()`, and the class keeps its store private.
  `lcov.info` lists each part as its own entry.
  So the coverage gates see each part on its own.
- We copy `analysis_options.yaml` word for word from `~/src/diet-guard/app`.
  It takes `very_good_analysis`, and it must never take `flutter_lints`.
- `lib/ui/theme.dart` holds the design keys from the shared `unified-design-system`.
  The code must never call `ColorScheme.fromSeed`.
  Code in each other file must not hold a raw `Color` code.
- **No path from `lib/main.dart` may reach `dart:io`.**
  A `conditional export` hides the code for each kind of build.
  `repository_factory{,_io,_web}.dart` shows the way it works.
  One `import` in the wrong spot can break the web build.
- We push each `commit` straight to `main`.
  We make no side branch and no `PR`.
- The code takes `@immutable` from `package:meta`, never from `package:flutter/foundation.dart`.
  `tool/sync_smoke.dart` can reach the data types.
  `dart run` runs it with no Flutter, so it can't load the Flutter `SDK`.
- A backup holds the **raw `CRDT` log**.
  The app merges a backup when you load it.
  It does not wipe the data and swap in the backup.
  The clock of each field picks the write that wins.
  So an old backup can't roll back a new write.
