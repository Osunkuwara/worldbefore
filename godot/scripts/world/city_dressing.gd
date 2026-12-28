class_name CityDressing
extends Node3D
## Completes First City and outer hubs with paths, furniture, foliage, water,
## market stalls, lanterns, extra houses, gardens, and a framed perimeter.

var lanterns: Array[OmniLight3D] = []
var lantern_meshes: Array[MeshInstance3D] = []
var crop_nodes: Array[Node3D] = []
var restoration_nodes: Dictionary = {} # project_id -> Array[Node]
var interactables: Array = []
var _sway_time: float = 0.0


func dress_world(districts: Array, district_centers: Dictionary, territories: Array) -> Dictionary:
	lanterns.clear()
	lantern_meshes.clear()
	crop_nodes.clear()
	restoration_nodes.clear()
	interactables.clear()
	_paint_ground()
	_build_path_network(district_centers)
	_build_perimeter()
	_build_grand_square_civic()
	for d in districts:
		var did: String = str(d.get("id", ""))
		var center: Vector3 = district_centers.get(did, Vector3.ZERO)
		_dress_district(did, center, d)
	for t in territories:
		var tid: String = str(t.get("id", ""))
		if tid == "" or tid == "terraced_kingdoms":
			continue
		var hp: Dictionary = t.get("hub_position", {})
		var hub := Vector3(float(hp.get("x", 0.0)), 0.0, float(hp.get("z", 0.0)))
		_dress_outer_hub(tid, hub, t)
	_scatter_wayside()
	_build_restoration_flourishes(district_centers)
	return {
		"lanterns": lanterns.size(),
		"interactables": interactables.size(),
		"crops": crop_nodes.size(),
	}


func set_night_amount(night: float) -> void:
	var energy: float = clampf(night, 0.0, 1.0) * 1.55
	for light in lanterns:
		if is_instance_valid(light):
			light.light_energy = energy
			light.visible = energy > 0.08
	for mesh in lantern_meshes:
		if is_instance_valid(mesh) and mesh.material_override is StandardMaterial3D:
			var mat: StandardMaterial3D = mesh.material_override
			mat.emission_enabled = true
			mat.emission = Color(1.0, 0.78, 0.42) * (0.25 + night * 1.4)
			mat.emission_energy_multiplier = 0.4 + night * 1.6


func apply_restoration(project_id: String, restored: bool) -> void:
	if not restoration_nodes.has(project_id):
		return
	for node in restoration_nodes[project_id]:
		if is_instance_valid(node):
			node.visible = restored


func _process(delta: float) -> void:
	_sway_time += delta
	var i: int = 0
	for crop in crop_nodes:
		if is_instance_valid(crop):
			crop.rotation.z = sin(_sway_time * 1.6 + float(i) * 0.37) * 0.08
		i += 1


func _paint_ground() -> void:
	var grass := _mat(Color(0.38, 0.50, 0.30), 0.94)
	var earth := _mat(Color(0.46, 0.40, 0.28), 0.96)
	_box(self, "GrassCarpet", Vector3(640.0, 0.04, 640.0), Vector3(0.0, 0.02, 0.0), grass, false)
	_box(self, "CityEarth", Vector3(210.0, 0.05, 210.0), Vector3(0.0, 0.03, 0.0), earth, false)


func _build_path_network(centers: Dictionary) -> void:
	var stone := _mat(Color(0.62, 0.58, 0.50), 0.88)
	var ids: Array = centers.keys()
	for did in ids:
		var c: Vector3 = centers[did]
		if c.length() < 1.0:
			continue
		_road(c * 0.5, c.length(), atan2(c.x, c.z), 5.4, stone)
	# Cross streets linking neighbouring districts so the city reads as connected.
	var links: Array = [
		["merchant_quarter", "gardens"],
		["merchant_quarter", "outer_settlement"],
		["residential_district", "outer_settlement"],
		["residential_district", "artisan_quarter"],
		["artisan_quarter", "knowledge_district"],
		["knowledge_district", "monumental_district"],
		["monumental_district", "gardens"],
		["gardens", "merchant_quarter"],
	]
	for pair in links:
		if not centers.has(pair[0]) or not centers.has(pair[1]):
			continue
		var a: Vector3 = centers[pair[0]]
		var b: Vector3 = centers[pair[1]]
		var mid: Vector3 = (a + b) * 0.5
		var delta: Vector3 = b - a
		_road(mid, delta.length(), atan2(delta.x, delta.z), 3.6, stone)


