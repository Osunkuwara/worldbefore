class_name MobileTouchHUD
extends CanvasLayer
## Android-first mobile touch HUD with repositionable controls, compact utility bar,
## contextual interaction prompt, and all 5 dedicated Milestone 2 interactive UI panels.

signal request_interact()
signal request_travel(territory_id: String)
signal request_district_travel(district_id: String, enter_interior: bool)
signal request_save()
signal request_load()
signal request_save_slot(slot_index: int)
signal request_load_slot(slot_index: int)
signal request_rename_slot(slot_index: int, new_label: String)
signal request_delete_slot(slot_index: int)
signal request_trigger_event(event_id: String)
signal request_background_change(bg_id: String)

var player: PlayerController = null
var dialogue_panel: DialoguePanel
var marketplace_panel: MarketplacePanel
var atlas_journal_panel: AtlasJournalPanel
var world_map_panel: WorldMapPanel
var activities_inventory_panel: ActivitiesInventoryPanel

var _status_label: Label
var _context_label: Label
var _interact_btn: Button
var _modal_panel: PanelContainer
var _modal_title: Label
var _modal_body: RichTextLabel
var _modal_actions: VBoxContainer
var _left_cluster: Control
var _right_cluster: Control
var _joystick_pad: Panel
var _joystick_knob: ColorRect
var _joy_touch_id: int = -1
var _look_touch_id: int = -1
var _joy_origin: Vector2 = Vector2.ZERO
var _last_look_pos: Vector2 = Vector2.ZERO


func _ready() -> void:
	_build_hud()
	_build_panels()
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_apply_hud_offsets)
		_apply_hud_offsets(SaveManager.settings)


func bind_player(p: PlayerController) -> void:
	player = p


func update_status(text: String) -> void:
	if _status_label != null:
		_status_label.text = text


func set_context_prompt(prompt: String) -> void:
	if _context_label != null:
		_context_label.text = prompt
	if _interact_btn != null:
		_interact_btn.visible = (prompt != "")


func close_all_panels() -> void:
	hide_modal()
	if dialogue_panel != null:
		dialogue_panel.visible = false
	if marketplace_panel != null:
		marketplace_panel.visible = false
	if atlas_journal_panel != null:
		atlas_journal_panel.visible = false
	if world_map_panel != null:
		world_map_panel.visible = false
	if activities_inventory_panel != null:
		activities_inventory_panel.visible = false


func is_any_panel_open() -> bool:
	if _modal_panel != null and _modal_panel.visible:
		return true
	if dialogue_panel != null and dialogue_panel.visible:
		return true
	if marketplace_panel != null and marketplace_panel.visible:
		return true
	if atlas_journal_panel != null and atlas_journal_panel.visible:
		return true
	if world_map_panel != null and world_map_panel.visible:
		return true
	if activities_inventory_panel != null and activities_inventory_panel.visible:
		return true
	return false


func open_dialogue(agent: NPCAgent) -> void:
	close_all_panels()
	if dialogue_panel != null:
		dialogue_panel.open_for_npc(agent)


func open_market(territory_id: String = "") -> void:
	close_all_panels()
	if marketplace_panel != null:
		marketplace_panel.open_market(territory_id)


func open_atlas_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if atlas_journal_panel != null:
		atlas_journal_panel.open_tab(tab_index)


func open_map_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if world_map_panel != null:
		world_map_panel.open_map(tab_index)


func open_activities_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if activities_inventory_panel != null:
		activities_inventory_panel.open_tab(tab_index)


func show_modal(title: String, body_text: String, buttons: Array = []) -> void:
	close_all_panels()
	if _modal_panel == null:
		return
	_modal_title.text = title
	_modal_body.text = body_text
	for child in _modal_actions.get_children():
		child.queue_free()
	for b in buttons:
		var btn := Button.new()
		btn.text = str(b.get("label", "Action"))
		btn.custom_minimum_size = Vector2(0, 40)
		var cb: Callable = b.get("callback", Callable())
		if cb.is_valid():
			btn.pressed.connect(cb)
		_modal_actions.add_child(btn)
	_modal_panel.visible = true


func hide_modal() -> void:
	if _modal_panel != null:
		_modal_panel.visible = false


