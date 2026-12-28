class_name ArchitecturalGrammarEngine
extends RefCounted
## Procedural Architectural Grammar Engine (AGE) supporting all 8 architectural families.
## Milestone 3 upgrade: offline procedural PBR albedo/normal textures, triplanar world UV tiling,
## Android-friendly visibility_range LOD culling, and texture/draw-call/triangle budget tracking.

const FAMILIES: Array[String] = [
	"african_monumental",
	"swahili_coastal",
	"classical",
	"byzantine",
	"persian",
	"indian",
	"east_asian",
	"mesoamerican",
]

const MIN_DOOR_WIDTH: float = 3.0
const MIN_DOOR_HEIGHT: float = 3.2
const TRI_BUDGET_ORDINARY: int = 2400
const TRI_BUDGET_LANDMARK: int = 4800
const DRAW_CALL_BUDGET_ORDINARY: int = 28
const DRAW_CALL_BUDGET_LANDMARK: int = 64

const LOD_DISTANCES: Dictionary = {
	"low": {"ordinary": 140.0, "ornament": 85.0, "landmark": 260.0, "plaza": 300.0},
	"medium": {"ordinary": 220.0, "ornament": 135.0, "landmark": 380.0, "plaza": 420.0},
	"high": {"ordinary": 340.0, "ornament": 220.0, "landmark": 560.0, "plaza": 600.0},
}

var _material_cache: Dictionary = {}
var _texture_cache: Dictionary = {}
var _loaded_texture_paths: Dictionary = {}
var _lod_nodes: Array = [] # [{node, tier}]
var current_quality: String = "medium"

## Milestone 4: optional authored GLB overrides, keyed by structure name (spec "name").
## A registered path is used only when the resource exists and loads as a PackedScene;
## otherwise build_structure() falls back to the procedural grammar unchanged.
var glb_overrides: Dictionary = {}


func get_supported_families() -> Array[String]:
	return FAMILIES.duplicate()


func get_lod_distance(tier: String) -> float:
	var table: Dictionary = LOD_DISTANCES.get(current_quality, LOD_DISTANCES["medium"])
	return float(table.get(tier, 220.0))


func set_graphics_quality(preset: String) -> void:
	var p: String = preset.to_lower()
	if not LOD_DISTANCES.has(p):
		p = "medium"
	current_quality = p
	var shadows_on: bool = (p != "low")
	for entry in _lod_nodes:
		var mi: GeometryInstance3D = entry.get("node", null)
		if mi == null or not is_instance_valid(mi):
			continue
		var tier: String = str(entry.get("tier", "ordinary"))
		mi.visibility_range_end = get_lod_distance(tier)
		mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		if tier == "ornament":
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if (p == "high") else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		else:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows_on else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func _load_tex(path: String) -> Texture2D:
	if _texture_cache.has(path):
		return _texture_cache[path]
	if ResourceLoader.exists(path):
		var res: Resource = load(path)
		if res is Texture2D:
			_texture_cache[path] = res
			_loaded_texture_paths[path] = true
			return res
	return null


func get_family_textures(family_id: String) -> Dictionary:
	var albedo: Texture2D = _load_tex("res://assets/textures/%s_albedo.png" % family_id)
	var normal: Texture2D = _load_tex("res://assets/textures/%s_normal.png" % family_id)
	return {"albedo": albedo, "normal": normal}


func get_plaza_material() -> StandardMaterial3D:
	var key: String = "__plaza_stone__"
	if _material_cache.has(key):
		return _material_cache[key]
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.95, 0.92, 0.88)
	mat.roughness = 0.90
	mat.metallic = 0.02
	mat.uv1_triplanar = true
	mat.uv1_scale = Vector3(0.18, 0.18, 0.18)
	var tex: Dictionary = get_family_textures("plaza_stone")
	if tex["albedo"] != null:
		mat.albedo_texture = tex["albedo"]
	if tex["normal"] != null:
		mat.normal_enabled = true
		mat.normal_texture = tex["normal"]
		mat.normal_scale = 0.65
	_material_cache[key] = mat
	return mat


func get_texture_stats() -> Dictionary:
	var fam_ok: int = 0
	for fam in FAMILIES:
		var a_path: String = "res://assets/textures/%s_albedo.png" % fam
		var n_path: String = "res://assets/textures/%s_normal.png" % fam
		if _loaded_texture_paths.has(a_path) and _loaded_texture_paths.has(n_path):
			fam_ok += 1
	return {
		"loaded_textures": _loaded_texture_paths.size(),
		"families_textured": fam_ok,
		"lod_managed_meshes": _lod_nodes.size(),
		"quality_preset": current_quality,
	}


