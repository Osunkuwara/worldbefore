class_name CharacterCustomizerPanel
extends PanelContainer
## Touch-friendly character customizer with a live rotating 3D human preview.

signal closed()
signal appearance_confirmed(appearance: Dictionary)

var appearance: Dictionary = AppearanceCatalog.default_player_appearance()
var _preview_root: Node3D
var _figure_host: Node3D
var _viewport: SubViewport
var _built: Dictionary = {}
var _spin: float = 0.55
var _status: Label
var _confirm_label: String = "Begin Journey"


func _ready() -> void:
	visible = false
	_build_ui()
	set_process(false)


func open_customizer(current: Dictionary = {}, confirm_text: String = "Begin Journey") -> void:
	appearance = AppearanceCatalog.sanitize(current if not current.is_empty() else AppearanceCatalog.default_player_appearance())
	_confirm_label = confirm_text
	_rebuild_preview()
	visible = true
	set_process(true)


func close_panel() -> void:
	visible = false
	set_process(false)
	closed.emit()


func _process(delta: float) -> void:
	_spin += delta * 0.55
	if _figure_host != null:
		_figure_host.rotation.y = _spin


func _build_ui() -> void:
	anchor_left = 0.05
	anchor_right = 0.95
	anchor_top = 0.16
	anchor_bottom = 0.985
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.10, 0.09, 0.08, 0.97)
	style.border_color = Color(0.78, 0.62, 0.34, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(12)
	style.set_content_margin_all(12)
	add_theme_stylebox_override("panel", style)

	var root := HBoxContainer.new()
	root.add_theme_constant_override("separation", 12)
	add_child(root)

	var preview_box := VBoxContainer.new()
	preview_box.custom_minimum_size = Vector2(280, 0)
	preview_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(preview_box)

	var preview_title := Label.new()
	preview_title.text = "Your Traveller"
	preview_title.add_theme_font_size_override("font_size", 20)
	preview_box.add_child(preview_title)

	var vp_container := SubViewportContainer.new()
	vp_container.stretch = true
	vp_container.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vp_container.custom_minimum_size = Vector2(260, 240)
	preview_box.add_child(vp_container)

	_viewport = SubViewport.new()
	_viewport.size = Vector2i(320, 420)
	_viewport.transparent_bg = false
	_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_viewport.own_world_3d = true
	vp_container.add_child(_viewport)

	_preview_root = Node3D.new()
	_viewport.add_child(_preview_root)
	var cam := Camera3D.new()
	cam.position = Vector3(1.15, 1.05, 3.15)
	cam.look_at_from_position(cam.position, Vector3(0.0, 0.88, 0.0), Vector3.UP)
	cam.fov = 40.0
	_preview_root.add_child(cam)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-35.0, 40.0, 0.0)
	light.light_energy = 1.2
	_preview_root.add_child(light)
	var fill := OmniLight3D.new()
	fill.position = Vector3(-1.2, 1.6, 1.4)
	fill.light_energy = 0.55
	fill.omni_range = 6.0
	_preview_root.add_child(fill)
	var floor_mi := MeshInstance3D.new()
	var floor_mesh := CylinderMesh.new()
	floor_mesh.top_radius = 0.7
	floor_mesh.bottom_radius = 0.7
	floor_mesh.height = 0.06
	floor_mi.mesh = floor_mesh
	floor_mi.position = Vector3(0.0, 0.0, 0.0)
	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_color = Color(0.42, 0.36, 0.28)
	floor_mi.material_override = floor_mat
	_preview_root.add_child(floor_mi)
	_figure_host = Node3D.new()
	_preview_root.add_child(_figure_host)

	var options := VBoxContainer.new()
	options.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_child(options)

	var header := HBoxContainer.new()
	options.add_child(header)
	var title := Label.new()
	title.text = "Character Customizer"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 22)
	header.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(96, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	_status = Label.new()
	_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_status.add_theme_color_override("font_color", Color(0.86, 0.80, 0.68))
	options.add_child(_status)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	options.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 4)
	scroll.add_child(list)

	_add_cycle_row(list, "Skin", "skin", AppearanceCatalog.SKIN_LABELS)
	_add_cycle_row(list, "Hair", "hair_style", AppearanceCatalog.HAIR_STYLE_LABELS, AppearanceCatalog.HAIR_STYLES)
	_add_cycle_row(list, "Hair colour", "hair_color", AppearanceCatalog.HAIR_COLOR_LABELS)
	_add_cycle_row(list, "Headwear", "headwear", AppearanceCatalog.HEADWEAR_LABELS, AppearanceCatalog.HEADWEAR)
	_add_cycle_row(list, "Accessory", "accessory", AppearanceCatalog.ACCESSORY_LABELS, AppearanceCatalog.ACCESSORIES)
	_add_cycle_row(list, "Outfit", "outfit", AppearanceCatalog.OUTFIT_LABELS, AppearanceCatalog.OUTFITS)
	_add_cycle_row(list, "Primary cloth", "primary", AppearanceCatalog.CLOTH_LABELS)
	_add_cycle_row(list, "Accent cloth", "accent", AppearanceCatalog.CLOTH_LABELS)
	_add_cycle_row(list, "Silhouette", "silhouette", AppearanceCatalog.SILHOUETTE_LABELS, AppearanceCatalog.SILHOUETTES)

	var confirm := Button.new()
	confirm.text = "Confirm Appearance"
	confirm.custom_minimum_size = Vector2(0, 48)
	confirm.pressed.connect(func():
		appearance_confirmed.emit(appearance.duplicate(true))
		close_panel()
	)
	options.add_child(confirm)


