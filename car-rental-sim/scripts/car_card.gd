extends GlyphButton
class_name CarCard
## One garage card: silhouette, durability bar, seat pips, coin + price.
## States: CURRENT = check + thick PEACH border (no price); AFFORDABLE =
## plain; LOCKED = INK hatch on CREAM + lock glyph.

enum State { CURRENT, AFFORDABLE, LOCKED }

const SIZE := Vector2(150.0, 134.0)
const BAR_MAX_HEALTH := 160.0

var model: GameState.CarModel
var state: State = State.AFFORDABLE:
	set(value):
		state = value
		queue_redraw()

func _init(p_model: GameState.CarModel) -> void:
	super(SIZE)
	model = p_model
	# Spoken label only; never painted.
	accessibility_name = p_model.display_name

func _draw() -> void:
	var rect := Rect2(Vector2.ZERO, size)
	var locked := state == State.LOCKED
	var fg := Palette.INK if locked else Palette.CREAM
	if locked:
		Glyphs.hatch(self, rect)
	else:
		draw_rect(rect, Palette.INK)
	var border := Palette.PEACH if state == State.CURRENT else Palette.CORAL
	var width := 5.0 if state == State.CURRENT else (3.0 if hovered else 2.0)
	draw_rect(rect.grow(-width / 2.0), border, false, width)

	draw_set_transform(Vector2(size.x / 2.0, 44.0))
	CarArt.draw_body(self, model)
	draw_set_transform(Vector2.ZERO)

	# Durability bar, length proportional to max health.
	var track := Rect2(15.0, 82.0, size.x - 30.0, 8.0)
	draw_rect(track, Palette.INK)
	draw_rect(track, fg, false, 1.5)
	var fill := track.size.x * model.max_health / BAR_MAX_HEALTH
	draw_rect(Rect2(track.position, Vector2(fill, track.size.y)), Palette.CORAL)

	if locked:
		# Solid plate so the digits stay readable over the hatch.
		draw_rect(Rect2(8.0, 98.0, size.x - 16.0, 28.0), Palette.CREAM)
	for i in model.capacity:
		Glyphs.pip(self, Vector2(22.0 + i * 15.0, 112.0), 6.0, true, fg)
	if state == State.CURRENT:
		Glyphs.check(self, Vector2(size.x - 26.0, 112.0), 9.0, Palette.PEACH)
		return
	var price_x := size.x - 18.0 - Glyphs.number_width(model.price)
	Glyphs.coin(self, Vector2(price_x - 12.0, 107.0), 8.0)
	Glyphs.number(self, Vector2(price_x, 114.0), model.price, fg)
	if locked:
		Glyphs.lock(self, Vector2(size.x - 18.0, 18.0), 8.0, Palette.INK)
