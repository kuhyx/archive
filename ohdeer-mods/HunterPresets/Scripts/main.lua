-- HunterPresets: UE4SS glue. Runs on EVERY player's machine. When the game
-- names the hunter, each machine swaps its own copy of the lobby settings
-- (BP_GameSettingsSubsystem), because the hunter's speed, bow and trail cam
-- read that local copy. All logic lives in hunter_presets.lua.
local script_dir = debug.getinfo(1, "S").source:match("^@(.*[/\\])") or "./"
package.path = script_dir .. "?.lua;" .. package.path
local core = require("hunter_presets")

local TAG = "HunterPresets: "
local MOD_DIR = script_dir .. "../"
local GAME_STATE_CLASS = "/Game/Game/Core/MainGameLoop/GameState/MainGameState.MainGameState_C"
local HUNTER_CLASS = "/Game/Game/Hunter/BP_Hunter.BP_Hunter_C"
local REP_HOOK = GAME_STATE_CLASS .. ":OnRep_Hunter's Player State"
local SPAWN_HOOK = HUNTER_CLASS .. ":ReceiveBeginPlay"

local function log(message)
    print(TAG .. message .. "\n")
end

local function read_file(path)
    local file = io.open(path, "rb")
    if not file then return nil end
    local text = file:read("a")
    file:close()
    return text
end

-- Updates ship only the .default file, so a player's edited list survives
-- unzipping a new version over the old one.
local function load_config()
    local path = MOD_DIR .. "HunterPresets.txt"
    local text = read_file(path)
    if not text then
        text = read_file(MOD_DIR .. "HunterPresets.default.txt") or ""
        local out = io.open(path, "wb")
        if out then
            out:write(text)
            out:close()
            log("created " .. path)
        end
    end
    local config, errors = core.parse_config(text)
    for _, problem in ipairs(errors) do
        log("config " .. problem)
    end
    return config
end

local config = load_config()
local state = core.new_state()

local function valid(object)
    return object and object:IsValid() and object or nil
end

local function hunter_name()
    local game_state = valid(FindFirstOf("MainGameState_C"))
    local player_state = game_state and valid(game_state["Hunter's Player State"])
    return player_state and player_state:GetPlayerName():ToString() or nil
end

-- Returns false when the subsystem is not there yet, so the caller retries.
local function with_settings(action)
    local subsystem = valid(FindFirstOf("BP_GameSettingsSubsystem_C"))
    if not subsystem then
        log("settings subsystem not found")
        return false
    end
    local function read(field) return subsystem[field] end
    local function write(field, value)
        log(("  %s: %s -> %s"):format(field, tostring(subsystem[field]), tostring(value)))
        subsystem[field] = value
    end
    action(read, write)
    return true
end

local last_hunter
local function on_hunter_event(source)
    local name = hunter_name()
    log(("%s fired, hunter %s"):format(source, name and ("'" .. name .. "'") or "unknown"))
    if not name or name == last_hunter then
        return
    end
    local applied = with_settings(function(read, write)
        local preset = core.on_hunter_chosen(state, config, name, read, write)
        log("hunter is '" .. name .. "': " .. (preset and ("preset " .. preset) or "lobby settings"))
    end)
    if applied then
        last_hunter = name -- only after the writes ran, so a miss can retry
    end
end

-- Diagnostic: what the spawned hunter actually uses, not what we wrote.
local function log_hunter_values(hunter)
    local pawn = valid(hunter:get())
    local movement = pawn and valid(pawn.CharacterMovement)
    if movement then
        log(("hunter pawn: MaxWalkSpeed=%s JumpZVelocity=%s"):format(
            tostring(movement.MaxWalkSpeed), tostring(movement.JumpZVelocity)))
    end
end

-- Blueprint classes only exist once their map loads, so hooks are retried
-- after every map load until each one registers.
local registered = {}
local function try_hook(path, pre, post)
    if registered[path] then return end
    if pcall(RegisterHook, path, pre, post) then
        registered[path] = true
        log("hooked " .. path)
    end
end

local function register_hooks()
    try_hook(REP_HOOK, function() on_hunter_event("OnRep") end)
    try_hook(SPAWN_HOOK, function() on_hunter_event("BeginPlay") end,
        function(hunter) pcall(log_hunter_values, hunter) end)
end

RegisterLoadMapPostHook(function(_, world)
    -- Clients may re-read the host's session settings on travel, so a
    -- repeat hunter is re-applied each map (values come from the baseline,
    -- so this never stacks).
    last_hunter = nil
    local ok, map = pcall(function() return world:get():GetFullName() end)
    if ok and map:find("LobbyMap", 1, true) then
        with_settings(function(_, write) core.on_lobby(state, write) end)
        log("lobby: settings restored")
    elseif not ok then
        log("map name unreadable: " .. tostring(map))
    end
    register_hooks()
end)

register_hooks()
log("loaded, " .. (next(config.players) and "players listed" or "no players listed"))
