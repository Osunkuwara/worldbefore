extends Node
## Optional online session. Solo play never opens a socket.
## A WebSocketPeer is created only after the player taps Connect.

signal status_changed(status: String, detail: String)
signal roster_changed()
signal invite_received(invite: Dictionary)
signal invite_declined(invite_id: String)
signal chat_started(session: Dictionary)
signal chat_message(message: Dictionary)
signal chat_ended(reason: String)
signal remote_joined(player: Dictionary)
signal remote_left(player_id: String)
signal remote_state(player_id: String, state: Dictionary)
signal remote_appearance(player_id: String, appearance: Dictionary, display_name: String)
signal remote_chat_flag(player_id: String, in_chat: bool)
signal error_message(text: String)

const PREFS_PATH: String = "user://twb_online_prefs.json"
const DEFAULT_ROOM: String = "grand-square"
const STATE_INTERVAL: float = 0.08
const CONNECT_TIMEOUT: float = 8.0

var display_name: String = "Traveller"
var relay_url: String = ""
var room_code: String = DEFAULT_ROOM
var status: String = "offline" # offline | connecting | connected | error
var status_detail: String = "Offline"
var local_player_id: String = ""
var room_player_count: int = 0
var roster: Dictionary = {} # player_id -> Dictionary
var blocked_ids: Dictionary = {}
var muted_ids: Dictionary = {}
var blocked_names: Array = []
var muted_names: Array = []
var pending_invite: Dictionary = {}
var active_chat: Dictionary = {}
var chat_log: Array = []
var local_appearance: Dictionary = AppearanceCatalog.default_player_appearance()

var _socket: WebSocketPeer = null
var _connect_elapsed: float = 0.0
var _state_timer: float = 0.0
var _hello_sent: bool = false
var _want_connection: bool = false


func _ready() -> void:
	_load_prefs()
	_apply_web_default_url()
	_set_status("offline", "Offline")


func is_online() -> bool:
	return status == "connected"


func is_connecting() -> bool:
	return status == "connecting"


func status_label() -> String:
	if status == "connected":
		return "Connected · %d players in room" % room_player_count
	if status == "connecting":
		return "Connecting..."
	if status == "error":
		return status_detail
	return "Offline"


func connect_to_relay(url: String = "", name: String = "", room: String = "") -> void:
	if url.strip_edges() != "":
		relay_url = url.strip_edges()
	if name.strip_edges() != "":
		display_name = name.strip_edges().substr(0, 24)
	if room.strip_edges() != "":
		room_code = _normalize_room(room)
	_save_prefs()
	if relay_url == "":
		_fail("Enter a relay URL (ws:// or wss://). No hosted server is included with the game.")
		return
	if not (relay_url.begins_with("ws://") or relay_url.begins_with("wss://")):
		_fail("Relay URL must start with ws:// or wss://.")
		return
	disconnect_from_relay(false)
	_socket = WebSocketPeer.new()
	var err: Error = _socket.connect_to_url(relay_url)
	if err != OK:
		_socket = null
		_fail("Could not start connection (%s)." % error_string(err))
		return
	_want_connection = true
	_hello_sent = false
	_connect_elapsed = 0.0
	_set_status("connecting", "Connecting...")


func disconnect_from_relay(update_status: bool = true) -> void:
	_want_connection = false
	_hello_sent = false
	if _socket != null:
		if _socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
			_socket.close()
		_socket = null
	_clear_session_state()
	if update_status:
		_set_status("offline", "Offline")


func send_local_state(pos: Vector3, yaw: float, visual_yaw: float, move: String) -> void:
	if not is_online():
		return
	_send({
		"type": "state",
		"x": pos.x,
		"y": pos.y,
		"z": pos.z,
		"yaw": yaw,
		"visual_yaw": visual_yaw,
		"move": move,
	})


func send_appearance(appearance: Dictionary) -> void:
	if not is_online():
		return
	_send({"type": "appearance", "display_name": display_name, "appearance": appearance})


func send_invite(target_id: String) -> void:
	if not is_online() or target_id == "":
		return
	if is_blocked(target_id):
		error_message.emit("That player is blocked.")
		return
	_send({"type": "invite", "target_id": target_id})


func respond_invite(invite_id: String, accept: bool) -> void:
	if not is_online() or invite_id == "":
		return
	_send({"type": "invite_response", "invite_id": invite_id, "accept": accept})
	pending_invite = {}


func send_private_message(text: String) -> void:
	if not is_online() or active_chat.is_empty():
		return
	var cleaned: String = text.strip_edges()
	if cleaned == "":
		return
	_send({
		"type": "private_message",
		"session_id": str(active_chat.get("session_id", "")),
		"text": cleaned.substr(0, 280),
	})


func leave_chat() -> void:
	if active_chat.is_empty():
		return
	_send({"type": "leave_chat", "session_id": str(active_chat.get("session_id", ""))})
	active_chat = {}
	chat_log.clear()
	chat_ended.emit("left")