func _build_hud() -> void:
	var top_bar := PanelContainer.new()
	top_bar.anchor_right = 1.0
	top_bar.offset_left = 10
	top_bar.offset_right = -10
	top_bar.offset_top = 8
	top_bar.offset_bottom = 48
	add_child(top_bar)

	var top_hbox := HBoxContainer.new()
	top_hbox.add_theme_constant_override("separation", 4)
	top_bar.add_child(top_hbox)

	_status_label = Label.new()
	_status_label.text = "THE WORLD BEFORE · First City · Day 1"
	_status_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_hbox.add_child(_status_label)

	_add_util_btn(top_hbox, "Cam", func():
		if player != null:
			player.toggle_camera_mode()
	)
	_add_util_btn(top_hbox, "Map", func(): open_map_tab(0))
	_add_util_btn(top_hbox, "Market", func(): open_market(""))
	_add_util_btn(top_hbox, "Inv", func(): open_activities_tab(0))
	_add_util_btn(top_hbox, "Tasks", func(): open_activities_tab(1))
	_add_util_btn(top_hbox, "Atlas", func(): open_atlas_tab(0))
	_add_util_btn(top_hbox, "Mystery", func(): open_atlas_tab(2))
	_add_util_btn(top_hbox, "Settings", func(): open_activities_tab(2))

	_context_label = Label.new()
	_context_label.anchor_left = 0.5
	_context_label.anchor_right = 0.5
	_context_label.anchor_top = 1.0
	_context_label.anchor_bottom = 1.0
	_context_label.offset_left = -240
	_context_label.offset_right = 240
	_context_label.offset_top = -126
	_context_label.offset_bottom = -96
	_context_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(_context_label)

	# Left repositionable virtual joystick
	_left_cluster = Control.new()
	_left_cluster.anchor_top = 1.0
	_left_cluster.anchor_bottom = 1.0
	_left_cluster.offset_left = 28
	_left_cluster.offset_top = -188
	_left_cluster.offset_right = 188
	_left_cluster.offset_bottom = -28
	add_child(_left_cluster)

	_joystick_pad = Panel.new()
	_joystick_pad.custom_minimum_size = Vector2(140, 140)
	_joystick_pad.size = Vector2(140, 140)
	_left_cluster.add_child(_joystick_pad)

	_joystick_knob = ColorRect.new()
	_joystick_knob.color = Color(0.95, 0.85, 0.58, 0.82)
	_joystick_knob.size = Vector2(44, 44)
	_joystick_knob.position = Vector2(48, 48)
	_joystick_pad.add_child(_joystick_knob)

	# Right repositionable action cluster
	_right_cluster = Control.new()
	_right_cluster.anchor_left = 1.0
	_right_cluster.anchor_right = 1.0
	_right_cluster.anchor_top = 1.0
	_right_cluster.anchor_bottom = 1.0
	_right_cluster.offset_left = -220
	_right_cluster.offset_top = -190
	_right_cluster.offset_right = -24
	_right_cluster.offset_bottom = -24
	add_child(_right_cluster)

	var r_grid := VBoxContainer.new()
	r_grid.set_anchors_preset(Control.PRESET_FULL_RECT)
	_right_cluster.add_child(r_grid)

	_interact_btn = Button.new()
	_interact_btn.text = "Interact [E]"
	_interact_btn.custom_minimum_size = Vector2(150, 44)
	_interact_btn.visible = false
	_interact_btn.pressed.connect(func(): request_interact.emit())
	r_grid.add_child(_interact_btn)

	var sprint_btn := Button.new()
	sprint_btn.text = "Sprint"
	sprint_btn.toggle_mode = true
	sprint_btn.custom_minimum_size = Vector2(150, 44)
	sprint_btn.toggled.connect(func(on: bool):
		if player != null:
			player.touch_sprint = on
	)
	r_grid.add_child(sprint_btn)

	var jump_btn := Button.new()
	jump_btn.text = "Jump"
	jump_btn.custom_minimum_size = Vector2(150, 44)
	jump_btn.pressed.connect(func():
		if player != null:
			player.trigger_jump()
	)
	r_grid.add_child(jump_btn)

	# Simple modal for quick arrival notices & inspectables
	_modal_panel = PanelContainer.new()
	_modal_panel.visible = false
	_modal_panel.anchor_left = 0.16
	_modal_panel.anchor_right = 0.84
	_modal_panel.anchor_top = 0.16
	_modal_panel.anchor_bottom = 0.84
	add_child(_modal_panel)

	var mv := VBoxContainer.new()
	_modal_panel.add_child(mv)
	var mh := HBoxContainer.new()
	mv.add_child(mh)
	_modal_title = Label.new()
	_modal_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mh.add_child(_modal_title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.pressed.connect(hide_modal)
	mh.add_child(close_btn)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	mv.add_child(scroll)
	var inner := VBoxContainer.new()
	inner.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(inner)
	_modal_body = RichTextLabel.new()
	_modal_body.fit_content = true
	_modal_body.bbcode_enabled = false
	_modal_body.custom_minimum_size = Vector2(0, 110)
	inner.add_child(_modal_body)
	_modal_actions = VBoxContainer.new()
	inner.add_child(_modal_actions)


func _build_panels() -> void:
	dialogue_panel = DialoguePanel.new()
	dialogue_panel.name = "DialoguePanel"
	dialogue_panel.open_market_requested.connect(func(): open_market(""))
	add_child(dialogue_panel)

	marketplace_panel = MarketplacePanel.new()
	marketplace_panel.name = "MarketplacePanel"
	add_child(marketplace_panel)

	atlas_journal_panel = AtlasJournalPanel.new()
	atlas_journal_panel.name = "AtlasJournalPanel"
	add_child(atlas_journal_panel)

	world_map_panel = WorldMapPanel.new()
	world_map_panel.name = "WorldMapPanel"
	world_map_panel.travel_territory_requested.connect(func(tid: String): request_travel.emit(tid))
	world_map_panel.travel_district_requested.connect(func(did: String, enter_int: bool): request_district_travel.emit(did, enter_int))
	add_child(world_map_panel)

	activities_inventory_panel = ActivitiesInventoryPanel.new()
	activities_inventory_panel.name = "ActivitiesInventoryPanel"
	activities_inventory_panel.save_requested.connect(func(): request_save.emit())
	activities_inventory_panel.load_requested.connect(func(): request_load.emit())
	activities_inventory_panel.save_slot_requested.connect(func(slot_index: int): request_save_slot.emit(slot_index))
	activities_inventory_panel.load_slot_requested.connect(func(slot_index: int): request_load_slot.emit(slot_index))
	activities_inventory_panel.rename_slot_requested.connect(func(slot_index: int, new_label: String): request_rename_slot.emit(slot_index, new_label))
	activities_inventory_panel.delete_slot_requested.connect(func(slot_index: int): request_delete_slot.emit(slot_index))
	activities_inventory_panel.trigger_event_requested.connect(func(eid: String): request_trigger_event.emit(eid))
	activities_inventory_panel.background_change_requested.connect(func(bg: String): request_background_change.emit(bg))
	add_child(activities_inventory_panel)


func _add_util_btn(parent: Control, label: String, cb: Callable) -> void:
	var b := Button.new()
	b.text = label
	b.custom_minimum_size = Vector2(58, 34)
	b.pressed.connect(cb)
	parent.add_child(b)


func _input(event: InputEvent) -> void:
	if is_any_panel_open():
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			var pad_rect: Rect2 = _joystick_pad.get_global_rect()
			if pad_rect.has_point(event.position) and _joy_touch_id == -1:
				_joy_touch_id = event.index
				_joy_origin = pad_rect.get_center()
			elif event.position.x > get_viewport().get_visible_rect().size.x * 0.45 and _look_touch_id == -1:
				_look_touch_id = event.index
				_last_look_pos = event.position
		else:
			if event.index == _joy_touch_id:
				_joy_touch_id = -1
				_joystick_knob.position = Vector2(48, 48)
				if player != null:
					player.touch_move_input = Vector2.ZERO
			elif event.index == _look_touch_id:
				_look_touch_id = -1
	elif event is InputEventScreenDrag:
		if event.index == _joy_touch_id:
			var delta: Vector2 = (event.position - _joy_origin).limit_length(52.0)
			_joystick_knob.position = Vector2(48, 48) + delta
			if player != null:
				player.touch_move_input = delta / 52.0
		elif event.index == _look_touch_id:
			var d: Vector2 = event.position - _last_look_pos
			_last_look_pos = event.position
			if player != null:
				player.apply_look_delta(d.x, d.y)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("toggle_map"):
		open_map_tab(0)
	elif event.is_action_pressed("toggle_inventory"):
		open_activities_tab(0)
	elif event.is_action_pressed("toggle_journal"):
		open_atlas_tab(0)
	elif event.is_action_pressed("pause_menu"):
		if is_any_panel_open():
			close_all_panels()
		else:
			open_activities_tab(2)


func _apply_hud_offsets(s: Dictionary) -> void:
	if _left_cluster == null or _right_cluster == null:
		return
	var lx: float = float(s.get("left_hud_offset_x", 0.0))
	var ly: float = float(s.get("left_hud_offset_y", 0.0))
	var rx: float = float(s.get("right_hud_offset_x", 0.0))
	var ry: float = float(s.get("right_hud_offset_y", 0.0))
	_left_cluster.offset_left = 28 + lx
	_left_cluster.offset_right = 188 + lx
	_left_cluster.offset_top = -188 - ly
	_left_cluster.offset_bottom = -28 - ly
	_right_cluster.offset_left = -220 - rx
	_right_cluster.offset_right = -24 - rx
	_right_cluster.offset_top = -190 - ry
	_right_cluster.offset_bottom = -24 - ry