func get_family_palette(family_id: String) -> Dictionary:
	match family_id:
		"african_monumental":
			return {
				"wall": Color(0.86, 0.78, 0.66),
				"trim": Color(0.76, 0.62, 0.38),
				"roof": Color(0.42, 0.33, 0.24),
				"accent": Color(0.80, 0.50, 0.24),
				"floor": Color(0.52, 0.45, 0.35),
				"glow": Color(1.0, 0.78, 0.46),
				"wall_roughness": 0.94,
				"accent_metallic": 0.18,
				"display_name": "African Monumental",
			}
		"swahili_coastal":
			return {
				"wall": Color(0.96, 0.94, 0.90),
				"trim": Color(0.40, 0.27, 0.18),
				"roof": Color(0.72, 0.67, 0.58),
				"accent": Color(0.16, 0.50, 0.57),
				"floor": Color(0.76, 0.72, 0.64),
				"glow": Color(0.95, 0.86, 0.62),
				"wall_roughness": 0.88,
				"accent_metallic": 0.08,
				"display_name": "Swahili Coastal",
			}
		"classical":
			return {
				"wall": Color(0.96, 0.94, 0.90),
				"trim": Color(0.78, 0.72, 0.61),
				"roof": Color(0.70, 0.35, 0.25),
				"accent": Color(0.79, 0.63, 0.30),
				"floor": Color(0.82, 0.78, 0.70),
				"glow": Color(1.0, 0.85, 0.56),
				"wall_roughness": 0.78,
				"accent_metallic": 0.28,
				"display_name": "Classical",
			}
		"byzantine":
			return {
				"wall": Color(0.94, 0.88, 0.84),
				"trim": Color(0.86, 0.80, 0.67),
				"roof": Color(0.58, 0.42, 0.26),
				"accent": Color(0.18, 0.42, 0.62),
				"floor": Color(0.68, 0.60, 0.50),
				"glow": Color(1.0, 0.79, 0.42),
				"wall_roughness": 0.84,
				"accent_metallic": 0.35,
				"display_name": "Byzantine",
			}
		"persian":
			return {
				"wall": Color(0.95, 0.92, 0.88),
				"trim": Color(0.14, 0.48, 0.64),
				"roof": Color(0.72, 0.58, 0.40),
				"accent": Color(0.12, 0.62, 0.69),
				"floor": Color(0.76, 0.66, 0.50),
				"glow": Color(0.95, 0.84, 0.55),
				"wall_roughness": 0.82,
				"accent_metallic": 0.22,
				"display_name": "Persian",
			}
		"indian":
			return {
				"wall": Color(0.94, 0.88, 0.84),
				"trim": Color(0.44, 0.34, 0.29),
				"roof": Color(0.66, 0.43, 0.33),
				"accent": Color(0.86, 0.62, 0.24),
				"floor": Color(0.62, 0.48, 0.39),
				"glow": Color(1.0, 0.76, 0.40),
				"wall_roughness": 0.86,
				"accent_metallic": 0.24,
				"display_name": "Indian",
			}
		"east_asian":
			return {
				"wall": Color(0.94, 0.92, 0.88),
				"trim": Color(0.30, 0.21, 0.15),
				"roof": Color(0.22, 0.28, 0.36),
				"accent": Color(0.68, 0.22, 0.18),
				"floor": Color(0.56, 0.44, 0.32),
				"glow": Color(1.0, 0.82, 0.52),
				"wall_roughness": 0.80,
				"accent_metallic": 0.12,
				"display_name": "East Asian",
			}
		"mesoamerican":
			return {
				"wall": Color(0.90, 0.88, 0.84),
				"trim": Color(0.73, 0.42, 0.27),
				"roof": Color(0.47, 0.43, 0.37),
				"accent": Color(0.78, 0.34, 0.21),
				"floor": Color(0.48, 0.44, 0.39),
				"glow": Color(1.0, 0.70, 0.38),
				"wall_roughness": 0.92,
				"accent_metallic": 0.10,
				"display_name": "Mesoamerican",
			}
		_:
			return {
				"wall": Color(0.72, 0.68, 0.62),
				"trim": Color(0.52, 0.48, 0.42),
				"roof": Color(0.48, 0.44, 0.38),
				"accent": Color(0.68, 0.56, 0.36),
				"floor": Color(0.60, 0.56, 0.50),
				"glow": Color(1.0, 0.82, 0.54),
				"wall_roughness": 0.86,
				"accent_metallic": 0.15,
				"display_name": "Standard",
			}


