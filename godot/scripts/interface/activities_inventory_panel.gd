class_name ActivitiesInventoryPanel
extends PanelContainer
## Tabbed panel combining Inventory, Non-Combat Life Activities & Professions,
## and Mobile Settings / Graphics Scalability / Repositionable Touch HUD controls.

signal save_requested()
signal load_requested()
signal save_slot_requested(slot_index: int)
signal load_slot_requested(slot_index: int)
signal rename_slot_requested(slot_index: int, new_label: String)
signal delete_slot_requested(slot_index: int)
signal trigger_event_requested(event_id: String)
signal background_change_requested(bg_id: String)
signal closed()

var _tabs: TabContainer
var _inv_view: RichTextLabel
var _bg_box: HBoxContainer
var _skills_view: RichTextLabel
var _activities_box: VBoxContainer
var _settings_info: RichTextLabel
var _settings_box: VBoxContainer
var _pending_delete_slot: int = -1


func _ready() -> void:
	visible = false
	_build_ui()


func _build_ui() -> void:
	anchor_left = 0.08
	anchor_right = 0.92
	anchor_top = 0.10
	anchor_bottom = 0.90
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.11, 0.11, 0.10, 0.96)
	style.border_color = Color(0.74, 0.54, 0.34, 0.95)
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
	title.text = "Inventory, Life Activities & Settings"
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

	# Tab 0: Inventory
	var inv_tab := VBoxContainer.new()
	inv_tab.name = "Inventory"
	inv_tab.add_theme_constant_override("separation", 8)
	var inv_scroll := ScrollContainer.new()
	inv_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_inv_view = RichTextLabel.new()
	_inv_view.fit_content = true
	_inv_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inv_view.bbcode_enabled = false
	inv_scroll.add_child(_inv_view)
	inv_tab.add_child(inv_scroll)
	_bg_box = HBoxContainer.new()
	_bg_box.add_theme_constant_override("separation", 6)
	inv_tab.add_child(_bg_box)
	_tabs.add_child(inv_tab)

	# Tab 1: Practical Life Activities & Professions (Non-Combat)
	var act_scroll := ScrollContainer.new()
	act_scroll.name = "Activities & Skills"
	var act_v := VBoxContainer.new()
	act_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	act_v.add_theme_constant_override("separation", 8)
	_skills_view = RichTextLabel.new()
	_skills_view.fit_content = true
	_skills_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_skills_view.bbcode_enabled = false
	act_v.add_child(_skills_view)
	_activities_box = VBoxContainer.new()
	_activities_box.add_theme_constant_override("separation", 6)
	act_v.add_child(_activities_box)
	act_scroll.add_child(act_v)
	_tabs.add_child(act_scroll)

	# Tab 2: Settings & Graphics Scalability
	var set_scroll := ScrollContainer.new()
	set_scroll.name = "Settings"
	var set_v := VBoxContainer.new()
	set_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	set_v.add_theme_constant_override("separation", 8)
	_settings_info = RichTextLabel.new()
	_settings_info.fit_content = true
	_settings_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_settings_info.bbcode_enabled = false
	set_v.add_child(_settings_info)
	_settings_box = VBoxContainer.new()
	_settings_box.add_theme_constant_override("separation", 6)
	set_v.add_child(_settings_box)
	set_scroll.add_child(set_v)
	_tabs.add_child(set_scroll)


func open_tab(tab_index: int = 0) -> void:
	refresh_all()
	if _tabs != null:
		_tabs.current_tab = clampi(tab_index, 0, _tabs.get_tab_count() - 1)
	visible = true


func close_panel() -> void:
	visible = false
	closed.emit()


func refresh_all() -> void:
	_refresh_inventory()
	_refresh_activities()
	_refresh_settings()


