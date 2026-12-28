class_name FirstCityBuilder
extends Node3D
## Procedurally builds all 8 First City districts (with authored explorable landmark interiors)
## and delegates the 6 outer territories to TerritorySettlementBuilder (settlement_m3).

const DISTRICTS_PATH: String = "res://data/first_city_districts.json"
const TERRITORIES_PATH: String = "res://data/territories.json"

var age: ArchitecturalGrammarEngine = ArchitecturalGrammarEngine.new()
var interior_builder: InteriorBuilder = InteriorBuilder.new()
var settlement_builder: TerritorySettlementBuilder = null
var districts_data: Array = []
var interactables: Array = []
var age_validations: Array = []
var age_budget_summary: Dictionary = {}
var interiors: Dictionary = {} # district_id -> interior metadata dict
var outer_interiors: Dictionary = {} # territory_id -> interior metadata dict
var interior_portals: Array = []
var district_centers: Dictionary = {}
var dressing: CityDressing = null
var territories_data: Array = []


## Milestone 4: example authored GLB overrides for First City landmarks.
## Keys are the structure names AGE receives ("Landmark_<district_id>" or
## "Neighbourhood_<district_id>_<0|1>"). The examples stay commented because no
## GLB files ship with the project yet; even if uncommented, a missing or
## unloadable file falls back to the procedural AGE building. Loaded overrides
## receive collision via AGE.ensure_glb_collision(). See docs/GLB_OVERRIDES.md.
func _register_glb_overrides() -> void:
	# age.register_glb_override("Landmark_grand_square", "res://assets/models/council_rotunda.glb")
	# age.register_glb_override("Landmark_knowledge_district", "res://assets/models/great_archive_reading_hall.glb")
	# age.register_glb_override("Landmark_gardens", "res://assets/models/hydrological_pavilion.glb")
	pass


func build_all() -> Dictionary:
	_register_glb_overrides()
	interactables.clear()
	age_validations.clear()
	interiors.clear()
	outer_interiors.clear()
	interior_portals.clear()
	district_centers.clear()
	if has_node("/root/SaveManager"):
		age.set_graphics_quality(str(SaveManager.settings.get("graphics_preset", "medium")))
	_build_ground()
	_load_and_build_first_city()
	_load_and_build_outer_hubs()
	_dress_world()
	age_budget_summary = age.get_budget_summary(age_validations)
	return {
		"districts_built": districts_data.size(),
		"interiors_built": interiors.size(),
		"outer_settlements_built": settlement_builder.settlements.size() if settlement_builder != null else 0,
		"outer_interiors_built": outer_interiors.size(),
		"structures_validated": age_validations.size(),
		"interactables_count": interactables.size(),
		"all_budgets_ok": bool(age_budget_summary.get("all_ok", false)),
		"budget_summary": age_budget_summary,
	}


func get_interior_count() -> int:
	return interiors.size()


func get_outer_interior_count() -> int:
	return outer_interiors.size()


func get_total_interior_count() -> int:
	return interiors.size() + outer_interiors.size()


func get_interior(district_id: String) -> Dictionary:
	if interiors.has(district_id):
		return interiors[district_id]
	if district_id.begins_with("outer_"):
		var tid: String = district_id.substr(6)
		return outer_interiors.get(tid, {})
	if outer_interiors.has(district_id):
		return outer_interiors[district_id]
	return {}


func get_outer_settlement_summary(territory_id: String) -> Dictionary:
	if settlement_builder == null:
		return {}
	return settlement_builder.get_settlement_summary(territory_id)


func get_district_center(district_id: String) -> Vector3:
	return district_centers.get(district_id, Vector3.ZERO)


func _build_ground() -> void:
	var ground_mat := StandardMaterial3D.new()
	ground_mat.albedo_color = Color(0.42, 0.50, 0.32)
	ground_mat.roughness = 0.96
	var plaza_tex: Dictionary = age.get_family_textures("plaza_stone")
	if plaza_tex["albedo"] != null:
		ground_mat.albedo_texture = plaza_tex["albedo"]
		ground_mat.uv1_triplanar = true
		ground_mat.uv1_scale = Vector3(0.08, 0.08, 0.08)

	var mi := MeshInstance3D.new()
	mi.name = "WorldGround"
	var box := BoxMesh.new()
	box.size = Vector3(680.0, 1.0, 680.0)
	mi.mesh = box
	mi.material_override = ground_mat
	mi.position = Vector3(0.0, -0.5, 0.0)
	add_child(mi)

	var sb := StaticBody3D.new()
	sb.position = Vector3(0.0, -0.5, 0.0)
	var cs := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(680.0, 1.0, 680.0)
	cs.shape = shape
	sb.add_child(cs)
	add_child(sb)