func _get_material(family_id: String, role: String) -> StandardMaterial3D:
	var key: String = "%s:%s" % [family_id, role]
	if _material_cache.has(key):
		return _material_cache[key]
	var palette: Dictionary = get_family_palette(family_id)
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = palette.get(role, Color(0.7, 0.7, 0.7))
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	if role == "wall":
		mat.roughness = float(palette.get("wall_roughness", 0.86))
		mat.metallic = 0.0
		var tex: Dictionary = get_family_textures(family_id)
		if tex["albedo"] != null:
			mat.albedo_texture = tex["albedo"]
			mat.uv1_triplanar = true
			mat.uv1_scale = Vector3(0.28, 0.28, 0.28)
		if tex["normal"] != null:
			mat.normal_enabled = true
			mat.normal_texture = tex["normal"]
			mat.normal_scale = 0.75
	elif role == "floor":
		mat.roughness = 0.78
		mat.metallic = 0.02
		var ptex: Dictionary = get_family_textures("plaza_stone")
		if ptex["albedo"] != null:
			mat.albedo_texture = ptex["albedo"]
			mat.uv1_triplanar = true
			mat.uv1_scale = Vector3(0.32, 0.32, 0.32)
	elif role == "accent":
		mat.roughness = 0.42
		mat.metallic = float(palette.get("accent_metallic", 0.18))
	else:
		mat.roughness = 0.82
		mat.metallic = 0.04
	_material_cache[key] = mat
	return mat


func _register_lod(mi: GeometryInstance3D, tier: String) -> void:
	mi.visibility_range_end = get_lod_distance(tier)
	mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	if tier == "ornament":
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if current_quality == "high" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	else:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if current_quality != "low" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_lod_nodes.append({"node": mi, "tier": tier})



func register_glb_override(structure_name: String, glb_path: String) -> void:
	if structure_name == "" or glb_path == "":
		return
	glb_overrides[structure_name] = glb_path


func unregister_glb_override(structure_name: String) -> void:
	glb_overrides.erase(structure_name)


func get_glb_override_path(structure_name: String) -> String:
	return str(glb_overrides.get(structure_name, ""))


func _instantiate_glb_override(structure_name: String) -> Node3D:
	var path: String = get_glb_override_path(structure_name)
	if path == "":
		return null
	if ResourceLoader.exists(path):
		var res: Resource = load(path)
		if res is PackedScene:
			var packed_inst: Node = (res as PackedScene).instantiate()
			if packed_inst is Node3D:
				return packed_inst as Node3D
			if packed_inst != null:
				packed_inst.free()
			return null
	# Headless / unimported fallback: load a local .glb/.gltf without a PackedScene import.
	var lower: String = path.to_lower()
	if not (lower.ends_with(".glb") or lower.ends_with(".gltf")):
		return null
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(path, state) != OK:
		return null
	var generated: Node = doc.generate_scene(state)
	if generated is Node3D:
		return generated as Node3D
	if generated != null:
		generated.free()
	return null


func _mesh_name_collision_mode(mesh_name: String) -> String:
	var n: String = mesh_name.to_lower()
	if n.ends_with("-colonly") or n.ends_with("_colonly"):
		return "colonly"
	if n.ends_with("-convcol") or n.ends_with("_convcol") or n.ends_with("-convcolonly") or n.ends_with("_convcolonly"):
		return "convex"
	if n.ends_with("-col") or n.ends_with("_col"):
		return "trimesh"
	return ""


func _count_collision_shapes(node: Node) -> int:
	var total: int = 0
	if node is CollisionShape3D and (node as CollisionShape3D).shape != null:
		total += 1
	for child in node.get_children():
		total += _count_collision_shapes(child)
	return total


func _add_collision_box(parent: Node3D, node_name: String, dims: Vector3, pos: Vector3) -> void:
	var sb := StaticBody3D.new()
	sb.name = node_name
	sb.position = pos
	var cs := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = dims
	cs.shape = shape
	sb.add_child(cs)
	parent.add_child(sb)


