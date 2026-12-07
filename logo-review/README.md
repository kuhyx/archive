# The `logo-review` page lets you judge rounds of logos

One page lets you judge rounds of draft logos on a PC or phone.

- You can give each logo a yes or a no.
- You can also ask the designer for a fix on a logo.
- You can write a note on each logo.
- You can draw marks on a logo: a `point`, `rectangle`, `circle`, or `arrow`.
- You can see each logo in the spots where it will show up.
- Those spots hold avatars at true size, the `favicon`, and the site's head.
- They also hold the `og` card, each in a light and a dark look.
- You can line up the forms of one type side by side.
- The round avatar at `20 px` shows each form.
- You pick one form per type, and then the one that wins.
- You can copy a line up as one image.
- You can also copy each logo of the round as one image.
- You can then paste that image in a chat.
- Each logo keeps its past through the rounds.
- Each logo also has a thread of talk with the designer.

## These steps run the tool

```
./run.sh [project-dir]                               # it starts the tool and shows it in a window on this PC
scripts/run.sh <project-dir> [port] [public-url]     # it starts just the server; it takes port 8793 by default
```

With no path, `./run.sh` serves the same logo set as last time.
`./run.sh --no-open` starts the server without a window.

This PC loads `http://127.0.0.1:8793/` with no key.

With no `public-url`, the server takes calls from the whole local network.
A phone on the same network scans a `QR` code with its browser.
The phone button in the top bar shows that code.
The code holds a key, and the phone keeps the key in a `cookie`.

A `public-url` names the `https` link of the tool.
A `reverse proxy` like Caddy serves the tool at that link.
With a `public-url`, the server takes calls just from `loopback`.
Then each guest from the proxy needs the key or a paired device.
At `https://logos.kuhy.duckdns.org`, kuhy serves his own tool.

## The phone app does what the page does

`app/` holds a Flutter app for Android.
The code names the app `com.kuhy.logo_review`.
Its name on the home screen reads `LogoJudge`.
The app does all the things that the page does.

- It shows the grid and its filters.
- It shows the yes, no, and fix calls, and the notes.
- It lets you draw marks by touch.
- It shows the talk with the designer.
- It shows each logo in its spots, and the past of each logo.
- It shows the line ups with the picks and the one that wins.
- It lets you send a tip with an image as a guide.
- It makes both share images, through the share sheet of the phone.

You pair the app once.
You press the phone button on the page of the PC.
Then you type the code that it shows in the app.
The code holds six signs from `0` to `9`.
You can use the code once, for five minutes.
The app then holds a key of its own, in the `Android keystore`.
The server keeps just the hash of the key in `<project-dir>/devices.json`.
A `rm` of that file ends the pair of each device.

The `Releases` page holds a signed `APK` for each push.
The app shows its errors at the foot of the screen.
The PC files them in `~/.local/state/app-errors-spool/logo-review.jsonl`.

## The `<project-dir>` folder holds one logo set

The folder holds `rounds.json`, and the top of `server.py` tells its form.
It holds the old `feedback-round<N>.json` files.
It holds the files that the page writes: `feedback.json` and `refs/`.
The designer writes `answers.json`.

## These checks test the tool

```
python3 -m pytest                                              # it tests the server on a fake set that it then drops
scripts/check_app.sh                                           # it runs `analyze`, the tests, and the coverage on the phone app
LOGO_REVIEW_PROJECT=<project-dir> ./run-check.sh check.mjs          # it checks the page at desktop size
LOGO_REVIEW_PROJECT=<project-dir> ./run-check.sh check-mobile.mjs   # it checks the page at phone size, and from the network
```

The two page checks drive `chromium` with no window.
They still test facts of kuhy's own logo set, from its round `13`.
So they need that logo set.
They need it until they get a test set of their own.
