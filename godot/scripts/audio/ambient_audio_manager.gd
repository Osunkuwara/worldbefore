extends Node
## Offline regional ambient soundscape & SFX manager (100% local assets, zero network streaming).
## Loads compact OGG ambient loops for all 7 territories + WAV cues for UI/portal/footsteps,
## with smooth dual-player crossfading and graceful headless Dummy driver handling.

signal stream_switched(region_id: String, stream_path: String)

const TERRITORY_IDS: Array[String] = [
	"terraced_kingdoms",
	"maritime_republics",
	"imperial_cities",
	"great_exchange",
	"sacred_territories",
	"ancestral_republics",
	"sealed_territories",
]

const SFX_PATHS: Dictionary = {
	"ui_chime": "res://assets/audio/sfx_ui_chime.wav",
	"portal": "res://assets/audio/sfx_portal_transition.wav",
	"footstep": "res://assets/audio/sfx_footstep.wav",
}

var current_weather: String = "clear"
var current_region: String = "terraced_kingdoms"
var current_hour: int = 9
var master_volume: float = 0.75
var ambient_volume: float = 0.65
var sfx_volume: float = 0.75
var muted: bool = false
var is_headless_driver: bool = false

var _regional_streams: Dictionary = {} # territory_id -> AudioStream
var _sfx_streams: Dictionary = {}      # key -> AudioStream
var _player_a: AudioStreamPlayer = null
var _player_b: AudioStreamPlayer = null
var _sfx_player: AudioStreamPlayer = null
var _bed_player: AudioStreamPlayer = null
var _harvest_stream: AudioStreamWAV = null
var _rain_stream: AudioStreamWAV = null
var _birds_stream: AudioStreamWAV = null
var _active_slot: int = 0
var _crossfade_tween: Tween = null


func _ready() -> void:
	is_headless_driver = AudioServer.get_driver_name().to_lower().contains("dummy")
	_player_a = AudioStreamPlayer.new()
	_player_a.name = "AmbientLoopPlayerA"
	add_child(_player_a)

	_player_b = AudioStreamPlayer.new()
	_player_b.name = "AmbientLoopPlayerB"
	add_child(_player_b)

	_sfx_player = AudioStreamPlayer.new()
	_sfx_player.name = "SFXPlayer"
	add_child(_sfx_player)

	_bed_player = AudioStreamPlayer.new()
	_bed_player.name = "WeatherBedPlayer"
	add_child(_bed_player)

	_harvest_stream = _synth_chime(740.0, 0.22)
	_rain_stream = _synth_noise(0.55, 1.6, true)
	_birds_stream = _synth_chime(1180.0, 0.18)

	_preload_offline_streams()
	if has_node("/root/SaveManager"):
		SaveManager.settings_changed.connect(_on_settings_changed)
		_on_settings_changed(SaveManager.settings)
	set_environment(current_region, current_weather)


func _preload_offline_streams() -> void:
	_regional_streams.clear()
	for tid in TERRITORY_IDS:
		var path: String = "res://assets/audio/ambient_%s.ogg" % tid
		if ResourceLoader.exists(path):
			var s: Resource = load(path)
			if s is AudioStream:
				if s is AudioStreamOggVorbis:
					(s as AudioStreamOggVorbis).loop = true
				_regional_streams[tid] = s
	_sfx_streams.clear()
	for k in SFX_PATHS.keys():
		var spath: String = str(SFX_PATHS[k])
		if ResourceLoader.exists(spath):
			var rs: Resource = load(spath)
			if rs is AudioStream:
				_sfx_streams[k] = rs


func get_loaded_stream_stats() -> Dictionary:
	return {
		"regional_loops_loaded": _regional_streams.size(),
		"sfx_cues_loaded": _sfx_streams.size(),
		"current_region": current_region,
		"current_weather": current_weather,
		"headless_dummy": is_headless_driver,
	}


func get_loaded_region_stream(region_id: String) -> AudioStream:
	return _regional_streams.get(region_id, null)


func set_time_mood(hour: int) -> void:
	current_hour = hour
	var pitch: float = 0.96 if (hour < 6 or hour >= 20) else 1.0
	if _player_a != null:
		_player_a.pitch_scale = pitch
	if _player_b != null:
		_player_b.pitch_scale = pitch


