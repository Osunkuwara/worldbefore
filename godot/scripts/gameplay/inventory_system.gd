extends Node
## Offline player inventory, coins, knowledge tags, and non-restrictive background kits.

signal inventory_changed()
signal coins_changed(new_amount: int)

const ECONOMY_PATH: String = "res://data/items_and_economy.json"

var item_catalog: Dictionary = {}
var backgrounds: Array = []
var active_background_id: String = "traveller"
var coins: int = 65
var items: Dictionary = {} # item_id -> qty
var knowledge_tags: Array[String] = []


func _ready() -> void:
	load_catalog()
	apply_background("traveller")


func load_catalog() -> void:
	item_catalog.clear()
	backgrounds.clear()
	var file: FileAccess = FileAccess.open(ECONOMY_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for it in parsed.get("items", []):
		item_catalog[str(it["id"])] = it
	backgrounds = parsed.get("backgrounds", [])


func apply_background(bg_id: String) -> bool:
	for bg in backgrounds:
		if str(bg.get("id", "")) == bg_id:
			active_background_id = bg_id
			coins = int(bg.get("starting_coins", 65))
			items.clear()
			knowledge_tags.clear()
			for entry in bg.get("starting_items", []):
				add_item(str(entry["id"]), int(entry["qty"]))
			for k in bg.get("starting_knowledge", []):
				if not knowledge_tags.has(str(k)):
					knowledge_tags.append(str(k))
			coins_changed.emit(coins)
			inventory_changed.emit()
			return true
	return false


func add_item(item_id: String, qty: int = 1) -> void:
	if qty <= 0:
		return
	items[item_id] = int(items.get(item_id, 0)) + qty
	inventory_changed.emit()


func remove_item(item_id: String, qty: int = 1) -> bool:
	var cur: int = int(items.get(item_id, 0))
	if qty <= 0 or cur < qty:
		return false
	if cur == qty:
		items.erase(item_id)
	else:
		items[item_id] = cur - qty
	inventory_changed.emit()
	return true


func get_item_qty(item_id: String) -> int:
	return int(items.get(item_id, 0))


func get_item_info(item_id: String) -> Dictionary:
	return item_catalog.get(item_id, {})


func add_coins(amount: int) -> void:
	coins = max(0, coins + amount)
	coins_changed.emit(coins)


func spend_coins(amount: int) -> bool:
	if amount < 0 or coins < amount:
		return false
	coins -= amount
	coins_changed.emit(coins)
	return true


func get_total_weight() -> float:
	var total: float = 0.0
	for item_id in items.keys():
		var info: Dictionary = get_item_info(str(item_id))
		total += float(info.get("weight", 0.5)) * float(items[item_id])
	return snapped(total, 0.1)


func serialize() -> Dictionary:
	return {
		"active_background_id": active_background_id,
		"coins": coins,
		"items": items.duplicate(true),
		"knowledge_tags": knowledge_tags.duplicate(),
	}


func deserialize(data: Dictionary) -> void:
	active_background_id = str(data.get("active_background_id", "traveller"))
	coins = int(data.get("coins", 65))
	items = data.get("items", {}).duplicate(true)
	knowledge_tags.clear()
	for k in data.get("knowledge_tags", []):
		knowledge_tags.append(str(k))
	coins_changed.emit(coins)
	inventory_changed.emit()