func mute_player(target_id: String, muted: bool = true) -> void:
	if target_id == "":
		return
	muted_ids[target_id] = muted
	var pname: String = str(roster.get(target_id, {}).get("display_name", ""))
	if pname != "":
		if muted and not muted_names.has(pname):
			muted_names.append(pname)
		elif not muted:
			muted_names.erase(pname)
	_save_prefs()
	if is_online():
		_send({"type": "mute" if muted else "unmute", "target_id": target_id})


func block_player(target_id: String, blocked: bool = true) -> void:
	if target_id == "":
		return
	blocked_ids[target_id] = blocked
	var pname: String = str(roster.get(target_id, {}).get("display_name", ""))
	if pname != "":
		if blocked and not blocked_names.has(pname):
			blocked_names.append(pname)
		elif not blocked:
			blocked_names.erase(pname)
	_save_prefs()
	if is_online():
		_send({"type": "block" if blocked else "unblock", "target_id": target_id})
	if blocked and str(active_chat.get("peer_id", "")) == target_id:
		active_chat = {}
		chat_log.clear()
		chat_ended.emit("blocked")
	roster_changed.emit()


func unblock_name(pname: String) -> void:
	blocked_names.erase(pname)
	for pid in roster.keys():
		if str(roster[pid].get("display_name", "")) == pname:
			block_player(str(pid), false)
			return
	_save_prefs()
	roster_changed.emit()


func is_blocked(target_id: String) -> bool:
	if bool(blocked_ids.get(target_id, false)):
		return true
	var pname: String = str(roster.get(target_id, {}).get("display_name", ""))
	return pname != "" and blocked_names.has(pname)


func is_muted(target_id: String) -> bool:
	if bool(muted_ids.get(target_id, false)):
		return true
	var pname: String = str(roster.get(target_id, {}).get("display_name", ""))
	return pname != "" and muted_names.has(pname)


func visible_roster() -> Array:
	var out: Array = []
	for pid in roster.keys():
		if is_blocked(str(pid)):
			continue
		out.append(roster[pid])
	return out


func _process(delta: float) -> void:
	if _socket == null:
		return
	_socket.poll()
	var ready: int = _socket.get_ready_state()
	if status == "connecting":
		_connect_elapsed += delta
		if ready == WebSocketPeer.STATE_OPEN:
			_send_hello()
		elif ready == WebSocketPeer.STATE_CLOSED or ready == WebSocketPeer.STATE_CLOSING:
			_fail("Could not reach the relay. Check the URL and that the server is running.")
			return
		elif _connect_elapsed >= CONNECT_TIMEOUT:
			_fail("Connection timed out. The relay did not answer.")
			return
	if ready == WebSocketPeer.STATE_OPEN:
		while _socket.get_available_packet_count() > 0:
			var packet: PackedByteArray = _socket.get_packet()
			_handle_packet(packet.get_string_from_utf8())
	elif ready == WebSocketPeer.STATE_CLOSED and _want_connection:
		_fail("Disconnected from the relay.")


func _send_hello() -> void:
	if _hello_sent:
		return
	_hello_sent = true
	_send({
		"type": "hello",
		"display_name": display_name,
		"room": room_code,
		"appearance": local_appearance,
	})


func bind_local_appearance(appearance: Dictionary) -> void:
	local_appearance = AppearanceCatalog.sanitize(appearance)
	if is_online():
		send_appearance(local_appearance)


func default_relay_url() -> String:
	if OS.has_feature("web"):
		return _web_same_host_url()
	return relay_url


func _apply_web_default_url() -> void:
	if not OS.has_feature("web"):
		return
	if relay_url.strip_edges() != "":
		return
	relay_url = _web_same_host_url()


func _web_same_host_url() -> String:
	if not OS.has_feature("web"):
		return ""
	var host: String = str(JavaScriptBridge.eval("window.location.host", true))
	var proto: String = str(JavaScriptBridge.eval("window.location.protocol", true))
	if host.strip_edges() == "":
		return ""
	var scheme: String = "wss://" if proto.begins_with("https") else "ws://"
	return scheme + host + "/ws"


