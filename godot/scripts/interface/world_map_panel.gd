class_name WorldMapPanel
extends PanelContainer
## Interactive 7-territory geographical map & First City 8-district navigator
## with one-tap travel, honest density labels, and interior entry shortcuts.

signal travel_territory_requested(territory_id: String)
signal travel_district_requested(district_id: String, enter_interior: bool)
signal closed()

var _tabs: TabContainer
var _terr_plot: Control
var _terr_list: VBoxContainer
var _dist_plot: Control
var _dist_list: VBoxContainer
var _districts_cache: Array = []


func _ready() -> void:
	visible = false
	_load_districts_cache()
	_build_ui()


func _load_districts_cache() -> void:
	_districts_cache.clear()
	var f: FileAccess = FileAccess.open("res://data/first_city_districts.json", FileAccess.READ)
	if f == null:
		return
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) == TYPE_DICTIONARY:
		_districts_cache = parsed.get("districts", [])


func _build_ui() -> void:
	anchor_left = 0.06
	anchor_right = 0.94
	anchor_top = 0.10
	anchor_bottom = 0.90
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.09, 0.11, 0.10, 0.96)
	style.border_color = Color(0.62, 0.72, 0.44, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.set_content_margin_all(14)
	add_theme_stylebox_override("panel", style)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 8)
	add_child(root_v)

	var header := HBoxContainer.new()
	root_v.add_child(header)
	var title := Label.new()
	title.text = "World Atlas Map & First City Navigator"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	header.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	_tabs = TabContainer.new()
	_tabs.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(_tabs)

	# Tab 0: 7 Territories
	var terr_split := HBoxContainer.new()
	terr_split.name = "7 Territories"
	terr_split.add_theme_constant_override("separation", 12)
	_terr_plot = Control.new()
	_terr_plot.custom_minimum_size = Vector2(360, 320)
	_terr_plot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	terr_split.add_child(_terr_plot)

	var t_scroll := ScrollContainer.new()
	t_scroll.custom_minimum_size = Vector2(380, 0)
	t_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_terr_list = VBoxContainer.new()
	_terr_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_terr_list.add_theme_constant_override("separation", 6)
	t_scroll.add_child(_terr_list)
	terr_split.add_child(t_scroll)
	_tabs.add_child(terr_split)

	# Tab 1: First City 8 Districts
	var dist_split := HBoxContainer.new()
	dist_split.name = "First City (8 Districts)"
	dist_split.add_theme_constant_override("separation", 12)
	_dist_plot = Control.new()
	_dist_plot.custom_minimum_size = Vector2(360, 320)
	_dist_plot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dist_split.add_child(_dist_plot)

	var d_scroll := ScrollContainer.new()
	d_scroll.custom_minimum_size = Vector2(380, 0)
	d_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_dist_list = VBoxContainer.new()
	_dist_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_dist_list.add_theme_constant_override("separation", 6)
	d_scroll.add_child(_dist_list)
	dist_split.add_child(d_scroll)
	_tabs.add_child(dist_split)


func open_map(tab_index: int = 0) -> void:
	refresh_all()
	if _tabs != null:
		_tabs.current_tab = clampi(tab_index, 0, _tabs.get_tab_count() - 1)
	visible = true


func close_panel() -> void:
	visible = false
	closed.emit()


