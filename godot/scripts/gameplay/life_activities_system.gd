extends Node
## Practical non-combat Life Activities & Professions system.
## Tracks skill levels/XP across 5 civic professions, active/completed contracts,
## district reputation, and visited landmark interiors. Zero combat progression.

signal activity_accepted(activity_id: String, title: String)
signal activity_completed(activity_id: String, title: String, reward: Dictionary)
signal skill_updated(profession: String, level: int, xp: int)
signal interior_visited(interior_id: String)

const ACTIVITIES_PATH: String = "res://data/life_activities.json"
const XP_PER_LEVEL: int = 100

var non_combat_only: bool = true
var professions: Array = []
var catalog: Dictionary = {} # id -> activity dict
var skills: Dictionary = {} # prof_id -> {level, xp}
var active_activity_ids: Array[String] = []
var completed_activity_ids: Array[String] = []
var district_reputation: Dictionary = {} # district_id -> int
var unlocked_interiors: Array[String] = []


func _ready() -> void:
	load_activities()


func load_activities() -> void:
	professions.clear()
	catalog.clear()
	skills.clear()
	var file: FileAccess = FileAccess.open(ACTIVITIES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	non_combat_only = bool(parsed.get("non_combat_only", true))
	professions = parsed.get("professions", [])
	for p in professions:
		var pid: String = str(p.get("id", ""))
		if pid != "":
			skills[pid] = {"level": 1, "xp": 0}
	for a in parsed.get("activities", []):
		var aid: String = str(a.get("id", ""))
		if aid != "":
			catalog[aid] = a


func get_all_activities() -> Array:
	var out: Array = []
	for aid in catalog.keys():
		out.append(catalog[aid])
	return out


func get_activity(activity_id: String) -> Dictionary:
	return catalog.get(activity_id, {})


func get_activities_for_npc(npc_id: String) -> Array:
	var out: Array = []
	for a in catalog.values():
		if str(a.get("npc_id", "")) == npc_id:
			out.append(a)
	return out


func get_activities_for_district(district_id: String) -> Array:
	var out: Array = []
	for a in catalog.values():
		if str(a.get("district_id", "")) == district_id:
			out.append(a)
	return out


func get_status(activity_id: String) -> String:
	if completed_activity_ids.has(activity_id):
		return "completed"
	if active_activity_ids.has(activity_id):
		return "active"
	return "available"


func accept_activity(activity_id: String) -> Dictionary:
	if not catalog.has(activity_id):
		return {"ok": false, "reason": "Activity not found."}
	if completed_activity_ids.has(activity_id):
		return {"ok": false, "reason": "Already completed."}
	if active_activity_ids.has(activity_id):
		return {"ok": false, "reason": "Already active."}
	active_activity_ids.append(activity_id)
	var act: Dictionary = catalog[activity_id]
	var title: String = str(act.get("title", activity_id))
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Life Activity", "Accepted: %s (%s)." % [title, str(act.get("profession", ""))])
	activity_accepted.emit(activity_id, title)
	return {"ok": true, "activity_id": activity_id, "title": title}


func complete_activity(activity_id: String) -> Dictionary:
	if not catalog.has(activity_id):
		return {"ok": false, "reason": "Activity not found."}
	if completed_activity_ids.has(activity_id):
		return {"ok": false, "reason": "Already completed."}
	var act: Dictionary = catalog[activity_id]
	if active_activity_ids.has(activity_id):
		active_activity_ids.erase(activity_id)
	completed_activity_ids.append(activity_id)

	var title: String = str(act.get("title", activity_id))
	var prof: String = str(act.get("profession", "trading"))
	var coins: int = int(act.get("coin_reward", 0))
	var xp: int = int(act.get("skill_xp", 0))
	var rep: int = int(act.get("reputation_gain", 0))
	var did: String = str(act.get("district_id", ""))
	var atlas_id: String = str(act.get("atlas_unlock_id", ""))
	var clue_id: String = str(act.get("optional_clue_id", ""))

	if coins > 0 and has_node("/root/InventorySystem"):
		InventorySystem.add_coins(coins)
	var skill_res: Dictionary = add_skill_xp(prof, xp)
	if did != "" and rep > 0:
		district_reputation[did] = int(district_reputation.get(did, 0)) + rep
	if atlas_id != "" and has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.unlock_entry(atlas_id)
	if clue_id != "" and has_node("/root/ResetMysterySystem"):
		ResetMysterySystem.discover_clue(clue_id)
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry(
			"Activity Complete",
			"Completed %s (+%d CM, +%d %s XP, +%d rep)." % [title, coins, xp, prof.capitalize(), rep]
		)
	var reward: Dictionary = {
		"coins": coins,
		"profession": prof,
		"xp": xp,
		"skill_level": int(skill_res.get("level", 1)),
		"reputation": rep,
		"clue_unlocked": clue_id,
		"atlas_unlocked": atlas_id,
	}
	activity_completed.emit(activity_id, title, reward)
	return {"ok": true, "activity_id": activity_id, "title": title, "reward": reward}


func add_skill_xp(profession: String, amount: int) -> Dictionary:
	if not skills.has(profession):
		skills[profession] = {"level": 1, "xp": 0}
	var cur: Dictionary = skills[profession]
	var xp: int = int(cur.get("xp", 0)) + max(0, amount)
	var lvl: int = 1 + int(xp / XP_PER_LEVEL)
	cur["xp"] = xp
	cur["level"] = lvl
	skills[profession] = cur
	skill_updated.emit(profession, lvl, xp)
	return cur.duplicate()


func get_skill_level(profession: String) -> int:
	return int(skills.get(profession, {}).get("level", 1))


func get_skill_xp(profession: String) -> int:
	return int(skills.get(profession, {}).get("xp", 0))


func mark_interior_visited(interior_id: String) -> bool:
	if interior_id == "" or unlocked_interiors.has(interior_id):
		return false
	unlocked_interiors.append(interior_id)
	interior_visited.emit(interior_id)
	return true


func get_progress_summary() -> String:
	return "Completed: %d/%d · Active: %d · Interiors Visited: %d/8" % [
		completed_activity_ids.size(),
		catalog.size(),
		active_activity_ids.size(),
		unlocked_interiors.size(),
	]


func serialize() -> Dictionary:
	return {
		"non_combat_only": true,
		"skills": skills.duplicate(true),
		"active_activity_ids": active_activity_ids.duplicate(),
		"completed_activity_ids": completed_activity_ids.duplicate(),
		"district_reputation": district_reputation.duplicate(true),
		"unlocked_interiors": unlocked_interiors.duplicate(),
	}


func deserialize(data: Dictionary) -> void:
	if data.has("skills") and typeof(data["skills"]) == TYPE_DICTIONARY:
		for k in data["skills"].keys():
			skills[str(k)] = data["skills"][k].duplicate(true)
	active_activity_ids.clear()
	for a in data.get("active_activity_ids", []):
		active_activity_ids.append(str(a))
	completed_activity_ids.clear()
	for c in data.get("completed_activity_ids", []):
		completed_activity_ids.append(str(c))
	district_reputation = data.get("district_reputation", {}).duplicate(true)
	unlocked_interiors.clear()
	for i in data.get("unlocked_interiors", []):
		unlocked_interiors.append(str(i))