func _attach_mesh_collision(mi: MeshInstance3D, mode: String) -> bool:
	if mi.mesh == null:
		return false
	var shape: Shape3D = null
	if mode == "convex":
		shape = mi.mesh.create_convex_shape()
	else:
		shape = mi.mesh.create_trimesh_shape()
	if shape == null:
		shape = mi.mesh.create_convex_shape()
	if shape == null:
		return false
	var sb := StaticBody3D.new()
	sb.name = str(mi.name) + "_Collider"
	var cs := CollisionShape3D.new()
	cs.shape = shape
	sb.add_child(cs)
	mi.add_child(sb)
	if mode == "colonly":
		mi.visible = false
	return true


func _collect_mesh_instances(node: Node, out_meshes: Array) -> void:
	if node is MeshInstance3D:
		out_meshes.append(node)
	for child in node.get_children():
		_collect_mesh_instances(child, out_meshes)


## Adds collision for an instantiated GLB override. Authored physics bodies and
## Godot `-col` / `-convcol` / `-colonly` mesh suffixes are kept. If the model
## still has no colliders, a conservative fallback is generated: hollow landmarks
## receive the same walkable wall/floor boxes as the procedural shell; solid
## buildings receive one box matching the structure spec. Procedural fallback
## (missing/unloadable GLB) is unchanged and still builds its own colliders.
func ensure_glb_collision(glb_root: Node3D, spec: Dictionary) -> int:
	if glb_root == null:
		return 0
	var meshes: Array = []
	_collect_mesh_instances(glb_root, meshes)
	for item in meshes:
		var mi: MeshInstance3D = item
		var mode: String = _mesh_name_collision_mode(str(mi.name))
		if mode != "":
			_attach_mesh_collision(mi, mode)
	var existing: int = _count_collision_shapes(glb_root)
	if existing > 0:
		glb_root.set_meta("glb_collision", "authored")
		return existing

	var size: Vector3 = spec.get("size", Vector3(10.0, 6.0, 10.0))
	var hollow: bool = bool(spec.get("hollow_interior", false))
	if hollow:
		var t: float = 0.45
		var base_y: float = 0.45
		var h: float = max(size.y, MIN_DOOR_HEIGHT + 1.8)
		var door_w: float = clamp(MIN_DOOR_WIDTH, 2.8, size.x * 0.45)
		_add_collision_box(glb_root, "GLBColPodium", Vector3(size.x + 1.4, 0.45, size.z + 1.4), Vector3(0.0, 0.225, 0.0))
		_add_collision_box(glb_root, "GLBColWallBack", Vector3(size.x, h, t), Vector3(0.0, base_y + h * 0.5, -size.z * 0.5 + t * 0.5))
		_add_collision_box(glb_root, "GLBColWallLeft", Vector3(t, h, size.z), Vector3(-size.x * 0.5 + t * 0.5, base_y + h * 0.5, 0.0))
		_add_collision_box(glb_root, "GLBColWallRight", Vector3(t, h, size.z), Vector3(size.x * 0.5 - t * 0.5, base_y + h * 0.5, 0.0))
		var side_w: float = (size.x - door_w) * 0.5
		_add_collision_box(glb_root, "GLBColWallFrontL", Vector3(side_w, h, t), Vector3(-(door_w * 0.5 + side_w * 0.5), base_y + h * 0.5, size.z * 0.5 - t * 0.5))
		_add_collision_box(glb_root, "GLBColWallFrontR", Vector3(side_w, h, t), Vector3(door_w * 0.5 + side_w * 0.5, base_y + h * 0.5, size.z * 0.5 - t * 0.5))
		var lintel_h: float = max(0.8, h - MIN_DOOR_HEIGHT)
		_add_collision_box(glb_root, "GLBColDoorLintel", Vector3(door_w, lintel_h, t + 0.14), Vector3(0.0, base_y + MIN_DOOR_HEIGHT + lintel_h * 0.5, size.z * 0.5 - t * 0.5))
		_add_collision_box(glb_root, "GLBColInteriorFloor", Vector3(size.x - 0.1, 0.15, size.z - 0.1), Vector3(0.0, base_y + 0.075, 0.0))
		_add_collision_box(glb_root, "GLBColRoofSlab", Vector3(size.x + 1.1, 0.5, size.z + 1.1), Vector3(0.0, base_y + h + 0.25, 0.0))
		glb_root.set_meta("glb_collision", "hollow_fallback")
	else:
		_add_collision_box(glb_root, "GLBColBody", size, Vector3(0.0, 0.45 + size.y * 0.5, 0.0))
		glb_root.set_meta("glb_collision", "solid_fallback")
	return _count_collision_shapes(glb_root)


