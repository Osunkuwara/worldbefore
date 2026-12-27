extends Node
## Tracks geographical, interior, architectural, cultural, and territory discoveries.

signal discovered(discovery_id: String, title: String, category: String)

var discovered_ids: Dictionary = {} # id -> {title, category, at_hour}


func register_discovery(discovery_id: String, title: String, category: String = "Location", note: String = "") -> bool:
	if discovery_id == "" or discovered_ids.has(discovery_id):
		return false
	discovered_ids[discovery_id] = {
		"title": title,
		"category": category,
		"note": note,
		"at_hour": CivilisationSim.sim_hours_elapsed if has_node("/root/CivilisationSim") else 0,
	}
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Discovery", "%s (%s)%s" % [title, category, (" — " + note if note != "" else "")])
	discovered.emit(discovery_id, title, category)
	return true


func has_discovered(discovery_id: String) -> bool:
	return discovered_ids.has(discovery_id)


func get_count() -> int:
	return discovered_ids.size()


func serialize() -> Dictionary:
	return {"discovered_ids": discovered_ids.duplicate(true)}


func deserialize(data: Dictionary) -> void:
	discovered_ids = data.get("discovered_ids", {}).duplicate(true)
