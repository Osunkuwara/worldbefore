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
signal request_new_journey()
signal request_continue()
signal appearance_confirmed(appearance: Dictionary)

var player: PlayerController = null
var dialogue_panel: DialoguePanel
var marketplace_panel: MarketplacePanel
var atlas_journal_panel: AtlasJournalPanel
var world_map_panel: WorldMapPanel
var activities_inventory_panel: ActivitiesInventoryPanel
var customizer_panel: CharacterCustomizerPanel
var online_panel: OnlinePanel
var private_chat_panel: PrivateChatPanel

var _status_label: Label
var _context_label: Label
var _interact_btn: Button
var _modal_panel: PanelContainer
var _modal_title: Label
var _modal_body: RichTextLabel
var _modal_actions: VBoxContainer
var _top_bar: PanelContainer
var _left_cluster: Control
var _right_cluster: Control
var _joystick_pad: Panel
var _joystick_knob: ColorRect
var _joy_touch_id: int = -1
var _look_touch_id: int = -1
var _joy_origin: Vector2 = Vector2.ZERO
var _last_look_pos: Vector2 = Vector2.ZERO
var _saved_offsets: Dictionary = {}
var _objective_label: Label
var _compass_label: Label
var _feedback_label: Label
var _journal_panel: PanelContainer
var _journal_body: RichTextLabel
var _title_panel: PanelContainer
var _feedback_timer: float = 0.0
var title_active: bool = false
var touch_controls_enabled: bool = true
var _invite_banner: PanelContainer
var _invite_label: Label
var _online_chip: Label
var _touch_toggle_btn: Button
var _keyboard_look_id: int = -1
var _last_keyboard_look: Vector2 = Vector2.ZERO


func _ready() -> void:
	_build_hud()
	_build_panels()
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_apply_hud_offsets)
		_apply_hud_offsets(SaveManager.settings)
	else:
		_apply_hud_offsets({})
	var vp := get_viewport()
	if vp != null:
		vp.size_changed.connect(_on_viewport_resized)


func bind_player(p: PlayerController) -> void:
	player = p


func update_status(text: String) -> void:
	if _status_label != null:
		_status_label.text = text


func set_context_prompt(prompt: String) -> void:
	if _context_label != null:
		_context_label.text = prompt
	if _interact_btn != null:
		var can_interact: bool = prompt != ""
		_interact_btn.disabled = not can_interact
		_interact_btn.modulate.a = 1.0 if can_interact else 0.0
		_interact_btn.mouse_filter = Control.MOUSE_FILTER_STOP if can_interact else Control.MOUSE_FILTER_IGNORE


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
	if customizer_panel != null:
		customizer_panel.visible = false
	if online_panel != null:
		online_panel.visible = false
	if private_chat_panel != null:
		private_chat_panel.visible = false
	if _journal_panel != null:
		_journal_panel.visible = false
	_sync_play_controls()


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
	if customizer_panel != null and customizer_panel.visible:
		return true
	if online_panel != null and online_panel.visible:
		return true
	if private_chat_panel != null and private_chat_panel.visible:
		return true
	if _journal_panel != null and _journal_panel.visible:
		return true
	if title_active:
		return true
	return false


func open_dialogue(agent: NPCAgent) -> void:
	close_all_panels()
	if dialogue_panel != null:
		dialogue_panel.open_for_npc(agent)
	_sync_play_controls()


func open_market(territory_id: String = "") -> void:
	close_all_panels()
	if marketplace_panel != null:
		marketplace_panel.open_market(territory_id)
	_sync_play_controls()


func open_atlas_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if atlas_journal_panel != null:
		atlas_journal_panel.open_tab(tab_index)
	_sync_play_controls()


func open_map_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if world_map_panel != null:
		world_map_panel.open_map(tab_index)
	_sync_play_controls()


func open_activities_tab(tab_index: int = 0) -> void:
	close_all_panels()
	if activities_inventory_panel != null:
		activities_inventory_panel.open_tab(tab_index)
	_sync_play_controls()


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
		btn.custom_minimum_size = Vector2(0, 44)
		var cb: Callable = b.get("callback", Callable())
		if cb.is_valid():
			btn.pressed.connect(cb)
		_modal_actions.add_child(btn)
	_modal_panel.visible = true
	_sync_play_controls()


