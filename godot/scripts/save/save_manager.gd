extends Node
## Versioned offline local JSON save/load manager (schema v3) with clean v0->v1->v2->v3 migration.

signal save_completed(path: String, ok: bool)
signal load_completed(path: String, ok: bool)
signal settings_changed(settings: Dictionary)

const CURRENT_SCHEMA_VERSION: int = 3
const DEFAULT_SAVE_PATH: String = "user://twb_save_slot_0.json"

var save_path: String = DEFAULT_SAVE_PATH
var settings: Dictionary = {
	"graphics_preset": "medium",
	"resolution_scale": 1.0,
	"master_volume": 0.75,
	"ambient_volume": 0.65,
	"sfx_volume": 0.75,
	"muted": false,
	"left_hud_offset_x": 0.0,
	"left_hud_offset_y": 0.0,
	"right_hud_offset_x": 0.0,
	"right_hud_offset_y": 0.0,
	"camera_mode": "third_person",
	"default_camera_mode": "third_person",
	"touch_sensitivity": 0.006,
}
var last_saved_iso: String = ""


func get_default_settings() -> Dictionary:
	return settings.duplicate(true)


func apply_setting(key: String, value: Variant) -> void:
	settings[key] = value
	if key == "resolution_scale" and is_inside_tree() and get_viewport() != null:
		get_viewport().scaling_3d_scale = clampf(float(value), 0.5, 1.0)
	settings_changed.emit(settings.duplicate(true))


func build_save_payload(extra_state: Dictionary = {}) -> Dictionary:
	var travel_ser: Dictionary = GlobalTravelManager.serialize() if has_node("/root/GlobalTravelManager") else {}
	var trade_ser: Dictionary = MarketplaceSystem.serialize() if has_node("/root/MarketplaceSystem") else {}
	var npc_ser: Dictionary = extra_state.get("npc_states", {})
	var regional_npc_ser: Dictionary = {}
	for nid in npc_ser.keys():
		if str(nid).begins_with("rnpc_"):
			regional_npc_ser[nid] = npc_ser[nid]
	var payload: Dictionary = {
		"schema_version": CURRENT_SCHEMA_VERSION,
		"saved_at_unix": int(Time.get_unix_time_from_system()),
		"offline_only": true,
		"settings": settings.duplicate(true),
		"player": extra_state.get("player", {}),
		"world": extra_state.get("world", {}),
		"civilisation": CivilisationSim.serialize() if has_node("/root/CivilisationSim") else {},
		"inventory": InventorySystem.serialize() if has_node("/root/InventorySystem") else {},
		"discoveries": DiscoverySystem.serialize() if has_node("/root/DiscoverySystem") else {},
		"mystery": ResetMysterySystem.serialize() if has_node("/root/ResetMysterySystem") else {},
		"atlas_journal": AtlasJournalSystem.serialize() if has_node("/root/AtlasJournalSystem") else {},
		"travel": travel_ser,
		"life_activities": LifeActivitiesSystem.serialize() if has_node("/root/LifeActivitiesSystem") else {},
		"npc_states": npc_ser,
		"regional_npc_states": regional_npc_ser,
		"trade_stats": trade_ser,
		"visited_outer_settlements": travel_ser.get("visited_outer_settlements", []),
		"unlocked_outer_interiors": travel_ser.get("unlocked_outer_interiors", []),
	}
	return payload


func save_game(extra_state: Dictionary = {}, override_path: String = "") -> bool:
	var target: String = override_path if override_path != "" else save_path
	var payload: Dictionary = build_save_payload(extra_state)
	var text: String = JSON.stringify(payload, "\t")
	var file: FileAccess = FileAccess.open(target, FileAccess.WRITE)
	if file == null:
		save_completed.emit(target, false)
		return false
	file.store_string(text)
	file.close()
	last_saved_iso = Time.get_datetime_string_from_system()
	save_completed.emit(target, true)
	return true


func load_game(override_path: String = "") -> Dictionary:
	var target: String = override_path if override_path != "" else save_path
	if not FileAccess.file_exists(target):
		load_completed.emit(target, false)
		return {}
	var file: FileAccess = FileAccess.open(target, FileAccess.READ)
	if file == null:
		load_completed.emit(target, false)
		return {}
	var raw: String = file.get_as_text()
	file.close()
	var parsed: Variant = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY:
		load_completed.emit(target, false)
		return {}
	var data: Dictionary = parsed
	var version: int = int(data.get("schema_version", 0))
	if version < CURRENT_SCHEMA_VERSION:
		data = migrate_save_data(data, version)
	if data.has("settings") and typeof(data["settings"]) == TYPE_DICTIONARY:
		for k in data["settings"].keys():
			settings[k] = data["settings"][k]
		settings_changed.emit(settings.duplicate(true))
	if data.has("civilisation") and has_node("/root/CivilisationSim"):
		CivilisationSim.deserialize(data["civilisation"])
	if data.has("inventory") and has_node("/root/InventorySystem"):
		InventorySystem.deserialize(data["inventory"])
	if data.has("discoveries") and has_node("/root/DiscoverySystem"):
		DiscoverySystem.deserialize(data["discoveries"])
	if data.has("mystery") and has_node("/root/ResetMysterySystem"):
		ResetMysterySystem.deserialize(data["mystery"])
	if data.has("atlas_journal") and has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.deserialize(data["atlas_journal"])
	if data.has("travel") and has_node("/root/GlobalTravelManager"):
		GlobalTravelManager.deserialize(data["travel"])
	if data.has("life_activities") and has_node("/root/LifeActivitiesSystem"):
		LifeActivitiesSystem.deserialize(data["life_activities"])
	if data.has("trade_stats") and has_node("/root/MarketplaceSystem") and typeof(data["trade_stats"]) == TYPE_DICTIONARY:
		MarketplaceSystem.deserialize(data["trade_stats"])
	load_completed.emit(target, true)
	return data