func _add_cycle_row(parent: Control, label: String, key: String, labels: Array, values: Array = []) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	parent.add_child(row)
	var name_l := Label.new()
	name_l.text = label
	name_l.custom_minimum_size = Vector2(120, 44)
	row.add_child(name_l)
	var prev := Button.new()
	prev.text = "<"
	prev.custom_minimum_size = Vector2(52, 44)
	row.add_child(prev)
	var value_l := Label.new()
	value_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	value_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	row.add_child(value_l)
	var next := Button.new()
	next.text = ">"
	next.custom_minimum_size = Vector2(52, 44)
	row.add_child(next)
	var refresh := func():
		value_l.text = _label_for(key, labels, values)
		_status.text = "Skin, hair, clothing, and silhouette update live on the preview."
	prev.pressed.connect(func():
		_cycle(key, -1, labels, values)
		refresh.call()
		_rebuild_preview()
	)
	next.pressed.connect(func():
		_cycle(key, 1, labels, values)
		refresh.call()
		_rebuild_preview()
	)
	refresh.call()


func _label_for(key: String, labels: Array, values: Array) -> String:
	if values.is_empty():
		var idx: int = clampi(int(appearance.get(key, 0)), 0, labels.size() - 1)
		return str(labels[idx])
	var cur: String = str(appearance.get(key, values[0]))
	var i: int = values.find(cur)
	if i < 0:
		i = 0
	return str(labels[i])


func _cycle(key: String, dir: int, labels: Array, values: Array) -> void:
	if values.is_empty():
		var idx: int = posmod(int(appearance.get(key, 0)) + dir, labels.size())
		appearance[key] = idx
	else:
		var cur: String = str(appearance.get(key, values[0]))
		var i: int = values.find(cur)
		if i < 0:
			i = 0
		appearance[key] = values[posmod(i + dir, values.size())]
	appearance = AppearanceCatalog.sanitize(appearance)


func _rebuild_preview() -> void:
	if _figure_host == null:
		return
	_built = HumanFigureBuilder.rebuild_into(_figure_host, appearance, HumanFigureBuilder.LOD_FULL)
	var anim := HumanAnimator.new()
	anim.name = "PreviewAnimator"
	_figure_host.add_child(anim)
	anim.bind(_built)
	anim.play_action("idle")
