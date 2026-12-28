class_name PresenceManager
extends Node3D
## Spawns and updates remote human avatars while the local player is online in First City.

var avatars: Dictionary = {} # player_id -> RemoteAvatar
var _send_timer: float = 0.0
var player: PlayerController = null


func bind_player(p: PlayerController) -> void:
	player = p
	if player != null and not player.appearance_changed.is_connected(_on_local_appearance):
		player.appearance_changed.connect(_on_local_appearance)


func _ready() -> void:
	if has_node("/root/OnlineSession"):
		OnlineSession.remote_joined.connect(_on_remote_joined)
		OnlineSession.remote_left.connect(_on_remote_left)
		OnlineSession.remote_state.connect(_on_remote_state)
		OnlineSession.remote_appearance.connect(_on_remote_appearance)
		OnlineSession.remote_chat_flag.connect(_on_remote_chat_flag)
		OnlineSession.status_changed.connect(_on_status_changed)
		OnlineSession.roster_changed.connect(_sync_from_roster)


func find_nearest(from: Vector3, max_dist: float = 4.8) -> RemoteAvatar:
	var best: RemoteAvatar = null
	var best_d: float = max_dist
	for pid in avatars.keys():
		var av: RemoteAvatar = avatars[pid]
		if av == null or not is_instance_valid(av) or not av.visible:
			continue
		if has_node("/root/OnlineSession") and OnlineSession.is_blocked(str(pid)):
			continue
		var d: float = from.distance_to(av.global_position)
		if d < best_d:
			best_d = d
			best = av
	return best


func _process(delta: float) -> void:
	var in_first_city: bool = true
	if has_node("/root/GlobalTravelManager"):
		in_first_city = GlobalTravelManager.current_territory_id == "terraced_kingdoms"
	visible = in_first_city and has_node("/root/OnlineSession") and OnlineSession.is_online()
	if player == null or not has_node("/root/OnlineSession") or not OnlineSession.is_online():
		return
	_send_timer += delta
	if _send_timer >= OnlineSession.STATE_INTERVAL:
		_send_timer = 0.0
		var visual_yaw: float = 0.0
		if player.visual_mesh != null:
			visual_yaw = player.visual_mesh.rotation.y
		var planar: float = Vector2(player.velocity.x, player.velocity.z).length()
		var move: String = "idle"
		if planar > 7.4:
			move = "run"
		elif planar > 0.4:
			move = "walk"
		OnlineSession.send_local_state(player.global_position, player.rotation.y, visual_yaw, move)


func _on_status_changed(_status: String, _detail: String) -> void:
	if not OnlineSession.is_online():
		_clear_avatars()
	else:
		_sync_from_roster()
		if player != null:
			OnlineSession.bind_local_appearance(player.appearance)


func _sync_from_roster() -> void:
	if not has_node("/root/OnlineSession") or not OnlineSession.is_online():
		_clear_avatars()
		return
	var seen: Dictionary = {}
	for pid in OnlineSession.roster.keys():
		seen[pid] = true
		if OnlineSession.is_blocked(str(pid)):
			_remove_avatar(str(pid))
			continue
		_ensure_avatar(OnlineSession.roster[pid])
	for pid in avatars.keys():
		if not seen.has(pid):
			_remove_avatar(str(pid))


func _on_remote_joined(player_state: Dictionary) -> void:
	_ensure_avatar(player_state)


func _on_remote_left(player_id: String) -> void:
	_remove_avatar(player_id)


func _on_remote_state(player_id: String, state: Dictionary) -> void:
	if avatars.has(player_id):
		avatars[player_id].apply_state(state)


func _on_remote_appearance(player_id: String, appearance: Dictionary, display_name: String) -> void:
	if avatars.has(player_id):
		avatars[player_id].apply_appearance(appearance, display_name)


func _on_remote_chat_flag(player_id: String, in_chat: bool) -> void:
	if avatars.has(player_id):
		avatars[player_id].set_in_chat(in_chat)


func _on_local_appearance(appearance: Dictionary) -> void:
	if has_node("/root/OnlineSession"):
		OnlineSession.bind_local_appearance(appearance)


func _ensure_avatar(state: Dictionary) -> void:
	var pid: String = str(state.get("player_id", ""))
	if pid == "":
		return
	if has_node("/root/OnlineSession") and OnlineSession.is_blocked(pid):
		_remove_avatar(pid)
		return
	if avatars.has(pid) and is_instance_valid(avatars[pid]):
		avatars[pid].apply_state(state)
		avatars[pid].apply_appearance(state.get("appearance", {}), str(state.get("display_name", "")))
		return
	var av := RemoteAvatar.new()
	av.name = "Remote_" + pid
	add_child(av)
	av.setup(state)
	avatars[pid] = av


func _remove_avatar(player_id: String) -> void:
	if not avatars.has(player_id):
		return
	var av: RemoteAvatar = avatars[player_id]
	avatars.erase(player_id)
	if av != null and is_instance_valid(av):
		av.queue_free()


func _clear_avatars() -> void:
	for pid in avatars.keys():
		var av: RemoteAvatar = avatars[pid]
		if av != null and is_instance_valid(av):
			av.queue_free()
	avatars.clear()
