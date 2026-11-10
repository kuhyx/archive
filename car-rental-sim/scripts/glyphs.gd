class_name Glyphs
## Shared pictograms, all drawn with `_draw()` primitives in palette colours
## (no font glyphs, so nothing turns to tofu on web). Each takes the
## CanvasItem to draw on and a centre point.

static var _digit_font: FontFile

## Fallback font copy with antialiasing off, so digit edges stay in the palette.
static func digit_font() -> FontFile:
	if _digit_font == null:
		_digit_font = (ThemeDB.fallback_font as FontFile).duplicate() as FontFile
		_digit_font.antialiasing = TextServer.FONT_ANTIALIASING_NONE
		_digit_font.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_DISABLED
	return _digit_font

static func coin(c: CanvasItem, pos: Vector2, r: float) -> void:
	c.draw_circle(pos, r, Palette.PEACH)
	c.draw_arc(pos, r, 0.0, TAU, 24, Palette.INK, 1.5)
	c.draw_circle(pos, r * 0.35, Palette.INK)

## Seat pip: filled = occupied, hollow = free.
static func pip(c: CanvasItem, pos: Vector2, r: float, filled: bool, color: Color) -> void:
	if filled:
		c.draw_circle(pos, r, color)
	else:
		c.draw_arc(pos, r - 1.0, 0.0, TAU, 16, color, 2.0)

static func check(c: CanvasItem, pos: Vector2, s: float, color: Color) -> void:
	var pts := PackedVector2Array([
		pos + Vector2(-s, 0.0), pos + Vector2(-s * 0.3, s * 0.7), pos + Vector2(s, -s * 0.7)])
	c.draw_polyline(pts, color, 3.0)

static func lock(c: CanvasItem, pos: Vector2, s: float, color: Color) -> void:
	c.draw_arc(pos + Vector2(0.0, -s * 0.2), s * 0.55, PI, TAU, 12, color, 2.0)
	c.draw_rect(Rect2(pos + Vector2(-s * 0.8, -s * 0.2), Vector2(s * 1.6, s * 1.1)), color)

static func wrench(c: CanvasItem, pos: Vector2, s: float, color: Color) -> void:
	c.draw_line(pos + Vector2(-s, s), pos + Vector2(s * 0.4, -s * 0.4), color, 4.0)
	c.draw_circle(pos + Vector2(s * 0.55, -s * 0.55), s * 0.55, color)
	c.draw_circle(pos + Vector2(s * 0.75, -s * 0.75), s * 0.25, Palette.INK)

## Zig-zag fracture.
static func crack(c: CanvasItem, pos: Vector2, s: float, color: Color) -> void:
	var pts := PackedVector2Array([
		pos + Vector2(-s * 0.3, -s), pos + Vector2(s * 0.3, -s * 0.35),
		pos + Vector2(-s * 0.3, s * 0.2), pos + Vector2(s * 0.3, s)])
	c.draw_polyline(pts, color, 2.0)

## The "unavailable" texture: diagonal INK lines on CREAM, no alpha.
static func hatch(c: CanvasItem, rect: Rect2) -> void:
	c.draw_rect(rect, Palette.CREAM)
	var x := rect.position.x - rect.size.y
	while x < rect.end.x:
		var a := Vector2(x, rect.end.y)
		var b := Vector2(x + rect.size.y, rect.position.y)
		# Clip the diagonal to the rect.
		var ca := Vector2(maxf(a.x, rect.position.x), a.y - maxf(rect.position.x - a.x, 0.0))
		var cb := Vector2(minf(b.x, rect.end.x), b.y + maxf(b.x - rect.end.x, 0.0))
		if ca.x < cb.x:
			c.draw_line(ca, cb, Palette.INK, 1.5)
		x += 9.0

## Garage pictogram: roof over a car silhouette on a CREAM sign.
static func garage_sign(c: CanvasItem, pos: Vector2, k: float) -> void:
	c.draw_rect(Rect2(pos - Vector2(12.0, 10.0) * k, Vector2(24.0, 20.0) * k), Palette.CREAM)
	c.draw_rect(Rect2(pos - Vector2(12.0, 10.0) * k, Vector2(24.0, 20.0) * k),
		Palette.INK, false, 2.0)
	c.draw_polyline(PackedVector2Array([
		pos + Vector2(-9.0, -1.0) * k, pos + Vector2(0.0, -8.0) * k,
		pos + Vector2(9.0, -1.0) * k]), Palette.CORAL, 2.0)
	c.draw_rect(Rect2(pos + Vector2(-7.0, 1.0) * k, Vector2(14.0, 5.0) * k), Palette.INK)
	c.draw_circle(pos + Vector2(-4.0, 7.0) * k, 1.8 * k, Palette.INK)
	c.draw_circle(pos + Vector2(4.0, 7.0) * k, 1.8 * k, Palette.INK)

## Keycap with an arrow; `dir` is the arrow's direction.
static func arrow_key(c: CanvasItem, pos: Vector2, dir: Vector2, k: float) -> void:
	_keycap(c, pos, Vector2(26.0, 26.0) * k)
	var tip := pos + dir * 8.0 * k
	var side := dir.orthogonal() * 6.0 * k
	c.draw_polygon(PackedVector2Array([tip, pos - dir * 6.0 * k + side, pos - dir * 6.0 * k - side]),
		PackedColorArray([Palette.INK]))

## Wide keycap with a return arrow.
static func enter_key(c: CanvasItem, pos: Vector2, k: float) -> void:
	_keycap(c, pos, Vector2(40.0, 26.0) * k)
	var pts := PackedVector2Array([
		pos + Vector2(10.0, -7.0) * k, pos + Vector2(10.0, 4.0) * k, pos + Vector2(-8.0, 4.0) * k])
	c.draw_polyline(pts, Palette.INK, 2.5)
	c.draw_polygon(PackedVector2Array([
		pos + Vector2(-13.0, 4.0) * k, pos + Vector2(-6.0, -1.0) * k, pos + Vector2(-6.0, 9.0) * k]),
		PackedColorArray([Palette.INK]))

static func _keycap(c: CanvasItem, pos: Vector2, size: Vector2) -> void:
	var rect := Rect2(pos - size / 2.0, size)
	c.draw_rect(Rect2(rect.position + Vector2(0.0, 3.0), size), Palette.INK)
	c.draw_rect(rect, Palette.CREAM)
	c.draw_rect(rect, Palette.INK, false, 2.0)

## Digits only (the one kind of text the game still shows).
static func number(c: CanvasItem, pos: Vector2, value: int, color: Color, size: int = 18) -> void:
	c.draw_string(digit_font(), pos, str(value),
		HORIZONTAL_ALIGNMENT_LEFT, -1.0, size, color)

static func number_width(value: int, size: int = 18) -> float:
	return digit_font().get_string_size(str(value), HORIZONTAL_ALIGNMENT_LEFT, -1.0, size).x
