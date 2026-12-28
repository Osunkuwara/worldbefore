class_name OnlinePanel
extends PanelContainer
## Touch-friendly optional online panel: display name, relay URL, room, roster, mute/block.

signal closed()
signal invite_requested(player_id: String)

var _name_edit: LineEdit
var _url_edit: LineEdit
var _room_edit: LineEdit
var _status_label: Label
var _hint_label: Label
var _connect_btn: Button
var _roster_box: VBoxContainer
var _blocked_box: VBoxContainer
var _error_label: Label


func _ready() -> void:
	visible = false
	anchor_left = 0.08
	anchor_right = 0.92
	anchor_top = 0.08
	anchor_bottom = 0.92
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.10, 0.12, 0.11, 0.94)
	style.border_color = Color(0.86, 0.76, 0.48, 0.9)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.content_margin_left = 16
	style.content_margin_right = 16
	style.content_margin_top = 12
	style.content_margin_bottom = 12
	add_theme_stylebox_override("panel", style)
	_build()
	if has_node("/root/OnlineSession"):
		OnlineSession.status_changed.connect(_on_status)
		OnlineSession.roster_changed.connect(_refresh_roster)
		OnlineSession.error_message.connect(_on_error)


func open_panel() -> void:
	visible = true
	_sync_fields()
	_refresh_status()
	_refresh_roster()
	_refresh_blocked()


func close_panel() -> void:
	visible = false
	closed.emit()


func _build() -> void:
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 8)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	var title := Label.new()
	title.text = "Online · First City"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 22)
	header.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	_status_label = Label.new()
	_status_label.text = "Offline"
	root.add_child(_status_label)

	_hint_label = Label.new()
	_hint_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint_label.text = "Solo play stays offline. Connect only if you choose. This game does not include a hosted public server unless you are playing the web app from a relay you or a host started. Local relay: ws://127.0.0.1:8765/ws  ·  Hosted: wss://your-domain/ws"
	root.add_child(_hint_label)

	root.add_child(_labelled_edit("Display Name", false))
	_name_edit = _last_edit
	root.add_child(_labelled_edit("Relay Server URL", false))
	_url_edit = _last_edit
	_url_edit.placeholder_text = "ws://127.0.0.1:8765/ws or wss://…"

	var room_row := HBoxContainer.new()
	root.add_child(room_row)
	var plaza := Button.new()
	plaza.text = "Public Plaza"
	plaza.custom_minimum_size = Vector2(140, 44)
	plaza.pressed.connect(func():
		_room_edit.text = "grand-square"
	)
	room_row.add_child(plaza)
	_room_edit = LineEdit.new()
	_room_edit.placeholder_text = "Custom room code"
	_room_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_room_edit.custom_minimum_size = Vector2(0, 44)
	room_row.add_child(_room_edit)

	_connect_btn = Button.new()
	_connect_btn.text = "Connect"
	_connect_btn.custom_minimum_size = Vector2(0, 48)
	_connect_btn.pressed.connect(_on_connect_pressed)
	root.add_child(_connect_btn)

	_error_label = Label.new()
	_error_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_error_label.add_theme_color_override("font_color", Color(0.95, 0.62, 0.42))
	root.add_child(_error_label)

	var roster_title := Label.new()
	roster_title.text = "Players in room"
	root.add_child(roster_title)
	var roster_scroll := ScrollContainer.new()
	roster_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	roster_scroll.custom_minimum_size = Vector2(0, 120)
	root.add_child(roster_scroll)
	_roster_box = VBoxContainer.new()
	_roster_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster_scroll.add_child(_roster_box)

	var blocked_title := Label.new()
	blocked_title.text = "Blocked players"
	root.add_child(blocked_title)
	_blocked_box = VBoxContainer.new()
	root.add_child(_blocked_box)


var _last_edit: LineEdit

func _labelled_edit(label_text: String, _unused: bool) -> Control:
	var box := VBoxContainer.new()
	var lab := Label.new()
	lab.text = label_text
	box.add_child(lab)
	var edit := LineEdit.new()
	edit.custom_minimum_size = Vector2(0, 44)
	box.add_child(edit)
	_last_edit = edit
	return box


