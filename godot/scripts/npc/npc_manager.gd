class_name NPCManager
extends Node3D
## Manages 3-tier NPC architecture across First City & all 6 outer settlements:
## - Tier 1 (First City): 30 Named NPCs (data-driven JSON, exact count preserved)
## - Tier 1 (Outer Territories): 12+ Regional Named NPCs (2+ per outer settlement)
## - Tier 2: Routine NPCs (pooled lightweight schedule walkers)
## - Tier 3: Background Crowds (graphics-preset scalable)

const NPCS_PATH: String = "res://data/named_npcs.json"
const OUTER_NPCS_PATH: String = "res://data/outer_territory_npcs.json"
const DISTRICTS_PATH: String = "res://data/first_city_districts.json"
const TERRITORIES_PATH: String = "res://data/territories.json"

var named_agents: Array[NPCAgent] = []
var regional_named_agents: Array[NPCAgent] = []
var routine_agents: Array[NPCAgent] = []
var crowd_agents: Array[NPCAgent] = []
var district_centers: Dictionary = {}
var territory_hub_centers: Dictionary = {}
var _named_by_id: Dictionary = {}
var _regional_by_id: Dictionary = {}


func spawn_all() -> Dictionary:
	_load_district_centers()
	_load_territory_centers()
	_spawn_named_npcs()
	_spawn_regional_named_npcs()
	_spawn_routine_npcs(16)
	_spawn_crowd_npcs(24)
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_on_settings_changed)
		_on_settings_changed(SaveManager.settings)
	return {
		"named": named_agents.size(),
		"regional_named": regional_named_agents.size(),
		"routine": routine_agents.size(),
		"crowd": crowd_agents.size(),
	}


