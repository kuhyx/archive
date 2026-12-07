extends Control
class_name CueFx
## Screen-level feedback with palette colours only: a solid frame around the
## viewport that blinks (never a translucent overlay) and a horizontal shake.

const FRAME := 14.0

var frame_color: Color = Palette.PEACH
var flashing: bool = false:
	set(value):
		flashing = value
		queue_redraw()

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func flash(color: Color) -> void:
	frame_color = color
	var tween := create_tween()
	for i in 2:
		tween.tween_property(self, "flashing", true, 0.0)
		tween.tween_interval(0.1)
		tween.tween_property(self, "flashing", false, 0.0)
		tween.tween_interval(0.06)

## Rocks `node` left and right and puts it back where it was.
func shake(node: Control) -> void:
	var home := node.position.x
	var tween := create_tween()
	for dx in [-8.0, 8.0, -6.0, 6.0, -3.0, 0.0]:
		tween.tween_property(node, "position:x", home + dx, 0.04)
	tween.tween_property(node, "position:x", home, 0.0)

func _draw() -> void:
	if not flashing:
		return
	draw_rect(Rect2(0.0, 0.0, size.x, FRAME), frame_color)
	draw_rect(Rect2(0.0, size.y - FRAME, size.x, FRAME), frame_color)
	draw_rect(Rect2(0.0, 0.0, FRAME, size.y), frame_color)
	draw_rect(Rect2(size.x - FRAME, 0.0, FRAME, size.y), frame_color)
