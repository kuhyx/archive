# `i3wm-mcp` lets an agent drive your i3 screen

This repo runs an [MCP](https://modelcontextprotocol.io) server for the [i3](https://i3wm.org/) window tool.
The i3 tool lays out the windows on your screen side by side.
Sway shares the same IPC, so the server drives **Sway** too.
An MCP client reads and drives your i3 or Sway session with it.
You can use Claude Code, Claude Desktop, or the MCP Inspector as the client.
The server gives the client a small set of tools.
Each tool has clear docs.

We tuned the tool docs for a high [Glama score for tool docs](https://github.com/glama-ai/tool-definition-quality-score).
The tools do not share jobs, so each job has one tool.
Each tool says what each field that it takes means.
Each tool states the type and shape of the data it sends back.
The `readOnlyHint` and `destructiveHint` tags tell the truth.

> This repo takes its base code from [`caninja/i3wm-mcp`](https://github.com/caninja/i3wm-mcp).
> That repo has the MIT terms.
> [ATTRIBUTION.md](ATTRIBUTION.md) lists the source and its terms.
> This new code calls i3 through the async `i3ipc` package.
> The old code used the `i3-msg` CLI.
> The new code folds 43 tools into 13.
> It adds tests and CI.
> It adds a typed shape for the data that each tool sends back.

## The server gives you 13 tools

Five tools read the state and change none of it.

- `get_tree` lists the windows in the layout tree.
- `get_tree` can skip the windows that you don't want.
- `get_focused` gives the facts on the window in focus now.
- `list_workspaces` lists each live workspace.
- `list_outputs` lists each screen that i3 draws on.
- `get_config` shows the version, the config, and the modes for your keys at once.

Five tools change the state.

- `focus_window` moves the focus by side, by match, or by `floating` or `tiling` state.
- `focus_window` can also move the focus one step up or down the tree.
- `move_window` moves a container to a side, a workspace, a screen, or the `scratchpad`.
- `move_window` can also move a container to the mid of the screen.
- `manage_workspace` shows a workspace or moves a window to that workspace.
- `manage_workspace` can also give a workspace a new name.
- `manage_workspace` also takes you to the next or the last workspace.
- `set_layout` sets the container layout, the way it splits, and the `border` style.
- `toggle_window_state` flips the `floating`, `fullscreen`, or `sticky` state.

Three tools get the `destructive` tag.

- `exec_application` starts a program through `i3 exec`, and that program can run any code.
- `run_command` sends raw text to i3 or Sway, and i3 runs it.
- With `run_command` you reach marks, gaps, the bar, `reload`, and `restart`.
- `kill_window` shuts the window in focus or the window that fits your rule.

You reach the rare i3 calls through `run_command`, not through tools of their own.
The rare calls set the marks, the `i3-gaps` gaps, and the `i3bar` bar.
The rare calls also show and hide the `scratchpad`.
The set of rare calls also has `reload`, `restart`, and, by choice, `exit`.
This keeps the set small, and each tool stays clear of the rest.

## The server needs i3 or Sway and Python

- You need a live **i3** (`≥4.x`) or **Sway** session.
- You need **Python ≥ 3.10**.

The server finds the i3 or Sway IPC through its env.
So you must start it **in the session that draws your screen**.
It needs `DISPLAY`, or `SWAYSOCK` or `I3SOCK`, in its env.
Claude Code and the MCP Inspector start it in that session.
So the server gets their env on its own.
A start from `systemd` or with no screen must pass those names by hand.

## These steps install the server

```bash
git clone https://github.com/kuhyx/i3wm-mcp
cd i3wm-mcp
python -m venv .venv
./.venv/bin/python -m pip install -e ".[dev]"
```

## This command runs the server

```bash
./.venv/bin/python -m i3wm_mcp        # this runs the server on stdio
```

### This command adds the server to Claude Code

The command `claude mcp add i3wm -- /absolute/path/to/i3wm-mcp/.venv/bin/python -m i3wm_mcp` adds it.

### The Inspector shows the tool docs

```bash
npx @modelcontextprotocol/inspector ./.venv/bin/python -m i3wm_mcp
```

## These checks guard the code

```bash
./.venv/bin/python -m pytest        # it runs the tests and the 100% coverage gate
./.venv/bin/ruff check . && ./.venv/bin/ruff format --check .
./.venv/bin/mypy src
./.venv/bin/python scripts/rubric_check.py   # it runs a local check that comes close to the TDQS score
```

## Three tools need care

The tools that read have no side acts.
You can take back each change that the tools that set the state make.
The `destructive` tag marks `exec_application`, `run_command`, and `kill_window`.
These three tools can run any command and shut apps.
Through `run_command`, they can also make i3 start fresh or end the session.
So you must treat them with care.
You must never feed them data from a source that you don't trust.

## The MIT terms let you use this code

[`LICENSE`](LICENSE) holds the full MIT terms.
