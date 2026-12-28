class_name HumanFigureBuilder
extends RefCounted
## Builds a cohesive stylized human: seated head and neck, overlapping joints,
## continuous clothing, and friendly flush faces. Shared by the player, NPCs,
## and the character customizer preview.

const LOD_FULL: String = "full"
const LOD_MID: String = "mid"
const LOD_CROWD: String = "crowd"


static func build(appearance: Dictionary, lod: String = LOD_FULL) -> Dictionary:
	var look: Dictionary = AppearanceCatalog.sanitize(appearance)
	var root := Node3D.new()
	root.name = "HumanFigure"
	root.set_meta("appearance", look)
	root.set_meta("lod", lod)

	var skin: Color = AppearanceCatalog.SKIN_TONES[int(look["skin"])]
	var hair_col: Color = AppearanceCatalog.HAIR_COLORS[int(look["hair_color"])]
	var primary: Color = AppearanceCatalog.CLOTH_COLORS[int(look["primary"])]
	var accent: Color = AppearanceCatalog.CLOTH_COLORS[int(look["accent"])]
	var sil: Vector3 = AppearanceCatalog.silhouette_scale(str(look["silhouette"]))
	root.scale = sil

	var bones: Dictionary = {}
	var hips := Node3D.new()
	hips.name = "Hips"
	hips.position = Vector3(0.0, 0.90, 0.0)
	root.add_child(hips)
	bones["hips"] = hips

	_add_mesh(hips, "Pelvis", _capsule(0.145, 0.26), Vector3(0.0, -0.02, 0.0), _mat(primary.darkened(0.10), 0.78))
	_add_mesh(hips, "HipJointL", _sphere(0.078), Vector3(-0.085, -0.06, 0.0), _mat(primary.darkened(0.14), 0.78))
	_add_mesh(hips, "HipJointR", _sphere(0.078), Vector3(0.085, -0.06, 0.0), _mat(primary.darkened(0.14), 0.78))

	var torso := Node3D.new()
	torso.name = "Torso"
	torso.position = Vector3(0.0, 0.08, 0.0)
	hips.add_child(torso)
	bones["torso"] = torso

	_build_torso(torso, look, skin, primary, accent, lod)
	_build_head(torso, look, skin, hair_col, accent, lod, bones)
	_build_arm(torso, bones, "l", -1.0, skin, primary, accent, lod)
	_build_arm(torso, bones, "r", 1.0, skin, primary, accent, lod)
	_build_leg(hips, bones, "l", -1.0, primary, lod)
	_build_leg(hips, bones, "r", 1.0, primary, lod)
	_build_accessory(torso, look, accent, lod)

	return {"root": root, "bones": bones, "appearance": look}


static func rebuild_into(parent: Node3D, appearance: Dictionary, lod: String = LOD_FULL) -> Dictionary:
	for child in parent.get_children():
		parent.remove_child(child)
		child.free()
	var built: Dictionary = build(appearance, lod)
	var fig: Node3D = built["root"]
	parent.add_child(fig)
	return built