func hide_modal() -> void:
	if _modal_panel != null:
		_modal_panel.visible = false
	_sync_play_controls()


func _build_hud() -> void:
	_top_bar = PanelContainer.new()
	_top_bar.anchor_right = 1.0
	_top_bar.offset_left = 10
	_top_bar.offset_right = -10
	_top_bar.offset_top = 8
	_top_bar.offset_bottom = 96
	add_child(_top_bar)

	var top_v := VBoxContainer.new()
	top_v.add_theme_constant_override("separation", 4)
	_top_bar.add_child(top_v)

	_status_label = Label.new()
	_status_label.text = "THE WORLD BEFORE · First City · Day 1"
	_status_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_status_label.clip_text = true
	_status_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	top_v.add_child(_status_label)

	var util_scroll := ScrollContainer.new()
	util_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	util_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	util_scroll.custom_minimum_size = Vector2(0, 48)
	top_v.add_child(util_scroll)

	var top_hbox := HBoxContainer.new()
	top_hbox.add_theme_constant_override("separation", 6)
	util_scroll.add_child(top_hbox)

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
	_add_util_btn(top_hbox, "Journal", func(): toggle_journal())
	_add_util_btn(top_hbox, "Look", func(): open_customizer())
	_add_util_btn(top_hbox, "Online", func(): open_online())
	_add_util_btn(top_hbox, "Settings", func(): open_activities_tab(2))
	_touch_toggle_btn = Button.new()
	_touch_toggle_btn.text = "Touch"
	_touch_toggle_btn.custom_minimum_size = Vector2(72, 44)
	_touch_toggle_btn.pressed.connect(toggle_touch_controls)
	top_hbox.add_child(_touch_toggle_btn)

	_objective_label = Label.new()
	_objective_label.anchor_left = 0.18
	_objective_label.anchor_right = 0.82
	_objective_label.offset_top = 100
	_objective_label.offset_bottom = 128
	_objective_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_objective_label.add_theme_color_override("font_color", Color(0.96, 0.90, 0.72))
	add_child(_objective_label)

	_compass_label = Label.new()
	_compass_label.anchor_left = 0.5
	_compass_label.anchor_right = 0.5
	_compass_label.offset_left = -160
	_compass_label.offset_right = 160
	_compass_label.offset_top = 128
	_compass_label.offset_bottom = 152
	_compass_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(_compass_label)

	_online_chip = Label.new()
	_online_chip.anchor_left = 0.5
	_online_chip.anchor_right = 0.5
	_online_chip.offset_left = -180
	_online_chip.offset_right = 180
	_online_chip.offset_top = 152
	_online_chip.offset_bottom = 174
	_online_chip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_online_chip.add_theme_color_override("font_color", Color(0.78, 0.90, 0.96))
	_online_chip.visible = false
	add_child(_online_chip)

	_feedback_label = Label.new()
	_feedback_label.anchor_left = 0.5
	_feedback_label.anchor_right = 0.5
	_feedback_label.anchor_top = 0.42
	_feedback_label.anchor_bottom = 0.42
	_feedback_label.offset_left = -220
	_feedback_label.offset_right = 220
	_feedback_label.offset_top = -18
	_feedback_label.offset_bottom = 18
	_feedback_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_feedback_label.add_theme_font_size_override("font_size", 20)
	_feedback_label.add_theme_color_override("font_color", Color(1.0, 0.90, 0.55))
	_feedback_label.visible = false
	add_child(_feedback_label)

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
	var pad_style := StyleBoxFlat.new()
	pad_style.bg_color = Color(0.12, 0.12, 0.11, 0.55)
	pad_style.border_color = Color(0.86, 0.76, 0.48, 0.85)
	pad_style.set_border_width_all(2)
	pad_style.set_corner_radius_all(70)
	_joystick_pad.add_theme_stylebox_override("panel", pad_style)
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
	_right_cluster.offset_top = -206
	_right_cluster.offset_right = -24
	_right_cluster.offset_bottom = -24
	add_child(_right_cluster)

	var r_grid := VBoxContainer.new()
	r_grid.set_anchors_preset(Control.PRESET_FULL_RECT)
	_right_cluster.add_child(r_grid)

	_interact_btn = Button.new()
	_interact_btn.text = "Interact"
	_interact_btn.custom_minimum_size = Vector2(150, 48)
	_interact_btn.disabled = true
	_interact_btn.modulate.a = 0.0
	_interact_btn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_interact_btn.pressed.connect(func(): request_interact.emit())
	r_grid.add_child(_interact_btn)

	var sprint_btn := Button.new()
	sprint_btn.text = "Sprint"
	sprint_btn.toggle_mode = true
	sprint_btn.custom_minimum_size = Vector2(150, 48)
	sprint_btn.toggled.connect(func(on: bool):
		if player != null:
			player.touch_sprint = on
	)
	r_grid.add_child(sprint_btn)

	var jump_btn := Button.new()
	jump_btn.text = "Jump"
	jump_btn.custom_minimum_size = Vector2(150, 48)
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
	close_btn.custom_minimum_size = Vector2(88, 44)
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
	dialogue_panel.closed.connect(_sync_play_controls)
	add_child(dialogue_panel)

	marketplace_panel = MarketplacePanel.new()
	marketplace_panel.name = "MarketplacePanel"
	marketplace_panel.closed.connect(_sync_play_controls)
	add_child(marketplace_panel)

	atlas_journal_panel = AtlasJournalPanel.new()
	atlas_journal_panel.name = "AtlasJournalPanel"
	atlas_journal_panel.closed.connect(_sync_play_controls)
	add_child(atlas_journal_panel)

	world_map_panel = WorldMapPanel.new()
	world_map_panel.name = "WorldMapPanel"
	world_map_panel.travel_territory_requested.connect(func(tid: String): request_travel.emit(tid))
	world_map_panel.travel_district_requested.connect(func(did: String, enter_int: bool): request_district_travel.emit(did, enter_int))
	world_map_panel.closed.connect(_sync_play_controls)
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
	activities_inventory_panel.closed.connect(_sync_play_controls)
	add_child(activities_inventory_panel)

	customizer_panel = CharacterCustomizerPanel.new()
	customizer_panel.name = "CharacterCustomizerPanel"
	customizer_panel.closed.connect(_sync_play_controls)
	customizer_panel.appearance_confirmed.connect(func(look: Dictionary): appearance_confirmed.emit(look))
	add_child(customizer_panel)

	online_panel = OnlinePanel.new()
	online_panel.name = "OnlinePanel"
	online_panel.closed.connect(_sync_play_controls)
	online_panel.invite_requested.connect(_on_roster_invite)
	add_child(online_panel)

	private_chat_panel = PrivateChatPanel.new()
	private_chat_panel.name = "PrivateChatPanel"
	private_chat_panel.closed.connect(_sync_play_controls)
	add_child(private_chat_panel)

	_build_invite_banner()
	_build_journal_panel()
	_build_title_panel()
	_detect_control_mode()
	if has_node("/root/OnlineSession"):
		OnlineSession.status_changed.connect(_on_online_status)
		OnlineSession.invite_received.connect(_on_invite_received)
		OnlineSession.chat_started.connect(_on_chat_started)
		OnlineSession.invite_declined.connect(func(_id: String): _hide_invite_banner())
	if DisplayServer.get_name() == "headless":
		dismiss_title()
	else:
		show_title()