func _road(center: Vector3, length: float, yaw: float, width: float, mat: StandardMaterial3D) -> void:
	var road := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(width, 0.07, max(length, 1.0))
	road.mesh = box
	road.material_override = mat
	road.position = Vector3(center.x, 0.06, center.z)
	road.rotation.y = yaw
	add_child(road)


func _build_perimeter() -> void:
	var hill_mat := _mat(Color(0.40, 0.46, 0.32), 0.95)
	var rock_mat := _mat(Color(0.48, 0.44, 0.38), 0.92)
	for i in range(18):
		var ang: float = float(i) / 18.0 * TAU
		var radius: float = 148.0 + float(i % 3) * 8.0
		var pos := Vector3(cos(ang) * radius, 0.0, sin(ang) * radius)
		_hill(pos, 10.0 + float(i % 4) * 2.4, 4.5 + float(i % 3), hill_mat)
		_tree(pos + Vector3(cos(ang + 0.4) * 8.0, 0.0, sin(ang + 0.4) * 8.0), 1.0 + float(i % 3) * 0.15)
	for i in range(8):
		var ang2: float = float(i) / 8.0 * TAU + 0.2
		_box(self, "TerraceWall", Vector3(18.0, 1.6, 1.1), Vector3(cos(ang2) * 118.0, 0.8, sin(ang2) * 118.0), rock_mat, true)
	# Distant landmark silhouettes
	_box(self, "FarWatch", Vector3(6.0, 16.0, 6.0), Vector3(-160.0, 8.0, -40.0), rock_mat, false)
	_box(self, "FarDome", Vector3(10.0, 8.0, 10.0), Vector3(40.0, 6.0, -168.0), _mat(Color(0.70, 0.62, 0.48), 0.86), false)


func _build_grand_square_civic() -> void:
	_fountain(Vector3(0.0, 0.0, 8.5))
	_bench(Vector3(-6.5, 0.0, 10.5), 0.2)
	_bench(Vector3(6.5, 0.0, 10.5), -0.2)
	_lantern(Vector3(-8.0, 0.0, 4.0))
	_lantern(Vector3(8.0, 0.0, 4.0))
	_lantern(Vector3(-8.0, 0.0, 12.0))
	_lantern(Vector3(8.0, 0.0, 12.0))
	_signpost(Vector3(4.5, 0.0, 14.0), "First City")
	_planter(Vector3(-10.0, 0.0, 8.0))
	_planter(Vector3(10.0, 0.0, 8.0))
	_banner(Vector3(-3.5, 0.0, -1.5), Color(0.72, 0.28, 0.22))
	_banner(Vector3(3.5, 0.0, -1.5), Color(0.22, 0.42, 0.62))
	interactables.append({
		"id": "wardrobe_mirror",
		"type": "wardrobe",
		"title": "Courtyard Mirror",
		"description": "A polished bronze mirror used by residents before civic gatherings. You can restyle your appearance here.",
		"action_hint": "open_customizer",
		"position": Vector3(-9.5, 1.2, 2.0),
	})
	_box(self, "MirrorStand", Vector3(0.7, 1.8, 0.12), Vector3(-9.5, 0.95, 1.4), _mat(Color(0.72, 0.62, 0.38), 0.28, 0.55), true)


