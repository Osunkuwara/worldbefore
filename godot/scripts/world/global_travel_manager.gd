extends Node
## Manages geographical reachability, travel, visited settlements, and unlocked outer interiors
## across all 7 territories.

signal territory_changed(territory_id: String, territory_info: Dictionary)

const TERRITORIES_PATH: String = "res://data/territories.json"

var territories: Dictionary = {}
var territory_order: Array[String] = []
var current_territory_id: String = "terraced_kingdoms"
var visited_territories: Array[String] = ["terraced_kingdoms"]
var visited_outer_settlements: Array[String] = []
var unlocked_outer_interiors: Array[String] = []


func _ready() -> void:
	load_territories()


func load_territories() -> void:
	territories.clear()
	territory_order.clear()
	var file: FileAccess = FileAccess.open(TERRITORIES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for t in parsed.get("territories", []):
		var tid: String = str(t["id"])
		territories[tid] = t
		territory_order.append(tid)


func get_all_territories() -> Array:
	var out: Array = []
	for tid in territory_order:
		out.append(territories[tid])
	return out


func get_territory(territory_id: String) -> Dictionary:
	return territories.get(territory_id, {})


func get_hub_world_position(territory_id: String) -> Vector3:
	var t: Dictionary = get_territory(territory_id)
	var p: Dictionary = t.get("hub_position", {"x": 0.0, "y": 0.0, "z": 0.0})
	return Vector3(float(p.get("x", 0.0)), float(p.get("y", 0.0)), float(p.get("z", 0.0)))


func mark_outer_interior_unlocked(interior_id: String) -> void:
	if interior_id != "" and not unlocked_outer_interiors.has(interior_id):
		unlocked_outer_interiors.append(interior_id)


func travel_to(territory_id: String) -> Dictionary:
	if not territories.has(territory_id):
		return {"ok": false, "reason": "Territory not found."}
	var info: Dictionary = territories[territory_id]
	current_territory_id = territory_id
	var days: int = int(info.get("travel_days_from_origin", 2))
	if not visited_territories.has(territory_id):
		visited_territories.append(territory_id)
	if territory_id != "terraced_kingdoms" and not visited_outer_settlements.has(territory_id):
		visited_outer_settlements.append(territory_id)
	if has_node("/root/CivilisationSim"):
		CivilisationSim.set_active_territory(territory_id)
		if days > 0:
			CivilisationSim.advance_hour(days * 4)
	if has_node("/root/AmbientAudioManager"):
		AmbientAudioManager.set_environment(territory_id, str(info.get("default_weather", "clear")))
	if has_node("/root/DiscoverySystem"):
		DiscoverySystem.register_discovery(
			"disc_territory_" + territory_id,
			str(info.get("primary_hub_name", territory_id)),
			"Territory",
			str(info.get("density_label", ""))
		)
	if has_node("/root/AtlasJournalSystem"):
		var trade_unlock: Dictionary = {
			"maritime_republics": "reg_mr_trade",
			"imperial_cities": "reg_ic_trade",
			"great_exchange": "reg_ge_trade",
			"sacred_territories": "reg_st_trade",
			"ancestral_republics": "reg_ar_trade",
			"sealed_territories": "reg_sn_trade",
		}
		if trade_unlock.has(territory_id):
			AtlasJournalSystem.unlock_entry(str(trade_unlock[territory_id]))
	if territory_id == "great_exchange" and has_node("/root/ResetMysterySystem"):
		ResetMysterySystem.discover_clue("clue_khor_table")
	elif territory_id == "maritime_republics" and has_node("/root/ResetMysterySystem"):
		ResetMysterySystem.discover_clue("clue_bahar_soundings")
	elif territory_id == "sealed_territories" and has_node("/root/ResetMysterySystem"):
		ResetMysterySystem.discover_clue("clue_station_seal")
	territory_changed.emit(territory_id, info)
	return {
		"ok": true,
		"territory_id": territory_id,
		"hub_name": info.get("primary_hub_name", territory_id),
		"density_status": info.get("density_status", "settlement_m3"),
		"density_label": info.get("density_label", ""),
		"position": get_hub_world_position(territory_id),
	}


func serialize() -> Dictionary:
	return {
		"current_territory_id": current_territory_id,
		"visited_territories": visited_territories.duplicate(),
		"visited_outer_settlements": visited_outer_settlements.duplicate(),
		"unlocked_outer_interiors": unlocked_outer_interiors.duplicate(),
	}


func deserialize(data: Dictionary) -> void:
	current_territory_id = str(data.get("current_territory_id", "terraced_kingdoms"))
	visited_territories.clear()
	for tid in data.get("visited_territories", ["terraced_kingdoms"]):
		visited_territories.append(str(tid))
	visited_outer_settlements.clear()
	for osid in data.get("visited_outer_settlements", []):
		visited_outer_settlements.append(str(osid))
	unlocked_outer_interiors.clear()
	for oid in data.get("unlocked_outer_interiors", []):
		unlocked_outer_interiors.append(str(oid))