static func _build_torso(torso: Node3D, look: Dictionary, skin: Color, primary: Color, accent: Color, lod: String) -> void:
	_add_mesh(torso, "Chest", _capsule(0.168, 0.46), Vector3(0.0, 0.24, 0.0), _mat(primary, 0.74))
	_add_mesh(torso, "Belly", _sphere(0.15), Vector3(0.0, 0.06, 0.01), _mat(primary.darkened(0.04), 0.76))
	# Neck overlaps both the collar and the skull so no gap shows from any angle.
	_add_mesh(torso, "Neck", _cyl(0.058, 0.14), Vector3(0.0, 0.50, 0.0), _mat(skin, 0.62))
	_add_mesh(torso, "Collar", _cyl(0.078, 0.05), Vector3(0.0, 0.445, 0.0), _mat(accent, 0.68))
	var outfit: String = str(look.get("outfit", "tunic"))
	match outfit:
		"jacket":
			_add_mesh(torso, "Jacket", _box(Vector3(0.36, 0.42, 0.24)), Vector3(0.0, 0.23, 0.01), _mat(primary.darkened(0.12), 0.70))
			_add_mesh(torso, "JacketHem", _box(Vector3(0.37, 0.10, 0.25)), Vector3(0.0, 0.02, 0.01), _mat(primary.darkened(0.18), 0.72))
		"apron":
			_add_mesh(torso, "Apron", _box(Vector3(0.28, 0.50, 0.07)), Vector3(0.0, 0.14, 0.13), _mat(accent, 0.80))
			_add_mesh(torso, "ApronStrap", _box(Vector3(0.22, 0.045, 0.04)), Vector3(0.0, 0.40, 0.11), _mat(accent.darkened(0.1), 0.78))
			_add_mesh(torso, "TunicHem", _box(Vector3(0.34, 0.18, 0.22)), Vector3(0.0, 0.00, 0.0), _mat(primary.darkened(0.06), 0.76))
		"vest":
			_add_mesh(torso, "Vest", _box(Vector3(0.32, 0.36, 0.22)), Vector3(0.0, 0.24, 0.02), _mat(accent, 0.68))
			_add_mesh(torso, "Shirt", _box(Vector3(0.20, 0.30, 0.09)), Vector3(0.0, 0.23, 0.11), _mat(primary.lightened(0.18), 0.76))
			_add_mesh(torso, "TunicHem", _box(Vector3(0.34, 0.16, 0.22)), Vector3(0.0, 0.00, 0.0), _mat(primary.darkened(0.08), 0.76))
		_:
			_add_mesh(torso, "TunicHem", _box(Vector3(0.36, 0.20, 0.23)), Vector3(0.0, 0.00, 0.0), _mat(primary.darkened(0.06), 0.76))
			_add_mesh(torso, "Sash", _box(Vector3(0.34, 0.055, 0.23)), Vector3(0.0, 0.12, 0.01), _mat(accent, 0.70))
	if lod != LOD_CROWD:
		_add_mesh(torso, "ShoulderL", _sphere(0.085), Vector3(-0.175, 0.40, 0.0), _mat(primary, 0.72))
		_add_mesh(torso, "ShoulderR", _sphere(0.085), Vector3(0.175, 0.40, 0.0), _mat(primary, 0.72))