func open_online() -> void:
	close_all_panels()
	if online_panel != null:
		online_panel.open_panel()
	_sync_play_controls()


func toggle_touch_controls() -> void:
	touch_controls_enabled = not touch_controls_enabled
	_sync_play_controls()


func open_customizer() -> void:
	close_all_panels()
	if customizer_panel != null:
		var look: Dictionary = player.appearance if player != null else AppearanceCatalog.default_player_appearance()
		customizer_panel.open_customizer(look, "Save Appearance")
	_sync_play_controls()


func toggle_journal() -> void:
	if _journal_panel == null:
		return
	var opening: bool = not _journal_panel.visible
	close_all_panels()
	if opening:
		refresh_journal()
		_journal_panel.visible = true
	_sync_play_controls()


func refresh_journal() -> void:
	if _journal_body == null:
		return
	if has_node("/root/ObjectiveSystem"):
		_journal_body.text = ObjectiveSystem.get_journal_text()
	else:
		_journal_body.text = "Journal unavailable."


func update_objective_hud(player_pos: Vector3) -> void:
	if _objective_label == null or not has_node("/root/ObjectiveSystem"):
		return
	var active: Dictionary = ObjectiveSystem.get_active()
	if active.is_empty():
		_objective_label.text = "All current civic objectives complete. Explore freely."
		if _compass_label != null:
			_compass_label.text = ""
		return
	_objective_label.text = "Objective: " + str(active.get("title", ""))
	if _compass_label != null:
		var wp: Vector3 = active.get("waypoint", Vector3.ZERO)
		var delta: Vector3 = wp - player_pos
		var dist: float = Vector2(delta.x, delta.z).length()
		var dir: String = "ahead"
		if abs(delta.x) > abs(delta.z):
			dir = "east" if delta.x > 0.0 else "west"
		else:
			dir = "south" if delta.z > 0.0 else "north"
		_compass_label.text = "Waypoint %dm %s" % [int(dist), dir]


