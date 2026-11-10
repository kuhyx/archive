extends Control
class_name GlyphButton
## Clickable control with no text: subclasses draw it. Has an explicit
## minimum size (a text-less Button would collapse to a sliver) and never
## goes `disabled`, so a click on an unavailable one can still fire a cue.

signal pressed

var hovered: bool = false

func _init(min_size: Vector2) -> void:
	custom_minimum_size = min_size
	mouse_filter = Control.MOUSE_FILTER_STOP
	mouse_entered.connect(func() -> void:
		hovered = true
		queue_redraw())
	mouse_exited.connect(func() -> void:
		hovered = false
		queue_redraw())

func _gui_input(event: InputEvent) -> void:
	var click := event as InputEventMouseButton
	if click != null and click.pressed and click.button_index == MOUSE_BUTTON_LEFT:
		pressed.emit()
		accept_event()
