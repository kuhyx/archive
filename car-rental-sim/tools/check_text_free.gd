extends SceneTree
## Guard: no visible words anywhere, and every event fires its cue.
## Run: XDG_DATA_HOME="$(mktemp -d)" godot --headless --path . --script tools/check_text_free.gd
## The temp XDG_DATA_HOME keeps user://save.json away from the real save.
## Exit code 0 = all green, 1 = failures, 2 = refused (unsafe save path).

const WORD := "[A-Za-z]{2,}"
const GARAGE_POS := Vector2(70, 570)

var _failures: int = 0
var _checks: int = 0
var _word_re := RegEx.new()
var _cue: Variant
var _card: Variant
var _gs: Node
var _main: Node

func _initialize() -> void:
	# A script error inside the coroutine would otherwise hang forever.
	create_timer(40.0).timeout.connect(func() -> void:
		print("FAIL  timeout")
		quit(1))
	_run()

func _ok(cond: bool, name: String) -> void:
	_checks += 1
	if cond:
		print("pass  ", name)
	else:
		_failures += 1
		print("FAIL  ", name)

func _run() -> void:
	var xdg := OS.get_environment("XDG_DATA_HOME")
	if xdg == "" or not ProjectSettings.globalize_path("user://").begins_with(xdg):
		print("refused: set XDG_DATA_HOME to a temp dir so the real save is never touched")
		quit(2)
		return
	_word_re.compile(WORD)
	_gs = root.get_node("GameState")
	_main = load("res://scenes/Main.tscn").instantiate()
	root.add_child(_main)
	await _frames(2)
	if ResourceLoader.exists("res://scripts/cue.gd"):
		_cue = load("res://scripts/cue.gd")
	if ResourceLoader.exists("res://scripts/car_card.gd"):
		_card = load("res://scripts/car_card.gd")

	_ok(_words_on(root).is_empty(), "no words: world and HUD")
	_main.hud.toggle_garage()
	await _frames(2)
	_ok(_words_on(root).is_empty(), "no words: garage panel open")
	_main.hud.hide_garage()

	await _check_cues()
	_check_digit_font()
	print("%d checks, %d failed" % [_checks, _failures])
	quit(1 if _failures > 0 else 0)

## Digits must render with antialiasing off: blended glyph edges would put
## colours outside the four-colour palette on screen.
func _check_digit_font() -> void:
	var glyphs: GDScript = load("res://scripts/glyphs.gd")
	var names: Array = glyphs.get_script_method_list().map(func(m: Dictionary) -> String: return m.name)
	if not names.has("digit_font"):
		_ok(false, "digit font without antialiasing")
		return
	var font: Variant = glyphs.call("digit_font")
	_ok(font is FontFile and font.antialiasing == TextServer.FONT_ANTIALIASING_NONE,
		"digit font without antialiasing")
	# World-space digits (fare plates, "+N") sit at fractional positions; linear
	# filtering would blend their glyph edges, so canvas textures must be nearest.
	_ok(ProjectSettings.get_setting("rendering/textures/canvas_textures/default_texture_filter")
		== Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST, "canvas texture filter nearest")

func _frames(n: int) -> void:
	for i in n:
		await physics_frame
	await process_frame

## Lists every text-bearing control that holds a 2+ letter run.
func _words_on(node: Node) -> Array[String]:
	var found: Array[String] = []
	var text: Variant = null
	if node is Label or node is Button or node is RichTextLabel \
			or node is LineEdit or node is TextEdit:
		text = node.get("text")
	if text is String and _word_re.search(text) != null:
		found.append("%s: %s" % [node.get_path(), text])
	if node is Control and _word_re.search(node.tooltip_text) != null:
		found.append("%s tooltip: %s" % [node.get_path(), node.tooltip_text])
	for child in node.get_children():
		found.append_array(_words_on(child))
	for word in found:
		print("  word  ", word)
	return found

func _cue_of(name: String) -> int:
	return _cue.Kind[name] if _cue != null else -1

func _last(node: Object) -> int:
	var v: Variant = node.get("last_cue")
	return v if v is int else -2

func _expect_cue(name: String) -> void:
	_ok(_last(_main.hud) == _cue_of(name), "hud cue %s" % name)

func _reset_cue() -> void:
	if _cue != null:
		_main.hud.set("last_cue", _cue.Kind.NONE)

func _destination() -> Node:
	for child in _main.get_children():
		if child.get_class() == "Area2D" and child.get("fare") != null:
			return child
	return null

func _check_cues() -> void:
	var car: Node = _main.car
	var hud: Node = _main.hud
	_gs.money = 500
	_reset_cue()
	car.position = GARAGE_POS
	await _frames(3)
	_expect_cue("GARAGE_NEAR")
	_ok(_main.player_in_garage, "garage entered")
	car.position = Vector2(480, 320)
	await _frames(3)

	_reset_cue()
	var tourist: Node = _main.pickups[0]
	car.position = tourist.position
	await _frames(3)
	_ok(car.passengers == 1, "tourist aboard")
	_ok(_last(car) == _cue_of("PICKUP"), "car cue PICKUP")
	_expect_cue("PICKUP")

	_reset_cue()
	hud.buy_requested.emit("sedan")
	_expect_cue("BLOCKED")
	_ok(_gs.current_car.id == "hatchback", "blocked: passenger aboard keeps car")

	_reset_cue()
	var dest := _destination()
	var before: int = _gs.money
	car.position = dest.position if dest != null else Vector2(480, 320)
	await _frames(3)
	_expect_cue("DELIVERED")
	_ok(_gs.money > before, "fare paid")

	_reset_cue()
	_gs.money = 10
	hud.buy_requested.emit("suv")
	_expect_cue("BLOCKED")
	_ok(_gs.money == 10 and _gs.current_car.id == "hatchback", "blocked: cannot afford")

	_reset_cue()
	_gs.money = 1000
	hud.buy_requested.emit("sedan")
	_expect_cue("BOUGHT")
	_ok(_gs.current_car.id == "sedan", "bought sedan")
	if _card != null and hud.get("cards") != null:
		var states: Dictionary = hud.card_states()
		_ok(states["sedan"] == _card.State.CURRENT, "card state current")
		_ok(states["hatchback"] == _card.State.AFFORDABLE, "card state affordable")
		_ok(states["suv"] == _card.State.LOCKED, "card state locked")
	else:
		_ok(false, "card states exposed")

	_reset_cue()
	_gs.apply_damage(20.0)
	hud.repair_requested.emit()
	_expect_cue("REPAIRED")
	_ok(_gs.damage == 0.0, "repaired")

	_reset_cue()
	_gs.apply_damage(20.0)
	_gs.money = 0
	hud.repair_requested.emit()
	_expect_cue("BLOCKED")
	_ok(_gs.damage > 0.0, "blocked: cannot afford repair")