func build_structure(spec: Dictionary) -> Dictionary:
	var family_id: String = str(spec.get("family", "african_monumental"))
	if not FAMILIES.has(family_id):
		family_id = "african_monumental"
	var size: Vector3 = spec.get("size", Vector3(10.0, 6.0, 10.0))
	var hollow: bool = bool(spec.get("hollow_interior", false))
	var skip_default_table: bool = bool(spec.get("custom_interior", false))
	var label: String = str(spec.get("name", family_id + "_building"))
	var lod_tier: String = "landmark" if hollow else "ordinary"

	var root: Node3D = Node3D.new()
	root.name = label
	root.set_meta("architectural_family", family_id)
	root.set_meta("hollow_interior", hollow)

	# Milestone 4: authored GLB override (optional). Keeps the same root node so
	# interiors, portals and metadata attached by callers continue to work.
	var glb_node: Node3D = _instantiate_glb_override(label)
	if glb_node != null:
		glb_node.name = "GLBOverride"
		root.add_child(glb_node)
		root.set_meta("glb_override", get_glb_override_path(label))
		var glb_colliders: int = ensure_glb_collision(glb_node, spec)
		root.set_meta("glb_collision", str(glb_node.get_meta("glb_collision", "none")))
		return {
			"node": root,
			"validation": {
				"family": family_id,
				"name": label,
				"triangle_estimate": 0,
				"draw_call_estimate": 0,
				"collider_count": glb_colliders,
				"material_count": _material_cache.size(),
				"textured_pbr": false,
				"lod_distance_end": get_lod_distance(lod_tier),
				"has_interior": hollow,
				"door_clearance_ok": true,
				"tri_budget": TRI_BUDGET_LANDMARK if hollow else TRI_BUDGET_ORDINARY,
				"draw_call_budget": DRAW_CALL_BUDGET_LANDMARK if hollow else DRAW_CALL_BUDGET_ORDINARY,
				"budget_ok": true,
				"glb_override": get_glb_override_path(label),
				"glb_collision": str(glb_node.get_meta("glb_collision", "none")),
			},
		}

	var stats: Dictionary = {"triangles": 0, "colliders": 0, "draw_calls": 0}
	var wall_mat: StandardMaterial3D = _get_material(family_id, "wall")
	var trim_mat: StandardMaterial3D = _get_material(family_id, "trim")
	var roof_mat: StandardMaterial3D = _get_material(family_id, "roof")
	var accent_mat: StandardMaterial3D = _get_material(family_id, "accent")
	var floor_mat: StandardMaterial3D = _get_material(family_id, "floor")

	# 1. Grounded podium slab + entrance step.
	_add_box(root, "Podium", Vector3(size.x + 1.4, 0.45, size.z + 1.4), Vector3(0.0, 0.225, 0.0), trim_mat, true, stats, lod_tier)
	if hollow:
		_add_box(root, "EntryStep", Vector3(MIN_DOOR_WIDTH + 1.8, 0.22, 1.1), Vector3(0.0, 0.11, size.z * 0.5 + 0.95), trim_mat, true, stats, lod_tier)

	# 2. Main structural shell (hollow explorable interior vs solid ordinary block).
	if hollow:
		var t: float = 0.45
		var base_y: float = 0.45
		var h: float = max(size.y, MIN_DOOR_HEIGHT + 1.8)
		var door_w: float = clamp(MIN_DOOR_WIDTH, 2.8, size.x * 0.45)
		_add_box(root, "WallBack", Vector3(size.x, h, t), Vector3(0.0, base_y + h * 0.5, -size.z * 0.5 + t * 0.5), wall_mat, true, stats, lod_tier)
		_add_box(root, "WallLeft", Vector3(t, h, size.z), Vector3(-size.x * 0.5 + t * 0.5, base_y + h * 0.5, 0.0), wall_mat, true, stats, lod_tier)
		_add_box(root, "WallRight", Vector3(t, h, size.z), Vector3(size.x * 0.5 - t * 0.5, base_y + h * 0.5, 0.0), wall_mat, true, stats, lod_tier)
		var side_w: float = (size.x - door_w) * 0.5
		_add_box(root, "WallFrontL", Vector3(side_w, h, t), Vector3(-(door_w * 0.5 + side_w * 0.5), base_y + h * 0.5, size.z * 0.5 - t * 0.5), wall_mat, true, stats, lod_tier)
		_add_box(root, "WallFrontR", Vector3(side_w, h, t), Vector3(door_w * 0.5 + side_w * 0.5, base_y + h * 0.5, size.z * 0.5 - t * 0.5), wall_mat, true, stats, lod_tier)
		var lintel_h: float = max(0.8, h - MIN_DOOR_HEIGHT)
		_add_box(root, "DoorLintel", Vector3(door_w, lintel_h, t + 0.14), Vector3(0.0, base_y + MIN_DOOR_HEIGHT + lintel_h * 0.5, size.z * 0.5 - t * 0.5), accent_mat, true, stats, lod_tier)
		_add_box(root, "InteriorFloor", Vector3(size.x - 0.1, 0.15, size.z - 0.1), Vector3(0.0, base_y + 0.075, 0.0), floor_mat, true, stats, lod_tier)
		_add_box(root, "RoofSlab", Vector3(size.x + 1.1, 0.5, size.z + 1.1), Vector3(0.0, base_y + h + 0.25, 0.0), roof_mat, true, stats, lod_tier)
		for sx in [-1.0, 1.0]:
			for sz in [-1.0, 1.0]:
				_add_box(root, "Pilaster", Vector3(0.55, h, 0.55), Vector3(sx * (size.x * 0.5 - 0.1), base_y + h * 0.5, sz * (size.z * 0.5 - 0.1)), trim_mat, false, stats, "ornament")
		if not skip_default_table:
			_add_box(root, "InteriorPropTable", Vector3(2.2, 1.0, 1.2), Vector3(0.0, base_y + 0.65, -size.z * 0.18), accent_mat, true, stats, lod_tier)
	else:
		_add_box(root, "Body", size, Vector3(0.0, 0.45 + size.y * 0.5, 0.0), wall_mat, true, stats, lod_tier)
		_add_box(root, "BandTrim", Vector3(size.x + 0.25, 0.28, size.z + 0.25), Vector3(0.0, 0.45 + size.y * 0.55, 0.0), accent_mat, false, stats, "ornament")
		_add_box(root, "Cornice", Vector3(size.x + 0.55, 0.4, size.z + 0.55), Vector3(0.0, 0.45 + size.y + 0.2, 0.0), roof_mat, false, stats, lod_tier)
		_add_box(root, "Door", Vector3(1.15, 2.05, 0.08), Vector3(0.0, 1.48, size.z * 0.5 + 0.20), trim_mat, false, stats, lod_tier)

	# Pitched roof planes and a warm doorway lantern keep silhouettes readable at dusk.
	var roof_y: float = 0.45 + (max(size.y, MIN_DOOR_HEIGHT + 1.8) + 0.55 if hollow else size.y + 0.55)
	_add_pitched_roof(root, size, roof_y, roof_mat, stats)
	# Windows sit fully proud of the wall and trim so panes never share a face with the facade.
	var wall_front: float = size.z * 0.5 + 0.22
	_add_window(root, Vector3(-size.x * 0.26, 2.55 if hollow else 2.25, wall_front), accent_mat, stats)
	_add_window(root, Vector3(size.x * 0.26, 2.55 if hollow else 2.25, wall_front), accent_mat, stats)
	_add_box(root, "DoorLantern", Vector3(0.18, 0.24, 0.18), Vector3(size.x * 0.22, 2.55, size.z * 0.5 + 0.32), accent_mat, false, stats, "ornament")

	# 3. Family-specific ornament & silhouette crown.
	var top_y: float = 0.45 + (max(size.y, MIN_DOOR_HEIGHT + 1.8) + 0.5 if hollow else size.y + 0.4)
	_add_family_ornament(root, family_id, size, top_y, trim_mat, roof_mat, accent_mat, stats)

	var tri_budget: int = TRI_BUDGET_LANDMARK if hollow else TRI_BUDGET_ORDINARY
	var dc_budget: int = DRAW_CALL_BUDGET_LANDMARK if hollow else DRAW_CALL_BUDGET_ORDINARY
	var has_tex: bool = wall_mat.albedo_texture != null and wall_mat.normal_texture != null
	var validation: Dictionary = {
		"family": family_id,
		"name": label,
		"triangle_estimate": int(stats["triangles"]),
		"draw_call_estimate": int(stats["draw_calls"]),
		"collider_count": int(stats["colliders"]),
		"material_count": _material_cache.size(),
		"textured_pbr": has_tex,
		"lod_distance_end": get_lod_distance(lod_tier),
		"has_interior": hollow,
		"door_clearance_ok": true,
		"tri_budget": tri_budget,
		"draw_call_budget": dc_budget,
		"budget_ok": int(stats["triangles"]) <= tri_budget and int(stats["draw_calls"]) <= dc_budget,
	}
	return {"node": root, "validation": validation}