func _refresh_inventory() -> void:
	var txt: String = "Convergence Marks: %d CM\nCarry Weight: %.1f kg\nBackground Kit: %s\nKnowledge Tags: %s\n\nItems Carried:\n" % [
		InventorySystem.coins,
		InventorySystem.get_total_weight(),
		InventorySystem.active_background_id.capitalize(),
		", ".join(InventorySystem.knowledge_tags),
	]
	if InventorySystem.items.is_empty():
		txt += "  (No items carried)\n"
	else:
		for iid in InventorySystem.items.keys():
			var info: Dictionary = InventorySystem.get_item_info(str(iid))
			txt += "• %s ×%d [%s]\n" % [str(info.get("name", iid)), int(InventorySystem.items[iid]), str(info.get("category", "misc"))]
	_inv_view.text = txt

	for ch in _bg_box.get_children():
		ch.queue_free()
	for bg in [["traveller", "Traveller Kit"], ["scholar", "Scholar Kit"], ["merchant", "Merchant Kit"], ["artisan", "Artisan Kit"]]:
		var bg_id: String = str(bg[0])
		var b := Button.new()
		b.text = str(bg[1])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.custom_minimum_size = Vector2(0, 44)
		b.pressed.connect(func():
			background_change_requested.emit(bg_id)
			refresh_all()
		)
		_bg_box.add_child(b)


func _refresh_activities() -> void:
	if not has_node("/root/LifeActivitiesSystem"):
		_skills_view.text = "LifeActivitiesSystem unavailable."
		return
	var stxt: String = "Non-Combat Progression ONLY (Knowledge, Skills, Relationships, Discovery)\n%s\n\nProfession Skills:\n" % LifeActivitiesSystem.get_progress_summary()
	for p in LifeActivitiesSystem.professions:
		var pid: String = str(p.get("id", ""))
		var lvl: int = LifeActivitiesSystem.get_skill_level(pid)
		var xp: int = LifeActivitiesSystem.get_skill_xp(pid)
		stxt += "• %s: Level %d (%d XP)\n" % [str(p.get("name", pid)), lvl, xp]
	if not LifeActivitiesSystem.district_reputation.is_empty():
		stxt += "\nDistrict Reputation:\n"
		for did in LifeActivitiesSystem.district_reputation.keys():
			stxt += "• %s: %d\n" % [str(did).replace("_", " ").capitalize(), int(LifeActivitiesSystem.district_reputation[did])]
	_skills_view.text = stxt

	for ch in _activities_box.get_children():
		ch.queue_free()
	for act in LifeActivitiesSystem.get_all_activities():
		var aid: String = str(act.get("id", ""))
		var status: String = LifeActivitiesSystem.get_status(aid)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		_activities_box.add_child(row)

		var lbl := Label.new()
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		lbl.text = "%s [%s · %s] — +%d CM, +%d XP" % [
			str(act.get("title", aid)),
			str(act.get("profession", "")).capitalize(),
			status.capitalize(),
			int(act.get("coin_reward", 0)),
			int(act.get("skill_xp", 0)),
		]
		row.add_child(lbl)

		var btn := Button.new()
		btn.custom_minimum_size = Vector2(112, 44)
		if status == "available":
			btn.text = "Accept"
			btn.pressed.connect(func():
				LifeActivitiesSystem.accept_activity(aid)
				refresh_all()
			)
		elif status == "active":
			btn.text = "Complete"
			btn.pressed.connect(func():
				LifeActivitiesSystem.complete_activity(aid)
				refresh_all()
			)
		else:
			btn.text = "Done ✓"
			btn.disabled = true
		row.add_child(btn)


