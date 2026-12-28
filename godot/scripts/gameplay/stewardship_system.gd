extends Node
## Peaceful stewardship loop: garden plots, foraging, crafting, and visible city restoration.

signal stewardship_changed()
signal feedback(text: String, world_pos: Vector3)

const PROJECTS: Array[Dictionary] = [
	{"id": "restore_market", "title": "Reopen the market stalls", "need": {"herb_bundle": 1, "timber_peg": 1}, "vitality": 18},
	{"id": "restore_gardens", "title": "Revive the community gardens", "need": {"fresh_herbs": 2}, "vitality": 16},
	{"id": "restore_lanterns", "title": "Relight the district lanterns", "need": {"lantern_oil": 1, "brass_fitting": 1}, "vitality": 20},
]

var garden_plots: Dictionary = {} # plot_id -> {watered, grown, harvested}
var forage_claimed: Array[String] = []
var restored_projects: Array[String] = []
var vitality: int = 22
var crafted: Dictionary = {}


func _ready() -> void:
	reset_defaults()


func reset_defaults() -> void:
	garden_plots.clear()
	for i in range(6):
		garden_plots["garden_plot_%d" % i] = {"watered": false, "grown": false, "harvested": false}
	forage_claimed.clear()
	restored_projects.clear()
	vitality = 22
	crafted.clear()
	stewardship_changed.emit()


func get_plot(plot_id: String) -> Dictionary:
	if not garden_plots.has(plot_id):
		garden_plots[plot_id] = {"watered": false, "grown": false, "harvested": false}
	return garden_plots[plot_id]


func tend_plot(plot_id: String, world_pos: Vector3) -> Dictionary:
	var plot: Dictionary = get_plot(plot_id)
	if bool(plot.get("harvested", false)) and not bool(plot.get("grown", false)):
		plot["harvested"] = false
		plot["watered"] = false
		garden_plots[plot_id] = plot
		feedback.emit("Bed cleared and ready to plant.", world_pos)
		stewardship_changed.emit()
		return {"ok": true, "action": "plant"}
	if not bool(plot.get("watered", false)):
		plot["watered"] = true
		plot["grown"] = true
		garden_plots[plot_id] = plot
		if has_node("/root/InventorySystem"):
			InventorySystem.add_item("fresh_herbs", 0)
		feedback.emit("Plot watered. The herbs lift toward the light.", world_pos)
		stewardship_changed.emit()
		return {"ok": true, "action": "water"}
	if bool(plot.get("grown", false)) and not bool(plot.get("harvested", false)):
		plot["harvested"] = true
		plot["grown"] = false
		garden_plots[plot_id] = plot
		if has_node("/root/InventorySystem"):
			InventorySystem.add_item("fresh_herbs", 1)
		_add_vitality(2)
		feedback.emit("Harvested fresh herbs.", world_pos)
		stewardship_changed.emit()
		return {"ok": true, "action": "harvest", "item": "fresh_herbs"}
	feedback.emit("This bed is resting. Tend it again after a short while.", world_pos)
	return {"ok": false, "reason": "Plot is resting."}


func forage(spot_id: String, world_pos: Vector3) -> Dictionary:
	if forage_claimed.has(spot_id):
		feedback.emit("This basket is empty until tomorrow's gathering.", world_pos)
		return {"ok": false, "reason": "Already gathered."}
	forage_claimed.append(spot_id)
	if has_node("/root/InventorySystem"):
		InventorySystem.add_item("herb_bundle", 1)
		if forage_claimed.size() % 2 == 0:
			InventorySystem.add_item("lore_fragment", 1)
	if has_node("/root/DiscoverySystem"):
		DiscoverySystem.register_discovery(spot_id, "Foraged " + spot_id.replace("_", " "), "Forage")
	_add_vitality(1)
	feedback.emit("Gathered a herb bundle.", world_pos)
	stewardship_changed.emit()
	return {"ok": true, "item": "herb_bundle"}


