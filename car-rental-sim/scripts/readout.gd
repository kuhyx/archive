extends Control
class_name Readout
## Top-left HUD: coin + money, seat pips, damage bar. Shapes and digits only.

const PAD := 12.0
const SIZE := Vector2(232.0, 96.0)

var money: int = 0:
	set(value):
		money = value
		queue_redraw()
var passengers: int = 0
var capacity: int = 1
var bar: DamageBar
## 0..1, drives the coin hop after a delivery.
var bounce_t: float = 0.0:
	set(value):
		bounce_t = value
		queue_redraw()

func _init() -> void:
	custom_minimum_size = SIZE
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar = DamageBar.new()
	bar.position = Vector2(PAD, SIZE.y - PAD - 14.0)
	bar.size = Vector2(SIZE.x - 2.0 * PAD, 14.0)
	add_child(bar)

func set_seats(p_passengers: int, p_capacity: int) -> void:
	passengers = p_passengers
	capacity = p_capacity
	queue_redraw()

func bounce() -> void:
	var tween := create_tween()
	tween.tween_property(self, "bounce_t", 1.0, 0.12)
	tween.tween_property(self, "bounce_t", 0.0, 0.2)

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, SIZE), Palette.INK)
	draw_rect(Rect2(Vector2.ZERO, SIZE), Palette.CORAL, false, 2.0)
	var hop := -8.0 * sin(bounce_t * PI / 2.0)
	var coin_pos := Vector2(PAD + 11.0, 24.0 + hop)
	Glyphs.coin(self, coin_pos, 10.0 + 2.0 * bounce_t)
	Glyphs.number(self, Vector2(PAD + 30.0, 31.0), money, Palette.CREAM, 22)
	for i in capacity:
		Glyphs.pip(self, Vector2(PAD + 10.0 + i * 24.0, 52.0), 8.0, i < passengers, Palette.CREAM)