func _dress_district(did: String, center: Vector3, data: Dictionary) -> void:
	var accent: Color = Color.html(str(data.get("accent_color", "#a89878")))
	_lantern(center + Vector3(-13.0, 0.0, 0.0))
	_lantern(center + Vector3(13.0, 0.0, 0.0))
	_lantern(center + Vector3(0.0, 0.0, 13.0))
	_bench(center + Vector3(-7.0, 0.0, 10.0), 0.0)
	_planter(center + Vector3(7.5, 0.0, 9.5))
	_crate_stack(center + Vector3(12.5, 0.0, -2.0))
	_tree(center + Vector3(-15.0, 0.0, 8.0), 1.05)
	_tree(center + Vector3(15.5, 0.0, 7.0), 0.95)
	_house(center + Vector3(-16.5, 0.0, -8.0), accent, 0.2)
	_house(center + Vector3(16.5, 0.0, -7.5), accent.darkened(0.08), -0.15)
	_fence_run(center + Vector3(0.0, 0.0, 16.5), 10.0)

	match did:
		"merchant_quarter":
			_stall(center + Vector3(-6.0, 0.0, 2.0), Color(0.18, 0.42, 0.52), "stall_merchant_a")
			_stall(center + Vector3(6.0, 0.0, 2.5), Color(0.62, 0.32, 0.22), "stall_merchant_b")
			_stall(center + Vector3(0.0, 0.0, 11.0), Color(0.72, 0.58, 0.24), "stall_merchant_c")
			_register_restore("restore_market", [
				get_node_or_null("stall_merchant_a"),
				get_node_or_null("stall_merchant_b"),
				get_node_or_null("stall_merchant_c"),
			])
		"gardens":
			_water_channel(center + Vector3(0.0, 0.0, 2.0), 16.0)
			for i in range(6):
				_crop_bed(center + Vector3(-8.0 + float(i % 3) * 8.0, 0.0, -2.0 + float(i / 3) * 6.0), i)
			_register_restore("restore_gardens", crop_nodes.duplicate())
		"residential_district":
			_well(center + Vector3(0.0, 0.0, 1.5))
			_planter(center + Vector3(-4.0, 0.0, 3.0))
			_planter(center + Vector3(4.0, 0.0, 3.0))
		"artisan_quarter":
			_crate_stack(center + Vector3(-5.0, 0.0, 3.0))
			_workbench(center + Vector3(4.5, 0.0, 3.5))
			interactables.append({
				"id": "workbench_artisan",
				"type": "workbench",
				"title": "Guild Workbench",
				"description": "Repair lantern frames, bind herb bundles, and craft simple civic tools.",
				"action_hint": "open_crafting",
				"district_id": did,
				"position": center + Vector3(4.5, 1.2, 3.5),
			})
		"knowledge_district":
			_bench(center + Vector3(0.0, 0.0, 11.5), 3.14)
			_planter(center + Vector3(-9.0, 0.0, 2.0))
		"monumental_district":
			_banner(center + Vector3(-5.0, 0.0, 4.0), Color(0.62, 0.48, 0.28))
			_banner(center + Vector3(5.0, 0.0, 4.0), Color(0.42, 0.36, 0.28))
		"outer_settlement":
			_stall(center + Vector3(-5.0, 0.0, 4.0), Color(0.55, 0.42, 0.24), "stall_outer")
			_crop_bed(center + Vector3(8.0, 0.0, 8.0), 9)
		"grand_square":
			pass

	interactables.append({
		"id": "forage_" + did,
		"type": "forage",
		"title": str(data.get("name", did)) + " forage basket",
		"description": "A small basket of local botanicals and a folded lore scrap left for curious walkers.",
		"action_hint": "forage",
		"district_id": did,
		"position": center + Vector3(-2.5, 1.1, 8.0),
	})
	_box(self, "ForageBasket", Vector3(0.45, 0.28, 0.45), center + Vector3(-2.5, 0.2, 8.0), _mat(Color(0.52, 0.38, 0.22), 0.84), false)


func _dress_outer_hub(tid: String, hub: Vector3, data: Dictionary) -> void:
	_lantern(hub + Vector3(-10.0, 0.0, 6.0))
	_lantern(hub + Vector3(10.0, 0.0, 6.0))
	_bench(hub + Vector3(-6.0, 0.0, 8.0), 0.0)
	_tree(hub + Vector3(-20.0, 0.0, 10.0), 1.1)
	_tree(hub + Vector3(20.0, 0.0, 8.0), 1.0)
	_stall(hub + Vector3(8.0, 0.0, 4.0), Color.html("#8a6a3a"), "stall_" + tid)
	_house(hub + Vector3(-22.0, 0.0, -4.0), Color(0.62, 0.52, 0.40), 0.1)
	_well(hub + Vector3(0.0, 0.0, 10.0))
	_signpost(hub + Vector3(3.0, 0.0, 12.0), str(data.get("primary_hub_name", tid)))
	for i in range(4):
		_tree(hub + Vector3(cos(float(i) * 1.5) * 28.0, 0.0, sin(float(i) * 1.5) * 28.0), 1.0)