func _load_and_build_first_city() -> void:
	var file: FileAccess = FileAccess.open(DISTRICTS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	districts_data = parsed.get("districts", [])
	territories_data = []

	var road_mat: StandardMaterial3D = age.get_plaza_material().duplicate()
	road_mat.albedo_color = Color(0.78, 0.74, 0.66)

	for d in districts_data:
		var c: Dictionary = d.get("center", {})
		var center := Vector3(float(c.get("x", 0.0)), float(c.get("y", 0.0)), float(c.get("z", 0.0)))
		var did: String = str(d.get("id", "district"))
		var dname: String = str(d.get("name", did))
		var fams: Array = d.get("architectural_families", ["african_monumental"])
		district_centers[did] = center

		var d_node := Node3D.new()
		d_node.name = "District_" + did
		d_node.position = center
		add_child(d_node)

		var pad := MeshInstance3D.new()
		var pbox := BoxMesh.new()
		pbox.size = Vector3(32.0, 0.14, 32.0)
		pad.mesh = pbox
		var pmat: StandardMaterial3D = age.get_plaza_material().duplicate()
		pmat.albedo_color = Color.html(str(d.get("accent_color", "#a89878"))).lerp(Color(0.84, 0.80, 0.74), 0.70)
		pad.material_override = pmat
		pad.position = Vector3(0.0, 0.07, 0.0)
		d_node.add_child(pad)

		if center.length() > 1.0:
			var road := MeshInstance3D.new()
			var rbox := BoxMesh.new()
			rbox.size = Vector3(5.0, 0.08, center.length())
			road.mesh = rbox
			road.material_override = road_mat
			road.position = center * 0.5 + Vector3(0.0, 0.04, 0.0)
			road.rotation.y = atan2(center.x, center.z)
			add_child(road)

		var hero_res: Dictionary = age.build_structure({
			"name": "Landmark_" + did,
			"family": str(fams[0]),
			"size": Vector3(12.0, 6.2, 11.0),
			"hollow_interior": true,
			"custom_interior": true,
		})
		var hero_node: Node3D = hero_res["node"]
		hero_node.position = Vector3(0.0, 0.0, -7.0)
		d_node.add_child(hero_node)
		age_validations.append(hero_res["validation"])

		var built_int: Dictionary = interior_builder.build_interior_for_district(d, hero_node, center)
		interiors[did] = built_int
		interior_portals.append(built_int["portal_enter"])
		interior_portals.append(built_int["portal_exit"])

		var sec_fam: String = str(fams[1]) if fams.size() > 1 else str(fams[0])
		for idx in range(2):
			var side_res: Dictionary = age.build_structure({
				"name": "Neighbourhood_%s_%d" % [did, idx],
				"family": sec_fam,
				"size": Vector3(7.0, 4.6 + float(idx) * 0.8, 6.5),
				"hollow_interior": false,
			})
			var side_node: Node3D = side_res["node"]
			side_node.position = Vector3(-11.0 if idx == 0 else 11.0, 0.0, 5.0)
			d_node.add_child(side_node)
			age_validations.append(side_res["validation"])

		var int_info: Dictionary = d.get("interior", {})
		_add_marker(d_node, Vector3(0.0, 0.0, 6.5), Color.html(str(d.get("accent_color", "#c9a45c"))))
		interactables.append({
			"id": str(d.get("discovery_id", "disc_" + did)),
			"type": "district",
			"title": dname + " — " + str(d.get("landmark_name", "")),
			"description": str(d.get("atmosphere", "")),
			"district_id": did,
			"territory_id": "terraced_kingdoms",
			"clue_id": str(int_info.get("clue_id", "")),
			"position": center + Vector3(0.0, 1.2, 6.5),
		})
		interactables.append(built_int["portal_enter"])
		interactables.append(built_int["portal_exit"])
		interactables.append(built_int["desk_interactable"])


func _load_and_build_outer_hubs() -> void:
	var file: FileAccess = FileAccess.open(TERRITORIES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	var terrs: Array = parsed.get("territories", [])
	territories_data = terrs
	settlement_builder = TerritorySettlementBuilder.new()
	settlement_builder.name = "OuterTerritorySettlements"
	add_child(settlement_builder)
	settlement_builder.build_outer_settlements(terrs, age)

	outer_interiors = settlement_builder.interiors.duplicate()
	interactables.append_array(settlement_builder.interactables)
	age_validations.append_array(settlement_builder.validations)
	for tid in outer_interiors.keys():
		var oinfo: Dictionary = outer_interiors[tid]
		interior_portals.append(oinfo["portal_enter"])
		interior_portals.append(oinfo["portal_exit"])


func _dress_world() -> void:
	if dressing != null and is_instance_valid(dressing):
		dressing.queue_free()
	dressing = CityDressing.new()
	dressing.name = "CityDressing"
	add_child(dressing)
	dressing.dress_world(districts_data, district_centers, territories_data)
	interactables.append_array(dressing.interactables)


func _add_marker(parent: Node3D, local_pos: Vector3, col: Color) -> void:
	var pillar := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.22
	cyl.bottom_radius = 0.32
	cyl.height = 2.0
	cyl.radial_segments = 8
	pillar.mesh = cyl
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.emission_enabled = true
	mat.emission = col * 0.45
	pillar.material_override = mat
	pillar.position = local_pos + Vector3(0.0, 1.0, 0.0)
	parent.add_child(pillar)

