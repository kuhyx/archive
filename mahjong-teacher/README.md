# This game helps you learn `Riichi` mahjong

You learn `Riichi` mahjong in the browser as you play it.
You can play `East-only` or a full `hanchan`.
Three weak bots with a fixed `seed` take the rest of the seats.
At each point you can press ✎ (or `F12`) to freeze the table.
Then you can mark each thing you like.
You can draw a box, an `arrow`, a ring, a pen line, or text.
You can also tap a `tile`, `meld`, `discard`, score, or `dora` to pick it.
Then you ask a thing in English or Polish.
Claude writes its words back from your own plan through `claude -p`.
That way it needs no API key.
The game's own facts beat the facts from the model.
Each thread keeps its place until you say `"ok that is clear"`.
The game logs the whole play-through to build a guide.

You can mark a thing and tap ➤, with no need to type a word.
Then Claude tells you at once what it means.
It shows a small view, like `tiles` or the `Japanese` term.
The view can also shine a spot of light on the table.
It tells you what it would teach next.
You can tap ✗ to hear it in a new way.
You can type to guide it, and you tap ✓ once it is clear.
The 🎓 key plays the guide that the game built from your marks so far.
`?tutorial=1` plays that guide too.
`DOCS-tutorial.md` holds the same guide as a set of stills.

- You can play the game on the PC with `./run.sh`.
  - Or you load the installed `service` at http://127.0.0.1:8797/.
- You can play the game on the phone at https://mahjong.kuhy.duckdns.org.
  - You use your `Google` sign in there.
  - The PC `worker` sends each of Claude's words back through `Firebase`.
  - So the PC needs no port that the web can reach.
- `pnpm tutorial-brief ~/data/mahjong-teacher/logs/play-<id>.json` writes the brief for a guide from a log.
- `pnpm tutorial-coverage` checks that the guide shows each thing you marked.
  - It prints `OK`, or it lists the things that lack a scene.

These docs tell you more:

- `DOCS-features.md` shows the flows and the checks.
- `DOCS-design.md` lists where the rules come from.
- `DOCS-relay.md` shows the phone link, the key, and the `systemd` `units`.
- `CLAUDE.md` lists the commands.
