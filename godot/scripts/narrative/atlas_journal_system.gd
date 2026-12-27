extends Node
## Civilisation Atlas encyclopedia & chronological personal journal.

signal entry_unlocked(entry_id: String, title: String)
signal journal_updated(entry: Dictionary)

const ATLAS_PATH: String = "res://data/atlas_entries.json"

var catalog: Dictionary = {}
var unlocked_ids: Array[String] = []
var journal_entries: Array = []


func _ready() -> void:
	load_atlas()


func load_atlas() -> void:
	catalog.clear()
	unlocked_ids.clear()
	var file: FileAccess = FileAccess.open(ATLAS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for e in parsed.get("entries", []):
		var eid: String = str(e["id"])
		catalog[eid] = e
		if bool(e.get("unlocked_default", false)):
			unlocked_ids.append(eid)
	if journal_entries.is_empty():
		add_journal_entry("Arrival", "Entered First City during the Golden Continuum. All seven territories remain reachable via the Caravan Waystone.")


func unlock_entry(entry_id: String) -> bool:
	if not catalog.has(entry_id) or unlocked_ids.has(entry_id):
		return false
	unlocked_ids.append(entry_id)
	entry_unlocked.emit(entry_id, str(catalog[entry_id].get("title", entry_id)))
	return true


func add_journal_entry(category: String, text: String) -> void:
	var rec: Dictionary = {
		"category": category,
		"text": text,
		"hour": CivilisationSim.sim_hours_elapsed if has_node("/root/CivilisationSim") else 0,
	}
	journal_entries.append(rec)
	if journal_entries.size() > 200:
		journal_entries.pop_front()
	journal_updated.emit(rec)


func get_unlocked_entries() -> Array:
	var out: Array = []
	for eid in unlocked_ids:
		if catalog.has(eid):
			out.append(catalog[eid])
	return out


func serialize() -> Dictionary:
	return {
		"unlocked_ids": unlocked_ids.duplicate(),
		"journal_entries": journal_entries.duplicate(true),
	}


func deserialize(data: Dictionary) -> void:
	unlocked_ids.clear()
	for eid in data.get("unlocked_ids", []):
		unlocked_ids.append(str(eid))
	journal_entries = data.get("journal_entries", []).duplicate(true)
