extends SceneTree
## Captures in-engine screenshots of the flagship overhaul for review artifacts.

const OUT_DIR: String = "/opt/cursor/artifacts"


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute(OUT_DIR)
	DisplayServer.window_set_size(Vector2i(1280, 720))
	var packed: PackedScene = load("res://scenes/main.tscn")
	var main_node: Node = packed.instantiate()
	root.add_child(main_node)
	await _frames(12)

	var hud = main_node.get_node("MobileTouchHUD")
	var player = main_node.get_node("Player")
	var day = main_node.get_node("DayNightWeather")
	var npc_mgr = main_node.get_node("NPCManager")
	var builder = main_node.get_node("FirstCityBuilder")

	hud.show_title()
	await _frames(6)
	_save_shot("01_title_screen")

	hud.dismiss_title()
	hud.open_customizer()
	await _frames(10)
	_save_shot("02_customizer_preview")

	hud.close_all_panels()
	_place_player(player, Vector3(1.2, 0.2, 11.2), 0.15)
	player.apply_camera_mode("third_person")
	if player.tp_arm != null:
		player.tp_arm.spring_length = 2.4
	day.set_time_of_day(10.5)
	day.set_weather("clear")
	await _frames(8)
	_save_shot("03_player_closeup")

	if player.tp_arm != null:
		player.tp_arm.spring_length = 4.8
	var npc = npc_mgr.get_npc_by_id("npc_01")
	if npc != null:
		_place_player(player, npc.global_position + Vector3(2.4, 0.2, 3.2), 0.0)
		player.rotation.y = atan2(npc.global_position.x - player.global_position.x, npc.global_position.z - player.global_position.z)
	await _frames(8)
	_save_shot("04_npc_midshot")

	_place_player(player, Vector3(0.0, 0.2, 18.0), 0.0)
	day.set_time_of_day(11.0)
	await _frames(8)
	_save_shot("05_plaza_daylight")

	_place_player(player, Vector3(3.5, 0.2, 16.5), 0.0)
	day.set_time_of_day(19.2)
	if builder.dressing != null:
		builder.dressing.set_night_amount(1.0)
	await _frames(8)
	_save_shot("06_plaza_dusk_lanterns")

	day.set_time_of_day(9.5)
	_place_player(player, Vector3(-3.0, 0.2, 11.5), 0.0)
	hud.show_feedback("Objective: Meet Damaris Osei")
	hud.update_objective_hud(player.global_position)
	await _frames(6)
	_save_shot("07_gameplay_objectives")

	if npc != null:
		hud.open_dialogue(npc)
	await _frames(6)
	_save_shot("08_dialogue_mobile")

	hud.close_all_panels()
	_place_player(player, Vector3(70.0, 0.2, -40.0), -0.6)
	day.set_time_of_day(16.4)
	day.set_weather("breeze")
	await _frames(8)
	_save_shot("09_gardens_district")

	print("SCREENSHOTS_DONE")
	quit()


func _place_player(player: Node3D, pos: Vector3, yaw: float) -> void:
	player.global_position = pos
	player.rotation = Vector3(0.0, yaw, 0.0)
	var pivot: Node3D = player.get_node_or_null("CameraPivot")
	if pivot != null:
		pivot.rotation = Vector3(-0.18, 0.0, 0.0)


func _frames(count: int) -> void:
	for i in range(count):
		await process_frame


func _save_shot(shot_name: String) -> void:
	var tex: ViewportTexture = root.get_viewport().get_texture()
	if tex == null:
		printerr("No viewport texture for ", shot_name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("Failed to capture ", shot_name)
		return
	var path: String = OUT_DIR.path_join(shot_name + ".png")
	var err: Error = img.save_png(path)
	print("SAVED ", path, " err=", err, " size=", img.get_width(), "x", img.get_height())