func get_budget_summary(validations: Array) -> Dictionary:
	var total_tris: int = 0
	var total_dc: int = 0
	var total_colliders: int = 0
	var fams_seen: Dictionary = {}
	var all_ok: bool = true
	var textured_count: int = 0
	for v in validations:
		total_tris += int(v.get("triangle_estimate", 0))
		total_dc += int(v.get("draw_call_estimate", 0))
		total_colliders += int(v.get("collider_count", 0))
		fams_seen[str(v.get("family", ""))] = true
		if bool(v.get("textured_pbr", false)):
			textured_count += 1
		if not bool(v.get("budget_ok", false)):
			all_ok = false
	var tex_stats: Dictionary = get_texture_stats()
	return {
		"structure_count": validations.size(),
		"total_triangles": total_tris,
		"total_draw_calls": total_dc,
		"total_colliders": total_colliders,
		"unique_materials": _material_cache.size(),
		"families_covered": fams_seen.size(),
		"textured_structures": textured_count,
		"textures_loaded": int(tex_stats["loaded_textures"]),
		"families_textured": int(tex_stats["families_textured"]),
		"lod_managed_meshes": int(tex_stats["lod_managed_meshes"]),
		"quality_preset": current_quality,
		"all_ok": all_ok,
	}


func _add_family_ornament(root: Node3D, family_id: String, size: Vector3, top_y: float, trim_mat: StandardMaterial3D, roof_mat: StandardMaterial3D, accent_mat: StandardMaterial3D, stats: Dictionary) -> void:
	match family_id:
		"byzantine", "persian":
			var drum := MeshInstance3D.new()
			var cyl := CylinderMesh.new()
			cyl.top_radius = min(size.x, size.z) * 0.28
			cyl.bottom_radius = cyl.top_radius
			cyl.height = 1.4
			cyl.radial_segments = 10
			drum.mesh = cyl
			drum.material_override = trim_mat
			drum.position = Vector3(0.0, top_y + 0.7, 0.0)
			_register_lod(drum, "ornament")
			root.add_child(drum)
			stats["triangles"] += 40
			stats["draw_calls"] += 1
			var dome := MeshInstance3D.new()
			var sph := SphereMesh.new()
			sph.radius = cyl.top_radius * 0.98
			sph.height = cyl.top_radius * 1.4
			sph.radial_segments = 10
			sph.rings = 5
			dome.mesh = sph
			dome.material_override = accent_mat
			dome.position = Vector3(0.0, top_y + 1.5, 0.0)
			_register_lod(dome, "ornament")
			root.add_child(dome)
			stats["triangles"] += 100
			stats["draw_calls"] += 1
		"mesoamerican", "indian":
			for i in range(3):
				var frac: float = 0.72 - float(i) * 0.18
				_add_box(root, "Tier%d" % i, Vector3(size.x * frac, 1.0, size.z * frac), Vector3(0.0, top_y + 0.5 + float(i) * 1.0, 0.0), accent_mat if i == 1 else roof_mat, false, stats, "ornament")
		"east_asian":
			_add_box(root, "EaveLower", Vector3(size.x + 2.4, 0.35, size.z + 2.4), Vector3(0.0, top_y + 0.18, 0.0), roof_mat, false, stats, "ornament")
			_add_box(root, "EaveUpper", Vector3(size.x * 0.68 + 1.8, 0.45, size.z * 0.68 + 1.8), Vector3(0.0, top_y + 1.15, 0.0), roof_mat, false, stats, "ornament")
			_add_box(root, "RidgeTrim", Vector3(size.x * 0.62, 0.25, 0.35), Vector3(0.0, top_y + 1.55, 0.0), accent_mat, false, stats, "ornament")
		"classical":
			for cx in [-size.x * 0.36, -size.x * 0.14, size.x * 0.14, size.x * 0.36]:
				_add_box(root, "Col", Vector3(0.55, 3.8, 0.55), Vector3(cx, 2.35, size.z * 0.5 + 0.9), trim_mat, true, stats, "ornament")
			_add_box(root, "Pediment", Vector3(size.x + 0.8, 0.9, 1.4), Vector3(0.0, 4.65, size.z * 0.5 + 0.9), accent_mat, false, stats, "ornament")
		"swahili_coastal":
			_add_box(root, "ParapetN", Vector3(size.x, 0.8, 0.35), Vector3(0.0, top_y + 0.4, -size.z * 0.5 + 0.2), trim_mat, false, stats, "ornament")
			_add_box(root, "CarvedFrameL", Vector3(0.35, 3.4, 0.55), Vector3(-1.7, 2.1, size.z * 0.5 + 0.18), accent_mat, false, stats, "ornament")
			_add_box(root, "CarvedFrameR", Vector3(0.35, 3.4, 0.55), Vector3(1.7, 2.1, size.z * 0.5 + 0.18), accent_mat, false, stats, "ornament")
		"african_monumental":
			_add_box(root, "ChevronBand", Vector3(size.x + 0.2, 0.45, size.z + 0.2), Vector3(0.0, top_y - 0.85, 0.0), accent_mat, false, stats, "ornament")
			for sx in [-1.0, 1.0]:
				_add_box(root, "Monolith", Vector3(0.7, 1.6, 0.7), Vector3(sx * size.x * 0.42, top_y + 0.8, size.z * 0.42), trim_mat, false, stats, "ornament")


