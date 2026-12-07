extends Node2D
class_name KeycapHint
## First-run controls shown as pulsing keycaps instead of a sentence.
## ARROWS: inverted-T of four arrow keys. ENTER: one wide Enter key.

enum Kind { ARROWS, ENTER }

var kind: Kind = Kind.ARROWS
var t: float = 0.0

static func create(p_kind: Kind, pos: Vector2) -> KeycapHint:
	var hint := KeycapHint.new()
	hint.kind = p_kind
	hint.position = pos
	hint.z_index = 5
	return hint

func dismiss() -> void:
	queue_free()

func _process(delta: float) -> void:
	t += delta
	queue_redraw()

func _draw() -> void:
	var k := 1.0 + 0.12 * sin(t * 6.0)
	if kind == Kind.ENTER:
		Glyphs.enter_key(self, Vector2.ZERO, k)
		return
	Glyphs.arrow_key(self, Vector2(0.0, -30.0), Vector2.UP, k)
	Glyphs.arrow_key(self, Vector2(-30.0, 0.0), Vector2.LEFT, k)
	Glyphs.arrow_key(self, Vector2(0.0, 0.0), Vector2.DOWN, k)
	Glyphs.arrow_key(self, Vector2(30.0, 0.0), Vector2.RIGHT, k)
