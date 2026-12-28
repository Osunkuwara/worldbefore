class_name PrivateChatPanel
extends PanelContainer
## 1-on-1 private conversation panel. Message text never appears on the world HUD.

signal closed()

var _title: Label
var _log: RichTextLabel
var _input: LineEdit
var _peer_id: String = ""


func _ready() -> void:
	visible = false
	anchor_left = 0.10
	anchor_right = 0.90
	anchor_top = 0.10
	anchor_bottom = 0.90
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.10, 0.12, 0.11, 0.95)
	style.border_color = Color(0.72, 0.86, 0.92, 0.9)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.content_margin_left = 16
	style.content_margin_right = 16
	style.content_margin_top = 12
	style.content_margin_bottom = 12
	add_theme_stylebox_override("panel", style)
	_build()
	if has_node("/root/OnlineSession"):
		OnlineSession.chat_started.connect(_on_chat_started)
		OnlineSession.chat_message.connect(_on_chat_message)
		OnlineSession.chat_ended.connect(_on_chat_ended)


func open_chat(session: Dictionary) -> void:
	_peer_id = str(session.get("peer_id", ""))
	_title.text = "Private chat · %s" % str(session.get("peer_name", "Traveller"))
	_log.text = "Only the two of you can read these messages."
	_input.text = ""
	visible = true


func close_chat() -> void:
	visible = false
	closed.emit()


func _build() -> void:
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 8)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	_title = Label.new()
	_title.text = "Private chat"
	_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title.add_theme_font_size_override("font_size", 20)
	header.add_child(_title)
	var mute := Button.new()
	mute.text = "Mute"
	mute.custom_minimum_size = Vector2(80, 44)
	mute.pressed.connect(func():
		if _peer_id != "" and has_node("/root/OnlineSession"):
			OnlineSession.mute_player(_peer_id, true)
	)
	header.add_child(mute)
	var block := Button.new()
	block.text = "Block"
	block.custom_minimum_size = Vector2(80, 44)
	block.pressed.connect(func():
		if _peer_id != "" and has_node("/root/OnlineSession"):
			OnlineSession.block_player(_peer_id, true)
		close_chat()
	)
	header.add_child(block)
	var leave := Button.new()
	leave.text = "Leave Chat"
	leave.custom_minimum_size = Vector2(120, 44)
	leave.pressed.connect(func():
		if has_node("/root/OnlineSession"):
			OnlineSession.leave_chat()
		close_chat()
	)
	header.add_child(leave)

	_log = RichTextLabel.new()
	_log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_log.fit_content = false
	_log.scroll_following = true
	root.add_child(_log)

	var send_row := HBoxContainer.new()
	root.add_child(send_row)
	_input = LineEdit.new()
	_input.placeholder_text = "Write a private message"
	_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_input.custom_minimum_size = Vector2(0, 48)
	_input.text_submitted.connect(func(_t: String): _send())
	send_row.add_child(_input)
	var send := Button.new()
	send.text = "Send"
	send.custom_minimum_size = Vector2(96, 48)
	send.pressed.connect(_send)
	send_row.add_child(send)


func _send() -> void:
	if not has_node("/root/OnlineSession"):
		return
	OnlineSession.send_private_message(_input.text)
	_input.text = ""


func _on_chat_started(session: Dictionary) -> void:
	open_chat(session)


func _on_chat_message(message: Dictionary) -> void:
	if not visible:
		open_chat(OnlineSession.active_chat)
	var who: String = str(message.get("from_name", "Traveller"))
	var text: String = str(message.get("text", ""))
	_log.text += "\n%s: %s" % [who, text]


func _on_chat_ended(_reason: String) -> void:
	if visible:
		close_chat()
