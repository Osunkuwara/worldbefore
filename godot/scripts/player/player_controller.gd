class_name PlayerController
extends CharacterBody3D
## 3D player character with smooth 1st-person / 3rd-person camera toggle,
## sprint, jump, desktop WASD/mouse input, and mobile touch joystick/look pad input.

signal camera_mode_changed(mode: String)
signal interact_requested()

const WALK_SPEED: float = 6.2
const SPRINT_SPEED: float = 10.6
const JUMP_VELOCITY: float = 5.4
const GRAVITY: float = 14.0

var camera_mode: String = "third_person" # first_person | third_person
var touch_move_input: Vector2 = Vector2.ZERO
var touch_sprint: bool = false
var _pitch: float = -0.22
var _sensitivity: float = 0.0055

@onready var visual_mesh: MeshInstance3D = $BodyMesh
@onready var camera_pivot: Node3D = $CameraPivot
@onready var fp_camera: Camera3D = $CameraPivot/FirstPersonCamera
@onready var tp_arm: SpringArm3D = $CameraPivot/ThirdPersonArm
@onready var tp_camera: Camera3D = $CameraPivot/ThirdPersonArm/ThirdPersonCamera


func _ready() -> void:
	if has_node("/root/SaveManager"):
		camera_mode = str(SaveManager.settings.get("camera_mode", "third_person"))
		_sensitivity = float(SaveManager.settings.get("touch_sensitivity", 0.0055))
		SaveManager.settings_changed.connect(_on_settings_changed)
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
	else:
		velocity.x = move_toward(velocity.x, 0.0, speed * 4.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, speed * 4.0 * delta)

	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = JUMP_VELOCITY

	move_and_slide()


func get_save_state() -> Dictionary:
	return {
		"position": {"x": position.x, "y": position.y, "z": position.z},
		"rotation_y": rotation.y,
		"camera_mode": camera_mode,
	}


func apply_save_state(state: Dictionary) -> void:
	var p: Dictionary = state.get("position", {})
	if not p.is_empty():
		position = Vector3(float(p.get("x", 0.0)), float(p.get("y", 1.2)), float(p.get("z", 12.0)))
	rotation.y = float(state.get("rotation_y", 0.0))
	if state.has("camera_mode"):
		apply_camera_mode(str(state["camera_mode"]))


func _on_settings_changed(s: Dictionary) -> void:
	_sensitivity = float(s.get("touch_sensitivity", 0.0055))