func _scatter_wayside() -> void:
	var spots: Array[Vector3] = [
		Vector3(28, 0, 28), Vector3(-30, 0, 24), Vector3(24, 0, -30), Vector3(-26, 0, -28),
		Vector3(48, 0, -8), Vector3(-50, 0, 30), Vector3(10, 0, 48), Vector3(-8, 0, -52),
		Vector3(90, 0, 40), Vector3(-90, 0, -20), Vector3(20, 0, 100), Vector3(-40, 0, -100),
	]
	for i in range(spots.size()):
		_tree(spots[i], 0.9 + float(i % 3) * 0.12)
		if i % 2 == 0:
			_shrub(spots[i] + Vector3(2.2, 0.0, 1.4))
	# Viewpoint shrine
	_box(self, "ChimeShrine", Vector3(1.4, 2.2, 1.4), Vector3(18.0, 1.1, -18.0), _mat(Color(0.62, 0.56, 0.46), 0.8), true)
	_box(self, "ChimeRoof", Vector3(2.0, 0.18, 2.0), Vector3(18.0, 2.3, -18.0), _mat(Color(0.42, 0.28, 0.20), 0.78), false)
	interactables.append({
		"id": "chime_shrine_square",
		"type": "viewpoint",
		"title": "Wayside Chime Shrine",
		"description": "Bronze chimes stir in the breeze. From here the Grand Square, gardens, and highland terraces share one skyline.",
		"action_hint": "discover",
		"position": Vector3(18.0, 1.2, -18.0),
	})


func _register_restore(project_id: String, nodes: Array) -> void:
	var kept: Array = restoration_nodes.get(project_id, [])
	for n in nodes:
		if n != null:
			kept.append(n)
	restoration_nodes[project_id] = kept


func _build_restoration_flourishes(centers: Dictionary) -> void:
	var market: Vector3 = centers.get("merchant_quarter", Vector3(72, 0, 12))
	var gardens: Vector3 = centers.get("gardens", Vector3(62, 0, -48))
	var square: Vector3 = centers.get("grand_square", Vector3.ZERO)
	var bloom_a := _planter_node(market + Vector3(-9.0, 0.0, 6.0), "RestoreBloomA")
	var bloom_b := _planter_node(market + Vector3(9.0, 0.0, 6.0), "RestoreBloomB")
	var garden_bloom := _planter_node(gardens + Vector3(0.0, 0.0, 10.0), "RestoreGardenBloom")
	var lantern_glow := _box(self, "RestoreLanternCrown", Vector3(0.5, 0.5, 0.5), square + Vector3(0.0, 3.4, 8.5), _mat(Color(1.0, 0.82, 0.42), 0.3), false)
	_register_restore("restore_market", [bloom_a, bloom_b])
	_register_restore("restore_gardens", [garden_bloom])
	_register_restore("restore_lanterns", [lantern_glow])
	for pid in restoration_nodes.keys():
		for n in restoration_nodes[pid]:
			if is_instance_valid(n):
				n.visible = false


func _planter_node(pos: Vector3, node_name: String) -> Node3D:
	var root := Node3D.new()
	root.name = node_name
	root.position = pos
	add_child(root)
	_box(root, "Box", Vector3(1.1, 0.4, 1.1), Vector3(0.0, 0.2, 0.0), _mat(Color(0.46, 0.34, 0.24), 0.84), false)
	_sphere_mesh(root, "Bloom", 0.48, Vector3(0.0, 0.7, 0.0), _mat(Color(0.72, 0.32, 0.38), 0.7))
	return root


func _fountain(pos: Vector3) -> void:
	_cyl(self, "FountainBase", 2.2, 0.45, pos + Vector3(0.0, 0.22, 0.0), _mat(Color(0.62, 0.60, 0.56), 0.7), true)
	_cyl(self, "FountainWater", 1.7, 0.12, pos + Vector3(0.0, 0.48, 0.0), _mat(Color(0.28, 0.52, 0.62, 0.85), 0.12, 0.05), false)
	_cyl(self, "FountainSpout", 0.18, 1.1, pos + Vector3(0.0, 1.0, 0.0), _mat(Color(0.70, 0.66, 0.58), 0.55), false)