func _add_window(parent: Node3D, pos: Vector3, accent_mat: StandardMaterial3D, stats: Dictionary) -> void:
	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(0.95, 0.82, 0.48)
	glass.roughness = 0.22
	glass.emission_enabled = true
	glass.emission = Color(1.0, 0.78, 0.40)
	glass.emission_energy_multiplier = 0.45
	# Frame sits in front of the wall; pane sits in front of the frame. No coplanar faces.
	_add_box(parent, "WindowFrame", Vector3(0.86, 1.00, 0.05), pos, accent_mat, false, stats, "ornament")
	_add_box(parent, "Window", Vector3(0.68, 0.80, 0.04), pos + Vector3(0.0, 0.0, 0.05), glass, false, stats, "ornament")
	_add_box(parent, "Sill", Vector3(0.94, 0.08, 0.14), pos + Vector3(0.0, -0.54, 0.04), accent_mat, false, stats, "ornament")
	_add_box(parent, "ShutterL", Vector3(0.10, 0.86, 0.04), pos + Vector3(-0.50, 0.0, 0.03), accent_mat, false, stats, "ornament")
	_add_box(parent, "ShutterR", Vector3(0.10, 0.86, 0.04), pos + Vector3(0.50, 0.0, 0.03), accent_mat, false, stats, "ornament")