func craft(recipe_id: String) -> Dictionary:
	if not has_node("/root/InventorySystem"):
		return {"ok": false, "reason": "Inventory missing."}
	match recipe_id:
		"herb_bundle":
			if InventorySystem.get_item_qty("fresh_herbs") < 2:
				return {"ok": false, "reason": "Need 2 fresh herbs."}
			InventorySystem.remove_item("fresh_herbs", 2)
			InventorySystem.add_item("herb_bundle", 1)
		"timber_peg":
			if not InventorySystem.spend_coins(6):
				return {"ok": false, "reason": "Need 6 CM for timber stock."}
			InventorySystem.add_item("timber_peg", 1)
		"lantern_oil":
			if InventorySystem.get_item_qty("herb_bundle") < 1:
				return {"ok": false, "reason": "Need 1 herb bundle to press oil."}
			InventorySystem.remove_item("herb_bundle", 1)
			InventorySystem.add_item("lantern_oil", 1)
		"brass_fitting":
			if not InventorySystem.spend_coins(8):
				return {"ok": false, "reason": "Need 8 CM for brass scrap."}
			InventorySystem.add_item("brass_fitting", 1)
		_:
			return {"ok": false, "reason": "Unknown recipe."}
	crafted[recipe_id] = int(crafted.get(recipe_id, 0)) + 1
	feedback.emit("Crafted %s." % recipe_id.replace("_", " "), Vector3.ZERO)
	stewardship_changed.emit()
	return {"ok": true, "recipe": recipe_id}


func restore_project(project_id: String) -> Dictionary:
	if restored_projects.has(project_id):
		return {"ok": false, "reason": "Already restored."}
	var spec: Dictionary = {}
	for p in PROJECTS:
		if str(p.get("id", "")) == project_id:
			spec = p
			break
	if spec.is_empty():
		return {"ok": false, "reason": "Unknown project."}
	var need: Dictionary = spec.get("need", {})
	for item_id in need.keys():
		if InventorySystem.get_item_qty(str(item_id)) < int(need[item_id]):
			return {"ok": false, "reason": "Missing materials for %s." % str(spec.get("title", project_id))}
	for item_id in need.keys():
		InventorySystem.remove_item(str(item_id), int(need[item_id]))
	restored_projects.append(project_id)
	_add_vitality(int(spec.get("vitality", 10)))
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Restoration", str(spec.get("title", project_id)) + " — the city looks a little more alive.")
	feedback.emit("Restored: %s" % str(spec.get("title", project_id)), Vector3.ZERO)
	stewardship_changed.emit()
	return {"ok": true, "project_id": project_id, "vitality": vitality}


func is_restored(project_id: String) -> bool:
	return restored_projects.has(project_id)


func get_summary_text() -> String:
	return "City vitality %d · restored %d/%d · foraged %d" % [vitality, restored_projects.size(), PROJECTS.size(), forage_claimed.size()]


func serialize() -> Dictionary:
	return {
		"garden_plots": garden_plots.duplicate(true),
		"forage_claimed": forage_claimed.duplicate(),
		"restored_projects": restored_projects.duplicate(),
		"vitality": vitality,
		"crafted": crafted.duplicate(true),
	}


func deserialize(data: Dictionary) -> void:
	if data.is_empty():
		return
	if typeof(data.get("garden_plots", {})) == TYPE_DICTIONARY:
		garden_plots = data["garden_plots"].duplicate(true)
	forage_claimed.clear()
	for s in data.get("forage_claimed", []):
		forage_claimed.append(str(s))
	restored_projects.clear()
	for s in data.get("restored_projects", []):
		restored_projects.append(str(s))
	vitality = int(data.get("vitality", vitality))
	if typeof(data.get("crafted", {})) == TYPE_DICTIONARY:
		crafted = data["crafted"].duplicate(true)
	stewardship_changed.emit()


func _add_vitality(amount: int) -> void:
	vitality = clampi(vitality + amount, 0, 100)
