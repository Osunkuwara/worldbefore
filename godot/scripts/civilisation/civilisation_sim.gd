extends Node
## Distance-based 6-system living civilisation simulation:
## Population, Economy, Environment, Culture, Infrastructure, Social/Political.
## Milestone 3: cross-territory trade routes, regional ripple propagation on harvest/caravan
## events, and regional supply/demand helpers.

signal territory_state_updated(territory_id: String, state: Dictionary)
signal simulation_event(event_id: String, territory_id: String, summary: String)
signal trade_route_rippled(from_id: String, to_id: String, delta_price: float)

const TERRITORIES_PATH: String = "res://data/territories.json"

var territories_meta: Dictionary = {}
var states: Dictionary = {}
var trade_routes: Dictionary = {} # tid -> Array[String]
var regional_modifiers: Dictionary = {} # tid -> {caravan_pulse, supply_bias}
var active_territory_id: String = "terraced_kingdoms"
var macro_tick_accumulator: float = 0.0
var sim_hours_elapsed: int = 0
var current_weather: String = "clear"


func _ready() -> void:
	load_defaults()


func load_defaults() -> void:
	states.clear()
	territories_meta.clear()
	trade_routes.clear()
	regional_modifiers.clear()
	var file: FileAccess = FileAccess.open(TERRITORIES_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	for t in parsed.get("territories", []):
		var tid: String = str(t.get("id", ""))
		if tid == "":
			continue
		territories_meta[tid] = t
		states[tid] = t.get("initial_sim", {}).duplicate(true)
		var links: Array = []
		for dst in t.get("connected_to", []):
			links.append(str(dst))
		trade_routes[tid] = links
		regional_modifiers[tid] = {"caravan_pulse": 0.0, "supply_bias": 0.0}


func set_active_territory(territory_id: String) -> void:
	if states.has(territory_id):
		active_territory_id = territory_id


func set_weather_context(weather_id: String) -> void:
	if weather_id != "":
		current_weather = weather_id


## Modest hourly weather coupling for the active territory only.
## Rain slightly restores harvest/soil; dust haze dries them. Values stay small
## so authored events such as poor_harvest remain the dominant shocks.
func apply_weather_effects(weather_id: String = "", territory_id: String = "") -> Dictionary:
	var wid: String = weather_id if weather_id != "" else current_weather
	set_weather_context(wid)
	var tid: String = territory_id if territory_id != "" else active_territory_id
	if not states.has(tid):
		return {"ok": false, "territory_id": tid}
	var st: Dictionary = states[tid]
	var env: Dictionary = st["environment"]
	var inf: Dictionary = st["infrastructure"]
	var harvest_delta: float = 0.0
	var soil_delta: float = 0.0
	var water_delta: float = 0.0
	match wid:
		"highland_rain":
			harvest_delta = 0.8
			soil_delta = 0.35
			water_delta = 0.25
		"mist":
			harvest_delta = 0.25
			soil_delta = 0.10
		"dust_haze":
			harvest_delta = -0.7
			soil_delta = -0.30
			water_delta = -0.20
		"breeze":
			harvest_delta = 0.05
		_:
			harvest_delta = 0.0
	env["harvest_yield"] = clamp(float(env["harvest_yield"]) + harvest_delta, 10.0, 100.0)
	env["soil_health"] = clamp(float(env["soil_health"]) + soil_delta, 10.0, 100.0)
	inf["water_conduits"] = clamp(float(inf["water_conduits"]) + water_delta, 10.0, 100.0)
	territory_state_updated.emit(tid, st)
	return {
		"ok": true,
		"territory_id": tid,
		"weather": wid,
		"harvest_yield": float(env["harvest_yield"]),
		"soil_health": float(env["soil_health"]),
	}


func get_civic_rumour_note(territory_id: String = "") -> String:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	var st: Dictionary = states.get(tid, {})
	if st.is_empty():
		return "The weather is %s." % current_weather.replace("_", " ")
	var food: float = float(st["economy"]["food_supply"])
	var unrest: float = float(st["social_political"]["unrest"])
	var harvest: float = float(st["environment"]["harvest_yield"])
	var weather_label: String = current_weather.replace("_", " ")
	var note: String = "The sky is %s." % weather_label
	if food < 55.0:
		note += " Granaries are tight and stallholders watch every sack."
	elif harvest < 50.0:
		note += " The last harvest still looks thin on the terraces."
	elif food > 80.0:
		note += " The granaries look comfortable this week."
	if unrest > 35.0:
		note += " People in the squares sound uneasy."
	elif unrest < 18.0:
		note += " The district feels settled."
	return note


func get_territory_state(territory_id: String) -> Dictionary:
	return states.get(territory_id, {})


func get_connected_territories(territory_id: String) -> Array:
	return trade_routes.get(territory_id, [])


func get_price_index(territory_id: String = "") -> float:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	var st: Dictionary = states.get(tid, {})
	var eco: Dictionary = st.get("economy", {})
	return float(eco.get("price_index", 1.0))


func get_item_regional_factor(item_info: Dictionary, territory_id: String = "") -> Dictionary:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	var meta: Dictionary = territories_meta.get(tid, {})
	var origin: String = str(item_info.get("origin_territory", ""))
	var demands: Array = item_info.get("demand_territories", [])
	var mod: float = 1.0
	var tag: String = "Standard"
	if origin == tid:
		mod = float(meta.get("specialty_discount", 0.78))
		tag = "Local Surplus"
	elif demands.has(tid):
		mod = float(meta.get("demand_bonus", 1.28))
		tag = "High Demand"
	var rm: Dictionary = regional_modifiers.get(tid, {})
	var bias: float = clampf(float(rm.get("supply_bias", 0.0)), -0.15, 0.20)
	return {"multiplier": maxf(0.55, mod + bias), "tag": tag}


func get_territory_trade_summary(territory_id: String = "") -> Dictionary:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	var meta: Dictionary = territories_meta.get(tid, {})
	return {
		"territory_id": tid,
		"price_index": get_price_index(tid),
		"connected_routes": get_connected_territories(tid),
		"specialties": meta.get("trade_specialties", []),
		"regional_demand": meta.get("regional_demand", []),
		"modifiers": regional_modifiers.get(tid, {}),
	}


func advance_hour(hours: int = 1) -> void:
	for _i in range(hours):
		sim_hours_elapsed += 1
		_tick_territory_detailed(active_territory_id)
		if sim_hours_elapsed % 6 == 0:
			for tid in states.keys():
				if tid != active_territory_id:
					_tick_territory_macro(tid)


func _tick_territory_detailed(tid: String) -> void:
	if not states.has(tid):
		return
	var st: Dictionary = states[tid]
	var pop: Dictionary = st["population"]
	var eco: Dictionary = st["economy"]
	var env: Dictionary = st["environment"]
	var cul: Dictionary = st["culture"]
	var inf: Dictionary = st["infrastructure"]
	var soc: Dictionary = st["social_political"]

	var harvest: float = float(env["harvest_yield"])
	var food: float = float(eco["food_supply"])
	var reserves: float = float(inf["granary_reserves"])

	if harvest < 60.0:
		food = max(10.0, food - 0.6)
		reserves = max(5.0, reserves - 0.4)
	else:
		food = min(100.0, food + 0.25)
		reserves = min(100.0, reserves + 0.15)

	eco["food_supply"] = food
	inf["granary_reserves"] = reserves

	var scarcity_ratio: float = clamp((80.0 - food) / 80.0, -0.2, 0.9)
	eco["price_index"] = snapped(clamp(1.0 + scarcity_ratio * 0.85, 0.75, 2.2), 0.01)

	var target_wellbeing: float = clamp((food * 0.45) + (float(inf["water_conduits"]) * 0.3) + ((100.0 - float(soc["unrest"])) * 0.25), 15.0, 100.0)
	pop["wellbeing"] = lerpf(float(pop["wellbeing"]), target_wellbeing, 0.08)

	cul["harmony"] = clamp(lerpf(float(cul["harmony"]), float(soc["civic_trust"]), 0.05), 10.0, 100.0)

	# Decay temporary trade-route modifiers gently toward equilibrium.
	if regional_modifiers.has(tid):
		var rm: Dictionary = regional_modifiers[tid]
		rm["caravan_pulse"] = float(rm.get("caravan_pulse", 0.0)) * 0.95
		rm["supply_bias"] = float(rm.get("supply_bias", 0.0)) * 0.97

	territory_state_updated.emit(tid, st)


func _tick_territory_macro(tid: String) -> void:
	if not states.has(tid):
		return
	var st: Dictionary = states[tid]
	var eco: Dictionary = st["economy"]
	var env: Dictionary = st["environment"]
	var drift: float = sin(float(sim_hours_elapsed) * 0.05 + float(tid.length())) * 0.4
	eco["food_supply"] = clamp(float(eco["food_supply"]) + drift, 20.0, 98.0)
	env["harvest_yield"] = clamp(float(env["harvest_yield"]) + drift * 0.5, 18.0, 96.0)
	var scarcity: float = clamp((80.0 - float(eco["food_supply"])) / 80.0, -0.2, 0.75)
	eco["price_index"] = snapped(clamp(1.0 + scarcity * 0.7, 0.78, 2.0), 0.01)
	if regional_modifiers.has(tid):
		regional_modifiers[tid]["supply_bias"] = float(regional_modifiers[tid].get("supply_bias", 0.0)) * 0.92
	territory_state_updated.emit(tid, st)


func _propagate_trade_ripple(origin_id: String, food_delta: float, price_delta: float, supply_bias_delta: float) -> Array:
	var rippled: Array = []
	for neighbor in trade_routes.get(origin_id, []):
		var nid: String = str(neighbor)
		if not states.has(nid):
			continue
		var nst: Dictionary = states[nid]
		nst["economy"]["food_supply"] = clamp(float(nst["economy"]["food_supply"]) + food_delta, 12.0, 99.0)
		nst["economy"]["price_index"] = snapped(clamp(float(nst["economy"]["price_index"]) + price_delta, 0.75, 2.2), 0.01)
		if not regional_modifiers.has(nid):
			regional_modifiers[nid] = {"caravan_pulse": 0.0, "supply_bias": 0.0}
		regional_modifiers[nid]["supply_bias"] = clampf(float(regional_modifiers[nid].get("supply_bias", 0.0)) + supply_bias_delta, -0.15, 0.20)
		regional_modifiers[nid]["caravan_pulse"] = price_delta
		territory_state_updated.emit(nid, nst)
		trade_route_rippled.emit(origin_id, nid, price_delta)
		rippled.append(nid)
	return rippled


func trigger_event(event_id: String, territory_id: String = "") -> String:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	if not states.has(tid):
		return "Unknown territory: " + tid
	var st: Dictionary = states[tid]
	var msg: String = ""
	match event_id:
		"poor_harvest":
			st["environment"]["harvest_yield"] = max(10.0, float(st["environment"]["harvest_yield"]) - 32.0)
			st["environment"]["soil_health"] = max(15.0, float(st["environment"]["soil_health"]) - 8.0)
			st["economy"]["food_supply"] = max(10.0, float(st["economy"]["food_supply"]) - 28.0)
			st["economy"]["price_index"] = snapped(min(2.2, float(st["economy"]["price_index"]) + 0.36), 0.01)
			st["infrastructure"]["granary_reserves"] = max(10.0, float(st["infrastructure"]["granary_reserves"]) - 18.0)
			st["population"]["wellbeing"] = max(15.0, float(st["population"]["wellbeing"]) - 12.0)
			st["social_political"]["civic_trust"] = max(15.0, float(st["social_political"]["civic_trust"]) - 9.0)
			st["social_political"]["unrest"] = min(90.0, float(st["social_political"]["unrest"]) + 14.0)
			var nbrs: Array = _propagate_trade_ripple(tid, -6.5, 0.09, 0.05)
			msg = "Poor harvest in %s reduced food supply, lifted local prices to %.2fx, and rippled trade pressure to %d route partner(s)." % [tid, float(st["economy"]["price_index"]), nbrs.size()]
		"bumper_caravan":
			st["economy"]["liquidity"] = min(100.0, float(st["economy"]["liquidity"]) + 12.0)
			st["economy"]["food_supply"] = min(100.0, float(st["economy"]["food_supply"]) + 14.0)
			st["economy"]["price_index"] = snapped(max(0.78, float(st["economy"]["price_index"]) - 0.14), 0.01)
			st["culture"]["festival_vitality"] = min(100.0, float(st["culture"]["festival_vitality"]) + 8.0)
			st["social_political"]["unrest"] = max(0.0, float(st["social_political"]["unrest"]) - 6.0)
			var nbrs2: Array = _propagate_trade_ripple(tid, 5.0, -0.05, -0.04)
			msg = "Bumper caravan arrived in %s, easing prices to %.2fx and brightening %d connected trade hub(s)." % [tid, float(st["economy"]["price_index"]), nbrs2.size()]
		"conduit_repair":
			st["infrastructure"]["water_conduits"] = min(100.0, float(st["infrastructure"]["water_conduits"]) + 15.0)
			st["social_political"]["civic_trust"] = min(100.0, float(st["social_political"]["civic_trust"]) + 7.0)
			msg = "Terrace water conduits restored in %s, improving household confidence." % tid
		_:
			msg = "Observed event '%s' in %s." % [event_id, tid]
	territory_state_updated.emit(tid, st)
	simulation_event.emit(event_id, tid, msg)
	if has_node("/root/AtlasJournalSystem"):
		AtlasJournalSystem.add_journal_entry("Civic Notice", msg)
	return msg


func get_summary_text(territory_id: String = "") -> String:
	var tid: String = territory_id if territory_id != "" else active_territory_id
	var st: Dictionary = states.get(tid, {})
	if st.is_empty():
		return "No simulation data."
	return "Pop: %d (WB %.0f) | Food: %.0f | Price: %.2fx | Harvest: %.0f | Trust: %.0f | Unrest: %.0f | Routes: %d" % [
		int(st["population"]["count"]),
		float(st["population"]["wellbeing"]),
		float(st["economy"]["food_supply"]),
		float(st["economy"]["price_index"]),
		float(st["environment"]["harvest_yield"]),
		float(st["social_political"]["civic_trust"]),
		float(st["social_political"]["unrest"]),
		get_connected_territories(tid).size(),
	]


func serialize() -> Dictionary:
	return {
		"active_territory_id": active_territory_id,
		"sim_hours_elapsed": sim_hours_elapsed,
		"current_weather": current_weather,
		"states": states.duplicate(true),
		"regional_modifiers": regional_modifiers.duplicate(true),
	}


func deserialize(data: Dictionary) -> void:
	active_territory_id = str(data.get("active_territory_id", active_territory_id))
	sim_hours_elapsed = int(data.get("sim_hours_elapsed", 0))
	current_weather = str(data.get("current_weather", current_weather))
	if data.has("states") and typeof(data["states"]) == TYPE_DICTIONARY:
		states = data["states"].duplicate(true)
	if data.has("regional_modifiers") and typeof(data["regional_modifiers"]) == TYPE_DICTIONARY:
		regional_modifiers = data["regional_modifiers"].duplicate(true)

