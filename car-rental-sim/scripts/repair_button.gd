extends GlyphButton
class_name RepairButton
## Wrench + coin + cost. IDLE (nothing to fix) = hatch, no cost;
## LOCKED (cannot afford) = hatch + lock; READY = plain.

enum State { IDLE, READY, LOCKED }

const SIZE := Vector2(466.0, 52.0)

var cost: int = 0
var state: State = State.IDLE:
	set(value):
		state = value
		queue_redraw()

func _init() -> void:
	super(SIZE)
	accessibility_name = "Repair"

func set_cost(p_cost: int, affordable: bool) -> void:
	cost = p_cost
	if cost == 0:
		state = State.IDLE
	else:
		state = State.READY if affordable else State.LOCKED
	queue_redraw()

func _draw() -> void:
	var rect := Rect2(Vector2.ZERO, size)
	var plain := state == State.READY
	var fg := Palette.CREAM if plain else Palette.INK
	if plain:
		draw_rect(rect, Palette.INK)
	else:
		Glyphs.hatch(self, rect)
		# Solid plate so wrench and digits stay readable over the hatch.
		draw_rect(Rect2(size.x / 2.0 - 64.0, 8.0, 128.0, size.y - 16.0), Palette.CREAM)
	draw_rect(rect.grow(-1.5 if not hovered else -2.0), Palette.CORAL, false, 3.0 if hovered else 2.0)
	var mid := size.y / 2.0
	Glyphs.wrench(self, Vector2(size.x / 2.0 - 40.0, mid), 11.0, fg)
	if state == State.IDLE:
		return
	Glyphs.coin(self, Vector2(size.x / 2.0 + 4.0, mid), 10.0)
	Glyphs.number(self, Vector2(size.x / 2.0 + 20.0, mid + 7.0), cost, fg, 22)
	if state == State.LOCKED:
		Glyphs.lock(self, Vector2(size.x - 24.0, mid), 9.0, Palette.INK)
