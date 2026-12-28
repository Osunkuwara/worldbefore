class_name RemoteAvatar
extends Node3D
## Remote human player rendered with the same articulated rig as the local player.

var player_id: String = ""
var display_name: String = "Traveller"
var appearance: Dictionary = AppearanceCatalog.default_player_appearance()
var target_position: Vector3 = Vector3.ZERO
var target_yaw: float = 0.0
var move_state: String = "idle"
var in_chat: bool = false

var _figure: Node3D = null
var _animator: HumanAnimator = null
var _nameplate: Label3D = null
var _chat_icon: Label3D = null
var _built: Dictionary = {}


func setup(state: Dictionary) -> void:
	player_id = str(state.get("player_id", ""))
	display_name = str(state.get("display_name", "Traveller"))
	appearance = AppearanceCatalog.sanitize(state.get("appearance", {}))
	target_position = Vector3(float(state.get("x", 0.0)), float(state.get("y", 0.2)), float(state.get("z", 12.0)))
	target_yaw = float(state.get("yaw", 0.0)) + float(state.get("visual_yaw", 0.0))
	move_state = str(state.get("move", "idle"))
	in_chat = bool(state.get("in_chat", false))
	global_position = target_position
	rotation.y = target_yaw
	_rebuild_figure()
	_ensure_labels()
	_refresh_labels()


func apply_state(state: Dictionary) -> void:
	target_position = Vector3(float(state.get("x", target_position.x)), float(state.get("y", target_position.y)), float(state.get("z", target_position.z)))
	target_yaw = float(state.get("yaw", 0.0)) + float(state.get("visual_yaw", 0.0))
	move_state = str(state.get("move", move_state))
	if state.has("in_chat"):
		in_chat = bool(state.get("in_chat", in_chat))
		_refresh_labels()


func apply_appearance(next: Dictionary, next_name: String = "") -> void:
	appearance = AppearanceCatalog.sanitize(next)
	if next_name.strip_edges() != "":
		display_name = next_name
	_rebuild_figure()
	_refresh_labels()


func set_in_chat(flag: bool) -> void:
	in_chat = flag
	_refresh_labels()


func _process(delta: float) -> void:
	global_position = global_position.lerp(target_position, clampf(delta * 10.0, 0.0, 1.0))
	rotation.y = lerp_angle(rotation.y, target_yaw, clampf(delta * 10.0, 0.0, 1.0))
	if _animator != null:
		var speed: float = 0.0
		if move_state == "walk":
			speed = 2.4
		elif move_state == "run":
			speed = 5.2
		_animator.set_locomotion(speed, move_state == "run")
		if in_chat:
			_animator.play_action("talk", 0.4)


func _rebuild_figure() -> void:
	if _animator != null and is_instance_valid(_animator):
		_animator.queue_free()
		_animator = null
	_built = HumanFigureBuilder.rebuild_into(self, appearance, HumanFigureBuilder.LOD_FULL)
	_figure = _built.get("root", null)
	_animator = HumanAnimator.new()
	_animator.name = "RemoteAnimator"
	add_child(_animator)
	_animator.bind(_built)


func _ensure_labels() -> void:
	if _nameplate == null:
		_nameplate = Label3D.new()
		_nameplate.name = "Nameplate"
		_nameplate.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		_nameplate.font_size = 42
		_nameplate.outline_size = 10
		_nameplate.modulate = Color(0.98, 0.94, 0.82)
		_nameplate.outline_modulate = Color(0.08, 0.07, 0.05, 0.92)
		_nameplate.position = Vector3(0.0, 2.18, 0.0)
		_nameplate.no_depth_test = true
		add_child(_nameplate)
	if _chat_icon == null:
		_chat_icon = Label3D.new()
		_chat_icon.name = "ChatIcon"
		_chat_icon.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		_chat_icon.font_size = 36
		_chat_icon.outline_size = 8
		_chat_icon.modulate = Color(0.72, 0.90, 0.98)
		_chat_icon.outline_modulate = Color(0.06, 0.08, 0.10, 0.9)
		_chat_icon.position = Vector3(0.42, 2.18, 0.0)
		_chat_icon.no_depth_test = true
		_chat_icon.text = "💬"
		add_child(_chat_icon)


func _refresh_labels() -> void:
	if _nameplate != null:
		_nameplate.text = display_name
	if _chat_icon != null:
		_chat_icon.visible = in_chat