func _load_district_centers() -> void:
	district_centers.clear()
	var file: FileAccess = FileAccess.open(DISTRICTS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for d in parsed.get("districts", []):
		var c: Dictionary = d.get("center", {})
		district_centers[str(d["id"])] = Vector3(float(c.get("x", 0.0)), 0.0, float(c.get("z", 0.0)))


func _load_territory_centers() -> void:
	territory_hub_centers.clear()
	var file: FileAccess = FileAccess.open(TERRITORIES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for t in parsed.get("territories", []):
		var hp: Dictionary = t.get("hub_position", {})
		territory_hub_centers[str(t["id"])] = Vector3(float(hp.get("x", 0.0)), float(hp.get("y", 0.0)), float(hp.get("z", 0.0)))


func _spawn_named_npcs() -> void:
	_named_by_id.clear()
	named_agents.clear()
	var file: FileAccess = FileAccess.open(NPCS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for profile in parsed.get("npcs", []):
		var did: String = str(profile.get("district_id", "grand_square"))
		var base: Vector3 = district_centers.get(did, Vector3.ZERO)
		var off: Dictionary = profile.get("spawn_offset", {})
		var spawn_pos: Vector3 = base + Vector3(float(off.get("x", 0.0)), 0.0, float(off.get("z", 0.0)) + 2.5)
		var agent := NPCAgent.new()
		agent.name = "Named_" + str(profile.get("id", "npc"))
		add_child(agent)
		agent.setup(profile, spawn_pos, "named", base)
		named_agents.append(agent)
		_named_by_id[agent.npc_id] = agent


func _spawn_regional_named_npcs() -> void:
	_regional_by_id.clear()
	regional_named_agents.clear()
	var file: FileAccess = FileAccess.open(OUTER_NPCS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for profile in parsed.get("npcs", []):
		var tid: String = str(profile.get("territory_id", ""))
		var base: Vector3 = territory_hub_centers.get(tid, Vector3.ZERO)
		var off: Dictionary = profile.get("spawn_offset", {})
		var spawn_pos: Vector3 = base + Vector3(float(off.get("x", 0.0)), 0.0, float(off.get("z", 0.0)))
		var agent := NPCAgent.new()
		agent.name = "Regional_" + str(profile.get("id", "rnpc"))
		add_child(agent)
		agent.setup(profile, spawn_pos, "named", base)
		regional_named_agents.append(agent)
		_regional_by_id[agent.npc_id] = agent


func _spawn_routine_npcs(count: int) -> void:
	var keys: Array = district_centers.keys()
	if keys.is_empty():
		return
	for i in range(count):
		var did: String = str(keys[i % keys.size()])
		var base: Vector3 = district_centers[did]
		var pos: Vector3 = base + Vector3(cos(float(i) * 1.1) * 8.0, 0.0, sin(float(i) * 1.1) * 8.0)
		var agent := NPCAgent.new()
		agent.name = "Routine_%02d" % i
		add_child(agent)
		agent.setup({"id": "routine_%02d" % i, "name": "City Resident", "current_activity": "Daily errand"}, pos, "routine", base)
		routine_agents.append(agent)


func _spawn_crowd_npcs(count: int) -> void:
	var keys: Array = district_centers.keys()
	if keys.is_empty():
		return
	for i in range(count):
		var did: String = str(keys[i % keys.size()])
		var base: Vector3 = district_centers[did]
		var pos: Vector3 = base + Vector3(cos(float(i) * 2.1) * 12.5, 0.0, sin(float(i) * 2.1) * 12.5)
		var agent := NPCAgent.new()
		agent.name = "Crowd_%02d" % i
		add_child(agent)
		agent.setup({"id": "crowd_%02d" % i, "name": "Passerby", "current_activity": "Market stroll"}, pos, "crowd", base)
		crowd_agents.append(agent)


func get_npc_by_id(npc_id: String) -> NPCAgent:
	if _named_by_id.has(npc_id):
		return _named_by_id[npc_id]
	return _regional_by_id.get(npc_id, null)


func get_npcs_in_district(district_id: String) -> Array:
	var out: Array = []
	for a in named_agents:
		if str(a.data.get("district_id", "")) == district_id:
			out.append(a)
	return out


func get_npcs_in_territory(territory_id: String) -> Array:
	var out: Array = []
	if territory_id == "terraced_kingdoms":
		return named_agents.duplicate()
	for a in regional_named_agents:
		if str(a.data.get("territory_id", "")) == territory_id:
			out.append(a)
	return out


func get_all_named_agents() -> Array:
	var out: Array = []
	out.append_array(named_agents)
	out.append_array(regional_named_agents)
	return out


func update_all_schedules(hour: int) -> void:
	for a in named_agents:
		a.update_schedule(hour)
	for ra in regional_named_agents:
		ra.update_schedule(hour)


func find_nearest_named_npc(world_pos: Vector3, max_dist: float = 5.0) -> NPCAgent:
	var best: NPCAgent = null
	var best_d: float = max_dist
	for a in named_agents:
		var d: float = a.global_position.distance_to(world_pos)
		if d < best_d:
			best_d = d
			best = a
	for ra in regional_named_agents:
		var rd: float = ra.global_position.distance_to(world_pos)
		if rd < best_d:
			best_d = rd
			best = ra
	return best


func serialize_states() -> Dictionary:
	var states: Dictionary = {}
	for a in named_agents:
		if a.times_spoken > 0 or not a.dialogue_flags.is_empty() or a.relationship_score != 0:
			states[a.npc_id] = a.get_dialogue_state()
	for ra in regional_named_agents:
		if ra.times_spoken > 0 or not ra.dialogue_flags.is_empty() or ra.relationship_score != 0:
			states[ra.npc_id] = ra.get_dialogue_state()
	return states


func deserialize_states(states: Dictionary) -> void:
	for nid in states.keys():
		var agent: NPCAgent = get_npc_by_id(str(nid))
		if agent != null and typeof(states[nid]) == TYPE_DICTIONARY:
			agent.apply_dialogue_state(states[nid])


func bind_player_look(player_node: Node3D) -> void:
	for a in named_agents:
		a.set_look_target_node(player_node)
	for ra in regional_named_agents:
		ra.set_look_target_node(player_node)
	for r in routine_agents:
		r.set_look_target_node(player_node)


func _on_settings_changed(s: Dictionary) -> void:
	var preset: String = str(s.get("graphics_preset", "medium"))
	var visible_ratio: float = 1.0
	if preset == "low":
		visible_ratio = 0.25
	elif preset == "medium":
		visible_ratio = 0.60
	var limit: int = int(ceil(float(crowd_agents.size()) * visible_ratio))
	for i in range(crowd_agents.size()):
		crowd_agents[i].visible = (i < limit)
		crowd_agents[i].set_process(i < limit)

