class_name WorldManager
extends Node3D
## Root scene orchestrator linking First City (8 districts + 8 authored interiors),
## 6 outer territory settlements (6 buildings + landmark interior + 2 regional named NPCs each),
## offline ambient audio, PBR textures & LOD quality scaling, trade routes, and v3 offline save/load.

@onready var builder: FirstCityBuilder = $FirstCityBuilder
@onready var day_night: DayNightWeather = $DayNightWeather
@onready var npc_manager: NPCManager = $NPCManager
@onready var player: PlayerController = $Player
@onready var hud: MobileTouchHUD = $MobileTouchHUD

var _active_interactable: Dictionary = {}
var _active_npc: NPCAgent = null
var _ui_refresh_timer: float = 0.0


func _ready() -> void:
	builder.build_all()
	npc_manager.spawn_all()
	npc_manager.update_all_schedules(int(floor(day_night.time_of_day)))
	hud.bind_player(player)
	hud.request_interact.connect(_on_interact)
	hud.request_travel.connect(_on_travel_requested)
	hud.request_district_travel.connect(_on_district_travel_requested)
	hud.request_save.connect(_on_save_requested)
	hud.request_load.connect(_on_load_requested)
	hud.request_save_slot.connect(_on_save_slot_requested)
	hud.request_load_slot.connect(_on_load_slot_requested)
	hud.request_rename_slot.connect(_on_rename_slot_requested)
	hud.request_delete_slot.connect(_on_delete_slot_requested)
	hud.request_trigger_event.connect(func(eid: String): CivilisationSim.trigger_event(eid))
	hud.request_background_change.connect(func(bg: String): InventorySystem.apply_background(bg))
	player.interact_requested.connect(_on_interact)
	day_night.hour_changed.connect(_on_hour_changed)
	day_night.weather_changed.connect(_on_weather_changed)
	if has_node("/root/CivilisationSim"):
		CivilisationSim.set_weather_context(day_night.current_weather)
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_on_settings_changed)
		_on_settings_changed(SaveManager.settings)
	_refresh_status_bar()


func _process(delta: float) -> void:
	_ui_refresh_timer += delta
	if _ui_refresh_timer >= 0.25:
		_ui_refresh_timer = 0.0
		_update_proximity_prompt()
		_refresh_status_bar()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_CLOSE_REQUEST:
		_on_save_requested()


func _on_settings_changed(s: Dictionary) -> void:
	if builder != null and builder.age != null:
		builder.age.set_graphics_quality(str(s.get("graphics_preset", "medium")))


func _on_hour_changed(hour: int, _day: int) -> void:
	CivilisationSim.advance_hour(1)
	CivilisationSim.apply_weather_effects(day_night.current_weather)
	npc_manager.update_all_schedules(hour)
	if has_node("/root/AmbientAudioManager"):
		AmbientAudioManager.set_time_mood(hour)


func _on_weather_changed(new_weather: String) -> void:
	if has_node("/root/CivilisationSim"):
		CivilisationSim.set_weather_context(new_weather)


func _refresh_status_bar() -> void:
	var terr: Dictionary = GlobalTravelManager.get_territory(GlobalTravelManager.current_territory_id)
	var loc_name: String = str(terr.get("primary_hub_name", "First City"))
	hud.update_status("%s · %s · %d CM · %d disc." % [
		loc_name,
		day_night.get_clock_string(),
		InventorySystem.coins,
		DiscoverySystem.get_count(),
	])


func _update_proximity_prompt() -> void:
	_active_npc = npc_manager.find_nearest_named_npc(player.global_position, 4.8)
	if _active_npc != null:
		hud.set_context_prompt("Talk to %s (%s)" % [_active_npc.display_name, str(_active_npc.data.get("occupation", ""))])
		return
	var best: Dictionary = {}
	var best_d: float = 5.5
	for item in builder.interactables:
		var p: Vector3 = item.get("position", Vector3.ZERO)
		var d: float = player.global_position.distance_to(p)
		if d < best_d:
			best_d = d
			best = item
	_active_interactable = best
	if not best.is_empty():
		hud.set_context_prompt(str(best.get("title", "Inspect")))
	else:
		hud.set_context_prompt("")


