class_name TerritorySettlementBuilder
extends Node3D
## Constructs substantial multi-building regional settlements for the 6 outer territories
## (honestly labelled settlement_m3: 6 regional buildings + textured plaza + 1 explorable
## landmark interior with warm light & enter/exit portals + local trade post).

var settlements: Dictionary = {} # territory_id -> summary dict
var interiors: Dictionary = {}   # territory_id -> interior dict
var interactables: Array = []
var validations: Array = []


func build_outer_settlements(territories: Array, age: ArchitecturalGrammarEngine) -> Dictionary:
	settlements.clear()
	interiors.clear()
	interactables.clear()
	validations.clear()

	for t in territories:
		var tid: String = str(t.get("id", ""))
		if tid == "" or tid == "terraced_kingdoms":
			continue
		_build_single_settlement(t, age)

	return {
		"settlements_built": settlements.size(),
		"outer_interiors_built": interiors.size(),
		"structures_validated": validations.size(),
	}


func get_interior(territory_id: String) -> Dictionary:
	return interiors.get(territory_id, {})


func get_settlement_summary(territory_id: String) -> Dictionary:
	return settlements.get(territory_id, {})


func _build_single_settlement(t: Dictionary, age: ArchitecturalGrammarEngine) -> void:
	var tid: String = str(t.get("id", ""))
	var hub_name: String = str(t.get("primary_hub_name", tid))
	var hp: Dictionary = t.get("hub_position", {})
	var pos := Vector3(float(hp.get("x", 0.0)), float(hp.get("y", 0.0)), float(hp.get("z", 0.0)))
	var fams: Array = t.get("architectural_families", ["african_monumental"])
	var spec: Dictionary = t.get("settlement_spec", {})
	var s_name: String = str(spec.get("settlement_name", hub_name))
	var int_id: String = str(spec.get("interior_id", "int_outer_" + tid))
	var int_name: String = str(spec.get("interior_name", hub_name + " Hall"))
	var int_purpose: String = str(spec.get("interior_purpose", "Regional civic landmark interior."))
	var clue_id: String = str(spec.get("clue_id", ""))
	var plaza_desc: String = str(spec.get("plaza_desc", str(t.get("density_label", ""))))

	var s_node := Node3D.new()
	s_node.name = "Settlement_" + tid
	s_node.position = pos
	add_child(s_node)

	# Textured regional plaza slab with collision
	var plaza_mat: StandardMaterial3D = age.get_plaza_material()
	var plaza := MeshInstance3D.new()
	plaza.name = "PlazaSlab"
	var pbox := BoxMesh.new()
	pbox.size = Vector3(48.0, 0.25, 48.0)
	plaza.mesh = pbox
	plaza.material_override = plaza_mat
	plaza.position = Vector3(0.0, 0.125, -4.0)
	plaza.visibility_range_end = age.get_lod_distance("plaza")
	plaza.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	s_node.add_child(plaza)

	var psb := StaticBody3D.new()
	psb.position = plaza.position
	var pcs := CollisionShape3D.new()
	var pshape := BoxShape3D.new()
	pshape.size = pbox.size
	pcs.shape = pshape
	psb.add_child(pcs)
	s_node.add_child(psb)

	var buildings_spec: Array = spec.get("buildings", [])
	if buildings_spec.is_empty():
		buildings_spec = [
			{"name": "LandmarkHall", "role": "landmark_interior", "family": str(fams[0]), "offset": [0, -10], "size": [12, 6.4, 10]},
			{"name": "Warehouse", "role": "warehouse", "family": str(fams[0]), "offset": [-18, -6], "size": [8, 5.0, 7]},
			{"name": "MarketArcade", "role": "market_stall", "family": str(fams[fams.size() - 1]), "offset": [18, -6], "size": [8, 4.8, 6.5]},
			{"name": "Residence", "role": "residence", "family": str(fams[0]), "offset": [-16, 12], "size": [7.5, 5.0, 7]},
			{"name": "GatheringHall", "role": "gathering_hall", "family": str(fams[fams.size() - 1]), "offset": [16, 12], "size": [8, 5.2, 7]},
			{"name": "WatchTower", "role": "watch_tower", "family": str(fams[0]), "offset": [0, -26], "size": [6, 7.6, 6]},
		]

	var built_count: int = 0
	var landmark_offset := Vector3(0.0, 0.0, -10.0)
	var landmark_size := Vector3(12.0, 6.4, 10.0)
	var landmark_family: String = str(fams[0])
	var landmark_node: Node3D = null

	for b in buildings_spec:
		var role: String = str(b.get("role", "ordinary"))
		var is_landmark: bool = (role == "landmark_interior")
		var fam: String = str(b.get("family", fams[0]))
		var off_arr: Array = b.get("offset", [0.0, 0.0])
		var sz_arr: Array = b.get("size", [8.0, 5.0, 7.0])
		var b_off := Vector3(float(off_arr[0]), 0.0, float(off_arr[1]))
		var b_size := Vector3(float(sz_arr[0]), float(sz_arr[1]), float(sz_arr[2]))

		var res: Dictionary = age.build_structure({
			"name": "%s_%s" % [tid, str(b.get("name", "Building"))],
			"family": fam,
			"size": b_size,
			"hollow_interior": is_landmark,
			"custom_interior": is_landmark,
		})
		var b_node: Node3D = res["node"]
		b_node.position = b_off
		s_node.add_child(b_node)
		validations.append(res["validation"])
		built_count += 1

		if is_landmark:
			landmark_offset = b_off
			landmark_size = b_size
			landmark_family = fam
			landmark_node = b_node

	# Furnish regional explorable landmark interior with warm non-shadow light & table prop
	if landmark_node != null:
		var pal: Dictionary = age.get_family_palette(landmark_family)
		var accent_mat := StandardMaterial3D.new()
		accent_mat.albedo_color = pal.get("accent", Color(0.75, 0.58, 0.32))
		accent_mat.roughness = 0.48
		accent_mat.metallic = float(pal.get("accent_metallic", 0.2))

		var desk := MeshInstance3D.new()
		desk.name = "RegionalArchiveDesk"
		var dbox := BoxMesh.new()
		dbox.size = Vector3(2.8, 0.95, 1.3)
		desk.mesh = dbox
		desk.material_override = accent_mat
		desk.position = Vector3(0.0, 1.075, -1.6)
		landmark_node.add_child(desk)

		var dsb := StaticBody3D.new()
		dsb.position = desk.position
		var dcs := CollisionShape3D.new()
		var dsh := BoxShape3D.new()
		dsh.size = dbox.size
		dcs.shape = dsh
		dsb.add_child(dcs)
		landmark_node.add_child(dsb)

		var warm_light := OmniLight3D.new()
		warm_light.name = "RegionalInteriorLight"
		warm_light.light_color = pal.get("glow", Color(1.0, 0.82, 0.52))
		warm_light.light_energy = 1.65
		warm_light.omni_range = 12.0
		warm_light.shadow_enabled = false
		warm_light.position = Vector3(0.0, landmark_size.y - 0.8, 0.0)
		landmark_node.add_child(warm_light)

	# Portal positions (world space)
	var lm_world: Vector3 = pos + landmark_offset
	var enter_pos: Vector3 = lm_world + Vector3(0.0, 1.1, landmark_size.z * 0.5 + 1.6)
	var inside_pos: Vector3 = lm_world + Vector3(0.0, 1.1, -0.2)
	var exit_pos: Vector3 = lm_world + Vector3(0.0, 1.1, landmark_size.z * 0.5 - 1.2)

	var p_enter := {
		"id": "portal_enter_outer_" + tid,
		"type": "portal_enter",
		"territory_id": tid,
		"district_id": "outer_" + tid,
		"title": "Enter " + int_name,
		"description": int_purpose,
		"position": enter_pos,
		"target_position": inside_pos,
	}
	var p_exit := {
		"id": "portal_exit_outer_" + tid,
		"type": "portal_exit",
		"territory_id": tid,
		"district_id": "outer_" + tid,
		"title": "Exit to " + s_name,
		"description": "Return to the settlement plaza.",
		"position": exit_pos,
		"target_position": enter_pos + Vector3(0.0, 0.0, 1.2),
	}
	var desk_int := {
		"id": "disc_desk_outer_" + tid,
		"type": "interior_desk",
		"territory_id": tid,
		"district_id": "outer_" + tid,
		"title": int_name + " — Ledger & Survey Desk",
		"description": int_purpose,
		"clue_id": clue_id,
		"action_hint": "open_atlas",
		"position": lm_world + Vector3(0.0, 1.2, -1.6),
	}
	var trade_post := {
		"id": "market_outer_" + tid,
		"type": "trade_post",
		"territory_id": tid,
		"title": hub_name + " Regional Market",
		"description": "Browse local specialties and trade-route demand prices for %s." % hub_name,
		"action_hint": "open_market",
		"position": pos + Vector3(11.0, 1.2, 2.5),
	}
	var hub_plaque := {
		"id": "disc_hub_" + tid,
		"type": "territory_hub",
		"territory_id": tid,
		"title": "%s (%s)" % [s_name, str(t.get("name", tid))],
		"description": "%s\n\n%s" % [plaza_desc, str(t.get("density_label", ""))],
		"clue_id": clue_id,
		"position": pos + Vector3(0.0, 1.2, 5.5),
	}

	_add_beacon(s_node, Vector3(0.0, 0.0, 5.5), Color(0.86, 0.72, 0.36))
	_add_beacon(s_node, Vector3(11.0, 0.0, 2.5), Color(0.24, 0.72, 0.70))

	interactables.append(hub_plaque)
	interactables.append(trade_post)
	interactables.append(p_enter)
	interactables.append(p_exit)
	interactables.append(desk_int)

	interiors[tid] = {
		"interior_id": int_id,
		"territory_id": tid,
		"name": int_name,
		"purpose": int_purpose,
		"has_warm_light": true,
		"portal_enter": p_enter,
		"portal_exit": p_exit,
		"desk_interactable": desk_int,
	}
	settlements[tid] = {
		"territory_id": tid,
		"settlement_name": s_name,
		"building_count": built_count,
		"interior_id": int_id,
		"interior_name": int_name,
		"families_used": fams.duplicate(),
		"density_status": str(t.get("density_status", "settlement_m3")),
	}


func _add_beacon(parent: Node3D, local_pos: Vector3, col: Color) -> void:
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