func _refresh_settings() -> void:
	var s: Dictionary = SaveManager.settings
	var info: String = "THE WORLD BEFORE — Offline Only (Schema v%d)\nGraphics Preset: %s (LOD & Shadows) · Resolution Scale: %.0f%%\nDefault Camera: %s · Audio Muted: %s\nVolume — Master: %.0f%% · Ambient: %.0f%% · SFX: %.0f%%\nHUD Offset L:(%.0f, %.0f) R:(%.0f, %.0f)\nActive Sim: %s" % [
		SaveManager.CURRENT_SCHEMA_VERSION,
		str(s.get("graphics_preset", "medium")).to_upper(),
		float(s.get("resolution_scale", 1.0)) * 100.0,
		str(s.get("default_camera_mode", "third_person")).replace("_", " ").capitalize(),
		str(s.get("muted", false)),
		float(s.get("master_volume", 0.75)) * 100.0,
		float(s.get("ambient_volume", 0.65)) * 100.0,
		float(s.get("sfx_volume", 0.75)) * 100.0,
		float(s.get("left_hud_offset_x", 0.0)),
		float(s.get("left_hud_offset_y", 0.0)),
		float(s.get("right_hud_offset_x", 0.0)),
		float(s.get("right_hud_offset_y", 0.0)),
		CivilisationSim.get_summary_text(),
	]
	_settings_info.text = info

	for ch in _settings_box.get_children():
		ch.queue_free()

	_add_save_slot_controls()

	var entries: Array = [
		{"label": "Save Active Slot Offline (v%d)" % SaveManager.CURRENT_SCHEMA_VERSION, "cb": func(): save_requested.emit(); refresh_all()},
		{"label": "Load Active Slot Offline", "cb": func(): load_requested.emit(); refresh_all()},
		{"label": "Graphics: Low (Battery Saver)", "cb": func(): SaveManager.apply_setting("graphics_preset", "low"); refresh_all()},
		{"label": "Graphics: Medium (Balanced)", "cb": func(): SaveManager.apply_setting("graphics_preset", "medium"); refresh_all()},
		{"label": "Graphics: High (Detail)", "cb": func(): SaveManager.apply_setting("graphics_preset", "high"); refresh_all()},
		{"label": "Resolution Scale: 75%", "cb": func(): SaveManager.apply_setting("resolution_scale", 0.75); refresh_all()},
		{"label": "Resolution Scale: 85%", "cb": func(): SaveManager.apply_setting("resolution_scale", 0.85); refresh_all()},
		{"label": "Resolution Scale: 100%", "cb": func(): SaveManager.apply_setting("resolution_scale", 1.0); refresh_all()},
		{"label": "Default Camera: Third Person", "cb": func(): SaveManager.apply_setting("default_camera_mode", "third_person"); refresh_all()},
		{"label": "Default Camera: First Person", "cb": func(): SaveManager.apply_setting("default_camera_mode", "first_person"); refresh_all()},
		{"label": "Toggle Mute Audio", "cb": func(): SaveManager.apply_setting("muted", not bool(SaveManager.settings.get("muted", false))); refresh_all()},
		{"label": "Ambient Volume: Low (35%)", "cb": func(): SaveManager.apply_setting("ambient_volume", 0.35); refresh_all()},
		{"label": "Ambient Volume: Medium (65%)", "cb": func(): SaveManager.apply_setting("ambient_volume", 0.65); refresh_all()},
		{"label": "Ambient Volume: Full (95%)", "cb": func(): SaveManager.apply_setting("ambient_volume", 0.95); refresh_all()},
		{"label": "SFX Volume: Soft (40%)", "cb": func(): SaveManager.apply_setting("sfx_volume", 0.40); refresh_all()},
		{"label": "SFX Volume: Clear (80%)", "cb": func(): SaveManager.apply_setting("sfx_volume", 0.80); refresh_all()},
		{"label": "Shift Touch Controls Inward (+24px)", "cb": _shift_controls_inward},
		{"label": "Reset Touch Controls Layout", "cb": _reset_controls_layout},
		{"label": "Simulate Event: Poor Harvest", "cb": func(): trigger_event_requested.emit("poor_harvest"); refresh_all()},
		{"label": "Simulate Event: Bumper Caravan", "cb": func(): trigger_event_requested.emit("bumper_caravan"); refresh_all()},
		{"label": "Simulate Event: Conduit Repair", "cb": func(): trigger_event_requested.emit("conduit_repair"); refresh_all()},
	]
	for item in entries:
		var b := Button.new()
		b.text = str(item["label"])
		b.custom_minimum_size = Vector2(0, 44)
		var cb: Callable = item["cb"]
		b.pressed.connect(cb)
		_settings_box.add_child(b)


