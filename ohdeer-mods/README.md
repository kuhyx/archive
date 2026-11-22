# Oh Deer: HunterPresets

When a player you name becomes the hunter, the mod changes the round's
settings for that player, making the hunter easier or harder to play. Everyone else plays with
the lobby's settings.

**Everyone in the lobby must install the mod with the same
`HunterPresets.txt`.** The game keeps a copy of the lobby settings on every
PC, and the hunter's speed, bow and trail cam read the copy on the hunter's
own PC. If only the host has the mod, only *Sanity Speed* changes.

## Install (Windows)

1. Steam: right-click **Oh Deer** > **Manage** > **Browse local files**.
2. Unzip `OhDeer-HunterPresets.zip` into that folder. Let it merge folders.
3. Start the game once. The mod creates
   `OhDeer/Binaries/Win64/ue4ss/Mods/HunterPresets/HunterPresets.txt`.
   Edit it in Notepad, or replace it with the shared one from your group.
   Updating the mod later keeps your edited file.

To uninstall, delete `dwmapi.dll` and the `ue4ss` folder from
`OhDeer/Binaries/Win64`.

## Install (Linux / Steam Deck, Proton)

Do the Windows steps, then set the game's Steam launch options to
`WINEDLLOVERRIDES="dwmapi=n,b" %command%`. With this repo checked out,
`scripts/install_local.sh` does all of it without the launch option.

## Naming players

Under `[players]`, write `name = easier` or `name = harder`. Use the name
exactly as the mod logs it: after a round starts, open
`OhDeer/Binaries/Win64/ue4ss/UE4SS.log` and look for
`HunterPresets: hunter is '...'`. Capital letters and extra spaces don't matter.

## Which settings work

| Setting | Changed by the mod? |
|---|---|
| Hunter Movement Speed, Hunter Jump Height | yes |
| Max Stored Arrows, Arrow Recharge Rate, Arrow Firing Delay | yes |
| Trail Cam Recharge Rate, Sanity Speed | yes |
| Deer Movement Speed, Hunger Speed, Fart Delay, Fart Strength | yes |
| Number Of AI, Number Of Food | no: deer spawn before the hunter is picked |

When everyone is back in the lobby, the mod restores the lobby values.
Changes made in the lobby become the new base values.

## Develop

- Logic tests: `lua5.4 tests/test_hunter_presets.lua`
- Helper tests: `python3 -m pytest -q tests`
- Build the zip: `scripts/build_release.sh` (gives `dist/OhDeer-HunterPresets.zip`)
- Install here (Linux, game closed): `scripts/install_local.sh`
  (`--uninstall` reverts)

Built on [UE4SS](https://github.com/UE4SS-RE/RE-UE4SS) v4.0.0 (MIT).
