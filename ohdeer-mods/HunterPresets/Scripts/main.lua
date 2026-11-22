-- HunterPresets: UE4SS glue. Runs on EVERY player's machine. When the game
-- names the hunter, each machine swaps its own copy of the lobby settings
-- (BP_GameSettingsSubsystem), because the hunter's speed, bow and trail cam
-- read that local copy. All logic lives in hunter_presets.lua.
local script_dir = debug.getinfo(1, "S").source:match("^@(.*[/\\])") or "./"
package.path = script_dir .. "?.lua;" .. package.path
local core = require("hunter_presets")

local TAG = "HunterPresets: "
local GAME_STATE_CLASS = "/Game/Game/Core/MainGameLoop/GameState/MainGameState.MainGameState_C"
local HUNTER_CLASS = "/Game/Game/Hunter/BP_Hunter.BP_Hunter_C"
local HOOKS = {
    GAME_STATE_CLASS .. ":OnRep_Hunter's Player State",
    HUNTER_CLASS .. ":ReceiveBeginPlay",
}

local function log(message)
    print(TAG .. message .. "\n")
end

local function load_config()
    local path = script_dir .. "../HunterPresets.txt"
    local file = io.open(path, "r")
    if not file then
        log("no config at " .. path .. ", mod idle")
        return core.parse_config("")
    end
    local config, errors = core.parse_config(file:read("a"))
    file:close()
    for _, problem in ipairs(errors) do
        log("config " .. problem)
    end
    return config
end

local config = load_config()
local state = core.new_state()

local function settings()
    local subsystem = FindFirstOf("BP_GameSettingsSubsystem_C")
    if subsystem and subsystem:IsValid() then
        return subsystem
    end
    return nil
end

local function hunter_name()
    local game_state = FindFirstOf("MainGameState_C")
    if not (game_state and game_state:IsValid()) then
        return nil
    end
    local player_state = game_state["Hunter's Player State"]
    if not (player_state and player_state:IsValid()) then
        return nil
    end
    return player_state:GetPlayerName():ToString()
end

local function with_settings(action)
    local subsystem = settings()
    if not subsystem then
        log("settings subsystem not found")
        return
    end
    local function read(field) return subsystem[field] end
    local function write(field, value)
        log(("  %s: %s -> %s"):format(field, tostring(subsystem[field]), tostring(value)))
        subsystem[field] = value
    end
    action(read, write)
end

local last_hunter
local function on_hunter_event()
    local name = hunter_name()
    if not name or name == last_hunter then
        return
    end
    last_hunter = name
    log("hunter is '" .. name .. "'")
    with_settings(function(read, write)
        local preset = core.on_hunter_chosen(state, config, name, read, write)
        log(preset and ("applied preset " .. preset) or "no preset, lobby settings")
    end)
end

-- Blueprint classes only exist once their map loads, so hooks are retried
-- after every map load until each one registers.
local registered = {}
local function register_hooks()
    for _, path in ipairs(HOOKS) do
        if not registered[path] then
            local ok = pcall(RegisterHook, path, on_hunter_event)
            if ok then
                registered[path] = true
                log("hooked " .. path)
            end
        end
    end
end

RegisterLoadMapPostHook(function(_, world)
    local map = world:get():GetFullName()
    if map:find("LobbyMap", 1, true) then
        last_hunter = nil
        with_settings(function(_, write) core.on_lobby(state, write) end)
        log("lobby: settings restored")
    end
    register_hooks()
end)

register_hooks()
log("loaded, " .. (next(config.players) and "players listed" or "no players listed"))