static func _build_head(torso: Node3D, look: Dictionary, skin: Color, hair_col: Color, accent: Color, lod: String, bones: Dictionary) -> void:
	var head := Node3D.new()
	head.name = "Head"
	# Skull radius 0.132 centered at local y=0.078 sits on the neck top (~torso 0.57).
	head.position = Vector3(0.0, 0.50, 0.0)
	torso.add_child(head)
	bones["head"] = head

	_add_mesh(head, "Skull", _sphere(0.132), Vector3(0.0, 0.078, 0.0), _mat(skin, 0.58))
	_add_mesh(head, "Chin", _sphere(0.055), Vector3(0.0, 0.012, 0.055), _mat(skin, 0.58))
	if lod != LOD_CROWD:
		_add_mesh(head, "EarL", _sphere(0.026), Vector3(-0.122, 0.078, 0.0), _mat(skin.darkened(0.04), 0.60))
		_add_mesh(head, "EarR", _sphere(0.026), Vector3(0.122, 0.078, 0.0), _mat(skin.darkened(0.04), 0.60))
		_add_mesh(head, "Nose", _sphere(0.016), Vector3(0.0, 0.062, 0.122), _mat(skin.darkened(0.05), 0.55))
		# Flush stylized eyes: dark iris set into the face, tiny catchlight, soft brows.
		_add_mesh(head, "EyeL", _sphere(0.016), Vector3(-0.040, 0.092, 0.112), _mat(Color(0.22, 0.16, 0.12), 0.32))
		_add_mesh(head, "EyeR", _sphere(0.016), Vector3(0.040, 0.092, 0.112), _mat(Color(0.22, 0.16, 0.12), 0.32))
		_add_mesh(head, "PupilL", _sphere(0.009), Vector3(-0.040, 0.092, 0.124), _mat(Color(0.08, 0.06, 0.05), 0.28))
		_add_mesh(head, "PupilR", _sphere(0.009), Vector3(0.040, 0.092, 0.124), _mat(Color(0.08, 0.06, 0.05), 0.28))
		_add_mesh(head, "CatchL", _sphere(0.004), Vector3(-0.036, 0.097, 0.130), _mat(Color(0.96, 0.94, 0.88), 0.20))
		_add_mesh(head, "CatchR", _sphere(0.004), Vector3(0.044, 0.097, 0.130), _mat(Color(0.96, 0.94, 0.88), 0.20))
		_add_mesh(head, "BrowL", _box(Vector3(0.042, 0.008, 0.012)), Vector3(-0.040, 0.118, 0.118), _mat(hair_col.darkened(0.08), 0.70))
		_add_mesh(head, "BrowR", _box(Vector3(0.042, 0.008, 0.012)), Vector3(0.040, 0.118, 0.118), _mat(hair_col.darkened(0.08), 0.70))
		_add_mesh(head, "Mouth", _box(Vector3(0.038, 0.008, 0.012)), Vector3(0.0, 0.038, 0.118), _mat(Color(0.62, 0.34, 0.32), 0.55))
	else:
		_add_mesh(head, "EyeL", _sphere(0.014), Vector3(-0.038, 0.092, 0.116), _mat(Color(0.16, 0.12, 0.10), 0.32))
		_add_mesh(head, "EyeR", _sphere(0.014), Vector3(0.038, 0.092, 0.116), _mat(Color(0.16, 0.12, 0.10), 0.32))
		_add_mesh(head, "PupilL", _sphere(0.008), Vector3(-0.038, 0.092, 0.126), _mat(Color(0.08, 0.06, 0.05), 0.28))
		_add_mesh(head, "PupilR", _sphere(0.008), Vector3(0.038, 0.092, 0.126), _mat(Color(0.08, 0.06, 0.05), 0.28))

	_build_hair(head, str(look.get("hair_style", "short")), hair_col, lod)
	_build_headwear(head, str(look.get("headwear", "none")), accent, hair_col, lod)


static func _build_hair(head: Node3D, style: String, hair_col: Color, lod: String) -> void:
	var mat: StandardMaterial3D = _mat(hair_col, 0.82)
	match style:
		"bald":
			return
		"crop":
			_add_mesh(head, "HairCrop", _sphere(0.136), Vector3(0.0, 0.118, -0.012), mat)
		"long":
			_add_mesh(head, "HairCap", _sphere(0.140), Vector3(0.0, 0.118, -0.012), mat)
			_add_mesh(head, "HairFall", _capsule(0.095, 0.30), Vector3(0.0, -0.04, -0.085), mat)
		"bun":
			_add_mesh(head, "HairCap", _sphere(0.138), Vector3(0.0, 0.118, -0.012), mat)
			_add_mesh(head, "HairBun", _sphere(0.055), Vector3(0.0, 0.20, -0.085), mat)
		"braids":
			_add_mesh(head, "HairCap", _sphere(0.138), Vector3(0.0, 0.118, -0.012), mat)
			_add_mesh(head, "BraidL", _capsule(0.028, 0.28), Vector3(-0.105, -0.02, -0.02), mat)
			_add_mesh(head, "BraidR", _capsule(0.028, 0.28), Vector3(0.105, -0.02, -0.02), mat)
		"wrap":
			_add_mesh(head, "HairWrap", _sphere(0.142), Vector3(0.0, 0.118, -0.012), _mat(hair_col.lightened(0.08), 0.78))
		_:
			_add_mesh(head, "HairShort", _sphere(0.138), Vector3(0.0, 0.122, -0.016), mat)
			if lod == LOD_FULL:
				_add_mesh(head, "HairFringe", _box(Vector3(0.15, 0.035, 0.05)), Vector3(0.0, 0.175, 0.078), mat)


