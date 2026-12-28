class_name PlayerController
extends CharacterBody3D
## 3D player character with an articulated human figure, smooth 1st/3rd person camera,
## sprint, jump, desktop WASD/mouse input, and mobile touch joystick/look pad input.

signal camera_mode_changed(mode: String)
signal interact_requested()
signal appearance_changed(appearance: Dictionary)

const WALK_SPEED: float = 6.2
const SPRINT_SPEED: float = 10.6
const JUMP_VELOCITY: float = 5.4
const GRAVITY: float = 14.0

var camera_mode: String = "third_person" # first_person | third_person
var touch_move_input: Vector2 = Vector2.ZERO
var touch_sprint: bool = false
var appearance: Dictionary = AppearanceCatalog.default_player_appearance()
var _pitch: float = -0.22
var _sensitivity: float = 0.0055
var _animator: HumanAnimator = null
var _figure_built: Dictionary = {}
var _step_timer: float = 0.0

@onready var visual_mesh: Node3D = $BodyMesh
@onready var camera_pivot: Node3D = $CameraPivot
@onready var fp_camera: Camera3D = $CameraPivot/FirstPersonCamera
@onready var tp_arm: SpringArm3D = $CameraPivot/ThirdPersonArm
@onready var tp_camera: Camera3D = $CameraPivot/ThirdPersonArm/ThirdPersonCamera


func _ready() -> void:
	if has_node("/root/SaveManager"):
		camera_mode = str(SaveManager.settings.get("camera_mode", "third_person"))
		_sensitivity = float(SaveManager.settings.get("touch_sensitivity", 0.0055))
		SaveManager.settings_changed.connect(_on_settings_changed)
	apply_appearance(appearance)
	apply_camera_mode(camera_mode)


func apply_appearance(next: Dictionary) -> void:
	appearance = AppearanceCatalog.sanitize(next)
	if visual_mesh == null:
		return
	_figure_built = HumanFigureBuilder.rebuild_into(visual_mesh, appearance, HumanFigureBuilder.LOD_FULL)
	if _animator != null and is_instance_valid(_animator):
		_animator.queue_free()
	_animator = HumanAnimator.new()
	_animator.name = "PlayerAnimator"
	visual_mesh.add_child(_animator)
	_animator.bind(_figure_built)
	appearance_changed.emit(appearance.duplicate(true))
	apply_camera_mode(camera_mode)


func apply_camera_mode(mode: String) -> void:
	if mode != "first_person" and mode != "third_person":
		mode = "third_person"
	camera_mode = mode
	if fp_camera != null:
		fp_camera.current = (camera_mode == "first_person")
	if tp_camera != null:
		tp_camera.current = (camera_mode == "third_person")
	if visual_mesh != null:
		visual_mesh.visible = (camera_mode == "third_person")
	camera_mode_changed.emit(camera_mode)


func toggle_camera_mode() -> String:
	var next_mode: String = "first_person" if camera_mode == "third_person" else "third_person"
	apply_camera_mode(next_mode)
	if has_node("/root/SaveManager"):
		SaveManager.apply_setting("camera_mode", next_mode)
	return next_mode


func apply_look_delta(dx: float, dy: float) -> void:
	rotate_y(-dx * _sensitivity)
	_pitch = clamp(_pitch - dy * _sensitivity, -1.15, 0.85)
	if camera_pivot != null:
		camera_pivot.rotation.x = _pitch


func trigger_jump() -> void:
	if is_on_floor():
		velocity.y = JUMP_VELOCITY


func play_action(action_id: String, duration: float = 1.2) -> void:
	if _animator != null:
		_animator.play_action(action_id, duration)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED:
		apply_look_delta(event.relative.x, event.relative.y)
	elif event.is_action_pressed("toggle_camera"):
		toggle_camera_mode()
	elif event.is_action_pressed("interact"):
		interact_requested.emit()


func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= GRAVITY * delta

	var input_vec := Vector2.ZERO
	if InputMap.has_action("move_forward"):
		input_vec = Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	if touch_move_input.length() > 0.05:
		input_vec = touch_move_input.limit_length(1.0)

	var sprinting: bool = touch_sprint or Input.is_action_pressed("sprint")
	var speed: float = SPRINT_SPEED if sprinting else WALK_SPEED
	var direction: Vector3 = (transform.basis * Vector3(input_vec.x, 0.0, input_vec.y)).normalized()

	if direction != Vector3.ZERO:
		velocity.x = direction.x * speed
		velocity.z = direction.z * speed
		var face := Vector3(direction.x, 0.0, direction.z)
		if face.length() > 0.05 and visual_mesh != null:
			visual_mesh.rotation.y = lerp_angle(visual_mesh.rotation.y, atan2(face.x, face.z) - rotation.y, clampf(delta * 10.0, 0.0, 1.0))
	else:
		velocity.x = move_toward(velocity.x, 0.0, speed * 4.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, speed * 4.0 * delta)

	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = JUMP_VELOCITY

	move_and_slide()

	var planar: float = Vector2(velocity.x, velocity.z).length()
	if _animator != null:
		_animator.set_locomotion(planar, sprinting)
	if planar > 0.6 and is_on_floor():
		_step_timer += delta
		var interval: float = 0.32 if sprinting else 0.46
		if _step_timer >= interval:
			_step_timer = 0.0
			if has_node("/root/AmbientAudioManager"):
				AmbientAudioManager.play_footstep(0.92 if sprinting else 1.0)


func get_save_state() -> Dictionary:
	return {
		"position": {"x": position.x, "y": position.y, "z": position.z},
		"rotation_y": rotation.y,
		"camera_mode": camera_mode,
		"appearance": appearance.duplicate(true),
	}


func apply_save_state(state: Dictionary) -> void:
	var p: Dictionary = state.get("position", {})
	if not p.is_empty():
		position = Vector3(float(p.get("x", 0.0)), float(p.get("y", 1.2)), float(p.get("z", 12.0)))
	rotation.y = float(state.get("rotation_y", 0.0))
	if state.has("camera_mode"):
		apply_camera_mode(str(state["camera_mode"]))
	if state.has("appearance") and typeof(state["appearance"]) == TYPE_DICTIONARY:
		apply_appearance(state["appearance"])
	else:
		apply_appearance(AppearanceCatalog.default_player_appearance())


func _on_settings_changed(s: Dictionary) -> void:
	_sensitivity = float(s.get("touch_sensitivity", 0.0055))