func _handle_packet(text: String) -> void:
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	var msg: Dictionary = parsed
	var kind: String = str(msg.get("type", ""))
	match kind:
		"welcome":
			local_player_id = str(msg.get("player_id", ""))
			room_code = str(msg.get("room", room_code))
			room_player_count = int(msg.get("player_count", 1))
			roster.clear()
			for p in msg.get("players", []):
				if typeof(p) == TYPE_DICTIONARY:
					_upsert_player(p)
			_set_status("connected", status_label())
			roster_changed.emit()
		"player_joined":
			var player: Dictionary = msg.get("player", {})
			room_player_count = int(msg.get("player_count", room_player_count))
			_upsert_player(player)
			remote_joined.emit(player)
			roster_changed.emit()
			_set_status("connected", status_label())
		"player_left":
			var pid: String = str(msg.get("player_id", ""))
			roster.erase(pid)
			room_player_count = int(msg.get("player_count", max(1, room_player_count - 1)))
			remote_left.emit(pid)
			roster_changed.emit()
			_set_status("connected", status_label())
		"player_state":
			var sid: String = str(msg.get("player_id", ""))
			if roster.has(sid):
				for k in ["x", "y", "z", "yaw", "visual_yaw", "move", "in_chat"]:
					if msg.has(k):
						roster[sid][k] = msg[k]
			remote_state.emit(sid, msg)
		"player_appearance":
			var aid: String = str(msg.get("player_id", ""))
			if roster.has(aid):
				roster[aid]["appearance"] = msg.get("appearance", {})
				roster[aid]["display_name"] = str(msg.get("display_name", roster[aid].get("display_name", "Traveller")))
			remote_appearance.emit(aid, msg.get("appearance", {}), str(msg.get("display_name", "")))
			roster_changed.emit()
		"player_chat_flag":
			var cid: String = str(msg.get("player_id", ""))
			if roster.has(cid):
				roster[cid]["in_chat"] = bool(msg.get("in_chat", false))
			remote_chat_flag.emit(cid, bool(msg.get("in_chat", false)))
		"invite_received":
			var from_id: String = str(msg.get("from_id", ""))
			if is_blocked(from_id):
				respond_invite(str(msg.get("invite_id", "")), false)
				return
			pending_invite = msg.duplicate(true)
			invite_received.emit(pending_invite)
		"invite_declined":
			pending_invite = {}
			invite_declined.emit(str(msg.get("invite_id", "")))
		"invite_cancelled":
			pending_invite = {}
			invite_declined.emit(str(msg.get("invite_id", "")))
		"chat_started":
			active_chat = {
				"session_id": str(msg.get("session_id", "")),
				"peer_id": str(msg.get("peer_id", "")),
				"peer_name": str(msg.get("peer_name", "Traveller")),
			}
			chat_log.clear()
			pending_invite = {}
			chat_started.emit(active_chat)
		"private_message":
			var from_id2: String = str(msg.get("from_id", ""))
			if is_blocked(from_id2) or is_muted(from_id2):
				return
			if str(msg.get("session_id", "")) != str(active_chat.get("session_id", "")):
				return
			chat_log.append(msg.duplicate(true))
			chat_message.emit(msg)
		"chat_ended":
			active_chat = {}
			chat_ended.emit(str(msg.get("reason", "ended")))
		"error":
			var err_text: String = str(msg.get("message", "Online error."))
			error_message.emit(err_text)
			if status == "connecting":
				_fail(err_text)
		_:
			pass


func _upsert_player(player: Dictionary) -> void:
	var pid: String = str(player.get("player_id", ""))
	if pid == "" or pid == local_player_id:
		return
	roster[pid] = player.duplicate(true)
	var pname: String = str(player.get("display_name", ""))
	if blocked_names.has(pname):
		blocked_ids[pid] = true
		_send({"type": "block", "target_id": pid})
	if muted_names.has(pname):
		muted_ids[pid] = true
		_send({"type": "mute", "target_id": pid})


func _send(payload: Dictionary) -> void:
	if _socket == null:
		return
	if _socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	_socket.send_text(JSON.stringify(payload))


func _fail(detail: String) -> void:
	disconnect_from_relay(false)
	_set_status("error", detail)
	error_message.emit(detail)


func _set_status(next: String, detail: String) -> void:
	status = next
	status_detail = detail
	status_changed.emit(status, status_detail)


func _clear_session_state() -> void:
	local_player_id = ""
	room_player_count = 0
	roster.clear()
	pending_invite = {}
	active_chat = {}
	chat_log.clear()
	roster_changed.emit()


func _normalize_room(raw: String) -> String:
	var text: String = raw.strip_edges().to_lower().replace(" ", "-")
	if text == "" or text == "public" or text == "public-plaza" or text == "plaza":
		return DEFAULT_ROOM
	return text


func _load_prefs() -> void:
	if not FileAccess.file_exists(PREFS_PATH):
		return
	var file: FileAccess = FileAccess.open(PREFS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	display_name = str(parsed.get("display_name", display_name))
	relay_url = str(parsed.get("relay_url", relay_url))
	room_code = _normalize_room(str(parsed.get("room_code", room_code)))
	blocked_names = parsed.get("blocked_names", [])
	muted_names = parsed.get("muted_names", [])


func _save_prefs() -> void:
	var file: FileAccess = FileAccess.open(PREFS_PATH, FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify({
		"display_name": display_name,
		"relay_url": relay_url,
		"room_code": room_code,
		"blocked_names": blocked_names,
		"muted_names": muted_names,
	}, "\t"))
	file.close()
	if has_node("/root/SaveManager"):
		SaveManager.settings["online_display_name"] = display_name
		SaveManager.settings["online_relay_url"] = relay_url
		SaveManager.settings["online_room_code"] = room_code