func _slot_summary(peek: Dictionary) -> String:
	var slot_n: int = int(peek.get("slot", 0)) + 1
	if not bool(peek.get("exists", false)):
		return "Slot %d — Empty" % slot_n
	if bool(peek.get("corrupt", false)):
		return "Slot %d — Unreadable file" % slot_n
	var terr: String = str(peek.get("territory_id", "")).replace("_", " ")
	if terr == "":
		terr = "Unknown place"
	var day_n: int = int(peek.get("day_count", 0))
	var coins: int = int(peek.get("coins", 0))
	var schema_v: int = int(peek.get("schema_version", 0))
	var mig: String = " · needs migration" if bool(peek.get("needs_migration", false)) else ""
	var active: String = " · Active" if bool(peek.get("active", false)) else ""
	var custom: String = str(peek.get("slot_label", "")).strip_edges()
	var prefix: String = custom if custom != "" else ("Slot %d" % slot_n)
	return "%s — Day %d · %s · %d CM · v%d%s%s" % [prefix, day_n, terr.capitalize(), coins, schema_v, mig, active]


func _add_save_slot_controls() -> void:
	var header := Label.new()
	header.text = "Offline Save Slots (local files only)"
	header.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_settings_box.add_child(header)
	if not has_node("/root/SaveManager"):
		return
	for peek in SaveManager.list_save_slots():
		var slot_index: int = int(peek.get("slot", 0))
		var summary := Label.new()
		summary.text = _slot_summary(peek)
		summary.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_settings_box.add_child(summary)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		_settings_box.add_child(row)
		var save_btn := Button.new()
		save_btn.text = "Save Slot %d" % (slot_index + 1)
		save_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		save_btn.custom_minimum_size = Vector2(0, 44)
		save_btn.pressed.connect(func():
			save_slot_requested.emit(slot_index)
			refresh_all()
		)
		row.add_child(save_btn)
		var load_btn := Button.new()
		load_btn.text = "Load Slot %d" % (slot_index + 1)
		load_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		load_btn.custom_minimum_size = Vector2(0, 44)
		load_btn.disabled = not bool(peek.get("exists", false)) or bool(peek.get("corrupt", false))
		load_btn.pressed.connect(func():
			load_slot_requested.emit(slot_index)
			refresh_all()
		)
		row.add_child(load_btn)

		var occupied: bool = bool(peek.get("exists", false)) and not bool(peek.get("corrupt", false))
		var rename_row := HBoxContainer.new()
		rename_row.add_theme_constant_override("separation", 8)
		_settings_box.add_child(rename_row)
		var name_edit := LineEdit.new()
		name_edit.placeholder_text = "Rename Slot %d" % (slot_index + 1)
		name_edit.text = str(peek.get("slot_label", ""))
		name_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		name_edit.custom_minimum_size = Vector2(0, 44)
		name_edit.editable = occupied
		rename_row.add_child(name_edit)
		var rename_btn := Button.new()
		rename_btn.text = "Rename"
		rename_btn.custom_minimum_size = Vector2(96, 44)
		rename_btn.disabled = not occupied
		rename_btn.pressed.connect(func():
			rename_slot_requested.emit(slot_index, name_edit.text)
			refresh_all()
		)
		rename_row.add_child(rename_btn)

		var delete_btn := Button.new()
		delete_btn.custom_minimum_size = Vector2(0, 44)
		delete_btn.disabled = not bool(peek.get("exists", false))
		if _pending_delete_slot == slot_index:
			delete_btn.text = "Confirm delete Slot %d" % (slot_index + 1)
			delete_btn.pressed.connect(func():
				delete_slot_requested.emit(slot_index)
				_pending_delete_slot = -1
				refresh_all()
			)
		else:
			delete_btn.text = "Delete Slot %d" % (slot_index + 1)
			delete_btn.pressed.connect(func():
				_pending_delete_slot = slot_index
				refresh_all()
			)
		_settings_box.add_child(delete_btn)


func _shift_controls_inward() -> void:
	SaveManager.apply_setting("left_hud_offset_x", clampf(float(SaveManager.settings.get("left_hud_offset_x", 0.0)) + 24.0, 0.0, 96.0))
	SaveManager.apply_setting("right_hud_offset_x", clampf(float(SaveManager.settings.get("right_hud_offset_x", 0.0)) + 24.0, 0.0, 96.0))
	refresh_all()


func _reset_controls_layout() -> void:
	SaveManager.apply_setting("left_hud_offset_x", 0.0)
	SaveManager.apply_setting("right_hud_offset_x", 0.0)
	refresh_all()