func _well(pos: Vector3) -> void:
	_cyl(self, "WellRing", 0.9, 0.7, pos + Vector3(0.0, 0.35, 0.0), _mat(Color(0.55, 0.52, 0.48), 0.82), true)
	_cyl(self, "WellWater", 0.65, 0.08, pos + Vector3(0.0, 0.55, 0.0), _mat(Color(0.24, 0.46, 0.58), 0.15), false)


func _stall(pos: Vector3, cloth: Color, node_name: String) -> void:
	var root := Node3D.new()
	root.name = node_name
	root.position = pos
	add_child(root)
	_box(root, "Counter", Vector3(2.4, 0.9, 1.2), Vector3(0.0, 0.45, 0.0), _mat(Color(0.48, 0.34, 0.22), 0.8), true)
	_box(root, "Awning", Vector3(2.8, 0.08, 1.8), Vector3(0.0, 2.05, 0.1), _mat(cloth, 0.72), false)
	_box(root, "PostL", Vector3(0.1, 2.0, 0.1), Vector3(-1.2, 1.0, 0.7), _mat(Color(0.36, 0.26, 0.16), 0.8), false)
	_box(root, "PostR", Vector3(0.1, 2.0, 0.1), Vector3(1.2, 1.0, 0.7), _mat(Color(0.36, 0.26, 0.16), 0.8), false)
	_box(root, "Goods", Vector3(0.5, 0.25, 0.4), Vector3(-0.5, 1.05, 0.0), _mat(cloth.lightened(0.2), 0.7), false)


func _house(pos: Vector3, wall: Color, yaw: float) -> void:
	var root := Node3D.new()
	root.position = pos
	root.rotation.y = yaw
	add_child(root)
	_box(root, "Walls", Vector3(5.2, 3.4, 4.4), Vector3(0.0, 1.7, 0.0), _mat(wall.lightened(0.18), 0.86), true)
	_box(root, "RoofA", Vector3(5.8, 0.18, 2.8), Vector3(0.0, 3.7, 0.9), _mat(wall.darkened(0.25), 0.8), false)
	root.get_node("RoofA").rotation.x = 0.45
	_box(root, "RoofB", Vector3(5.8, 0.18, 2.8), Vector3(0.0, 3.7, -0.9), _mat(wall.darkened(0.25), 0.8), false)
	root.get_node("RoofB").rotation.x = -0.45
	_box(root, "Door", Vector3(1.0, 1.8, 0.08), Vector3(0.0, 0.9, 2.28), _mat(Color(0.32, 0.22, 0.14), 0.74), false)
	_window(root, Vector3(-1.5, 2.0, 2.30))
	_window(root, Vector3(1.5, 2.0, 2.30))


func _window(parent: Node3D, pos: Vector3) -> void:
	_box(parent, "WindowFrame", Vector3(0.86, 0.96, 0.05), pos, _mat(Color(0.42, 0.28, 0.18), 0.7), false)
	var mi := _box(parent, "Window", Vector3(0.68, 0.76, 0.04), pos + Vector3(0.0, 0.0, 0.05), _mat(Color(0.95, 0.82, 0.48), 0.25), false)
	_box(parent, "Sill", Vector3(0.94, 0.08, 0.12), pos + Vector3(0.0, -0.52, 0.03), _mat(Color(0.42, 0.28, 0.18), 0.7), false)
	if mi.material_override is StandardMaterial3D:
		var mat: StandardMaterial3D = mi.material_override
		mat.emission_enabled = true
		mat.emission = Color(1.0, 0.78, 0.40)
		mat.emission_energy_multiplier = 0.35
		lantern_meshes.append(mi)


