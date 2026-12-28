extends Node
## Lightweight first-session objectives and a journal the HUD can follow.

signal objectives_changed()

var objectives: Array[Dictionary] = []
var active_id: String = "obj_meet_steward"
var completed_ids: Array[String] = []


func _ready() -> void:
	reset_defaults()


func reset_defaults() -> void:
	objectives = [
		{"id": "obj_meet_steward", "title": "Meet Damaris Osei", "detail": "Speak with the Senior Civic Steward in Grand Square.", "waypoint": Vector3(-6.4, 1.2, -0.7), "kind": "talk", "target": "npc_01"},
		{"id": "obj_forage", "title": "Gather a herb bundle", "detail": "Find a forage basket in any First City district.", "waypoint": Vector3(-2.5, 1.2, 8.0), "kind": "forage", "target": ""},
		{"id": "obj_garden", "title": "Tend a garden plot", "detail": "Water or harvest a community bed in the Gardens.", "waypoint": Vector3(54.0, 1.2, -50.0), "kind": "garden", "target": ""},
		{"id": "obj_craft", "title": "Craft at the guild bench", "detail": "Use the Artisan Quarter workbench to prepare restoration goods.", "waypoint": Vector3(-67.5, 1.2, 15.5), "kind": "craft", "target": ""},
		{"id": "obj_restore", "title": "Restore a civic project", "detail": "Reopen market stalls, revive gardens, or relight lanterns.", "waypoint": Vector3(72.0, 1.2, 14.0), "kind": "restore", "target": ""},
		{"id": "obj_archive", "title": "Visit the Great Archive", "detail": "Enter the Knowledge District landmark and read the desk.", "waypoint": Vector3(-62.0, 1.2, -55.0), "kind": "interior", "target": "knowledge_district"},
	]
	active_id = "obj_meet_steward"
	completed_ids.clear()
	objectives_changed.emit()


func get_active() -> Dictionary:
	for obj in objectives:
		if str(obj.get("id", "")) == active_id:
			return obj
	return {}


func get_journal_text() -> String:
	var lines: PackedStringArray = PackedStringArray()
	lines.append("Steward's Journal")
	for obj in objectives:
		var oid: String = str(obj.get("id", ""))
		var mark: String = "[x]" if completed_ids.has(oid) else ("[>]" if oid == active_id else "[ ]")
		lines.append("%s %s — %s" % [mark, str(obj.get("title", oid)), str(obj.get("detail", ""))])
	if has_node("/root/StewardshipSystem"):
		lines.append("")
		lines.append(StewardshipSystem.get_summary_text())
	return "\n".join(lines)


func notify(kind: String, target: String = "") -> void:
	var active: Dictionary = get_active()
	if active.is_empty():
		return
	if str(active.get("kind", "")) != kind:
		# Still allow later objectives to complete out of order for sandbox play.
		for obj in objectives:
			if str(obj.get("kind", "")) == kind and not completed_ids.has(str(obj.get("id", ""))):
				if target == "" or str(obj.get("target", "")) == "" or str(obj.get("target", "")) == target:
					_complete(str(obj.get("id", "")))
					return
		return
	if target != "" and str(active.get("target", "")) != "" and str(active.get("target", "")) != target:
		return
	_complete(str(active.get("id", "")))


func _complete(oid: String) -> void:
	if oid == "" or completed_ids.has(oid):
		return
	completed_ids.append(oid)
	active_id = ""
	for obj in objectives:
		var next_id: String = str(obj.get("id", ""))
		if not completed_ids.has(next_id):
			active_id = next_id
			break
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Objective", "Completed " + oid.replace("_", " ") + ". A small civic step, recorded.")
	objectives_changed.emit()


func serialize() -> Dictionary:
	return {"active_id": active_id, "completed_ids": completed_ids.duplicate()}


func deserialize(data: Dictionary) -> void:
	if data.is_empty():
		return
	active_id = str(data.get("active_id", active_id))
	completed_ids.clear()
	for s in data.get("completed_ids", []):
		completed_ids.append(str(s))
	objectives_changed.emit()