static func _build_headwear(head: Node3D, kind: String, accent: Color, hair_col: Color, _lod: String) -> void:
	match kind:
		"hat":
			_add_mesh(head, "HatBrim", _cyl(0.165, 0.025), Vector3(0.0, 0.185, 0.0), _mat(accent.darkened(0.1), 0.74))
			_add_mesh(head, "HatCrown", _cyl(0.10, 0.10), Vector3(0.0, 0.245, 0.0), _mat(accent, 0.72))
		"scarf":
			_add_mesh(head, "HeadScarf", _sphere(0.146), Vector3(0.0, 0.11, -0.01), _mat(accent, 0.76))
			_add_mesh(head, "ScarfTail", _box(Vector3(0.08, 0.16, 0.04)), Vector3(0.08, -0.02, -0.08), _mat(accent.darkened(0.08), 0.76))
		"glasses":
			_add_mesh(head, "LensL", _box(Vector3(0.046, 0.026, 0.010)), Vector3(-0.040, 0.092, 0.132), _mat(Color(0.18, 0.22, 0.28, 0.55), 0.18, 0.35))
			_add_mesh(head, "LensR", _box(Vector3(0.046, 0.026, 0.010)), Vector3(0.040, 0.092, 0.132), _mat(Color(0.18, 0.22, 0.28, 0.55), 0.18, 0.35))
			_add_mesh(head, "Bridge", _box(Vector3(0.028, 0.008, 0.008)), Vector3(0.0, 0.092, 0.132), _mat(Color(0.22, 0.18, 0.12), 0.40, 0.45))
		"wrap":
			_add_mesh(head, "ClothWrap", _sphere(0.148), Vector3(0.0, 0.118, -0.02), _mat(accent.lightened(0.05), 0.80))
			_add_mesh(head, "WrapBand", _cyl(0.135, 0.04), Vector3(0.0, 0.145, 0.0), _mat(hair_col.lightened(0.2), 0.74))
		_:
			pass


static func _build_arm(torso: Node3D, bones: Dictionary, side: String, sign: float, skin: Color, primary: Color, accent: Color, lod: String) -> void:
	var shoulder := Node3D.new()
	shoulder.name = "Shoulder_" + side
	shoulder.position = Vector3(sign * 0.195, 0.40, 0.0)
	torso.add_child(shoulder)
	bones["upper_arm_" + side] = shoulder
	_add_mesh(shoulder, "ShoulderCap", _sphere(0.062), Vector3(0.0, 0.0, 0.0), _mat(primary, 0.72))
	_add_mesh(shoulder, "UpperArm", _capsule(0.052, 0.28), Vector3(0.0, -0.14, 0.0), _mat(primary, 0.74))

	var elbow := Node3D.new()
	elbow.name = "Elbow_" + side
	elbow.position = Vector3(0.0, -0.27, 0.0)
	shoulder.add_child(elbow)
	bones["forearm_" + side] = elbow
	_add_mesh(elbow, "ElbowJoint", _sphere(0.048), Vector3(0.0, 0.0, 0.0), _mat(primary.darkened(0.04), 0.72))
	_add_mesh(elbow, "Forearm", _capsule(0.044, 0.26), Vector3(0.0, -0.13, 0.0), _mat(primary.lightened(0.04), 0.72))
	if lod != LOD_CROWD:
		_add_mesh(elbow, "Cuff", _cyl(0.050, 0.045), Vector3(0.0, -0.24, 0.0), _mat(accent, 0.70))
		_add_mesh(elbow, "Hand", _sphere(0.044), Vector3(0.0, -0.285, 0.012), _mat(skin, 0.58))
	else:
		_add_mesh(elbow, "Hand", _sphere(0.040), Vector3(0.0, -0.275, 0.0), _mat(skin, 0.58))