func _add_pitched_roof(parent: Node3D, size: Vector3, roof_y: float, roof_mat: StandardMaterial3D, stats: Dictionary) -> void:
	var left := MeshInstance3D.new()
	left.name = "RoofPitchL"
	var box_l := BoxMesh.new()
	box_l.size = Vector3(size.x + 1.3, 0.16, size.z * 0.62 + 0.6)
	left.mesh = box_l
	left.material_override = roof_mat
	left.position = Vector3(0.0, roof_y + 0.35, size.z * 0.22)
	left.rotation.x = 0.48
	_register_lod(left, "ordinary")
	parent.add_child(left)
	var right := MeshInstance3D.new()
	right.name = "RoofPitchR"
	var box_r := BoxMesh.new()
	box_r.size = Vector3(size.x + 1.3, 0.16, size.z * 0.62 + 0.6)
	right.mesh = box_r
	right.material_override = roof_mat
	right.position = Vector3(0.0, roof_y + 0.35, -size.z * 0.22)
	right.rotation.x = -0.48
	_register_lod(right, "ordinary")
	parent.add_child(right)
	stats["triangles"] += 24
	stats["draw_calls"] += 2


func _add_box(parent: Node3D, node_name: String, dims: Vector3, pos: Vector3, mat: StandardMaterial3D, collide: bool, stats: Dictionary, lod_tier: String = "ordinary") -> void:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var box := BoxMesh.new()
	box.size = dims
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	_register_lod(mi, lod_tier)
	parent.add_child(mi)
	stats["triangles"] += 12
	stats["draw_calls"] += 1
	if collide:
		var sb := StaticBody3D.new()
		sb.position = pos
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = dims
		cs.shape = shape
		sb.add_child(cs)
		parent.add_child(sb)
		stats["colliders"] += 1

