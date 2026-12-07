-- Plain-Lua tests for the game-free logic of the HunterPresets mod.
-- Run: lua5.4 tests/test_hunter_presets.lua   (exit 0 = all passed)
package.path = "HunterPresets/Scripts/?.lua;" .. package.path
local core = require("hunter_presets")

local passed = 0
local function test(name, fn)
    local ok, err = pcall(fn)
    if not ok then
        io.stderr:write("FAIL " .. name .. ": " .. tostring(err) .. "\n")
        os.exit(1)
    end
    passed = passed + 1
end

local function eq(actual, expected, what)
    if actual ~= expected then
        error(string.format("%s: expected %s, got %s", what or "value",
            tostring(expected), tostring(actual)), 2)
    end
end

local SAMPLE = [[
# notes are ignored
[easier]
Hunter Movement Speed = x1.5
Max Stored Arrows = +2
Sanity Speed = 10

[harder]
Max Stored Arrows = -1

[players]
  Kuhy  = easier
Some Friend = harder
]]

-- A fake settings subsystem: plain table, read/write through closures.
local function fake_settings()
    local values = {
        ["Hunter Movement Speed"] = 600.0,
        ["Max Stored Arrows"] = 3,
        ["Sanity Speed"] = 20.0,
    }
    local writes = {}
    local function read(field) return values[field] end
    local function write(field, value)
        values[field] = value
        writes[#writes + 1] = field
    end
    return values, read, write, writes
end

test("parse reads presets and players", function()
    local config, errors = core.parse_config(SAMPLE)
    eq(#errors, 0, "error count")
    eq(config.presets.easier["Hunter Movement Speed"].op, "x")
    eq(config.presets.easier["Hunter Movement Speed"].amount, 1.5)
    eq(config.presets.easier["Max Stored Arrows"].op, "+")
    eq(config.presets.easier["Sanity Speed"].op, "=")
    eq(config.presets.harder["Max Stored Arrows"].amount, -1)
    eq(config.players["kuhy"], "easier", "trimmed, case-folded name")
    eq(config.players["some friend"], "harder")
end)

test("parse reports unknown fields, bad values and unknown presets", function()
    local _, errors = core.parse_config([[
[easier]
Hunter Speeed = x2
Max Stored Arrows = lots
[players]
Bob = impossible
]])
    eq(#errors, 3, "error count")
end)

test("unknown fields are skipped, valid lines still load", function()
    local config = core.parse_config("[easier]\nNope = 1\nSanity Speed = x2\n")
    eq(config.presets.easier["Sanity Speed"].amount, 2)
    eq(config.presets.easier["Nope"], nil)
end)

test("preset lookup ignores case and spaces", function()
    local config = core.parse_config(SAMPLE)
    eq(core.preset_for(config, "  KUHY "), "easier")
    eq(core.preset_for(config, "stranger"), nil)
    eq(core.preset_for(config, nil), nil)
end)

test("listed hunter gets preset values from the baseline", function()
    local config = core.parse_config(SAMPLE)
    local values, read, write = fake_settings()
    local state = core.new_state()
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    eq(values["Hunter Movement Speed"], 900.0, "x1.5")
    eq(values["Max Stored Arrows"], 5, "+2")
    eq(math.type(values["Max Stored Arrows"]), "integer", "int field stays int")
    eq(values["Sanity Speed"], 10, "= absolute")
end)

test("same hunter twice does not stack", function()
    local config = core.parse_config(SAMPLE)
    local values, read, write = fake_settings()
    local state = core.new_state()
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    eq(values["Hunter Movement Speed"], 900.0)
    eq(values["Max Stored Arrows"], 5)
end)

test("switching presets restores fields the new preset leaves out", function()
    local config = core.parse_config(SAMPLE)
    local values, read, write = fake_settings()
    local state = core.new_state()
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    core.on_hunter_chosen(state, config, "Some Friend", read, write)
    eq(values["Hunter Movement Speed"], 600.0, "restored")
    eq(values["Sanity Speed"], 20.0, "restored")
    eq(values["Max Stored Arrows"], 2, "harder -1 from baseline 3")
end)

test("unlisted hunter restores the baseline", function()
    local config = core.parse_config(SAMPLE)
    local values, read, write = fake_settings()
    local state = core.new_state()
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    core.on_hunter_chosen(state, config, "Stranger", read, write)
    eq(values["Hunter Movement Speed"], 600.0)
    eq(values["Max Stored Arrows"], 3)
    eq(values["Sanity Speed"], 20.0)
end)

test("unlisted hunter with nothing swapped writes nothing", function()
    local config = core.parse_config(SAMPLE)
    local _, read, write, writes = fake_settings()
    core.on_hunter_chosen(core.new_state(), config, "Stranger", read, write)
    eq(#writes, 0, "write count")
end)

test("lobby restores and forgets the baseline so host edits stick", function()
    local config = core.parse_config(SAMPLE)
    local values, read, write = fake_settings()
    local state = core.new_state()
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    core.on_lobby(state, write)
    eq(values["Hunter Movement Speed"], 600.0, "restored in lobby")
    values["Hunter Movement Speed"] = 700.0 -- host edits the lobby slider
    core.on_hunter_chosen(state, config, "Kuhy", read, write)
    eq(values["Hunter Movement Speed"], 1050.0, "new baseline x1.5")
end)

test("missing setting on this game version is skipped, not crashed", function()
    local config = core.parse_config("[easier]\nFart Delay = x2\n[players]\nKuhy = easier\n")
    local values, read, write = fake_settings()
    core.on_hunter_chosen(core.new_state(), config, "Kuhy", read, write)
    eq(values["Fart Delay"], nil)
end)

test("shipped config file parses with no errors", function()
    local file = assert(io.open("HunterPresets/HunterPresets.default.txt", "r"))
    local text = file:read("a")
    file:close()
    local config, errors = core.parse_config(text)
    eq(#errors, 0, "errors: " .. table.concat(errors, "; "))
    assert(config.presets.easier and config.presets.harder, "both presets present")
end)

print(string.format("ok: %d tests passed", passed))
