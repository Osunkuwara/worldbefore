class_name DayNightWeather
extends Node
## Day/night cycle & 5-state mobile-friendly weather foundation.

signal hour_changed(new_hour: int, day_count: int)
signal weather_changed(new_weather: String)

const WEATHER_STATES: Array[String] = ["clear", "breeze", "highland_rain", "mist", "dust_haze"]

@export var sun_light: DirectionalLight3D
@export var world_env: WorldEnvironment
@export var seconds_per_game_hour: float = 20.0

var time_of_day: float = 9.5 # 0..24
var day_count: int = 1
var current_weather: String = "clear"
var _last_hour: int = 9
var _weather_timer: float = 0.0
var _shadows_enabled: bool = true


func _ready() -> void:
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_on_settings_changed)
		_on_settings_changed(SaveManager.settings)
	_apply_atmosphere()


func _process(delta: float) -> void:
	if seconds_per_game_hour <= 0.1:
		return
	time_of_day += delta / seconds_per_game_hour
	if time_of_day >= 24.0:
		time_of_day -= 24.0
		day_count += 1
	var h: int = int(floor(time_of_day))
	if h != _last_hour:
		_last_hour = h
		hour_changed.emit(h, day_count)
	_weather_timer += delta
	if _weather_timer > 90.0:
		_weather_timer = 0.0
		var next_idx: int = (WEATHER_STATES.find(current_weather) + 1) % WEATHER_STATES.size()
		set_weather(WEATHER_STATES[next_idx])
	_apply_atmosphere()


func set_weather(weather_id: String) -> void:
	if not WEATHER_STATES.has(weather_id):
		return
	current_weather = weather_id
	weather_changed.emit(current_weather)
	if has_node("/root/AmbientAudioManager"):
		AmbientAudioManager.set_environment(GlobalTravelManager.current_territory_id if has_node("/root/GlobalTravelManager") else "terraced_kingdoms", current_weather)
	_apply_atmosphere()


func set_time_of_day(hour: float) -> void:
	time_of_day = fposmod(hour, 24.0)
	_last_hour = int(floor(time_of_day))
	_apply_atmosphere()


func get_clock_string() -> String:
	var h: int = int(floor(time_of_day))
	var m: int = int(floor((time_of_day - float(h)) * 60.0))
	return "Day %d · %02d:%02d · %s" % [day_count, h, m, current_weather.replace("_", " ").capitalize()]


func _on_settings_changed(s: Dictionary) -> void:
	var preset: String = str(s.get("graphics_preset", "medium"))
	_shadows_enabled = (preset != "low")
	if sun_light != null:
		sun_light.shadow_enabled = _shadows_enabled
	_apply_atmosphere()


func _apply_atmosphere() -> void:
	# Sun elevation curve (6:00 sunrise -> 12:00 zenith -> 18:00 dusk).
	var angle: float = ((time_of_day - 6.0) / 24.0) * TAU
	var elevation: float = sin(angle)
	var is_day: bool = elevation > -0.05

	if sun_light != null:
		sun_light.rotation_degrees = Vector3(clamp(-rad_to_deg(angle) - 10.0, -85.0, 20.0), -35.0, 0.0)
		var base_energy: float = clamp(elevation * 1.45, 0.18, 1.35)
		if current_weather == "highland_rain" or current_weather == "mist":
			base_energy *= 0.72
		elif current_weather == "dust_haze":
			base_energy *= 0.85
		sun_light.light_energy = base_energy
		if is_day:
			sun_light.light_color = Color(1.0, 0.88, 0.72).lerp(Color(1.0, 0.98, 0.92), clamp(elevation, 0.0, 1.0))
		else:
			sun_light.light_color = Color(0.55, 0.65, 0.88)

	if world_env != null and world_env.environment != null:
		var env: Environment = world_env.environment
		var sky_color: Color = Color(0.11, 0.14, 0.25)
		if is_day:
			sky_color = Color(0.86, 0.62, 0.44).lerp(Color(0.56, 0.74, 0.90), clamp(elevation * 1.5, 0.0, 1.0))
		match current_weather:
			"highland_rain":
				sky_color = sky_color.lerp(Color(0.45, 0.50, 0.56), 0.45)
				env.fog_density = 0.0045
			"mist":
				sky_color = sky_color.lerp(Color(0.72, 0.76, 0.78), 0.55)
				env.fog_density = 0.0065
			"dust_haze":
				sky_color = sky_color.lerp(Color(0.82, 0.70, 0.50), 0.50)
				env.fog_density = 0.0050
			_:
				env.fog_density = 0.0018
		env.background_mode = Environment.BG_COLOR
		env.background_color = sky_color
		env.fog_light_color = sky_color
		env.ambient_light_color = sky_color
		env.ambient_light_energy = 0.62 if is_day else 0.38
		if env.sky == null:
			var sky := Sky.new()
			var sky_mat := ProceduralSkyMaterial.new()
			sky.sky_material = sky_mat
			env.sky = sky
		if env.sky != null and env.sky.sky_material is ProceduralSkyMaterial:
			var psm: ProceduralSkyMaterial = env.sky.sky_material
			psm.sky_top_color = sky_color.darkened(0.08)
			psm.sky_horizon_color = sky_color.lightened(0.12)
			psm.ground_bottom_color = Color(0.22, 0.24, 0.18)
			psm.ground_horizon_color = sky_color.darkened(0.2)
			env.background_mode = Environment.BG_SKY