func enter_interior(id_or_district: String) -> Dictionary:
	var info: Dictionary = builder.get_interior(id_or_district)
	if info.is_empty():
		return {"ok": false, "reason": "Interior not found."}
	var p_enter: Dictionary = info.get("portal_enter", {})
	var target: Vector3 = p_enter.get("target_position", Vector3.ZERO)
	player.global_position = target
	var int_id: String = str(info.get("interior_id", ""))
	if has_node("/root/LifeActivitiesSystem"):
		LifeActivitiesSystem.mark_interior_visited(int_id)
	var is_outer_territory: bool = builder.outer_interiors.has(id_or_district) or (id_or_district.begins_with("outer_") and builder.outer_interiors.has(id_or_district.substr(6)))
	if is_outer_territory:
		if has_node("/root/GlobalTravelManager"):
			GlobalTravelManager.mark_outer_interior_unlocked(int_id)
		var tid: String = str(info.get("territory_id", ""))
		var atlas_map: Dictionary = {
			"maritime_republics": "reg_mr_customs",
			"imperial_cities": "reg_ic_basilica",
			"great_exchange": "reg_ge_observatory",
			"sacred_territories": "reg_st_herbarium",
			"ancestral_republics": "reg_ar_solar",
			"sealed_territories": "reg_sn_vault",
		}
		if atlas_map.has(tid) and has_node("/root/AtlasJournalSystem"):
			AtlasJournalSystem.unlock_entry(str(atlas_map[tid]))
	DiscoverySystem.register_discovery(int_id, str(info.get("name", int_id)), "Interior", str(info.get("purpose", "")))
	if has_node("/root/AmbientAudioManager"):
		AmbientAudioManager.play_portal_cue()
	return {"ok": true, "interior_id": int_id, "position": target}


func exit_interior(id_or_district: String) -> Dictionary:
	var info: Dictionary = builder.get_interior(id_or_district)
	if info.is_empty():
		return {"ok": false, "reason": "Interior not found."}
	var p_exit: Dictionary = info.get("portal_exit", {})
	var target: Vector3 = p_exit.get("target_position", Vector3.ZERO)
	player.global_position = target
	if has_node("/root/AmbientAudioManager"):
		AmbientAudioManager.play_portal_cue()
	return {"ok": true, "district_id": id_or_district, "position": target}


func _on_interact() -> void:
	if _active_npc != null:
		hud.open_dialogue(_active_npc)
		return
	if not _active_interactable.is_empty():
		var did: String = str(_active_interactable.get("id", "unknown"))
		var itype: String = str(_active_interactable.get("type", "landmark"))
		var district_id: String = str(_active_interactable.get("district_id", ""))
		var terr_id: String = str(_active_interactable.get("territory_id", GlobalTravelManager.current_territory_id))
		if itype == "portal_enter":
			enter_interior(district_id if district_id != "" else terr_id)
			return
		elif itype == "portal_exit":
			exit_interior(district_id if district_id != "" else terr_id)
			return
		var title: String = str(_active_interactable.get("title", ""))
		var desc: String = str(_active_interactable.get("description", ""))
		var clue_id: String = str(_active_interactable.get("clue_id", ""))
		var hint: String = str(_active_interactable.get("action_hint", ""))
		DiscoverySystem.register_discovery(did, title, itype.capitalize())
		if clue_id != "":
			var got_clue: bool = ResetMysterySystem.discover_clue(clue_id)
			if got_clue:
				desc += "\n\n[Optional Reset Clue Recorded in Mystery Log]"
		var buttons: Array = []
		if hint == "open_market":
			buttons.append({"label": "Open Marketplace Exchange", "callback": func(): hud.open_market(terr_id)})
		elif hint == "open_activities":
			buttons.append({"label": "Open Life Activities & Skills", "callback": func(): hud.open_activities_tab(1)})
		elif hint == "open_atlas":
			buttons.append({"label": "Open Civilisation Atlas", "callback": func(): hud.open_atlas_tab(0)})
		elif hint == "open_mystery":
			buttons.append({"label": "Open Reset Investigation (Optional)", "callback": func(): hud.open_atlas_tab(2)})
		elif hint == "open_map":
			buttons.append({"label": "Open World Map", "callback": func(): hud.open_map_tab(0)})
		hud.show_modal(title, desc, buttons)


