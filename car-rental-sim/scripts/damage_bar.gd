extends Control
class_name DamageBar
## Damage as a CORAL fill on an INK track. Colour is never the only channel:
## a crack glyph lies over the bar from 33 % and a second from 66 %.

const CRACK_AT: Array[float] = [0.33, 0.66]

var fraction: float = 0.0:
	set(value):
		fraction = clampf(value, 0.0, 1.0)
		queue_redraw()

func _init() -> void:
	custom_minimum_size = Vector2(200.0, 14.0)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

## How many crack glyphs are showing (0-2).
func cracks() -> int:
	var count := 0
	for threshold in CRACK_AT:
		if fraction >= threshold:
			count += 1
	return count

func _draw() -> void:
	var rect := Rect2(Vector2.ZERO, size)
	draw_rect(rect, Palette.INK)
	draw_rect(Rect2(rect.position, Vector2(size.x * fraction, size.y)), Palette.CORAL)
	draw_rect(rect, Palette.CREAM, false, 1.5)
	for i in cracks():
		Glyphs.crack(self, Vector2(size.x * CRACK_AT[i], size.y / 2.0), size.y * 0.5, Palette.INK)