func set_environment(region_id: String, weather_state: String) -> void:
	var region_changed: bool = (region_id != current_region)
	current_region = region_id
	current_weather = weather_state
	_apply_volume()

	var target_stream: AudioStream = _regional_streams.get(region_id, null)
	if target_stream == null:
		return
	var active_p: AudioStreamPlayer = _player_a if _active_slot == 0 else _player_b
	var next_p: AudioStreamPlayer = _player_b if _active_slot == 0 else _player_a
	if active_p == null or next_p == null:
		return

	if active_p.stream == target_stream and (active_p.playing or is_headless_driver):
		return

	var target_db: float = linear_to_db(max(0.0001, ambient_volume))
	if current_weather == "highland_rain" or current_weather == "mist":
		target_db -= 1.5
	next_p.stream = target_stream
	next_p.volume_db = -36.0 if (region_changed and not is_headless_driver) else target_db
	next_p.pitch_scale = 0.96 if (current_hour < 6 or current_hour >= 20) else 1.0
	if not is_headless_driver:
		next_p.play()
		if _crossfade_tween != null:
			_crossfade_tween.kill()
		_crossfade_tween = create_tween()
		_crossfade_tween.set_parallel(true)
		_crossfade_tween.tween_property(next_p, "volume_db", target_db, 1.2)
		if active_p.playing:
			_crossfade_tween.tween_property(active_p, "volume_db", -40.0, 1.2)
	else:
		active_p.stop()
	_active_slot = 1 - _active_slot
	stream_switched.emit(region_id, "res://assets/audio/ambient_%s.ogg" % region_id)


func play_ui_chime(pitch_scale: float = 1.0) -> void:
	_play_sfx("ui_chime", pitch_scale)


func play_portal_cue() -> void:
	_play_sfx("portal", 1.0)


func play_footstep(pitch_scale: float = 1.0) -> void:
	_play_sfx("footstep", pitch_scale)


func play_harvest_cue() -> void:
	_play_generated(_harvest_stream, 1.0)


func set_weather_bed(weather_state: String, hour: float) -> void:
	if _bed_player == null or muted:
		return
	var night: bool = hour < 6.0 or hour >= 20.0
	var target: AudioStreamWAV = null
	if weather_state == "highland_rain":
		target = _rain_stream
	elif not night:
		target = _birds_stream
	if target == null:
		if _bed_player.playing:
			_bed_player.stop()
		return
	if _bed_player.stream != target:
		_bed_player.stream = target
		_bed_player.volume_db = linear_to_db(max(0.0001, ambient_volume * 0.35))
		if not is_headless_driver:
			_bed_player.play()


func _play_generated(stream: AudioStreamWAV, pitch_scale: float) -> void:
	if muted or _sfx_player == null or stream == null:
		return
	_sfx_player.stream = stream
	_sfx_player.pitch_scale = clampf(pitch_scale, 0.75, 1.35)
	_sfx_player.volume_db = linear_to_db(max(0.0001, sfx_volume))
	if not is_headless_driver:
		_sfx_player.play()


func _synth_chime(freq: float, seconds: float) -> AudioStreamWAV:
	var rate: int = 22050
	var frames: int = int(float(rate) * seconds)
	var data := PackedByteArray()
	data.resize(frames * 2)
	for i in range(frames):
		var t: float = float(i) / float(rate)
		var env: float = exp(-t * 8.0)
		var sample: float = sin(TAU * freq * t) * env * 0.35
		var s16: int = int(clamp(sample, -1.0, 1.0) * 32767.0)
		data[i * 2] = s16 & 0xFF
		data[i * 2 + 1] = (s16 >> 8) & 0xFF
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.stereo = false
	stream.data = data
	return stream


func _synth_noise(volume: float, seconds: float, loop: bool) -> AudioStreamWAV:
	var rate: int = 16000
	var frames: int = int(float(rate) * seconds)
	var data := PackedByteArray()
	data.resize(frames * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 17
	for i in range(frames):
		var sample: float = (rng.randf() * 2.0 - 1.0) * volume * 0.18
		var s16: int = int(clamp(sample, -1.0, 1.0) * 32767.0)
		data[i * 2] = s16 & 0xFF
		data[i * 2 + 1] = (s16 >> 8) & 0xFF
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.stereo = false
	stream.data = data
	if loop:
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = frames
	return stream


func _play_sfx(key: String, pitch_scale: float = 1.0) -> void:
	if muted or _sfx_player == null:
		return
	var st: AudioStream = _sfx_streams.get(key, null)
	if st == null:
		return
	_sfx_player.stream = st
	_sfx_player.pitch_scale = clampf(pitch_scale, 0.75, 1.35)
	_sfx_player.volume_db = linear_to_db(max(0.0001, sfx_volume))
	if not is_headless_driver:
		_sfx_player.play()


func _on_settings_changed(s: Dictionary) -> void:
	master_volume = clampf(float(s.get("master_volume", 0.75)), 0.0, 1.0)
	ambient_volume = clampf(float(s.get("ambient_volume", 0.65)), 0.0, 1.0)
	sfx_volume = clampf(float(s.get("sfx_volume", 0.75)), 0.0, 1.0)
	muted = bool(s.get("muted", false))
	_apply_volume()


func _apply_volume() -> void:
	var bus_idx: int = AudioServer.get_bus_index("Master")
	if bus_idx >= 0:
		AudioServer.set_bus_mute(bus_idx, muted)
		AudioServer.set_bus_volume_db(bus_idx, linear_to_db(max(0.0001, master_volume)))
	var active_p: AudioStreamPlayer = _player_a if _active_slot == 0 else _player_b
	if active_p != null:
		active_p.volume_db = linear_to_db(max(0.0001, ambient_volume))

