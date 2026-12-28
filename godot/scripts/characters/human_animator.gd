class_name HumanAnimator
extends Node
## Procedural idle, walk, look-at, and work animations for HumanFigureBuilder rigs.

var bones: Dictionary = {}
var figure: Node3D = null
var move_speed: float = 0.0
var sprinting: bool = false
var look_target: Vector3 = Vector3.ZERO
var has_look_target: bool = false
var action: String = "idle" # idle | walk | wave | tend | harvest | water | talk
var _time: float = 0.0
var _action_timer: float = 0.0


func bind(built: Dictionary) -> void:
	figure = built.get("root", null)
	bones = built.get("bones", {})
	_time = randf() * TAU


func set_locomotion(speed: float, is_sprinting: bool = false) -> void:
	move_speed = speed
	sprinting = is_sprinting
	if action in ["idle", "walk"]:
		action = "walk" if speed > 0.35 else "idle"


func play_action(action_id: String, duration: float = 1.4) -> void:
	action = action_id
	_action_timer = duration


func look_at_world(target: Vector3) -> void:
	look_target = target
	has_look_target = true


func clear_look() -> void:
	has_look_target = false


func _process(delta: float) -> void:
	if bones.is_empty():
		return
	_time += delta
	if _action_timer > 0.0:
		_action_timer -= delta
		if _action_timer <= 0.0 and action not in ["idle", "walk"]:
			action = "walk" if move_speed > 0.35 else "idle"

	var hips: Node3D = bones.get("hips", null)
	var torso: Node3D = bones.get("torso", null)
	var head: Node3D = bones.get("head", null)
	var ual: Node3D = bones.get("upper_arm_l", null)
	var uar: Node3D = bones.get("upper_arm_r", null)
	var fal: Node3D = bones.get("forearm_l", null)
	var far: Node3D = bones.get("forearm_r", null)
	var tl: Node3D = bones.get("thigh_l", null)
	var tr: Node3D = bones.get("thigh_r", null)
	var sl: Node3D = bones.get("shin_l", null)
	var sr: Node3D = bones.get("shin_r", null)

	var breath: float = sin(_time * 1.7) * 0.012
	if torso != null:
		torso.position.y = 0.10 + breath
		torso.rotation.x = 0.0
		torso.rotation.z = 0.0

	var walking: bool = move_speed > 0.35 or action == "walk"
	var cadence: float = 7.4 if sprinting else 5.4
	var swing: float = 0.0
	if walking:
		swing = sin(_time * cadence) * (0.62 if sprinting else 0.46)
		if hips != null:
			hips.position.y = 0.90 + abs(sin(_time * cadence)) * 0.025
			hips.rotation.z = sin(_time * cadence) * 0.04
		if ual != null:
			ual.rotation.x = swing
		if uar != null:
			uar.rotation.x = -swing
		if fal != null:
			fal.rotation.x = 0.18 + max(0.0, -swing) * 0.25
		if far != null:
			far.rotation.x = 0.18 + max(0.0, swing) * 0.25
		if tl != null:
			tl.rotation.x = -swing * 0.85
		if tr != null:
			tr.rotation.x = swing * 0.85
		if sl != null:
			sl.rotation.x = max(0.0, swing) * 0.45
		if sr != null:
			sr.rotation.x = max(0.0, -swing) * 0.45
	else:
		if hips != null:
			hips.position.y = 0.90 + breath * 0.4
			hips.rotation.z = sin(_time * 0.7) * 0.015
		if ual != null:
			ual.rotation.x = sin(_time * 1.5) * 0.05
			ual.rotation.z = 0.08
		if uar != null:
			uar.rotation.x = sin(_time * 1.5 + 0.4) * 0.05
			uar.rotation.z = -0.08
		if fal != null:
			fal.rotation.x = 0.12
		if far != null:
			far.rotation.x = 0.12
		if tl != null:
			tl.rotation.x = 0.0
		if tr != null:
			tr.rotation.x = 0.0
		if sl != null:
			sl.rotation.x = 0.0
		if sr != null:
			sr.rotation.x = 0.0

	match action:
		"wave":
			if uar != null:
				uar.rotation.x = -0.2
				uar.rotation.z = -2.2 + sin(_time * 10.0) * 0.35
			if far != null:
				far.rotation.x = 0.2
		"tend", "harvest":
			if torso != null:
				torso.rotation.x = 0.28
			if ual != null:
				ual.rotation.x = -0.9 + sin(_time * 6.0) * 0.2
			if uar != null:
				uar.rotation.x = -0.9 + sin(_time * 6.0 + 0.6) * 0.2
			if fal != null:
				fal.rotation.x = 0.6
			if far != null:
				far.rotation.x = 0.6
		"water":
			if uar != null:
				uar.rotation.x = -0.7
				uar.rotation.z = -0.4
			if far != null:
				far.rotation.x = 0.5 + sin(_time * 5.0) * 0.15
		"talk":
			if uar != null:
				uar.rotation.x = -0.35 + sin(_time * 3.0) * 0.12
			if far != null:
				far.rotation.x = 0.4
		_:
			if ual != null and not walking:
				ual.rotation.z = 0.08
			if uar != null and not walking:
				uar.rotation.z = -0.08

	if head != null:
		var target_yaw: float = 0.0
		var target_pitch: float = sin(_time * 0.6) * 0.03
		if has_look_target and figure != null and figure.is_inside_tree():
			var local: Vector3 = figure.to_local(look_target)
			target_yaw = clamp(atan2(local.x, local.z), -0.7, 0.7)
			target_pitch = clamp(-atan2(local.y - 1.5, max(0.2, Vector2(local.x, local.z).length())), -0.35, 0.35)
		head.rotation.y = lerp_angle(head.rotation.y, target_yaw, clampf(delta * 6.0, 0.0, 1.0))
		head.rotation.x = lerp(head.rotation.x, target_pitch, clampf(delta * 6.0, 0.0, 1.0))