func refresh_all() -> void:
	# Build 7-territory plot nodes and list
	for ch in _terr_plot.get_children():
		ch.queue_free()
	for ch in _terr_list.get_children():
		ch.queue_free()

	var bg_t := ColorRect.new()
	bg_t.color = Color(0.14, 0.17, 0.16, 1.0)
	bg_t.set_anchors_preset(Control.PRESET_FULL_RECT)
	_terr_plot.add_child(bg_t)

	var terrs: Array = GlobalTravelManager.get_all_territories() if has_node("/root/GlobalTravelManager") else []
	for t in terrs:
		var tid: String = str(t.get("id", ""))
		var hp: Dictionary = t.get("hub_position", {})
		var nx: float = clampf((float(hp.get("x", 0.0)) + 280.0) / 560.0, 0.08, 0.88)
		var ny: float = clampf((float(hp.get("z", 0.0)) + 300.0) / 520.0, 0.08, 0.88)
		var pin := Button.new()
		var is_cur: bool = (GlobalTravelManager.current_territory_id == tid)
		pin.text = ("★ " if is_cur else "") + str(t.get("primary_hub_name", tid)).split(" ")[0]
		pin.anchor_left = nx
		pin.anchor_right = nx
		pin.anchor_top = ny
		pin.anchor_bottom = ny
		pin.offset_left = -50
		pin.offset_right = 50
		pin.offset_top = -22
		pin.offset_bottom = 22
		pin.pressed.connect(func():
			close_panel()
			travel_territory_requested.emit(tid)
		)
		_terr_plot.add_child(pin)

		var status_tag: String = str(t.get("density_status", "settlement_m3"))
		var spec: Dictionary = t.get("settlement_spec", {})
		var extra_info: String = ""
		if not spec.is_empty():
			extra_info = " · %d buildings · Landmark: %s" % [int(spec.get("building_count", 6)), str(spec.get("interior_name", ""))]
		var row_lbl := Label.new()
		row_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		row_lbl.text = "%s — %s [%s]%s\n%s" % [
			str(t.get("name", tid)),
			str(t.get("primary_hub_name", tid)),
			status_tag,
			extra_info,
			str(t.get("density_label", "")),
		]
		_terr_list.add_child(row_lbl)

		var th := HBoxContainer.new()
		th.add_theme_constant_override("separation", 6)
		_terr_list.add_child(th)

		var tbtn := Button.new()
		tbtn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tbtn.text = ("Currently Here: " if is_cur else "Travel → ") + str(t.get("primary_hub_name", tid))
		tbtn.custom_minimum_size = Vector2(0, 44)
		tbtn.pressed.connect(func():
			close_panel()
			travel_territory_requested.emit(tid)
		)
		th.add_child(tbtn)

		if tid != "terraced_kingdoms":
			var o_int_id: String = str(spec.get("interior_id", "int_outer_" + tid))
			var o_vis: bool = has_node("/root/GlobalTravelManager") and GlobalTravelManager.unlocked_outer_interiors.has(o_int_id)
			var ibtn := Button.new()
			ibtn.text = "Interior ✓" if o_vis else "Enter"
			ibtn.custom_minimum_size = Vector2(96, 44)
			ibtn.pressed.connect(func():
				close_panel()
				travel_district_requested.emit("outer_" + tid, true)
			)
			th.add_child(ibtn)

	# Build First City 8-district plot nodes and list
	for ch in _dist_plot.get_children():
		ch.queue_free()
	for ch in _dist_list.get_children():
		ch.queue_free()

	var bg_d := ColorRect.new()
	bg_d.color = Color(0.18, 0.16, 0.13, 1.0)
	bg_d.set_anchors_preset(Control.PRESET_FULL_RECT)
	_dist_plot.add_child(bg_d)

	for d in _districts_cache:
		var did: String = str(d.get("id", ""))
		var dname: String = str(d.get("name", did))
		var landmark: String = str(d.get("landmark_name", ""))
		var c: Dictionary = d.get("center", {})
		var dx: float = clampf((float(c.get("x", 0.0)) + 105.0) / 210.0, 0.08, 0.88)
		var dy: float = clampf((float(c.get("z", 0.0)) + 105.0) / 200.0, 0.08, 0.88)
		var dpin := Button.new()
		dpin.text = dname.split(" ")[0]
		dpin.anchor_left = dx
		dpin.anchor_right = dx
		dpin.anchor_top = dy
		dpin.anchor_bottom = dy
		dpin.offset_left = -48
		dpin.offset_right = 48
		dpin.offset_top = -22
		dpin.offset_bottom = 22
		dpin.pressed.connect(func():
			close_panel()
			travel_district_requested.emit(did, false)
		)
		_dist_plot.add_child(dpin)

		var int_info: Dictionary = d.get("interior", {})
		var int_id: String = str(int_info.get("id", ""))
		var visited: bool = has_node("/root/LifeActivitiesSystem") and LifeActivitiesSystem.unlocked_interiors.has(int_id)
		var dh := HBoxContainer.new()
		dh.add_theme_constant_override("separation", 6)
		_dist_list.add_child(dh)

		var d_go := Button.new()
		d_go.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		d_go.text = "%s (%s)" % [dname, landmark]
		d_go.custom_minimum_size = Vector2(0, 44)
		d_go.pressed.connect(func():
			close_panel()
			travel_district_requested.emit(did, false)
		)
		dh.add_child(d_go)

		var d_int := Button.new()
		d_int.text = "Interior ✓" if visited else "Enter"
		d_int.custom_minimum_size = Vector2(96, 44)
		d_int.pressed.connect(func():
			close_panel()
			travel_district_requested.emit(did, true)
		)
		dh.add_child(d_int)
