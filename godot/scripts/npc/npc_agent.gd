class_name NPCAgent
extends Node3D
## Represents a single NPC (named, routine, or crowd tier) in the 3D scene.
## Named NPCs transition positions/activities across day/night phases and track
## stateful relationship scores, talk counts, and dialogue memory flags.

var npc_id: String = ""
var display_name: String = ""
var tier: String = "named" # named | routine | crowd
var data: Dictionary = {}
var current_activity: String = ""
var current_schedule_phase: String = "morning"
var current_location_label: String = ""
var relationship_score: int = 0
var times_spoken: int = 0
var dialogue_flags: Array[String] = []
var _home_pos: Vector3 = Vector3.ZERO
var _district_center: Vector3 = Vector3.ZERO
var _phase_positions: Dictionary = {}
var _patrol_phase: float = 0.0


func setup(profile: Dictionary, spawn_pos: Vector3, npc_tier: String = "named", district_center: Vector3 = Vector3.ZERO) -> void:
	data = profile
	tier = npc_tier
	npc_id = str(profile.get("id", name))
	display_name = str(profile.get("name", "Citizen"))
	current_activity = str(profile.get("current_activity", "Walking"))
	current_location_label = str(profile.get("workplace", profile.get("district_id", "")))
	var dp: Dictionary = profile.get("dialogue_profile", {})
	relationship_score = clampi(int(dp.get("attitude", 0)) * 5, -100, 100)
	_home_pos = spawn_pos
	_district_center = district_center
	position = spawn_pos
	_patrol_phase = float(abs(npc_id.hash()) % 100) * 0.0628
	if tier == "named":
		_build_phase_positions(spawn_pos, district_center)
	_build_visual()


func _build_phase_positions(work_pos: Vector3, d_center: Vector3) -> void:
	var seed_f: float = float(abs(npc_id.hash()) % 360) * 0.01745
	var plaza_offset := Vector3(cos(seed_f) * 4.5, 0.0, sin(seed_f) * 3.5 + 3.2)
	var evening_offset := Vector3(cos(seed_f + 1.4) * 7.5, 0.0, sin(seed_f + 1.4) * 5.0 + 4.5)
	var home_offset := Vector3(cos(seed_f + 2.6) * 8.5, 0.0, sin(seed_f + 2.6) * 6.0 + 5.5)
	_phase_positions = {
		"morning": work_pos,
		"midday": d_center + plaza_offset,
		"afternoon": work_pos + Vector3(sin(seed_f) * 1.4, 0.0, 0.8),
		"evening": d_center + evening_offset,
		"night": d_center + home_offset,
	}


func _build_visual() -> void:
	var body := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.30 if tier != "crowd" else 0.25
	cap.height = 1.65
	cap.radial_segments = 8
	body.mesh = cap
	body.position = Vector3(0.0, 0.85, 0.0)

	var mat := StandardMaterial3D.new()
	match tier:
		"named":
			mat.albedo_color = Color(0.24, 0.56, 0.72)
		"routine":
			mat.albedo_color = Color(0.68, 0.56, 0.38)
		_:
			mat.albedo_color = Color(0.56, 0.54, 0.50)
	body.material_override = mat
	add_child(body)

	if tier == "named":
		var badge := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.14
		sph.height = 0.28
		sph.radial_segments = 6
		sph.rings = 4
		badge.mesh = sph
		var bmat := StandardMaterial3D.new()
		bmat.albedo_color = Color(0.95, 0.80, 0.32)
		bmat.emission_enabled = true
		bmat.emission = Color(0.85, 0.68, 0.20)
		badge.material_override = bmat
		badge.position = Vector3(0.0, 2.05, 0.0)
		add_child(badge)


func update_schedule(hour: int) -> void:
	var h: int = posmod(hour, 24)
	if h >= 6 and h < 12:
		current_schedule_phase = "morning"
	elif h >= 12 and h < 14:
		current_schedule_phase = "midday"
	elif h >= 14 and h < 18:
		current_schedule_phase = "afternoon"
	elif h >= 18 and h < 22:
		current_schedule_phase = "evening"
	else:
		current_schedule_phase = "night"

	var schedule: Array = data.get("schedule", [])
	for block in schedule:
		var hs: int = int(block.get("hour_start", 0))
		var he: int = int(block.get("hour_end", 24))
		if h >= hs and h < he:
			current_activity = str(block.get("activity", current_activity))
			current_location_label = str(block.get("location", current_location_label))
			break

	if tier == "named" and _phase_positions.has(current_schedule_phase):
		_home_pos = _phase_positions[current_schedule_phase]
		position = _home_pos


