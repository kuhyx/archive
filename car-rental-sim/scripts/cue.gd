class_name Cue
## Every event that used to be a status sentence is now one of these cues.
## `Hud.last_cue` / `Car.last_cue` hold the latest so tests can assert it.

enum Kind { NONE, DELIVERED, PICKUP, BLOCKED, GARAGE_NEAR, BOUGHT, REPAIRED }