func _on_travel_requested(territory_id: String) -> void:
	var res: Dictionary = GlobalTravelManager.travel_to(territory_id)
	if bool(res.get("ok", false)):
		var target_pos: Vector3 = res["position"] + Vector3(0.0, 1.2, 10.0)
		player.global_position = target_pos
		var t: Dictionary = GlobalTravelManager.get_territory(territory_id)
		var wx: String = str(t.get("default_weather", "clear"))
		day_night.set_weather(wx)
		if has_node("/root/CivilisationSim"):
			CivilisationSim.set_weather_context(wx)
		if has_node("/root/AmbientAudioManager"):
			AmbientAudioManager.set_environment(territory_id, wx)
			AmbientAudioManager.play_portal_cue()
		hud.show_modal(
			"Arrived: " + str(res["hub_name"]),
			"Density Status: %s\n%s\n\nLocal Economy: %s" % [
				str(res["density_status"]),
				str(res["density_label"]),
				CivilisationSim.get_summary_text(territory_id),
			],
			[]
		)


func _on_district_travel_requested(district_id: String, should_enter_interior: bool) -> void:
	if district_id.begins_with("outer_") and builder.outer_interiors.has(district_id.substr(6)):
		var tid: String = district_id.substr(6)
		GlobalTravelManager.travel_to(tid)
		if should_enter_interior:
			enter_interior(district_id)
		else:
			player.global_position = GlobalTravelManager.get_hub_world_position(tid) + Vector3(0.0, 1.2, 10.0)
		return
	if GlobalTravelManager.current_territory_id != "terraced_kingdoms":
		GlobalTravelManager.travel_to("terraced_kingdoms")
	if should_enter_interior:
		enter_interior(district_id)
	else:
		var center: Vector3 = builder.get_district_center(district_id)
		player.global_position = center + Vector3(0.0, 1.2, 10.0)


func _collect_save_extra_state() -> Dictionary:
	return {
		"player": player.get_save_state(),
		"world": {
			"time_of_day": day_night.time_of_day,
			"day_count": day_night.day_count,
			"weather": day_night.current_weather,
		},
		"npc_states": npc_manager.serialize_states(),
	}


func _apply_loaded_world_state(data: Dictionary) -> void:
	if data.has("player"):
		player.apply_save_state(data["player"])
	if data.has("world"):
		var w: Dictionary = data["world"]
		day_night.day_count = int(w.get("day_count", 1))
		day_night.set_time_of_day(float(w.get("time_of_day", 9.5)))
		day_night.set_weather(str(w.get("weather", "clear")))
		if has_node("/root/CivilisationSim"):
			CivilisationSim.set_weather_context(day_night.current_weather)
	if data.has("npc_states") and typeof(data["npc_states"]) == TYPE_DICTIONARY:
		npc_manager.deserialize_states(data["npc_states"])
	npc_manager.update_all_schedules(int(floor(day_night.time_of_day)))


func _on_save_requested() -> void:
	SaveManager.save_game(_collect_save_extra_state())


func _on_load_requested() -> void:
	var data: Dictionary = SaveManager.load_game()
	if data.is_empty():
		return
	_apply_loaded_world_state(data)


func _on_save_slot_requested(slot_index: int) -> void:
	SaveManager.save_slot(slot_index, _collect_save_extra_state())


func _on_load_slot_requested(slot_index: int) -> void:
	var data: Dictionary = SaveManager.load_slot(slot_index)
	if data.is_empty():
		return
	_apply_loaded_world_state(data)


func _on_rename_slot_requested(slot_index: int, new_label: String) -> void:
	SaveManager.rename_slot(slot_index, new_label)


func _on_delete_slot_requested(slot_index: int) -> void:
	SaveManager.delete_slot(slot_index)