func get_relationship_tier() -> String:
	if relationship_score >= 60:
		return "Confidant"
	elif relationship_score >= 30:
		return "Trusted"
	elif relationship_score >= 10:
		return "Acquaintance"
	elif relationship_score <= -10:
		return "Wary"
	return "Stranger"


func adjust_relationship(delta: int) -> int:
	relationship_score = clampi(relationship_score + delta, -100, 100)
	return relationship_score


func record_dialogue_flag(flag: String) -> bool:
	if flag == "" or dialogue_flags.has(flag):
		return false
	dialogue_flags.append(flag)
	return true


func has_dialogue_flag(flag: String) -> bool:
	return dialogue_flags.has(flag)


func build_dialogue_options() -> Array:
	var opts: Array = [
		{"id": "lore", "label": "Ask about local life & heritage"},
		{"id": "work", "label": "Ask about work & practical tasks"},
		{"id": "rumour", "label": "Ask about trade & city rumours"},
	]
	var dp: Dictionary = data.get("dialogue_profile", {})
	var stance: Array = dp.get("mystery_stance", [])
	if not stance.is_empty():
		opts.append({"id": "mystery", "label": "Inquire about old records & anomalies (Optional)"})
	# Milestone 4: optional authored branching topics from dialogue_profile.branches.
	# Follow-ups appear only after their parent branch has been asked.
	var branches: Variant = dp.get("branches", [])
	if typeof(branches) == TYPE_ARRAY:
		for b in branches:
			if typeof(b) != TYPE_DICTIONARY:
				continue
			var bid: String = str(b.get("id", ""))
			if bid == "":
				continue
			opts.append({"id": bid, "label": str(b.get("label", bid))})
			if has_dialogue_flag("branch_" + bid):
				var followups: Variant = b.get("followups", [])
				if typeof(followups) == TYPE_ARRAY:
					for f in followups:
						if typeof(f) != TYPE_DICTIONARY:
							continue
						var fid: String = str(f.get("id", ""))
						if fid != "":
							opts.append({"id": fid, "label": str(f.get("label", fid))})
	return opts


## Returns the authored branch/follow-up entry for topic_id, or {} if none.
func find_dialogue_branch(topic_id: String) -> Dictionary:
	var dp: Dictionary = data.get("dialogue_profile", {})
	var branches: Variant = dp.get("branches", [])
	if typeof(branches) != TYPE_ARRAY:
		return {}
	for b in branches:
		if typeof(b) != TYPE_DICTIONARY:
			continue
		if str(b.get("id", "")) == topic_id:
			var top: Dictionary = (b as Dictionary).duplicate()
			top["is_followup"] = false
			return top
		var followups: Variant = b.get("followups", [])
		if typeof(followups) == TYPE_ARRAY:
			for f in followups:
				if typeof(f) == TYPE_DICTIONARY and str(f.get("id", "")) == topic_id:
					var sub: Dictionary = (f as Dictionary).duplicate()
					sub["is_followup"] = true
					sub["parent_id"] = str(b.get("id", ""))
					return sub
	return {}


func get_dialogue_state() -> Dictionary:
	return {
		"relationship_score": relationship_score,
		"times_spoken": times_spoken,
		"dialogue_flags": dialogue_flags.duplicate(),
	}


func apply_dialogue_state(state: Dictionary) -> void:
	if state.has("relationship_score"):
		relationship_score = clampi(int(state["relationship_score"]), -100, 100)
	if state.has("times_spoken"):
		times_spoken = int(state["times_spoken"])
	if state.has("dialogue_flags"):
		dialogue_flags.clear()
		for f in state["dialogue_flags"]:
			dialogue_flags.append(str(f))


func _process(delta: float) -> void:
	if tier == "crowd":
		_patrol_phase += delta * 0.45
		position = _home_pos + Vector3(cos(_patrol_phase) * 1.4, 0.0, sin(_patrol_phase) * 1.4)
	elif tier == "routine":
		_patrol_phase += delta * 0.30
		position = _home_pos + Vector3(sin(_patrol_phase) * 2.5, 0.0, cos(_patrol_phase * 0.5) * 1.8)
