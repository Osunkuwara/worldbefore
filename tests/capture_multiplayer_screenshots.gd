extends SceneTree
## Captures Online UI, two human players in First City, invite, and private chat.

const OUT_DIR: String = "/opt/cursor/artifacts"


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute(OUT_DIR)
	DisplayServer.window_set_size(Vector2i(1280, 720))
	var packed: PackedScene = load("res://scenes/main.tscn")
	var main_node: Node = packed.instantiate()
	root.add_child(main_node)
	await _frames(8)

	var hud = main_node.get_node("MobileTouchHUD")
	var player = main_node.get_node("Player")
	var day = main_node.get_node("DayNightWeather")
	hud.dismiss_title()
	player.apply_appearance({
		"skin": 2,
		"hair_style": "braids",
		"hair_color": 1,
		"headwear": "none",
		"accessory": "satchel",
		"outfit": "apron",
		"primary": 2,
		"accent": 3,
		"silhouette": "slight",
	})
	player.apply_camera_mode("third_person")
	day.set_time_of_day(11.0)
	day.set_weather("clear")
	_place_player(player, Vector3(0.2, 0.2, 12.4), 0.2)

	var online = root.get_node("OnlineSession")
	online.display_name = "Amina"
	online.relay_url = "ws://127.0.0.1:8765/ws"
	online.room_code = "grand-square"
	hud.open_online()
	await _frames(8)
	_save_shot("mp_01_online_panel")

	online.bind_local_appearance(player.appearance)
	online.connect_to_relay("ws://127.0.0.1:8765/ws", "Amina", "grand-square")
	await _wait_ms(4000, func(): return online.is_online())
	await _frames(4)
	hud.open_online()
	await _frames(4)
	_save_shot("mp_02_online_connected")

	hud.close_all_panels()
	await _wait_ms(8000, func(): return not online.roster.is_empty())
	_place_player(player, Vector3(0.4, 0.2, 11.2), 0.15)
	if player.tp_arm != null:
		player.tp_arm.spring_length = 5.2
	await _frames(8)
	_save_shot("mp_03_two_players_plaza")

	await _wait_ms(12000, func(): return not online.pending_invite.is_empty() or not online.active_chat.is_empty())
	await _frames(3)
	_save_shot("mp_04_private_invite")

	if not online.pending_invite.is_empty():
		online.respond_invite(str(online.pending_invite.get("invite_id", "")), true)
	await _wait_ms(5000, func(): return not online.active_chat.is_empty())
	await _frames(6)
	_save_shot("mp_05_private_chat")

	print("MULTIPLAYER_SCREENSHOTS_DONE online=", online.status_label(), " roster=", online.roster.size())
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


func _wait_ms(timeout_ms: int, pred: Callable) -> void:
	var start: int = Time.get_ticks_msec()
	while Time.get_ticks_msec() - start < timeout_ms:
		if pred.call():
			return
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
