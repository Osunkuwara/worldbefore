class_name MarketplacePanel
extends PanelContainer
## Live buy/sell marketplace panel coupled to CivilisationSim dynamic prices,
## regional specialty/demand trade arbitrage tags, and InventorySystem coin/item state.

signal closed()

var active_territory_id: String = ""
var active_category: String = "all"
var _title_label: Label
var _status_label: Label
var _toast_label: Label
var _listings_box: VBoxContainer


func _ready() -> void:
	visible = false
	_build_ui()


func _build_ui() -> void:
	anchor_left = 0.08
	anchor_right = 0.92
	anchor_top = 0.10
	anchor_bottom = 0.90
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.10, 0.11, 0.12, 0.96)
	style.border_color = Color(0.26, 0.62, 0.68, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.set_content_margin_all(14)
	add_theme_stylebox_override("panel", style)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 8)
	add_child(root_v)

	var header := HBoxContainer.new()
	root_v.add_child(header)

	_title_label = Label.new()
	_title_label.text = "Marketplace Exchange"
	_title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title_label.add_theme_font_size_override("font_size", 20)
	header.add_child(_title_label)

	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	_status_label = Label.new()
	_status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_status_label.add_theme_color_override("font_color", Color(0.86, 0.84, 0.74))
	root_v.add_child(_status_label)

	var cat_bar := HBoxContainer.new()
	cat_bar.add_theme_constant_override("separation", 6)
	root_v.add_child(cat_bar)
	for cat in [["all", "All"], ["food", "Food"], ["trade_good", "Trade"], ["craft", "Craft"], ["tool", "Tools"], ["scholarly", "Archive"]]:
		var cid: String = str(cat[0])
		var cb := Button.new()
		cb.text = str(cat[1])
		cb.custom_minimum_size = Vector2(76, 44)
		cb.pressed.connect(func():
			active_category = cid
			refresh_listings()
		)
		cat_bar.add_child(cb)

	_toast_label = Label.new()
	_toast_label.add_theme_color_override("font_color", Color(0.55, 0.90, 0.65))
	root_v.add_child(_toast_label)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(scroll)

	_listings_box = VBoxContainer.new()
	_listings_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_listings_box.add_theme_constant_override("separation", 6)
	scroll.add_child(_listings_box)


func open_market(territory_id: String = "") -> void:
	if territory_id != "":
		active_territory_id = territory_id
	elif has_node("/root/GlobalTravelManager"):
		active_territory_id = GlobalTravelManager.current_territory_id
	else:
		active_territory_id = "terraced_kingdoms"
	_toast_label.text = ""
	refresh_listings()
	visible = true


func close_panel() -> void:
	visible = false
	closed.emit()


func execute_buy(item_id: String, qty: int = 1) -> Dictionary:
	var res: Dictionary = MarketplaceSystem.buy_item(item_id, qty, active_territory_id)
	if bool(res.get("ok", false)):
		_toast_label.text = "Bought %dx %s for %d CM (%s)." % [qty, str(res.get("item_name", item_id)), int(res.get("total_price", 0)), str(res.get("regional_tag", "Standard"))]
		if has_node("/root/AmbientAudioManager"):
			AmbientAudioManager.play_ui_chime(1.06)
	else:
		_toast_label.text = str(res.get("reason", "Purchase failed."))
	refresh_listings()
	return res


func execute_sell(item_id: String, qty: int = 1) -> Dictionary:
	var res: Dictionary = MarketplaceSystem.sell_item(item_id, qty, active_territory_id)
	if bool(res.get("ok", false)):
		_toast_label.text = "Sold %dx %s for %d CM (%s)." % [qty, str(res.get("item_name", item_id)), int(res.get("total_price", 0)), str(res.get("regional_tag", "Standard"))]
		if has_node("/root/AmbientAudioManager"):
			AmbientAudioManager.play_ui_chime(1.18)
	else:
		_toast_label.text = str(res.get("reason", "Sale failed."))
	refresh_listings()
	return res


func refresh_listings() -> void:
	var tid: String = active_territory_id if active_territory_id != "" else "terraced_kingdoms"
	var tinfo: Dictionary = GlobalTravelManager.get_territory(tid) if has_node("/root/GlobalTravelManager") else {}
	_title_label.text = "Marketplace — %s" % str(tinfo.get("primary_hub_name", tid))

	var p_idx: float = CivilisationSim.get_price_index(tid) if has_node("/root/CivilisationSim") else 1.0
	var st: Dictionary = CivilisationSim.get_territory_state(tid) if has_node("/root/CivilisationSim") else {}
	var eco: Dictionary = st.get("economy", {})
	var env: Dictionary = st.get("environment", {})
	var food: float = float(eco.get("food_supply", 70.0))
	var harvest: float = float(env.get("harvest_yield", 70.0))
	var supply_tag: String = "Balanced"
	if food < 45.0:
		supply_tag = "Scarcity (Prices Up)"
	elif food > 78.0:
		supply_tag = "Surplus (Prices Soft)"
	var tstats: Dictionary = MarketplaceSystem.get_trade_stats() if has_node("/root/MarketplaceSystem") else {}
	_status_label.text = "Coins: %d CM · Index: %.2fx · Food: %.0f (%s) · Harvest: %.0f · Trade Vol: %d CM (Arbitrage +%d)" % [
		InventorySystem.coins, p_idx, food, supply_tag, harvest,
		int(tstats.get("total_volume_cm", 0)),
		int(tstats.get("realized_arbitrage_cm", 0)),
	]

	for c in _listings_box.get_children():
		c.queue_free()

	var listings: Array = MarketplaceSystem.get_market_listings(tid, 32)
	for row in listings:
		var cat: String = str(row.get("category", "misc"))
		if active_category != "all" and not cat.to_lower().contains(active_category):
			continue
		var item_id: String = str(row.get("id", ""))
		var owned: int = int(row.get("owned", 0))
		var buy_p: int = int(row.get("buy_price", 0))
		var sell_p: int = int(row.get("sell_price", 0))
		var rtag: String = str(row.get("regional_tag", "Standard"))

		var hbox := HBoxContainer.new()
		hbox.add_theme_constant_override("separation", 8)
		_listings_box.add_child(hbox)

		var lbl := Label.new()
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lbl.text = "%s  [%s | %s] · Owned: %d" % [str(row.get("name", item_id)), cat, rtag, owned]
		if rtag == "Local Surplus":
			lbl.add_theme_color_override("font_color", Color(0.58, 0.90, 0.68))
		elif rtag == "High Demand":
			lbl.add_theme_color_override("font_color", Color(0.95, 0.78, 0.45))
		hbox.add_child(lbl)

		var bbtn := Button.new()
		bbtn.text = "Buy (%d)" % buy_p
		bbtn.custom_minimum_size = Vector2(104, 44)
		bbtn.disabled = InventorySystem.coins < buy_p
		bbtn.pressed.connect(func(): execute_buy(item_id, 1))
		hbox.add_child(bbtn)

		var sbtn := Button.new()
		sbtn.text = "Sell (%d)" % sell_p
		sbtn.custom_minimum_size = Vector2(104, 44)
		sbtn.disabled = owned <= 0
		sbtn.pressed.connect(func(): execute_sell(item_id, 1))
		hbox.add_child(sbtn)