func _lantern(pos: Vector3) -> void:
	_cyl(self, "LanternPost", 0.06, 2.4, pos + Vector3(0.0, 1.2, 0.0), _mat(Color(0.28, 0.24, 0.20), 0.7), false)
	var lamp := _box(self, "LanternLamp", Vector3(0.28, 0.34, 0.28), pos + Vector3(0.0, 2.45, 0.0), _mat(Color(1.0, 0.82, 0.46), 0.3), false)
	if lamp.material_override is StandardMaterial3D:
		var mat: StandardMaterial3D = lamp.material_override
		mat.emission_enabled = true
		mat.emission = Color(1.0, 0.76, 0.38)
		mat.emission_energy_multiplier = 0.8
	lantern_meshes.append(lamp)
	var light := OmniLight3D.new()
	light.light_color = Color(1.0, 0.78, 0.46)
	light.light_energy = 0.0
	light.omni_range = 7.5
	light.shadow_enabled = false
	light.position = pos + Vector3(0.0, 2.4, 0.0)
	light.visible = false
	add_child(light)
	lanterns.append(light)


func _bench(pos: Vector3, yaw: float) -> void:
	var root := Node3D.new()
	root.position = pos
	root.rotation.y = yaw
	add_child(root)
	_box(root, "Seat", Vector3(1.6, 0.1, 0.42), Vector3(0.0, 0.42, 0.0), _mat(Color(0.42, 0.30, 0.20), 0.8), true)
	_box(root, "Back", Vector3(1.6, 0.45, 0.08), Vector3(0.0, 0.68, -0.18), _mat(Color(0.42, 0.30, 0.20), 0.8), false)


func _planter(pos: Vector3) -> void:
	_box(self, "PlanterBox", Vector3(0.9, 0.4, 0.9), pos + Vector3(0.0, 0.2, 0.0), _mat(Color(0.46, 0.34, 0.24), 0.84), true)
	_sphere_mesh(self, "PlanterBush", 0.38, pos + Vector3(0.0, 0.62, 0.0), _mat(Color(0.28, 0.50, 0.28), 0.86))


func _crate_stack(pos: Vector3) -> void:
	_box(self, "CrateA", Vector3(0.7, 0.55, 0.7), pos + Vector3(0.0, 0.28, 0.0), _mat(Color(0.50, 0.36, 0.22), 0.84), true)
	_box(self, "CrateB", Vector3(0.55, 0.45, 0.55), pos + Vector3(0.15, 0.78, 0.05), _mat(Color(0.46, 0.32, 0.20), 0.84), false)


func _workbench(pos: Vector3) -> void:
	_box(self, "BenchTop", Vector3(1.8, 0.12, 0.8), pos + Vector3(0.0, 0.85, 0.0), _mat(Color(0.44, 0.32, 0.20), 0.78), true)
	_box(self, "BenchLegL", Vector3(0.1, 0.8, 0.1), pos + Vector3(-0.7, 0.4, 0.25), _mat(Color(0.34, 0.24, 0.16), 0.8), false)
	_box(self, "BenchLegR", Vector3(0.1, 0.8, 0.1), pos + Vector3(0.7, 0.4, 0.25), _mat(Color(0.34, 0.24, 0.16), 0.8), false)


func _signpost(pos: Vector3, _label: String) -> void:
	_cyl(self, "SignPost", 0.06, 1.8, pos + Vector3(0.0, 0.9, 0.0), _mat(Color(0.34, 0.24, 0.16), 0.8), false)
	_box(self, "SignBoard", Vector3(1.1, 0.4, 0.08), pos + Vector3(0.0, 1.7, 0.0), _mat(Color(0.62, 0.50, 0.30), 0.76), false)


func _banner(pos: Vector3, col: Color) -> void:
	_cyl(self, "BannerPole", 0.05, 3.2, pos + Vector3(0.0, 1.6, 0.0), _mat(Color(0.30, 0.24, 0.18), 0.7), false)
	_box(self, "BannerCloth", Vector3(0.08, 1.1, 0.7), pos + Vector3(0.08, 2.3, 0.0), _mat(col, 0.74), false)


func _fence_run(pos: Vector3, width: float) -> void:
	_box(self, "Fence", Vector3(width, 0.7, 0.08), pos + Vector3(0.0, 0.4, 0.0), _mat(Color(0.40, 0.30, 0.20), 0.82), true)


func _water_channel(pos: Vector3, length: float) -> void:
	_box(self, "Channel", Vector3(1.6, 0.10, length), pos + Vector3(0.0, 0.07, 0.0), _mat(Color(0.28, 0.58, 0.66, 0.92), 0.12, 0.05), false)
	_box(self, "ChannelLipL", Vector3(0.18, 0.16, length), pos + Vector3(-0.9, 0.08, 0.0), _mat(Color(0.58, 0.54, 0.46), 0.84), false)
	_box(self, "ChannelLipR", Vector3(0.18, 0.16, length), pos + Vector3(0.9, 0.08, 0.0), _mat(Color(0.58, 0.54, 0.46), 0.84), false)


