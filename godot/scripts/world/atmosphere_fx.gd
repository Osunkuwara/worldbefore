class_name AtmosphereFX
extends Node3D
## Mobile-friendly ambient particles: dust motes, dusk fireflies, rain, and harvest sparkles.

var dust: GPUParticles3D
var fireflies: GPUParticles3D
var rain: GPUParticles3D
var sparkle: GPUParticles3D
var _follow: Node3D = null


func setup(follow: Node3D) -> void:
	_follow = follow
	dust = _make_particles("DustMotes", 48, Color(1.0, 0.92, 0.70, 0.35), 0.045, Vector3(0.0, 0.15, 0.0), 8.0)
	fireflies = _make_particles("Fireflies", 28, Color(0.85, 1.0, 0.45, 0.8), 0.05, Vector3(0.0, 0.05, 0.0), 10.0)
	rain = _make_particles("Rain", 90, Color(0.70, 0.78, 0.86, 0.55), 0.035, Vector3(0.0, -6.5, 0.0), 12.0)
	sparkle = _make_particles("HarvestSparkle", 18, Color(1.0, 0.86, 0.40, 0.9), 0.06, Vector3(0.0, 1.2, 0.0), 1.4)
	sparkle.one_shot = true
	sparkle.emitting = false
	add_child(dust)
	add_child(fireflies)
	add_child(rain)
	add_child(sparkle)


func update_mood(time_of_day: float, weather: String, preset: String) -> void:
	var night: bool = time_of_day < 6.0 or time_of_day >= 19.5
	var dusk: bool = time_of_day >= 17.0 and time_of_day < 20.0
	var raining: bool = weather == "highland_rain"
	var scale_amt: float = 0.45 if preset == "low" else (0.75 if preset == "medium" else 1.0)
	if dust != null:
		dust.emitting = not raining and not night
		dust.amount = int(48.0 * scale_amt)
	if fireflies != null:
		fireflies.emitting = (dusk or night) and not raining
		fireflies.amount = int(28.0 * scale_amt)
	if rain != null:
		rain.emitting = raining
		rain.amount = int(90.0 * scale_amt)


func burst_sparkle(world_pos: Vector3) -> void:
	if sparkle == null:
		return
	sparkle.global_position = world_pos
	sparkle.restart()
	sparkle.emitting = true


func _process(_delta: float) -> void:
	if _follow == null:
		return
	var p: Vector3 = _follow.global_position
	if dust != null:
		dust.global_position = p + Vector3(0.0, 1.4, 0.0)
	if fireflies != null:
		fireflies.global_position = p + Vector3(0.0, 1.2, 0.0)
	if rain != null:
		rain.global_position = p + Vector3(0.0, 7.0, 0.0)


func _make_particles(node_name: String, amount: int, color: Color, size: float, gravity: Vector3, lifetime: float) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.name = node_name
	p.amount = amount
	p.lifetime = lifetime
	p.visibility_aabb = AABB(Vector3(-16, -8, -16), Vector3(32, 20, 32))
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(8.0, 2.2, 8.0)
	mat.direction = Vector3(0.0, 1.0, 0.0)
	mat.spread = 180.0
	mat.initial_velocity_min = 0.05
	mat.initial_velocity_max = 0.35
	mat.gravity = gravity
	mat.scale_min = 0.6
	mat.scale_max = 1.2
	mat.color = color
	p.process_material = mat
	var draw := SphereMesh.new()
	draw.radius = size
	draw.height = size * 2.0
	draw.radial_segments = 6
	draw.rings = 3
	var draw_mat := StandardMaterial3D.new()
	draw_mat.albedo_color = color
	draw_mat.emission_enabled = true
	draw_mat.emission = Color(color.r, color.g, color.b)
	draw_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.material = draw_mat
	p.draw_pass_1 = draw
	return p