func migrate_save_data(data: Dictionary, from_version: int) -> Dictionary:
	var migrated: Dictionary = data.duplicate(true)
	var v: int = from_version
	if v < 1:
		if not migrated.has("settings"):
			migrated["settings"] = get_default_settings()
		if not migrated.has("offline_only"):
			migrated["offline_only"] = true
		if not migrated.has("mystery"):
			migrated["mystery"] = {"discovered_clues": [], "preferred_interpretation": "undecided"}
		migrated["schema_version"] = 1
		migrated["migrated_from"] = from_version
		v = 1
	if v < 2:
		if not migrated.has("settings") or typeof(migrated["settings"]) != TYPE_DICTIONARY:
			migrated["settings"] = get_default_settings()
		var ms: Dictionary = migrated["settings"]
		if not ms.has("resolution_scale"):
			ms["resolution_scale"] = 1.0
		if not ms.has("default_camera_mode"):
			ms["default_camera_mode"] = str(ms.get("camera_mode", "third_person"))
		if not migrated.has("life_activities"):
			migrated["life_activities"] = {
				"non_combat_only": true,
				"skills": {
					"trading": {"level": 1, "xp": 0},
					"scholarship": {"level": 1, "xp": 0},
					"craftsmanship": {"level": 1, "xp": 0},
					"field_naturalism": {"level": 1, "xp": 0},
					"navigation": {"level": 1, "xp": 0},
				},
				"active_activity_ids": [],
				"completed_activity_ids": [],
				"district_reputation": {},
				"unlocked_interiors": [],
			}
		if not migrated.has("npc_states"):
			migrated["npc_states"] = {}
		if not migrated.has("mystery") or typeof(migrated["mystery"]) != TYPE_DICTIONARY:
			migrated["mystery"] = {"discovered_clues": [], "preferred_interpretation": "undecided"}
		var mm: Dictionary = migrated["mystery"]
		if not mm.has("current_stage_index"):
			mm["current_stage_index"] = 0
		if not mm.has("unlocked_stages"):
			mm["unlocked_stages"] = ["inconsistencies"]
		migrated["schema_version"] = 2
		migrated["migrated_from"] = from_version
		v = 2
	if v < 3:
		if not migrated.has("settings") or typeof(migrated["settings"]) != TYPE_DICTIONARY:
			migrated["settings"] = get_default_settings()
		var ms3: Dictionary = migrated["settings"]
		if not ms3.has("sfx_volume"):
			ms3["sfx_volume"] = 0.75
		if not ms3.has("ambient_volume"):
			ms3["ambient_volume"] = 0.65
		if not migrated.has("travel") or typeof(migrated["travel"]) != TYPE_DICTIONARY:
			migrated["travel"] = {"current_territory_id": "terraced_kingdoms", "visited_territories": ["terraced_kingdoms"]}
		var mt: Dictionary = migrated["travel"]
		if not mt.has("visited_outer_settlements"):
			var outer_v: Array = []
			for tid in mt.get("visited_territories", []):
				if str(tid) != "terraced_kingdoms":
					outer_v.append(str(tid))
			mt["visited_outer_settlements"] = outer_v
		if not mt.has("unlocked_outer_interiors"):
			mt["unlocked_outer_interiors"] = []
		if not migrated.has("visited_outer_settlements"):
			migrated["visited_outer_settlements"] = mt["visited_outer_settlements"].duplicate()
		if not migrated.has("unlocked_outer_interiors"):
			migrated["unlocked_outer_interiors"] = mt["unlocked_outer_interiors"].duplicate()
		if not migrated.has("regional_npc_states"):
			migrated["regional_npc_states"] = {}
		if not migrated.has("trade_stats"):
			migrated["trade_stats"] = {
				"total_buys": 0,
				"total_sells": 0,
				"total_volume_cm": 0,
				"territories_traded": [],
				"last_purchase_prices": {},
				"realized_arbitrage_cm": 0,
			}
		migrated["schema_version"] = 3
		migrated["migrated_from"] = from_version
		v = 3
	return migrated



# --- Milestone 4 stub: multi-slot saves (planned for schema v4, NOT active) ---
# The active schema stays v3 and the default path stays user://twb_save_slot_0.json,
# so existing saves and the v0->v1->v2->v3 migration are unchanged.
# Planned v4 layout (offline, local files only, no cloud sync):
#   user://twb_save_slot_0.json  (existing default slot, kept as-is)
#   user://twb_save_slot_1.json
#   user://twb_save_slot_2.json
#   optional per-slot metadata: "slot_index", "slot_label"
# These helpers only resolve paths and report which slot files exist. They do not
# switch the active slot, write files, or bump the schema version. Slot selection
# in the HUD and a v3->v4 migration are future Milestone 4 work.
const PLANNED_SCHEMA_VERSION_V4: int = 4
const MULTI_SLOT_COUNT: int = 3


func get_slot_path(slot_index: int) -> String:
	var idx: int = clampi(slot_index, 0, MULTI_SLOT_COUNT - 1)
	return "user://twb_save_slot_%d.json" % idx


func list_save_slots() -> Array:
	var slots: Array = []
	for i in range(MULTI_SLOT_COUNT):
		var p: String = get_slot_path(i)
		slots.append({
			"slot": i,
			"path": p,
			"exists": FileAccess.file_exists(p),
			"active": p == save_path,
		})
	return slots
