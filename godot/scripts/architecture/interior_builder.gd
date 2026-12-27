class_name InteriorBuilder
extends RefCounted
## Authored Landmark Interior Builder for all 8 First City districts.
## Creates distinct room layouts, collision-validated props, warm mobile-safe OmniLight3D,
## NPC anchor points, and enter/exit portal triggers inside each hollow landmark shell.

const LANDMARK_OFFSET: Vector3 = Vector3(0.0, 0.0, -7.0)
const FLOOR_Y: float = 0.60

var _mat_cache: Dictionary = {}


func _mat(key: String, col: Color, roughness: float = 0.82, metallic: float = 0.05, emission_energy: float = 0.0) -> StandardMaterial3D:
	if _mat_cache.has(key):
		return _mat_cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	m.metallic = metallic
	if emission_energy > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emission_energy
	_mat_cache[key] = m
	return m


func build_interior_for_district(district: Dictionary, landmark_node: Node3D, district_center: Vector3) -> Dictionary:
	var did: String = str(district.get("id", "district"))
	var int_meta: Dictionary = district.get("interior", {})
	var int_id: String = str(int_meta.get("id", "int_" + did))
	var int_name: String = str(int_meta.get("name", str(district.get("name", did)) + " Interior"))
	var prop_type: String = str(int_meta.get("prop_type", "charter_table"))
	var clue_id: String = str(int_meta.get("clue_id", ""))
	var purpose: String = str(int_meta.get("purpose", ""))

	var room := Node3D.new()
	room.name = "InteriorRoom_" + did
	room.set_meta("interior_id", int_id)
	room.set_meta("district_id", did)
	room.set_meta("prop_type", prop_type)
	landmark_node.add_child(room)

	var stats: Dictionary = {"props": 0, "triangles": 0, "colliders": 0}
	var light_color: Color = Color(1.0, 0.84, 0.56)
	var action_hint: String = ""

	match prop_type:
		"charter_table":
			# Grand Square — Council Rotunda Chamber
			_box(room, "CharterDais", Vector3(4.6, 0.24, 3.2), Vector3(0.0, FLOOR_Y + 0.12, -2.2), _mat("marble", Color(0.84, 0.80, 0.72), 0.70), true, stats)
			_box(room, "CharterTable", Vector3(2.8, 0.96, 1.3), Vector3(0.0, FLOOR_Y + 0.72, -2.2), _mat("bronze_oak", Color(0.45, 0.31, 0.19), 0.65, 0.12), true, stats)
			_box(room, "CharterTablet", Vector3(1.1, 0.10, 0.7), Vector3(0.0, FLOOR_Y + 1.25, -2.2), _mat("gold_bronze", Color(0.80, 0.64, 0.30), 0.38, 0.55), false, stats)
			_box(room, "BenchLeft", Vector3(1.0, 0.52, 3.4), Vector3(-4.0, FLOOR_Y + 0.26, -0.6), _mat("stone_bench", Color(0.68, 0.64, 0.58), 0.86), true, stats)
			_box(room, "BenchRight", Vector3(1.0, 0.52, 3.4), Vector3(4.0, FLOOR_Y + 0.26, -0.6), _mat("stone_bench", Color(0.68, 0.64, 0.58), 0.86), true, stats)
			_brazier(room, Vector3(-3.2, FLOOR_Y, -3.5), stats)
			_brazier(room, Vector3(3.2, FLOOR_Y, -3.5), stats)
			light_color = Color(1.0, 0.88, 0.62)
			action_hint = "open_atlas"
		"market_scales":
			# Merchant Quarter — Maritime Exchange Hall
			_box(room, "AssayCounter", Vector3(5.6, 1.05, 1.15), Vector3(0.0, FLOOR_Y + 0.52, -2.6), _mat("teak", Color(0.42, 0.27, 0.16), 0.72), true, stats)
			_box(room, "ScaleBase", Vector3(0.7, 0.14, 0.5), Vector3(-0.9, FLOOR_Y + 1.12, -2.6), _mat("brass", Color(0.82, 0.66, 0.28), 0.35, 0.65), false, stats)
			_box(room, "ScalePost", Vector3(0.14, 0.72, 0.14), Vector3(-0.9, FLOOR_Y + 1.50, -2.6), _mat("brass", Color(0.82, 0.66, 0.28), 0.35, 0.65), false, stats)
			_box(room, "SpiceCrateA", Vector3(1.2, 0.9, 1.2), Vector3(-4.2, FLOOR_Y + 0.45, -2.4), _mat("crate", Color(0.60, 0.46, 0.28), 0.90), true, stats)
			_box(room, "SpiceCrateB", Vector3(1.0, 1.4, 1.0), Vector3(-4.2, FLOOR_Y + 0.70, -0.8), _mat("indigo_sack", Color(0.20, 0.36, 0.56), 0.95), true, stats)
			_box(room, "LedgerRack", Vector3(1.4, 2.2, 0.7), Vector3(4.3, FLOOR_Y + 1.1, -2.2), _mat("teak", Color(0.42, 0.27, 0.16), 0.72), true, stats)
			light_color = Color(1.0, 0.85, 0.58)
			action_hint = "open_market"
		"loom_hearth":
			# Residential District — Weaver's Courtyard Home
			_box(room, "WovenRug", Vector3(4.2, 0.05, 3.2), Vector3(0.0, FLOOR_Y + 0.025, -0.5), _mat("woven_rug", Color(0.64, 0.26, 0.22), 0.96), false, stats)
			_box(room, "LoomFrame", Vector3(2.4, 2.3, 0.65), Vector3(-3.2, FLOOR_Y + 1.15, -2.8), _mat("cedar", Color(0.48, 0.32, 0.20), 0.82), true, stats)
			_box(room, "LoomCloth", Vector3(1.8, 1.4, 0.12), Vector3(-3.2, FLOOR_Y + 1.15, -2.42), _mat("linen", Color(0.86, 0.82, 0.70), 0.94), false, stats)
			_box(room, "StoneHearth", Vector3(2.1, 0.75, 1.3), Vector3(3.4, FLOOR_Y + 0.38, -3.1), _mat("hearth_stone", Color(0.46, 0.44, 0.42), 0.92), true, stats)
			_box(room, "HearthEmber", Vector3(1.1, 0.18, 0.6), Vector3(3.4, FLOOR_Y + 0.82, -3.0), _mat("ember", Color(1.0, 0.48, 0.16), 0.60, 0.0, 1.6), false, stats)
			_box(room, "SleepingAlcove", Vector3(2.4, 0.45, 1.5), Vector3(0.0, FLOOR_Y + 0.22, -3.8), _mat("alcove_mat", Color(0.32, 0.46, 0.42), 0.95), true, stats)
			_box(room, "StorageChest", Vector3(1.3, 0.68, 0.8), Vector3(3.8, FLOOR_Y + 0.34, 0.8), _mat("cedar", Color(0.48, 0.32, 0.20), 0.82), true, stats)
			light_color = Color(1.0, 0.74, 0.44)
			action_hint = "open_activities"
		"kiln_anvil":
			# Artisan Quarter — Guild Foundry & Kiln Hall
			_box(room, "KilnBase", Vector3(2.8, 1.8, 2.4), Vector3(-3.3, FLOOR_Y + 0.9, -2.8), _mat("kiln_brick", Color(0.62, 0.32, 0.22), 0.92), true, stats)
			_box(room, "KilnGlow", Vector3(1.2, 0.9, 0.2), Vector3(-3.3, FLOOR_Y + 0.75, -1.56), _mat("ember", Color(1.0, 0.48, 0.16), 0.60, 0.0, 1.8), false, stats)
			_box(room, "AnvilStump", Vector3(0.95, 0.72, 0.95), Vector3(0.4, FLOOR_Y + 0.36, -1.6), _mat("oak_dark", Color(0.32, 0.22, 0.14), 0.88), true, stats)
			_box(room, "AnvilIron", Vector3(1.1, 0.38, 0.52), Vector3(0.4, FLOOR_Y + 0.91, -1.6), _mat("iron", Color(0.24, 0.25, 0.28), 0.48, 0.75), true, stats)
			_box(room, "ToolBench", Vector3(3.2, 0.92, 1.0), Vector3(3.2, FLOOR_Y + 0.46, -2.8), _mat("oak_dark", Color(0.32, 0.22, 0.14), 0.88), true, stats)
			_box(room, "PotteryShelf", Vector3(0.85, 2.4, 3.0), Vector3(4.5, FLOOR_Y + 1.2, 0.2), _mat("terracotta", Color(0.72, 0.42, 0.28), 0.88), true, stats)
			light_color = Color(1.0, 0.68, 0.36)
			action_hint = "open_activities"
		"archive_desk":
			# Knowledge District — Great Archive Reading Hall
			_box(room, "ReadingDesk", Vector3(3.4, 0.88, 1.35), Vector3(0.0, FLOOR_Y + 0.44, -1.8), _mat("walnut", Color(0.36, 0.24, 0.16), 0.72), true, stats)
			_box(room, "FolioStack", Vector3(0.9, 0.24, 0.65), Vector3(-0.7, FLOOR_Y + 1.0, -1.8), _mat("vellum", Color(0.88, 0.82, 0.68), 0.86), false, stats)
			_box(room, "ScrollShelfL", Vector3(0.8, 3.1, 4.4), Vector3(-4.5, FLOOR_Y + 1.55, -1.2), _mat("walnut", Color(0.36, 0.24, 0.16), 0.72), true, stats)
			_box(room, "ScrollShelfR", Vector3(0.8, 3.1, 4.4), Vector3(4.5, FLOOR_Y + 1.55, -1.2), _mat("walnut", Color(0.36, 0.24, 0.16), 0.72), true, stats)
			_box(room, "RedactedPlasterBand", Vector3(4.2, 1.9, 0.18), Vector3(0.0, FLOOR_Y + 2.1, -4.45), _mat("plaster_seal", Color(0.84, 0.83, 0.78), 0.90), false, stats)
			_box(room, "TilePlinth", Vector3(1.1, 1.15, 1.1), Vector3(2.8, FLOOR_Y + 0.58, -3.2), _mat("lapis_tile", Color(0.14, 0.44, 0.62), 0.35, 0.20), true, stats)
			light_color = Color(0.96, 0.88, 0.68)
			action_hint = "open_mystery"
		"solar_gnomon":
			# Monumental District — Astral Meridian Sanctuary
			_box(room, "MeridianStrip", Vector3(0.45, 0.06, 7.6), Vector3(0.0, FLOOR_Y + 0.03, -0.4), _mat("gold_bronze", Color(0.80, 0.64, 0.30), 0.38, 0.55), false, stats)
			_box(room, "GnomonPlinth", Vector3(2.2, 0.95, 2.2), Vector3(0.0, FLOOR_Y + 0.48, -2.5), _mat("obsidian_stone", Color(0.20, 0.20, 0.22), 0.55, 0.20), true, stats)
			_box(room, "GnomonNeedle", Vector3(0.24, 2.3, 0.24), Vector3(0.0, FLOOR_Y + 2.1, -2.5), _mat("brass", Color(0.82, 0.66, 0.28), 0.35, 0.65), false, stats)
			_box(room, "StarTablet", Vector3(1.8, 1.3, 0.35), Vector3(-3.3, FLOOR_Y + 0.85, -3.2), _mat("basalt", Color(0.32, 0.31, 0.30), 0.88), true, stats)
			_brazier(room, Vector3(-3.4, FLOOR_Y, 1.2), stats)
			_brazier(room, Vector3(3.4, FLOOR_Y, 1.2), stats)
			light_color = Color(1.0, 0.82, 0.48)
			action_hint = "open_mystery"
		"sluice_table":
			# Gardens — Hydrological Pavilion
			_box(room, "WaterBasinRim", Vector3(4.2, 0.42, 2.4), Vector3(0.0, FLOOR_Y + 0.21, -2.0), _mat("pale_stone", Color(0.76, 0.74, 0.68), 0.80), true, stats)
			_box(room, "WaterSheet", Vector3(3.6, 0.10, 1.8), Vector3(0.0, FLOOR_Y + 0.40, -2.0), _mat("water_teal", Color(0.18, 0.56, 0.62), 0.18, 0.10), false, stats)
			_box(room, "SluiceGaugeTable", Vector3(2.2, 0.92, 0.95), Vector3(-3.2, FLOOR_Y + 0.46, -1.2), _mat("cedar", Color(0.48, 0.32, 0.20), 0.82), true, stats)
			_box(room, "HerbRackA", Vector3(0.75, 2.1, 2.8), Vector3(4.2, FLOOR_Y + 1.05, -2.2), _mat("bamboo", Color(0.60, 0.58, 0.34), 0.84), true, stats)
			_box(room, "HerbBundle", Vector3(0.55, 0.55, 1.8), Vector3(4.2, FLOOR_Y + 1.55, -2.2), _mat("herb_green", Color(0.28, 0.52, 0.30), 0.94), false, stats)
			light_color = Color(0.84, 0.96, 0.84)
			action_hint = "open_activities"
		"granary_manifest", _:
			# Outer Settlement — Terrace Granary & Wayfarer Inn
			_box(room, "GrainBinL", Vector3(1.8, 1.9, 1.8), Vector3(-4.0, FLOOR_Y + 0.95, -2.8), _mat("granary_oak", Color(0.56, 0.43, 0.27), 0.88), true, stats)
			_box(room, "GrainBinR", Vector3(1.8, 1.9, 1.8), Vector3(-4.0, FLOOR_Y + 0.95, -0.7), _mat("grain_sack", Color(0.78, 0.68, 0.48), 0.96), true, stats)
			_box(room, "WayfarerTable", Vector3(3.2, 0.84, 1.4), Vector3(1.4, FLOOR_Y + 0.42, -1.6), _mat("granary_oak", Color(0.56, 0.43, 0.27), 0.88), true, stats)
			_box(room, "RouteLedger", Vector3(0.85, 0.14, 0.62), Vector3(1.4, FLOOR_Y + 0.91, -1.6), _mat("vellum", Color(0.88, 0.82, 0.68), 0.86), false, stats)
			_box(room, "InnHearth", Vector3(2.0, 0.72, 1.1), Vector3(3.9, FLOOR_Y + 0.36, -3.4), _mat("hearth_stone", Color(0.46, 0.44, 0.42), 0.92), true, stats)
			_box(room, "InnEmber", Vector3(0.95, 0.16, 0.52), Vector3(3.9, FLOOR_Y + 0.78, -3.35), _mat("ember", Color(1.0, 0.48, 0.16), 0.60, 0.0, 1.5), false, stats)
			light_color = Color(1.0, 0.78, 0.48)
			action_hint = "open_map"

	# Warm interior OmniLight3D (mobile-safe, no dynamic shadows)
	var light := OmniLight3D.new()
	light.name = "WarmInteriorLight"
	light.light_color = light_color
	light.light_energy = 1.65
	light.omni_range = 12.0
	light.shadow_enabled = false
	light.position = Vector3(0.0, FLOOR_Y + 3.6, -1.0)
	room.add_child(light)

	# Subtle golden threshold floor strip to signify portal entrance/exit
	_box(room, "ThresholdMarker", Vector3(2.8, 0.06, 0.45), Vector3(0.0, FLOOR_Y + 0.03, 4.9), _mat("gold_bronze", Color(0.80, 0.64, 0.30), 0.38, 0.55), false, stats)

	var world_base: Vector3 = district_center + LANDMARK_OFFSET
	var enter_pos: Vector3 = world_base + Vector3(0.0, 1.0, 7.2)
	var inside_spawn: Vector3 = world_base + Vector3(0.0, 1.0, 2.8)
	var exit_pos: Vector3 = world_base + Vector3(0.0, 1.0, 4.5)
	var outside_spawn: Vector3 = world_base + Vector3(0.0, 1.0, 8.2)
	var anchor_primary: Vector3 = world_base + Vector3(0.0, 0.6, -0.4)
	var anchor_secondary: Vector3 = world_base + Vector3(-2.4, 0.6, -0.6)

	return {
		"interior_id": int_id,
		"district_id": did,
		"name": int_name,
		"purpose": purpose,
		"prop_type": prop_type,
		"clue_id": clue_id,
		"action_hint": action_hint,
		"room_node": room,
		"stats": stats,
		"has_warm_light": true,
		"npc_anchors": [anchor_primary, anchor_secondary],
		"portal_enter": {
			"id": "portal_enter_" + did,
			"type": "portal_enter",
			"title": "Enter: " + int_name,
			"description": "Step inside " + int_name + ". " + purpose,
			"district_id": did,
			"interior_id": int_id,
			"position": enter_pos,
			"target_position": inside_spawn,
		},
		"portal_exit": {
			"id": "portal_exit_" + did,
			"type": "portal_exit",
			"title": "Exit " + int_name,
			"description": "Return outside to " + str(district.get("name", did)) + " plaza.",
			"district_id": did,
			"interior_id": int_id,
			"position": exit_pos,
			"target_position": outside_spawn,
		},
		"desk_interactable": {
			"id": int_id,
			"type": "interior",
			"title": int_name,
			"description": purpose,
			"district_id": did,
			"interior_id": int_id,
			"clue_id": clue_id,
			"action_hint": action_hint,
			"position": world_base + Vector3(0.0, 1.2, -1.8),
		},
	}


func _brazier(parent: Node3D, pos: Vector3, stats: Dictionary) -> void:
	_box(parent, "BrazierBase", Vector3(0.62, 0.85, 0.62), pos + Vector3(0.0, 0.425, 0.0), _mat("iron", Color(0.24, 0.25, 0.28), 0.48, 0.75), true, stats)
	_box(parent, "BrazierFlame", Vector3(0.36, 0.26, 0.36), pos + Vector3(0.0, 0.96, 0.0), _mat("ember", Color(1.0, 0.48, 0.16), 0.60, 0.0, 1.7), false, stats)


func _box(parent: Node3D, node_name: String, dims: Vector3, pos: Vector3, mat: StandardMaterial3D, collide: bool, stats: Dictionary) -> void:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var box := BoxMesh.new()
	box.size = dims
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	stats["props"] += 1
	stats["triangles"] += 12
	if collide:
		var sb := StaticBody3D.new()
		sb.position = pos
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = dims
		cs.shape = shape
		sb.add_child(cs)
		parent.add_child(sb)
		stats["colliders"] += 1