static func _build_leg(hips: Node3D, bones: Dictionary, side: String, sign: float, primary: Color, lod: String) -> void:
	var thigh := Node3D.new()
	thigh.name = "Thigh_" + side
	thigh.position = Vector3(sign * 0.085, -0.05, 0.0)
	hips.add_child(thigh)
	bones["thigh_" + side] = thigh
	_add_mesh(thigh, "UpperLeg", _capsule(0.068, 0.40), Vector3(0.0, -0.18, 0.0), _mat(primary.darkened(0.16), 0.78))

	var shin := Node3D.new()
	shin.name = "Shin_" + side
	shin.position = Vector3(0.0, -0.36, 0.0)
	thigh.add_child(shin)
	bones["shin_" + side] = shin
	_add_mesh(shin, "KneeJoint", _sphere(0.062), Vector3(0.0, 0.0, 0.0), _mat(primary.darkened(0.18), 0.78))
	_add_mesh(shin, "LowerLeg", _capsule(0.056, 0.38), Vector3(0.0, -0.17, 0.0), _mat(primary.darkened(0.22), 0.80))
	_add_mesh(shin, "Boot", _box(Vector3(0.10, 0.09, 0.18)), Vector3(0.0, -0.40, 0.035), _mat(Color(0.22, 0.16, 0.12), 0.70))
	_add_mesh(shin, "BootToe", _sphere(0.048), Vector3(0.0, -0.405, 0.09), _mat(Color(0.22, 0.16, 0.12), 0.70))
	if lod == LOD_FULL:
		_add_mesh(shin, "BootCuff", _cyl(0.058, 0.055), Vector3(0.0, -0.33, 0.0), _mat(Color(0.28, 0.20, 0.14), 0.72))


static func _build_accessory(torso: Node3D, look: Dictionary, accent: Color, lod: String) -> void:
	if lod == LOD_CROWD:
		return
	var acc: String = str(look.get("accessory", "none"))
	match acc:
		"satchel":
			_add_mesh(torso, "Satchel", _box(Vector3(0.12, 0.14, 0.06)), Vector3(0.17, 0.10, 0.09), _mat(Color(0.36, 0.24, 0.14), 0.78))
			_add_mesh(torso, "SatchelStrap", _box(Vector3(0.04, 0.30, 0.03)), Vector3(0.11, 0.26, 0.09), _mat(Color(0.30, 0.20, 0.12), 0.76))
		"glasses":
			if str(look.get("headwear", "none")) != "glasses":
				var head: Node3D = torso.get_node_or_null("Head")
				if head != null:
					_build_headwear(head, "glasses", accent, Color(0.1, 0.1, 0.1), lod)
		"scarf":
			_add_mesh(torso, "ShoulderScarf", _box(Vector3(0.30, 0.08, 0.17)), Vector3(0.0, 0.42, 0.02), _mat(accent, 0.74))
		_:
			pass


static func _add_mesh(parent: Node3D, node_name: String, mesh: Mesh, pos: Vector3, mat: StandardMaterial3D) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	parent.add_child(mi)
	return mi


static func _mat(color: Color, roughness: float, metallic: float = 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	mat.metallic = metallic
	if color.a < 0.99:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return mat


static func _sphere(radius: float) -> SphereMesh:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 10
	mesh.rings = 5
	return mesh


static func _capsule(radius: float, height: float) -> CapsuleMesh:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = max(height, radius * 2.0 + 0.01)
	mesh.radial_segments = 10
	mesh.rings = 4
	return mesh


static func _cyl(radius: float, height: float) -> CylinderMesh:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = 10
	return mesh


static func _box(size: Vector3) -> BoxMesh:
	var mesh := BoxMesh.new()
	mesh.size = size
	return mesh