func _crop_bed(pos: Vector3, idx: int) -> void:
	var bed := Node3D.new()
	bed.name = "CropBed_%d" % idx
	bed.position = pos
	add_child(bed)
	_box(bed, "Soil", Vector3(2.4, 0.16, 1.4), Vector3(0.0, 0.08, 0.0), _mat(Color(0.36, 0.26, 0.16), 0.94), false)
	for i in range(5):
		var crop := Node3D.new()
		crop.position = Vector3(-0.9 + float(i) * 0.45, 0.16, 0.0)
		bed.add_child(crop)
		_cyl(crop, "Stem", 0.03, 0.45, Vector3(0.0, 0.22, 0.0), _mat(Color(0.28, 0.48, 0.22), 0.8), false)
		_sphere_mesh(crop, "Bloom", 0.10, Vector3(0.0, 0.48, 0.0), _mat(Color(0.78, 0.42 + float(i) * 0.04, 0.28), 0.7))
		crop_nodes.append(crop)
	interactables.append({
		"id": "garden_plot_%d" % idx,
		"type": "garden_plot",
		"title": "Community garden plot",
		"description": "Tend, water, or harvest this civic bed. Healthy plots help restore the Gardens.",
		"action_hint": "garden",
		"plot_index": idx,
		"district_id": "gardens",
		"position": pos + Vector3(0.0, 1.1, 0.0),
	})


func _tree(pos: Vector3, scale_f: float) -> void:
	var root := Node3D.new()
	root.position = pos
	root.scale = Vector3.ONE * scale_f
	add_child(root)
	_cyl(root, "Trunk", 0.16, 1.8, Vector3(0.0, 0.9, 0.0), _mat(Color(0.34, 0.24, 0.16), 0.86), true)
	_sphere_mesh(root, "CanopyA", 1.15, Vector3(0.0, 2.3, 0.0), _mat(Color(0.26, 0.46, 0.24), 0.88))
	_sphere_mesh(root, "CanopyB", 0.85, Vector3(0.45, 2.6, 0.15), _mat(Color(0.30, 0.52, 0.26), 0.86))
	_sphere_mesh(root, "CanopyC", 0.70, Vector3(-0.40, 2.5, -0.2), _mat(Color(0.22, 0.42, 0.22), 0.88))


func _shrub(pos: Vector3) -> void:
	_sphere_mesh(self, "Shrub", 0.55, pos + Vector3(0.0, 0.4, 0.0), _mat(Color(0.28, 0.46, 0.24), 0.88))


func _hill(pos: Vector3, radius: float, height: float, mat: StandardMaterial3D) -> void:
	var mi := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = radius
	sph.height = height * 2.0
	sph.radial_segments = 10
	sph.rings = 5
	mi.mesh = sph
	mi.material_override = mat
	mi.position = pos + Vector3(0.0, height * 0.15, 0.0)
	add_child(mi)


func _mat(color: Color, roughness: float, metallic: float = 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	mat.metallic = metallic
	if color.a < 0.99:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return mat


func _box(parent: Node3D, node_name: String, size: Vector3, pos: Vector3, mat: StandardMaterial3D, collide: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	if collide:
		var sb := StaticBody3D.new()
		sb.position = pos
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = size
		cs.shape = shape
		sb.add_child(cs)
		parent.add_child(sb)
	return mi


func _cyl(parent: Node3D, node_name: String, radius: float, height: float, pos: Vector3, mat: StandardMaterial3D, collide: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = 10
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	if collide:
		var sb := StaticBody3D.new()
		sb.position = pos
		var cs := CollisionShape3D.new()
		var shape := CylinderShape3D.new()
		shape.radius = radius
		shape.height = height
		cs.shape = shape
		sb.add_child(cs)
		parent.add_child(sb)
	return mi


func _sphere_mesh(parent: Node3D, node_name: String, radius: float, pos: Vector3, mat: StandardMaterial3D) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 8
	mesh.rings = 4
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi
