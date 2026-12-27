extends Node
## 4-stage optional Reset mystery investigation seeding three balanced interpretations
## with no forced ending. Progression is strictly optional and never locks play.

signal clue_discovered(clue_id: String, title: String)
signal stage_unlocked(stage_id: String, title: String)
signal interpretation_updated(interpretation_id: String)

const CLUES_PATH: String = "res://data/mystery_clues.json"

var interpretations: Array = []
var stages: Array = []
var all_clues: Dictionary = {}
var discovered_clues: Array[String] = []
var preferred_interpretation: String = "undecided"
var current_stage_index: int = 0
var unlocked_stages: Array[String] = ["inconsistencies"]
var optional_flag: bool = true
var forced_ending: bool = false


func _ready() -> void:
	load_clues()


func load_clues() -> void:
	all_clues.clear()
	interpretations.clear()
	stages.clear()
	var file: FileAccess = FileAccess.open(CLUES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	optional_flag = bool(parsed.get("optional", true))
	forced_ending = bool(parsed.get("forced_ending", false))
	interpretations = parsed.get("interpretations", [])
	stages = parsed.get("stages", [])
	for c in parsed.get("clues", []):
		all_clues[str(c["id"])] = c
	if unlocked_stages.is_empty() and not stages.is_empty():
		unlocked_stages.append(str(stages[0].get("id", "inconsistencies")))


func discover_clue(clue_id: String) -> bool:
	if not all_clues.has(clue_id) or discovered_clues.has(clue_id):
		return false
	discovered_clues.append(clue_id)
	var clue: Dictionary = all_clues[clue_id]
	var title: String = str(clue.get("title", clue_id))
	var stage_id: String = str(clue.get("stage", "inconsistencies"))
	_update_stage_progression(stage_id)
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.unlock_entry("era_unrecorded_transition")
		AtlasJournalSystem.add_journal_entry("Reset Clue (Optional)", "%s: %s" % [title, str(clue.get("summary", ""))])
	clue_discovered.emit(clue_id, title)
	return true


func _update_stage_progression(stage_id: String) -> void:
	if not unlocked_stages.has(stage_id):
		unlocked_stages.append(stage_id)
		stage_unlocked.emit(stage_id, _get_stage_title(stage_id))
	for s in stages:
		var sid: String = str(s.get("id", ""))
		var sidx: int = int(s.get("index", 0))
		if sid == stage_id and sidx > current_stage_index:
			current_stage_index = sidx
		# Unlock next stage once at least 1 clue in current stage is found.
		if sid == stage_id and sidx + 1 < stages.size():
			var next_s: Dictionary = stages[sidx + 1]
			var next_id: String = str(next_s.get("id", ""))
			if next_id != "" and not unlocked_stages.has(next_id):
				unlocked_stages.append(next_id)
				stage_unlocked.emit(next_id, str(next_s.get("title", next_id)))


func _get_stage_title(stage_id: String) -> String:
	for s in stages:
		if str(s.get("id", "")) == stage_id:
			return str(s.get("title", stage_id))
	return stage_id


func get_clues_for_stage(stage_id: String) -> Array:
	var out: Array = []
	for c in all_clues.values():
		if str(c.get("stage", "inconsistencies")) == stage_id:
			out.append(c)
	return out


func get_stage_progress() -> Array:
	var out: Array = []
	for s in stages:
		var sid: String = str(s.get("id", ""))
		var sclues: Array = get_clues_for_stage(sid)
		var found: int = 0
		for c in sclues:
			if discovered_clues.has(str(c.get("id", ""))):
				found += 1
		out.append({
			"id": sid,
			"index": int(s.get("index", 0)),
			"title": str(s.get("title", sid)),
			"description": str(s.get("description", "")),
			"found": found,
			"total": sclues.size(),
			"unlocked": unlocked_stages.has(sid),
		})
	return out


func set_preferred_interpretation(interp_id: String) -> bool:
	var valid: bool = (interp_id == "undecided")
	for i in interpretations:
		if str(i.get("id", "")) == interp_id:
			valid = true
	if not valid:
		return false
	preferred_interpretation = interp_id
	interpretation_updated.emit(interp_id)
	return true


func get_interpretation_scores() -> Dictionary:
	var scores: Dictionary = {
		"great_discontinuity": 0,
		"deliberate_erasure": 0,
		"lost_continuum": 0,
	}
	for cid in discovered_clues:
		var clue: Dictionary = all_clues.get(cid, {})
		var weights: Dictionary = clue.get("interpretation_weights", {})
		for k in weights.keys():
			scores[k] = int(scores.get(k, 0)) + int(weights[k])
	return scores


func get_balanced_evidence_summary() -> Dictionary:
	var totals: Dictionary = {
		"great_discontinuity": 0,
		"deliberate_erasure": 0,
		"lost_continuum": 0,
	}
	for c in all_clues.values():
		var w: Dictionary = c.get("interpretation_weights", {})
		for k in w.keys():
			totals[k] = int(totals.get(k, 0)) + int(w[k])
	return totals


func get_summary_text() -> String:
	var scores: Dictionary = get_interpretation_scores()
	return "Optional 4-Stage Investigation (Stage %d/%d · %d/%d clues) | Great Discontinuity: %d | Deliberate Erasure: %d | Lost Continuum: %d | Forced Ending: None" % [
		current_stage_index + 1,
		max(1, stages.size()),
		discovered_clues.size(),
		all_clues.size(),
		int(scores["great_discontinuity"]),
		int(scores["deliberate_erasure"]),
		int(scores["lost_continuum"]),
	]


func serialize() -> Dictionary:
	return {
		"discovered_clues": discovered_clues.duplicate(),
		"preferred_interpretation": preferred_interpretation,
		"current_stage_index": current_stage_index,
		"unlocked_stages": unlocked_stages.duplicate(),
	}


func deserialize(data: Dictionary) -> void:
	discovered_clues.clear()
	for c in data.get("discovered_clues", []):
		discovered_clues.append(str(c))
	preferred_interpretation = str(data.get("preferred_interpretation", "undecided"))
	current_stage_index = int(data.get("current_stage_index", 0))
	unlocked_stages.clear()
	for s in data.get("unlocked_stages", ["inconsistencies"]):
		unlocked_stages.append(str(s))
	if unlocked_stages.is_empty():
		unlocked_stages.append("inconsistencies")