func show_feedback(text: String) -> void:
	if _feedback_label == null:
		return
	_feedback_label.text = text
	_feedback_label.visible = true
	_feedback_timer = 2.2


func show_title() -> void:
	title_active = true
	if _title_panel != null:
		_title_panel.visible = true
	_sync_play_controls()


func dismiss_title() -> void:
	title_active = false
	if _title_panel != null:
		_title_panel.visible = false
	_sync_play_controls()


func _build_journal_panel() -> void:
	_journal_panel = PanelContainer.new()
	_journal_panel.visible = false
	_journal_panel.anchor_left = 0.14
	_journal_panel.anchor_right = 0.86
	_journal_panel.anchor_top = 0.14
	_journal_panel.anchor_bottom = 0.86
	add_child(_journal_panel)
	var v := VBoxContainer.new()
	_journal_panel.add_child(v)
	var h := HBoxContainer.new()
	v.add_child(h)
	var title := Label.new()
	title.text = "Journal & Objectives"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(func():
		_journal_panel.visible = false
		_sync_play_controls()
	)
	h.add_child(close_btn)
	_journal_body = RichTextLabel.new()
	_journal_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_journal_body.fit_content = false
	v.add_child(_journal_body)


func _build_title_panel() -> void:
	_title_panel = PanelContainer.new()
	_title_panel.visible = false
	_title_panel.anchor_left = 0.18
	_title_panel.anchor_right = 0.82
	_title_panel.anchor_top = 0.16
	_title_panel.anchor_bottom = 0.84
	add_child(_title_panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	_title_panel.add_child(v)
	var title := Label.new()
	title.text = "THE WORLD BEFORE"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 28)
	v.add_child(title)
	var sub := Label.new()
	sub.text = "A Civilization Lost to History"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(sub)
	var blurb := Label.new()
	blurb.text = "Walk a living city of gardens, workshops, and quiet civic work. Offline-first. Optional online. Non-combat."
	blurb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	blurb.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(blurb)
	var new_btn := Button.new()
	new_btn.text = "New Journey"
	new_btn.custom_minimum_size = Vector2(0, 48)
	new_btn.pressed.connect(func():
		dismiss_title()
		request_new_journey.emit()
	)
	v.add_child(new_btn)
	var cont := Button.new()
	cont.text = "Continue"
	cont.custom_minimum_size = Vector2(0, 48)
	cont.pressed.connect(func():
		dismiss_title()
		request_continue.emit()
	)
	v.add_child(cont)
	var online_btn := Button.new()
	online_btn.text = "Online"
	online_btn.custom_minimum_size = Vector2(0, 48)
	online_btn.pressed.connect(func():
		dismiss_title()
		open_online()
	)
	v.add_child(online_btn)


