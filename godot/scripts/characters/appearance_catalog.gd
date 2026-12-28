class_name AppearanceCatalog
extends RefCounted
## Shared palettes and option lists for player customization and NPC variety.
## All looks are procedural; no network or authored character meshes are required.

const SKIN_TONES: Array[Color] = [
	Color(0.96, 0.82, 0.70),
	Color(0.90, 0.72, 0.56),
	Color(0.80, 0.60, 0.44),
	Color(0.68, 0.48, 0.34),
	Color(0.54, 0.36, 0.26),
	Color(0.40, 0.26, 0.18),
	Color(0.30, 0.20, 0.14),
	Color(0.86, 0.68, 0.58),
]

const HAIR_COLORS: Array[Color] = [
	Color(0.08, 0.06, 0.05),
	Color(0.18, 0.10, 0.06),
	Color(0.32, 0.18, 0.10),
	Color(0.48, 0.30, 0.14),
	Color(0.62, 0.46, 0.22),
	Color(0.78, 0.70, 0.52),
	Color(0.42, 0.42, 0.44),
	Color(0.72, 0.28, 0.16),
]

const CLOTH_COLORS: Array[Color] = [
	Color(0.72, 0.28, 0.22),
	Color(0.22, 0.42, 0.62),
	Color(0.28, 0.52, 0.38),
	Color(0.78, 0.62, 0.28),
	Color(0.46, 0.30, 0.52),
	Color(0.86, 0.84, 0.78),
	Color(0.18, 0.18, 0.20),
	Color(0.62, 0.42, 0.28),
	Color(0.18, 0.48, 0.52),
	Color(0.70, 0.36, 0.42),
]

const HAIR_STYLES: Array[String] = ["short", "crop", "long", "bun", "braids", "wrap", "bald"]
const HEADWEAR: Array[String] = ["none", "hat", "scarf", "glasses", "wrap"]
const ACCESSORIES: Array[String] = ["none", "satchel", "glasses", "scarf"]
const OUTFITS: Array[String] = ["tunic", "jacket", "apron", "vest"]
const SILHOUETTES: Array[String] = ["average", "tall", "broad", "slight"]

const SKIN_LABELS: Array[String] = ["Porcelain", "Warm sand", "Olive", "Amber", "Umber", "Deep umber", "Ebony", "Rose"]
const HAIR_STYLE_LABELS: Array[String] = ["Short", "Crop", "Long", "Bun", "Braids", "Wrapped", "Shaved"]
const HAIR_COLOR_LABELS: Array[String] = ["Black", "Dark brown", "Brown", "Chestnut", "Auburn", "Flax", "Silver", "Copper"]
const HEADWEAR_LABELS: Array[String] = ["None", "Soft hat", "Scarf", "Glasses", "Head wrap"]
const ACCESSORY_LABELS: Array[String] = ["None", "Satchel", "Glasses", "Shoulder scarf"]
const OUTFIT_LABELS: Array[String] = ["Tunic", "Travel jacket", "Gardener apron", "Artisan vest"]
const SILHOUETTE_LABELS: Array[String] = ["Average", "Tall", "Broad", "Slight"]
const CLOTH_LABELS: Array[String] = ["Terracotta", "Harbour blue", "Garden green", "Saffron", "Plum", "Linen", "Charcoal", "Clay", "Teal", "Rose"]


static func default_player_appearance() -> Dictionary:
	return {
		"skin": 2,
		"hair_style": "short",
		"hair_color": 1,
		"headwear": "none",
		"accessory": "satchel",
		"outfit": "tunic",
		"primary": 1,
		"accent": 3,
		"silhouette": "average",
	}


static func sanitize(appearance: Dictionary) -> Dictionary:
	var out: Dictionary = default_player_appearance()
	if appearance.is_empty():
		return out
	out["skin"] = clampi(int(appearance.get("skin", out["skin"])), 0, SKIN_TONES.size() - 1)
	out["hair_color"] = clampi(int(appearance.get("hair_color", out["hair_color"])), 0, HAIR_COLORS.size() - 1)
	out["primary"] = clampi(int(appearance.get("primary", out["primary"])), 0, CLOTH_COLORS.size() - 1)
	out["accent"] = clampi(int(appearance.get("accent", out["accent"])), 0, CLOTH_COLORS.size() - 1)
	var hair: String = str(appearance.get("hair_style", out["hair_style"]))
	out["hair_style"] = hair if HAIR_STYLES.has(hair) else "short"
	var hw: String = str(appearance.get("headwear", out["headwear"]))
	out["headwear"] = hw if HEADWEAR.has(hw) else "none"
	var acc: String = str(appearance.get("accessory", out["accessory"]))
	out["accessory"] = acc if ACCESSORIES.has(acc) else "none"
	var outfit: String = str(appearance.get("outfit", out["outfit"]))
	out["outfit"] = outfit if OUTFITS.has(outfit) else "tunic"
	var sil: String = str(appearance.get("silhouette", out["silhouette"]))
	out["silhouette"] = sil if SILHOUETTES.has(sil) else "average"
	return out


