-- Game-free logic for HunterPresets: config parsing and the swap/restore
-- state machine. main.lua feeds it read/write closures over the game's
-- BP_GameSettingsSubsystem, so this file is testable with plain lua5.4.
local M = {}

-- Settings the game reads AFTER the hunter is picked (see README: "Which
-- settings work"). Number Of AI / Food are left out on purpose: deer spawn
-- before the pick, so swapping them would only hit the next round.
M.FIELDS = {
    ["Hunter Movement Speed"] = "float",
    ["Hunter Jump Height"] = "float",
    ["Max Stored Arrows"] = "int",
    ["Arrow Recharge Rate"] = "float",
    ["Arrow Firing Delay"] = "float",
    ["Trail Cam Recharge Rate"] = "float",
    ["Sanity Speed"] = "float",
    ["Deer Movement Speed"] = "float",
    ["Hunger Speed"] = "float",
    ["Fart Delay"] = "float",
    ["Fart Strength"] = "float",
}

local function trim(text)
    return (text:gsub("^%s+", ""):gsub("%s+$", ""))
end

local function normalize_name(name)
    return trim(name):lower()
end

-- "x1.5" multiplies, "+2"/"-1" adds, a bare number replaces.
local function parse_change(text)
    local op, number = text:match("^([x%+%-]?)%s*([%d%.]+)$")
    local amount = number and tonumber(number)
    if not amount then
        return nil
    end
    if op == "-" then
        return { op = "+", amount = -amount }
    end
    return { op = op == "" and "=" or op, amount = amount }
end

--- Parse HunterPresets.txt. Returns config, list of human-readable errors.
--- Bad lines are reported and skipped; the rest still loads.
function M.parse_config(text)
    local config = { presets = {}, players = {} }
    local errors = {}
    local section
    local player_lines = {}
    local line_number = 0
    for raw in (text .. "\n"):gmatch("(.-)\r?\n") do
        line_number = line_number + 1
        local line = trim(raw)
        local header = line:match("^%[(.+)%]$")
        if line == "" or line:sub(1, 1) == "#" then
            -- note or blank
        elseif header then
            section = normalize_name(header)
            if section ~= "players" then
                config.presets[section] = config.presets[section] or {}
            end
        else
            local key, value = line:match("^(.-)%s*=%s*(.-)$")
            if not key or key == "" or value == "" or not section then
                errors[#errors + 1] = ("line %d: expected 'name = value' under a [section]"):format(line_number)
            elseif section == "players" then
                player_lines[#player_lines + 1] = { line_number, normalize_name(key), normalize_name(value) }
            elseif not M.FIELDS[key] then
                errors[#errors + 1] = ("line %d: unknown setting '%s'"):format(line_number, key)
            else
                local change = parse_change(value)
                if change then
                    config.presets[section][key] = change
                else
                    errors[#errors + 1] = ("line %d: bad value '%s' (use x1.5, +2, -1 or 10)"):format(line_number, value)
                end
            end
        end
    end
    -- Players are checked last so a [players] block may sit above presets.
    for _, entry in ipairs(player_lines) do
        local number, name, preset = entry[1], entry[2], entry[3]
        if config.presets[preset] then
            config.players[name] = preset
        else
            errors[#errors + 1] = ("line %d: unknown preset '%s'"):format(number, preset)
        end
    end
    return config, errors
end

function M.preset_for(config, player_name)
    if type(player_name) ~= "string" then
        return nil
    end
    return config.players[normalize_name(player_name)]
end

local function apply_change(base, change, kind)
    local result
    if change.op == "x" then
        result = base * change.amount
    elseif change.op == "+" then
        result = base + change.amount
    else
        result = change.amount
    end
    if kind == "int" then
        result = math.tointeger(math.floor(result + 0.5))
        if result < 0 then result = 0 end
    end
    return result
end

function M.new_state()
    -- baseline: field -> value read before the first swap since the lobby.
    -- active: field -> true for fields currently holding a swapped value.
    return { baseline = nil, active = {} }
end

local function restore(state, write)
    for field in pairs(state.active) do
        write(field, state.baseline[field])
    end
    state.active = {}
end

--- Called on every machine when the game names the hunter.
--- Values are always computed from the baseline, so repeats never stack.
function M.on_hunter_chosen(state, config, player_name, read, write)
    local preset_name = M.preset_for(config, player_name)
    if not preset_name then
        restore(state, write)
        return nil
    end
    if not state.baseline then
        state.baseline = {}
        for field in pairs(M.FIELDS) do
            state.baseline[field] = read(field)
        end
    end
    local preset = config.presets[preset_name]
    for field in pairs(state.active) do
        if not preset[field] then
            write(field, state.baseline[field])
            state.active[field] = nil
        end
    end
    for field, change in pairs(preset) do
        local base = state.baseline[field]
        if base ~= nil then -- setting missing in this game version: skip
            write(field, apply_change(base, change, M.FIELDS[field]))
            state.active[field] = true
        end
    end
    return preset_name
end

--- Called when the lobby loads: put the host's values back and forget the
--- baseline, so slider edits made in the lobby become the next baseline.
function M.on_lobby(state, write)
    restore(state, write)
    state.baseline = nil
end

return M
