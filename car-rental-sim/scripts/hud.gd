extends CanvasLayer
class_name Hud
## Readout plus the garage panel, all shapes and digits. Emits intents;
## `main.gd` decides. Events arrive as cues (see `Cue.Kind`).

signal buy_requested(car_id: String)
signal repair_requested

var readout: Readout
var fx: CueFx
var garage_panel: PanelContainer
var repair_button: RepairButton
var cards: Dictionary = {}
var last_cue: Cue.Kind = Cue.Kind.NONE

static func create(panel_center: Vector2) -> Hud:
	var hud := Hud.new()
	hud._build_readout()
	hud._build_garage_panel(panel_center)
	hud.fx = CueFx.new()
	hud.fx.size = panel_center * 2.0
	hud.add_child(hud.fx)
	return hud

func set_money(amount: int) -> void:
	readout.money = amount
	_refresh_garage()

func set_damage() -> void:
	readout.bar.fraction = GameState.damage / GameState.current_car.max_health
	_refresh_garage()

func set_passengers(count: int) -> void:
	readout.set_seats(count, GameState.current_car.capacity)

func is_garage_open() -> bool:
	return garage_panel.visible

func toggle_garage() -> void:
	garage_panel.visible = not garage_panel.visible
	if garage_panel.visible:
		_refresh_garage()

func hide_garage() -> void:
	garage_panel.visible = false

## Records the cue and plays its effect: good news flashes PEACH, a refusal
## flashes CORAL and shakes the panel (or the readout when no panel is up).
func play_cue(kind: Cue.Kind) -> void:
	last_cue = kind
	match kind:
		Cue.Kind.DELIVERED:
			fx.flash(Palette.PEACH)
			readout.bounce()
		Cue.Kind.BOUGHT, Cue.Kind.REPAIRED:
			fx.flash(Palette.PEACH)
		Cue.Kind.BLOCKED:
			fx.flash(Palette.CORAL)
			fx.shake(garage_panel if garage_panel.visible else readout)

func card_states() -> Dictionary:
	var states := {}
	for car_id: String in cards:
		states[car_id] = (cards[car_id] as CarCard).state
	return states

func _refresh_garage() -> void:
	if cards.is_empty():
		return
	for car_id: String in cards:
		var card: CarCard = cards[car_id]
		var model := card.model
		if model.id == GameState.current_car.id:
			card.state = CarCard.State.CURRENT
		elif GameState.money >= model.price:
			card.state = CarCard.State.AFFORDABLE
		else:
			card.state = CarCard.State.LOCKED
	var cost := GameState.repair_cost()
	repair_button.set_cost(cost, GameState.money >= cost)

func _build_readout() -> void:
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 12)
	margin.add_theme_constant_override("margin_top", 12)
	add_child(margin)
	readout = Readout.new()
	margin.add_child(readout)

func _build_garage_panel(center: Vector2) -> void:
	garage_panel = PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Palette.INK
	style.border_color = Palette.CORAL
	style.set_border_width_all(2)
	style.set_content_margin_all(10.0)
	garage_panel.add_theme_stylebox_override("panel", style)
	garage_panel.visible = false
	add_child(garage_panel)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	garage_panel.add_child(vbox)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	vbox.add_child(row)
	for model in GameState.catalog:
		var card := CarCard.new(model)
		card.pressed.connect(func() -> void: buy_requested.emit(model.id))
		row.add_child(card)
		cards[model.id] = card
	repair_button = RepairButton.new()
	repair_button.pressed.connect(func() -> void: repair_requested.emit())
	vbox.add_child(repair_button)
	garage_panel.position = center - garage_panel.get_combined_minimum_size() / 2.0