static func appearance_for_npc(profile: Dictionary, tier: String = "named") -> Dictionary:
	var seed_src: String = str(profile.get("id", profile.get("name", "citizen")))
	var h: int = abs(seed_src.hash())
	var origin: String = str(profile.get("cultural_origin", "")).to_lower()
	var job: String = str(profile.get("occupation", "")).to_lower()
	var affinity: String = str(profile.get("architectural_affinity", "")).to_lower()

	var skin: int = h % SKIN_TONES.size()
	if origin.contains("highland") or origin.contains("terrace") or affinity == "african_monumental":
		skin = 3 + (h % 4)
	elif origin.contains("coast") or affinity == "swahili_coastal":
		skin = 2 + (h % 4)
	elif affinity == "east_asian":
		skin = h % 3
	elif affinity == "persian" or affinity == "byzantine":
		skin = 1 + (h % 4)
	elif affinity == "indian" or affinity == "mesoamerican":
		skin = 2 + (h % 4)
	elif affinity == "classical":
		skin = 1 + (h % 3)

	var hair_style: String = HAIR_STYLES[h % HAIR_STYLES.size()]
	if hair_style == "bald" and tier == "named":
		hair_style = "short"
	var headwear: String = "none"
	var accessory: String = "none"
	var outfit: String = OUTFITS[h % OUTFITS.size()]

	if job.contains("garden") or job.contains("botan") or job.contains("herb") or job.contains("hydro"):
		outfit = "apron"
		accessory = "satchel"
	elif job.contains("smith") or job.contains("potter") or job.contains("carver") or job.contains("weaver") or job.contains("kiln"):
		outfit = "vest"
	elif job.contains("trader") or job.contains("broker") or job.contains("factor") or job.contains("merchant"):
		outfit = "jacket"
		accessory = "satchel"
		headwear = "hat" if (h % 2 == 0) else "none"
	elif job.contains("archiv") or job.contains("scribe") or job.contains("scholar") or job.contains("astronom") or job.contains("historian"):
		outfit = "tunic"
		headwear = "glasses" if (h % 2 == 0) else "none"
		accessory = "glasses"
	elif job.contains("steward") or job.contains("herald") or job.contains("keeper") or job.contains("clerk"):
		outfit = "jacket"
		headwear = "scarf" if (h % 3 == 0) else "none"
	elif job.contains("inn") or job.contains("baker") or job.contains("tea"):
		outfit = "apron"
	elif job.contains("caravan") or job.contains("mule") or job.contains("guide"):
		outfit = "jacket"
		headwear = "hat"
		accessory = "satchel"

	if affinity == "east_asian" and headwear == "none" and (h % 3 == 0):
		headwear = "wrap"
		hair_style = "bun"
	if affinity == "persian" and (h % 2 == 0):
		headwear = "wrap"
	if affinity == "indian" and (h % 3 == 0):
		hair_style = "long"

	var silhouette: String = SILHOUETTES[h % SILHOUETTES.size()]
	if job.contains("smith") or job.contains("quartermaster"):
		silhouette = "broad"
	elif job.contains("apprentice") or job.contains("scribe"):
		silhouette = "slight"

	return sanitize({
		"skin": skin,
		"hair_style": hair_style,
		"hair_color": h % HAIR_COLORS.size(),
		"headwear": headwear,
		"accessory": accessory,
		"outfit": outfit,
		"primary": h % CLOTH_COLORS.size(),
		"accent": int(h / 7) % CLOTH_COLORS.size(),
		"silhouette": silhouette,
	})


static func silhouette_scale(preset: String) -> Vector3:
	match preset:
		"tall":
			return Vector3(0.96, 1.08, 0.96)
		"broad":
			return Vector3(1.10, 0.98, 1.08)
		"slight":
			return Vector3(0.92, 0.94, 0.92)
		_:
			return Vector3.ONE
