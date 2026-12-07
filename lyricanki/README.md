# The `lyricanki` app turns a song into Anki cards

The app turns a song into a deck of Anki cards.
The deck gets each word of the song text once.
The app finds the root form of each word.
A real dictionary gives the sense of each word.
Each card also shows the line of the song that held the word.

You pick a track and clear the box of each word that you know.
The app then writes a `.apkg` file for you.
You load that file in Anki or AnkiDroid.
The app reads Spanish songs for now.
The pack form can hold words in each tongue.

Each card has four fields.

- The `Word` field holds a word like `saber` from the song.
- The `POS` field holds the part of speech, like `verb` for that word.
- The `Gloss` field holds the sense, like `to know, to understand (a fact); to find out` here.
- The `Line` field holds the song line, like `Quiero desnudarte a besos despacito` here.

## These steps run the app

```bash
flutter pub get
flutter run                       # it runs the app on the desktop
flutter run -d <android-device>   # it runs the app on your phone
```

At first start, the app has no dictionary.
You tap the icon for the app files and get the pack.
The pack takes 43 MB.
A release on GitHub holds the pack as a file.
So we host no server for it.
No one counts or bills the data that flows.

## This map shows where the code lives

- `lib/services/pack/` gets, stores, and reads the dictionary pack.
- `lib/services/pipeline/` splits the song text into words and builds the cards.
- `lib/services/apkg/` writes the `.apkg` file with the Anki schema and the note `guid` keys.
- `lib/screens/` holds the screens for search, track pick, word check, and packs.
- `tools/pack_builder/` holds the tool that builds the pack.
- Only the app team runs that tool, and the app never ships it.

On Android, the app puts each pack in its own folder.
The shared disk holds that folder.
The folder `/sdcard/Android/data/com.kuhy.lyricanki/files/packs` holds them.
The app does not put them in its private docs folder.
So `adb push` can load a 43 MB pack from your PC.
So each test install does not pull the pack from the network.
The app puts each deck file in `files/exports` in that same place.
The app does that for the same cause.
The share sheet then hands the deck to AnkiDroid.
From API 30, the file pick screen in Android can't show the `Android/data` folder.
So a path in the text does not help the user.

## These scripts check the code

```bash
./scripts/ci_mirror.sh            # it runs `analyze`, `format`, the tests, and 100% line coverage
./scripts/phone_verify.sh         # it builds the app, installs it, and puts the files on the phone
```

CI runs the `ci_mirror.sh` script.
The coverage gate needs 100% and lets you skip no line.
The gate caps each file at 250 lines.

The tool that builds the pack has its own test suite:

```bash
cd tools/pack_builder && python3 -m pytest
```

## The pack tool builds a pack

You can read the full steps in `tools/pack_builder/README.md` file.
In short, the tool turns Wiktionary files from `kaikki.org` into an SQLite file.
The tool must read those files in the right line.
The tool must read the English Wiktionary file first.
That file gives the sense of Spanish words in English.
