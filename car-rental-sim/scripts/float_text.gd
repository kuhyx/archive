extends Node2D
class_name FloatText
## A coin and a number that rise and vanish: "+N" without the plus word.
## Blinks off at the end instead of fading (no alpha anywhere).

const RISE := 44.0
const LIFETIME := 1.0

var amount: int = 0
var life: float = 0.0

static func create(pos: Vector2, p_amount: int) -> FloatText:
	var item := FloatText.new()
	item.position = pos
	item.amount = p_amount
	item.z_index = 10
	return item

func _process(delta: float) -> void:
	life += delta
	position.y -= RISE / LIFETIME * delta
	if life >= LIFETIME:
		queue_free()
	queue_redraw()

func _draw() -> void:
	# Blink for the last quarter so it reads as leaving.
	if life > LIFETIME * 0.75 and int(life * 20.0) % 2 == 0:
		return
	var width := Glyphs.number_width(amount, 20)
	var plate := Rect2(-width / 2.0 - 22.0, -14.0, width + 36.0, 24.0)
	draw_rect(plate, Palette.INK)
	draw_rect(plate, Palette.PEACH, false, 2.0)
	# Plus sign as two strokes.
	var left := plate.position.x + 8.0
	draw_line(Vector2(left - 4.0, -2.0), Vector2(left + 4.0, -2.0), Palette.PEACH, 2.0)
	draw_line(Vector2(left, -6.0), Vector2(left, 2.0), Palette.PEACH, 2.0)
	Glyphs.coin(self, Vector2(left + 14.0, -2.0), 7.0)
	Glyphs.number(self, Vector2(left + 26.0, 5.0), amount, Palette.CREAM, 20)