func _sync_fields() -> void:
	if not has_node("/root/OnlineSession"):
		return
	_name_edit.text = OnlineSession.display_name
	var url: String = OnlineSession.relay_url
	if url == "" and OS.has_feature("web"):
		url = OnlineSession.default_relay_url()
	_url_edit.text = url
	_room_edit.text = OnlineSession.room_code
	if OS.has_feature("web"):
		_hint_label.text = "Solo play stays offline. On this web app, Connect uses this site's relay at /ws when the unified server is running. You can still paste another ws:// or wss:// URL."


func _on_connect_pressed() -> void:
	if not has_node("/root/OnlineSession"):
		return
	if OnlineSession.is_online() or OnlineSession.is_connecting():
		OnlineSession.disconnect_from_relay()
		_refresh_status()
		_refresh_roster()
		return
	_error_label.text = ""
	OnlineSession.connect_to_relay(_url_edit.text, _name_edit.text, _room_edit.text)
	_refresh_status()


func _on_status(_status: String, _detail: String) -> void:
	_refresh_status()
	_refresh_roster()


func _on_error(text: String) -> void:
	_error_label.text = text
	_refresh_status()


func _refresh_status() -> void:
	if _status_label == null or not has_node("/root/OnlineSession"):
		return
	_status_label.text = OnlineSession.status_label()
	if OnlineSession.is_online() or OnlineSession.is_connecting():
		_connect_btn.text = "Disconnect"
	else:
		_connect_btn.text = "Connect"


func _refresh_roster() -> void:
	if _roster_box == null:
		return
	for child in _roster_box.get_children():
		child.queue_free()
	if not has_node("/root/OnlineSession") or not OnlineSession.is_online():
		var empty := Label.new()
		empty.text = "Not connected. Room list stays empty until a real relay answers."
		_roster_box.add_child(empty)
		return
	var people: Array = OnlineSession.visible_roster()
	if people.is_empty():
		var alone := Label.new()
		alone.text = "You are the only player in this room right now."
		_roster_box.add_child(alone)
		return
	for p in people:
		_roster_box.add_child(_roster_row(p))


func _roster_row(p: Dictionary) -> Control:
	var pid: String = str(p.get("player_id", ""))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	var lab := Label.new()
	lab.text = str(p.get("display_name", "Traveller"))
	lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(lab)
	var invite := Button.new()
	invite.text = "Invite"
	invite.custom_minimum_size = Vector2(80, 40)
	invite.pressed.connect(func(): invite_requested.emit(pid))
	row.add_child(invite)
	var mute := Button.new()
	mute.text = "Unmute" if OnlineSession.is_muted(pid) else "Mute"
	mute.custom_minimum_size = Vector2(80, 40)
	mute.pressed.connect(func():
		OnlineSession.mute_player(pid, not OnlineSession.is_muted(pid))
		_refresh_roster()
	)
	row.add_child(mute)
	var block := Button.new()
	block.text = "Block"
	block.custom_minimum_size = Vector2(80, 40)
	block.pressed.connect(func():
		OnlineSession.block_player(pid, true)
		_refresh_roster()
		_refresh_blocked()
	)
	row.add_child(block)
	return row


func _refresh_blocked() -> void:
	if _blocked_box == null or not has_node("/root/OnlineSession"):
		return
	for child in _blocked_box.get_children():
		child.queue_free()
	if OnlineSession.blocked_names.is_empty():
		var none := Label.new()
		none.text = "No blocked players."
		_blocked_box.add_child(none)
		return
	for pname in OnlineSession.blocked_names:
		var row := HBoxContainer.new()
		var lab := Label.new()
		lab.text = str(pname)
		lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(lab)
		var unblock := Button.new()
		unblock.text = "Unblock"
		unblock.custom_minimum_size = Vector2(100, 40)
		var captured: String = str(pname)
		unblock.pressed.connect(func():
			OnlineSession.unblock_name(captured)
			_refresh_blocked()
			_refresh_roster()
		)
		row.add_child(unblock)
		_blocked_box.add_child(row)
