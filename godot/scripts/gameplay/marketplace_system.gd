extends Node
## Marketplace trade logic coupled to CivilisationSim dynamic price indices
## and cross-territory specialty/demand arbitrage (100% non-combat economy).

signal transaction_completed(action: String, item_id: String, qty: int, total_price: int)

const SELL_RATIO: float = 0.84

var trade_stats: Dictionary = {
	"total_buys": 0,
	"total_sells": 0,
	"total_volume_cm": 0,
	"territories_traded": [],
	"last_purchase_prices": {}, # item_id -> unit_price
	"realized_arbitrage_cm": 0,
}


func _get_effective_tid(territory_id: String) -> String:
	if territory_id != "":
		return territory_id
	if has_node("/root/GlobalTravelManager"):
		return GlobalTravelManager.current_territory_id
	return "terraced_kingdoms"


func get_price_details(item_id: String, territory_id: String = "") -> Dictionary:
	var info: Dictionary = InventorySystem.get_item_info(item_id)
	if info.is_empty():
		return {"buy_price": -1, "sell_price": -1, "regional_tag": "Unknown", "multiplier": 1.0}
	var tid: String = _get_effective_tid(territory_id)
	var base: float = float(info.get("base_price", 10))
	var sim_mult: float = CivilisationSim.get_price_index(tid)
	var reg: Dictionary = CivilisationSim.get_item_regional_factor(info, tid)
	var reg_mult: float = float(reg.get("multiplier", 1.0))
	var buy: int = max(1, int(round(base * sim_mult * reg_mult)))
	var sell: int = max(1, int(round(float(buy) * SELL_RATIO)))
	return {
		"buy_price": buy,
		"sell_price": sell,
		"regional_tag": str(reg.get("tag", "Standard")),
		"multiplier": sim_mult * reg_mult,
		"origin_territory": str(info.get("origin_territory", "")),
	}


func get_buy_price(item_id: String, territory_id: String = "") -> int:
	return int(get_price_details(item_id, territory_id)["buy_price"])


func get_sell_price(item_id: String, territory_id: String = "") -> int:
	return int(get_price_details(item_id, territory_id)["sell_price"])


func _record_territory_traded(tid: String) -> void:
	var list: Array = trade_stats.get("territories_traded", [])
	if not list.has(tid):
		list.append(tid)
		trade_stats["territories_traded"] = list


func buy_item(item_id: String, qty: int = 1, territory_id: String = "") -> Dictionary:
	if qty <= 0:
		return {"ok": false, "reason": "Quantity must be positive."}
	var tid: String = _get_effective_tid(territory_id)
	var details: Dictionary = get_price_details(item_id, tid)
	var unit: int = int(details["buy_price"])
	if unit <= 0:
		return {"ok": false, "reason": "Item not found in market."}
	var total: int = unit * qty
	if not InventorySystem.spend_coins(total):
		return {"ok": false, "reason": "Not enough Convergence Marks."}
	InventorySystem.add_item(item_id, qty)
	trade_stats["total_buys"] = int(trade_stats.get("total_buys", 0)) + qty
	trade_stats["total_volume_cm"] = int(trade_stats.get("total_volume_cm", 0)) + total
	trade_stats["last_purchase_prices"][item_id] = unit
	_record_territory_traded(tid)
	var name: String = str(InventorySystem.get_item_info(item_id).get("name", item_id))
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Market Trade", "Bought %dx %s in %s for %d CM (%s)." % [qty, name, tid, total, str(details["regional_tag"])])
	transaction_completed.emit("buy", item_id, qty, total)
	return {"ok": true, "unit_price": unit, "total_price": total, "item_name": name, "regional_tag": details["regional_tag"]}


func sell_item(item_id: String, qty: int = 1, territory_id: String = "") -> Dictionary:
	if qty <= 0:
		return {"ok": false, "reason": "Quantity must be positive."}
	var tid: String = _get_effective_tid(territory_id)
	var details: Dictionary = get_price_details(item_id, tid)
	var unit: int = int(details["sell_price"])
	if unit <= 0:
		return {"ok": false, "reason": "Item cannot be sold."}
	if not InventorySystem.remove_item(item_id, qty):
		return {"ok": false, "reason": "You do not carry enough of this item."}
	var total: int = unit * qty
	InventorySystem.add_coins(total)
	trade_stats["total_sells"] = int(trade_stats.get("total_sells", 0)) + qty
	trade_stats["total_volume_cm"] = int(trade_stats.get("total_volume_cm", 0)) + total
	if trade_stats["last_purchase_prices"].has(item_id):
		var bought_unit: int = int(trade_stats["last_purchase_prices"][item_id])
		var profit: int = (unit - bought_unit) * qty
		if profit > 0:
			trade_stats["realized_arbitrage_cm"] = int(trade_stats.get("realized_arbitrage_cm", 0)) + profit
	_record_territory_traded(tid)
	var name: String = str(InventorySystem.get_item_info(item_id).get("name", item_id))
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Market Trade", "Sold %dx %s in %s for %d CM (%s)." % [qty, name, tid, total, str(details["regional_tag"])])
	transaction_completed.emit("sell", item_id, qty, total)
	return {"ok": true, "unit_price": unit, "total_price": total, "item_name": name, "regional_tag": details["regional_tag"]}


func get_market_listings(territory_id: String = "", limit: int = 28) -> Array:
	var tid: String = _get_effective_tid(territory_id)
	var out: Array = []
	var count: int = 0
	for item_id in InventorySystem.item_catalog.keys():
		var info: Dictionary = InventorySystem.item_catalog[item_id]
		var details: Dictionary = get_price_details(str(item_id), tid)
		out.append({
			"id": item_id,
			"name": info.get("name", item_id),
			"category": info.get("category", "misc"),
			"buy_price": int(details["buy_price"]),
			"sell_price": int(details["sell_price"]),
			"regional_tag": str(details["regional_tag"]),
			"origin_territory": str(details["origin_territory"]),
			"owned": InventorySystem.get_item_qty(str(item_id)),
		})
		count += 1
		if count >= limit:
			break
	return out


func get_trade_stats() -> Dictionary:
	return trade_stats.duplicate(true)


func serialize() -> Dictionary:
	return trade_stats.duplicate(true)


func deserialize(data: Dictionary) -> void:
	if data.is_empty():
		return
	trade_stats["total_buys"] = int(data.get("total_buys", 0))
	trade_stats["total_sells"] = int(data.get("total_sells", 0))
	trade_stats["total_volume_cm"] = int(data.get("total_volume_cm", 0))
	trade_stats["realized_arbitrage_cm"] = int(data.get("realized_arbitrage_cm", 0))
	var tt: Array = []
	for tid in data.get("territories_traded", []):
		tt.append(str(tid))
	trade_stats["territories_traded"] = tt
	if data.has("last_purchase_prices") and typeof(data["last_purchase_prices"]) == TYPE_DICTIONARY:
		trade_stats["last_purchase_prices"] = data["last_purchase_prices"].duplicate(true)

