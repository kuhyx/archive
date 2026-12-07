# The `focus-guard` app locks the PC

The app locks the PC at sign in or at the day's start.
This lock needs a past `focus-project` work day that missed its minutes.
The app frees the PC once this day's minutes reach its count.
You earn those minutes on the phone.

- `CLAUDE.md` holds the rule and the laws that must stay true.
- You install the app as `kuhy` with `./install.sh`, and you never use `sudo`.
- The command `python3 -m focus_guard status` shows the call and does not lock.
