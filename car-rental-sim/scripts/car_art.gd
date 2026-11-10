class_name CarArt
## Draws one car model (pointing up, centred on the origin). Shared by the
## driving `Car` and the garage cards so both always look the same.

static func draw_body(c: CanvasItem, model: GameState.CarModel) -> void:
	var w := model.size.x
	var h := model.size.y
	var body := Rect2(-w / 2.0, -h / 2.0, w, h)

	# Wheels first so the body overlaps their inner edge.
	for side: float in [-1.0, 1.0]:
		var x: float = side * (w / 2.0 + 1.0) - 1.5
		c.draw_rect(Rect2(x, -h / 2.0 + 6.0, 3.0, 10.0), model.trim)
		c.draw_rect(Rect2(x, h / 2.0 - 16.0, 3.0, 10.0), model.trim)

	c.draw_rect(body, model.body)
	c.draw_rect(body, model.trim, false, 2.0)
	# Windscreen and rear window.
	c.draw_rect(Rect2(-w / 2.0 + 4.0, -h / 2.0 + 7.0, w - 8.0, h * 0.2), model.trim)
	c.draw_rect(Rect2(-w / 2.0 + 4.0, h / 2.0 - h * 0.18 - 6.0, w - 8.0, h * 0.18), model.trim)
	# Headlights.
	c.draw_rect(Rect2(-w / 2.0 + 3.0, -h / 2.0 + 1.0, 5.0, 3.0), Palette.CREAM)
	c.draw_rect(Rect2(w / 2.0 - 8.0, -h / 2.0 + 1.0, 5.0, 3.0), Palette.CREAM)
	if model.capacity >= 3:
		# Roof rack: the SUV's tell.
		c.draw_line(Vector2(-w / 2.0 + 5.0, -3.0), Vector2(w / 2.0 - 5.0, -3.0), model.trim, 2.0)
		c.draw_line(Vector2(-w / 2.0 + 5.0, 3.0), Vector2(w / 2.0 - 5.0, 3.0), model.trim, 2.0)