func _build_invite_banner() -> void:
	_invite_banner = PanelContainer.new()
	_invite_banner.visible = false
	_invite_banner.anchor_left = 0.22
	_invite_banner.anchor_right = 0.78
	_invite_banner.offset_top = 178
	_invite_banner.offset_bottom = 268
	add_child(_invite_banner)
	var v := VBoxContainer.new()
	_invite_banner.add_child(v)
	_invite_label = Label.new()
	_invite_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_invite_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(_invite_label)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(row)
	var accept := Button.new()
	accept.text = "Accept"
	accept.custom_minimum_size = Vector2(110, 44)
	accept.pressed.connect(func():
		if has_node("/root/OnlineSession") and not OnlineSession.pending_invite.is_empty():
			OnlineSession.respond_invite(str(OnlineSession.pending_invite.get("invite_id", "")), true)
		_hide_invite_banner()
	)
	row.add_child(accept)
	var decline := Button.new()
	decline.text = "Decline"
	decline.custom_minimum_size = Vector2(110, 44)
	decline.pressed.connect(func():
		if has_node("/root/OnlineSession") and not OnlineSession.pending_invite.is_empty():
			OnlineSession.respond_invite(str(OnlineSession.pending_invite.get("invite_id", "")), false)
		_hide_invite_banner()
	)
	row.add_child(decline)


func _on_invite_received(invite: Dictionary) -> void:
	if _invite_banner == null:
		return
	_invite_label.text = "%s invites you to a private conversation." % str(invite.get("from_name", "A traveller"))
	_invite_banner.visible = true


func _hide_invite_banner() -> void:
	if _invite_banner != null:
		_invite_banner.visible = false


func _on_chat_started(session: Dictionary) -> void:
	close_all_panels()
	_hide_invite_banner()
	if private_chat_panel != null:
		private_chat_panel.open_chat(session)
	_sync_play_controls()


func _on_roster_invite(player_id: String) -> void:
	if has_node("/root/OnlineSession"):
		OnlineSession.send_invite(player_id)


func _on_online_status(_status: String, _detail: String) -> void:
	_refresh_online_chip()


func _refresh_online_chip() -> void:
	if _online_chip == null:
		return
	if has_node("/root/OnlineSession") and OnlineSession.is_online():
		_online_chip.text = OnlineSession.status_label()
		_online_chip.visible = not is_any_panel_open()
	else:
		_online_chip.visible = false


func _detect_control_mode() -> void:
	var touchy: bool = DisplayServer.is_touchscreen_available()
	if OS.has_feature("android") or OS.has_feature("ios") or OS.has_feature("mobile"):
		touchy = true
	if OS.has_feature("web"):
		var detected: Variant = JavaScriptBridge.eval("('ontouchstart' in window) || (navigator.maxTouchPoints > 0)", true)
		touchy = bool(detected) or touchy
	elif not OS.has_feature("android"):
		# Native desktop keeps the Android-first touch HUD, with a toggle for keyboard play.
		touchy = true
	touch_controls_enabled = touchy
	_sync_play_controls()


func _process(delta: float) -> void:
	if _feedback_timer > 0.0:
		_feedback_timer -= delta
		if _feedback_timer <= 0.0 and _feedback_label != null:
			_feedback_label.visible = false
	if player != null:
		update_objective_hud(player.global_position)
	_refresh_online_chip()
	if _touch_toggle_btn != null:
		_touch_toggle_btn.text = "Touch" if touch_controls_enabled else "Keys"


func _add_util_btn(parent: Control, label: String, cb: Callable) -> void:
	var b := Button.new()
	b.text = label
	b.custom_minimum_size = Vector2(72, 44)
	b.pressed.connect(cb)
	parent.add_child(b)


