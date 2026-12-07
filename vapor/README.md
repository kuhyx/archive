# `vapor` keeps you to one Steam game at a time

`vapor` gives you a new front end for Steam.
It installs games in less time than the Steam client does.
The `steam_installer` part does that job.
[DOCS-steam-installer.md](DOCS-steam-installer.md) holds the full text on it.
`vapor` also keeps you to the backlog rule that comes next.
The Steam Backlog Enforcer daemon makes that rule hold.

The rule makes you play one Steam game at a time.
You must earn at least one new achievement in the game it picks.
Then the tool can give you the next game.

An old rule made you get `100%` of each game.
That rule kept you on one game for weeks, and it did not work.
One new achievement now frees a game, but the game stays in the backlog.
The tool does not count it as done.
The tool brings it back later.

## The tool does these things

- The tool tracks your achievements.
- First it picks the game that it has not picked for the most time.
- A tie picks the game with the least HLTB time for all achievements.
- The tool skips a freed game for 7 days.
- The tool blocks `store.steampowered.com` with the `/etc/hosts` file.
- The tool wipes each game on the disk but the picked one.
- It kills each game process that it did not pick.
- It spots a new achievement in a game that it did not pick.
- It gets the HLTB time for each game.
- It keeps those times in a cache on disk.

## This command sets up the tool

```bash
python -m python_pkg.steam_backlog_enforcer.main setup
```

## These commands drive the tool

- `scan` scans your Steam games, gets HLTB data, and picks a game.
- `check` checks the picked game for a new achievement.
- `status` shows the pick and the block state at this time.
- `list` lists the games you have not yet done, from the `snapshot`.
- `skip` skips the picked game.
- `enforce` runs the Enforcer: it blocks the store, wipes games, and kills.
- `unblock [minutes]` frees the store for a while.
- By default that time lasts 15 minutes, and it can last 30 at most.
- The daemon keeps the store free for that time.
- Then the daemon blocks the store once more.
- `buy-dlc` gives you the same 15 minutes in the store.
- In that time you can buy a game or DLC.
- `reset` wipes all state.
- `total-block-research --until T` needs root.
- It gives you one store time for each full block.
- The tool shuts that store time at the end of the block.
- You can push that time out once.
- In that time, you can use Steam and the store.
- But you may play just the game Librarian.
- At `T` the daemon puts the full block back in place.
- It keeps the `~/.local/share/Steam` folder on the disk.
- `installed` lists the Steam games that you have on disk now.
- `uninstall` asks you first and then wipes each game that it did not pick.
- `setup` runs the first-time config.

## The `enforce` mode locks you to one game

```bash
sudo python -m python_pkg.steam_backlog_enforcer.main enforce
```

This mode takes these three steps:

1. It blocks the Steam store in `/etc/hosts`.
2. It wipes each game but the picked one.
3. It kills each game process that it did not pick, all the time.

## The tool wipes games straight from the disk

It wipes the `appmanifest` files and game folders in `~/.local/share/Steam/steamapps/`.
It keeps the Proton builds and the `Steam Linux Runtime`.

```bash
python -m python_pkg.steam_backlog_enforcer.main uninstall
```

## The MCP server lets Claude Code drive the tool

The Enforcer runs an MCP server: the `steam_backlog_enforcer._mcp` code.
Claude Code and the agents it starts can read the backlog through it.
They can drive the backlog through typed tools.

- These four tools read data: `get_dataset`, `get_status`, `get_stats`, and `list_backlog`.
- Two tools write, and a gate guards them: `pick_manual` and `block_gaming`.
- By default, each one just shows a dry run.
- You pass `confirm=true` to make the change for real.
- No one may put these write tools on the `allowlist`.
- Else an agent could skip the check that you make by hand.

The `pip install -e '.[mcp]'` command adds the optional `mcp` SDK.
The CLI and `systemd` paths keep it out of the main Python.
This script builds a `venv` just for Claude Code, and you run it once:

```bash
./scripts/setup_mcp.sh
```

Claude Code starts the server from that `venv`.
The [`.mcp.json`](./.mcp.json) file in git holds the server entry for this repo.
You start Claude Code in this repo once more.
Then you grant the prompt for the MCP server of this repo.
After that, Claude Code loads the server.
You check it with the `claude mcp list` command.

## The `steam_installer` part gets games

This repo took in the `steam-game-installer` repo as `steam_installer`.
It gets a game that you own with `depotdownloader`.
Then it makes Steam treat the game as installed.
The daemon runs it with the `python3 -m steam_installer.cli` command.
By hand, you run the `steam_installer/run.sh <appid|url|name>` script.
The `steam_installer/install_deps.sh` script installs the parts it needs.
The `install.sh` script runs that script.
[DOCS-steam-installer.md](DOCS-steam-installer.md) holds the full text on it.