func _sync_play_controls() -> void:
	var show_hud: bool = not is_any_panel_open()
	var show_touch: bool = show_hud and touch_controls_enabled
	if _left_cluster != null:
		_left_cluster.visible = show_touch
	if _right_cluster != null:
		_right_cluster.visible = show_touch
	if _context_label != null:
		_context_label.visible = show_hud
	if _top_bar != null:
		_top_bar.visible = show_hud
	if _objective_label != null:
		_objective_label.visible = show_hud
	if _compass_label != null:
		_compass_label.visible = show_hud
	if _online_chip != null and has_node("/root/OnlineSession") and OnlineSession.is_online():
		_online_chip.visible = show_hud


func _touch_hits_blocking_ui(pos: Vector2) -> bool:
	if _top_bar != null and _top_bar.get_global_rect().has_point(pos):
		return true
	if _right_cluster != null and _right_cluster.get_global_rect().has_point(pos):
		return true
	if _joystick_pad != null and _joystick_pad.get_global_rect().grow(8.0).has_point(pos):
		return true
	return false


func _input(event: InputEvent) -> void:
	if is_any_panel_open():
		return
	if not touch_controls_enabled:
		_handle_keyboard_mouse_look(event)
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			var pad_rect: Rect2 = _joystick_pad.get_global_rect()
			if pad_rect.has_point(event.position) and _joy_touch_id == -1:
				_joy_touch_id = event.index
				_joy_origin = pad_rect.get_center()
			elif (
				event.position.x > get_viewport().get_visible_rect().size.x * 0.45
				and _look_touch_id == -1
				and not _touch_hits_blocking_ui(event.position)
			):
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


func _handle_keyboard_mouse_look(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed and not _touch_hits_blocking_ui(event.position):
			_keyboard_look_id = 1
			_last_keyboard_look = event.position
		elif not event.pressed:
			_keyboard_look_id = -1
	elif event is InputEventMouseMotion and _keyboard_look_id == 1:
		var d: Vector2 = event.position - _last_keyboard_look
		_last_keyboard_look = event.position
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


func _on_viewport_resized() -> void:
	_apply_hud_offsets(_saved_offsets)


func _safe_insets() -> Vector4:
	var win_size := Vector2(DisplayServer.window_get_size())
	var vp_size := get_viewport().get_visible_rect().size
	if win_size.x <= 1.0 or win_size.y <= 1.0 or vp_size.x <= 1.0 or vp_size.y <= 1.0:
		return Vector4.ZERO
	var safe: Rect2i = DisplayServer.get_display_safe_area()
	var scale := vp_size / win_size
	var left := maxf(0.0, float(safe.position.x) * scale.x)
	var top := maxf(0.0, float(safe.position.y) * scale.y)
	var right := maxf(0.0, float(win_size.x - safe.end.x) * scale.x)
	var bottom := maxf(0.0, float(win_size.y - safe.end.y) * scale.y)
	return Vector4(left, top, right, bottom)


func _apply_hud_offsets(s: Dictionary) -> void:
	if _left_cluster == null or _right_cluster == null:
		return
	_saved_offsets = s.duplicate()
	var insets := _safe_insets()
	var lx: float = float(s.get("left_hud_offset_x", 0.0))
	var ly: float = float(s.get("left_hud_offset_y", 0.0))
	var rx: float = float(s.get("right_hud_offset_x", 0.0))
	var ry: float = float(s.get("right_hud_offset_y", 0.0))
	if _top_bar != null:
		_top_bar.offset_left = 10.0 + insets.x
		_top_bar.offset_right = -10.0 - insets.z
		_top_bar.offset_top = 8.0 + insets.y
		_top_bar.offset_bottom = 96.0 + insets.y
	_left_cluster.offset_left = 28.0 + lx + insets.x
	_left_cluster.offset_right = 188.0 + lx + insets.x
	_left_cluster.offset_top = -188.0 - ly - insets.w
	_left_cluster.offset_bottom = -28.0 - ly - insets.w
	_right_cluster.offset_left = -220.0 - rx - insets.z
	_right_cluster.offset_right = -24.0 - rx - insets.z
	_right_cluster.offset_top = -206.0 - ry - insets.w
	_right_cluster.offset_bottom = -24.0 - ry - insets.w
	if _context_label != null:
		_context_label.offset_top = -126.0 - insets.w
		_context_label.offset_bottom = -96.0 - insets.w
