#!/usr/bin/env python3
"""Update/create Milestone 3 JSON data registries cleanly and deterministically."""
import json
import os

DATA_DIR = os.path.expanduser("~/the-world-before/godot/data")


def load_json(name):
    with open(os.path.join(DATA_DIR, name), "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(name, obj):
    with open(os.path.join(DATA_DIR, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2, ensure_ascii=False)
        f.write("\n")


# 1. territories.json -> schema_version 2, outer 6 upgraded to settlement_m3
terr = load_json("territories.json")
terr["schema_version"] = 2

settlement_specs = {
    "maritime_republics": {
        "settlement_name": "Mina Al-Bahar Harbour Quarter",
        "interior_id": "int_outer_maritime_republics",
        "interior_name": "Coral Customs & Sounding House",
        "interior_purpose": "Monsoon harbour ledger desk, reef sounding charts, and salt-weighing veranda.",
        "building_count": 6,
        "ambient_track": "ambient_maritime_republics.ogg",
        "clue_id": "clue_bahar_soundings",
        "plaza_desc": "Sun-washed coral-stone harbour plaza framed by carved timber doors and spice warehouses.",
        "regional_demand": ["millet_grain", "iron_tools", "silk_bolts", "olive_oil", "cacao_beans"],
        "specialty_discount": 0.78,
        "demand_bonus": 1.28,
        "buildings": [
            {"name": "CustomsHouse", "role": "landmark_interior", "family": "swahili_coastal", "offset": [0, -10], "size": [12, 6.4, 10]},
            {"name": "SaltWarehouse", "role": "warehouse", "family": "swahili_coastal", "offset": [-18, -6], "size": [8, 5.0, 7]},
            {"name": "SpiceArcade", "role": "market_stall", "family": "persian", "offset": [18, -6], "size": [8.5, 4.8, 6.5]},
            {"name": "PilotResidence", "role": "residence", "family": "swahili_coastal", "offset": [-16, 12], "size": [7.5, 5.2, 7]},
            {"name": "NavigatorsCourtyard", "role": "gathering_hall", "family": "persian", "offset": [16, 12], "size": [8, 5.4, 7]},
            {"name": "BeaconWatch", "role": "watch_tower", "family": "swahili_coastal", "offset": [-2, -26], "size": [5.5, 8.2, 5.5]},
        ],
    },
    "imperial_cities": {
        "settlement_name": "Aurelia Forum Civic Precinct",
        "interior_id": "int_outer_imperial_cities",
        "interior_name": "Basilica of Weights & Charters",
        "interior_purpose": "Marble civic registry, bronze standard-scale table, and Mediterranean archive alcove.",
        "building_count": 6,
        "ambient_track": "ambient_imperial_cities.ogg",
        "clue_id": "clue_charter_gap",
        "plaza_desc": "Symmetrical travertine forum ringed by colonnades, mosaic vaults, and olive-oil factors.",
        "regional_demand": ["cardamom_spices", "silk_bolts", "indigo_dye", "cacao_beans", "terrace_tea"],
        "specialty_discount": 0.78,
        "demand_bonus": 1.30,
        "buildings": [
            {"name": "CharterBasilica", "role": "landmark_interior", "family": "classical", "offset": [0, -10], "size": [12.5, 6.6, 10]},
            {"name": "MosaicTreasury", "role": "granary", "family": "byzantine", "offset": [-18, -6], "size": [8, 5.6, 7.5]},
            {"name": "LensWorkshop", "role": "artisan", "family": "classical", "offset": [18, -6], "size": [8, 5.0, 6.5]},
            {"name": "SenatorsHouse", "role": "residence", "family": "byzantine", "offset": [-16, 12], "size": [7.5, 5.2, 7]},
            {"name": "OilExchange", "role": "warehouse", "family": "classical", "offset": [16, 12], "size": [8, 4.8, 7]},
            {"name": "CivicObeliskHall", "role": "archive", "family": "byzantine", "offset": [0, -26], "size": [6.5, 7.0, 6.5]},
        ],
    },
    "great_exchange": {
        "settlement_name": "Caravanserai Khor Oasis Quarter",
        "interior_id": "int_outer_great_exchange",
        "interior_name": "Domed Observatory & Caravan Ledger",
        "interior_purpose": "Star-table chamber, silk-route distance ledger, and glazed water-channel alcove.",
        "building_count": 6,
        "ambient_track": "ambient_great_exchange.ogg",
        "clue_id": "clue_khor_table",
        "plaza_desc": "Geometric turquoise-tiled oasis court linking overland caravans, astrolabe makers, and rag-paper scribes.",
        "regional_demand": ["sea_salt", "olive_oil", "cotton_cloth", "cochineal_dye", "iron_tools"],
        "specialty_discount": 0.78,
        "demand_bonus": 1.29,
        "buildings": [
            {"name": "ObservatoryDome", "role": "landmark_interior", "family": "persian", "offset": [0, -10], "size": [12, 6.5, 10]},
            {"name": "SilkVault", "role": "warehouse", "family": "byzantine", "offset": [-18, -6], "size": [8.5, 5.2, 7]},
            {"name": "PaperMillCourt", "role": "artisan", "family": "persian", "offset": [18, -6], "size": [8, 4.8, 6.5]},
            {"name": "DroverLodge", "role": "residence", "family": "persian", "offset": [-16, 12], "size": [7.5, 4.8, 7]},
            {"name": "AstrolabeGallery", "role": "archive", "family": "byzantine", "offset": [16, 12], "size": [7.5, 5.4, 7]},
            {"name": "CaravanCistern", "role": "pavilion", "family": "persian", "offset": [0, -26], "size": [7, 5.6, 7]},
        ],
    },
    "sacred_territories": {
        "settlement_name": "Vihara Kund Stepwell Precinct",
        "interior_id": "int_outer_sacred_territories",
        "interior_name": "Monastic Herbarium & Reading Hall",
        "interior_purpose": "Carved sandstone study hall storing botanical pressings, dye vats, and philosophical folios.",
        "building_count": 6,
        "ambient_track": "ambient_sacred_territories.ogg",
        "clue_id": "clue_redacted_folio",
        "plaza_desc": "Calm stepped water-tank sanctuary flanked by carved sandstone shrines and timber-roofed cloisters.",
        "regional_demand": ["lapis_pigment", "brass_scales", "vellum_folios", "sea_salt", "maize_flour"],
        "specialty_discount": 0.78,
        "demand_bonus": 1.27,
        "buildings": [
            {"name": "HerbariumSanctuary", "role": "landmark_interior", "family": "indian", "offset": [0, -10], "size": [12, 6.6, 10]},
            {"name": "IndigoDyeHouse", "role": "artisan", "family": "indian", "offset": [-18, -6], "size": [8, 5.0, 6.5]},
            {"name": "TimberCloister", "role": "archive", "family": "east_asian", "offset": [18, -6], "size": [8.5, 5.0, 7]},
            {"name": "WeaversHall", "role": "warehouse", "family": "east_asian", "offset": [-16, 12], "size": [7.5, 4.8, 7]},
            {"name": "PilgrimRest", "role": "residence", "family": "indian", "offset": [16, 12], "size": [7.5, 4.8, 7]},
            {"name": "StepwellPavilion", "role": "pavilion", "family": "east_asian", "offset": [0, -26], "size": [7.2, 6.2, 7.2]},
        ],
    },
    "ancestral_republics": {
        "settlement_name": "Tepalco Ceremonial Terrace",
        "interior_id": "int_outer_ancestral_republics",
        "interior_name": "Stepped Solar Calendar Chamber",
        "interior_purpose": "Basalt calendar hall housing agricultural almanacs, cacao tribute tallies, and obsidian tools.",
        "building_count": 6,
        "ambient_track": "ambient_ancestral_republics.ogg",
        "clue_id": "clue_star_drift",
        "plaza_desc": "Broad volcanic-stone plaza oriented to seasonal sunrise lines, surrounded by raised terraces and craft courtyards.",
        "regional_demand": ["glass_lenses", "brass_astrolabes", "rag_paper", "sandalwood_incense", "iron_tools"],
        "specialty_discount": 0.78,
        "demand_bonus": 1.30,
        "buildings": [
            {"name": "SolarChamber", "role": "landmark_interior", "family": "mesoamerican", "offset": [0, -10], "size": [12, 6.4, 10]},
            {"name": "CacaoGranary", "role": "granary", "family": "mesoamerican", "offset": [-18, -6], "size": [8, 5.0, 7]},
            {"name": "ObsidianBench", "role": "artisan", "family": "mesoamerican", "offset": [18, -6], "size": [7.5, 4.6, 6.5]},
            {"name": "TerraceStewardHome", "role": "residence", "family": "mesoamerican", "offset": [-16, 12], "size": [7.5, 4.6, 7]},
            {"name": "CochinealPress", "role": "warehouse", "family": "mesoamerican", "offset": [16, 12], "size": [8, 4.8, 7]},
            {"name": "SolsticePlatform", "role": "watch_tower", "family": "mesoamerican", "offset": [0, -26], "size": [7.5, 7.6, 7.5]},
        ],
    },
    "sealed_territories": {
        "settlement_name": "Station Seven-Null Survey Camp",
        "interior_id": "int_outer_sealed_territories",
        "interior_name": "Sealed Survey Vault & Cylinder Room",
        "interior_purpose": "Hushed dry-stone archive containing brass survey marks, wax cylinders, and pre-Reset strata logs.",
        "building_count": 6,
        "ambient_track": "ambient_sealed_territories.ogg",
        "clue_id": "clue_station_seal",
        "plaza_desc": "Weathered stone survey compound blending stepped foundations, monumental walls, and domed instrument housings.",
        "regional_demand": ["herbal_tonics", "dried_fish", "flatbread", "terrace_tea", "rag_paper"],
        "specialty_discount": 0.84,
        "demand_bonus": 1.32,
        "buildings": [
            {"name": "SurveyVault", "role": "landmark_interior", "family": "african_monumental", "offset": [0, -10], "size": [12, 6.4, 10]},
            {"name": "StrataDepot", "role": "warehouse", "family": "mesoamerican", "offset": [-18, -6], "size": [8, 4.8, 7]},
            {"name": "InstrumentDome", "role": "archive", "family": "byzantine", "offset": [18, -6], "size": [7.5, 5.8, 7]},
            {"name": "SurveyorsQuarters", "role": "residence", "family": "african_monumental", "offset": [-16, 12], "size": [7.5, 4.8, 7]},
            {"name": "WaxArchiveShed", "role": "artisan", "family": "byzantine", "offset": [16, 12], "size": [7.5, 4.6, 6.5]},
            {"name": "ZeroMeridianCairn", "role": "watch_tower", "family": "mesoamerican", "offset": [0, -26], "size": [6.5, 8.0, 6.5]},
        ],
    },
}

for t in terr["territories"]:
    tid = t["id"]
    if tid == "terraced_kingdoms":
        t["density_status"] = "authored_full_m1"
        t["density_label"] = "First City: full 8-district vertical slice with 8 landmark interiors & 30 named NPCs (deepest hub)"
        t["regional_demand"] = ["cardamom_spices", "silk_bolts", "obsidian_chisels", "vellum_folios"]
        t["specialty_discount"] = 0.80
        t["demand_bonus"] = 1.26
    else:
        t["density_status"] = "settlement_m3"
        t["density_label"] = (
            "M3 substantial regional settlement: 6 multi-family buildings, explorable landmark interior, "
            "2 local named NPCs & cross-territory trade loop (lower density than First City)"
        )
        t["settlement_spec"] = settlement_specs[tid]

save_json("territories.json", terr)

# 2. outer_territory_npcs.json -> 12 regional named NPCs (2 per outer territory, full Section 11 schema)
outer_npcs = [
    {
        "id": "rnpc_mr_01", "name": "Nassir Mwinyi", "occupation": "Harbour Customs Pilot",
        "district_id": "outer_maritime_republics", "territory_id": "maritime_republics",
        "cultural_origin": "Swahili Coastal Republics", "architectural_affinity": "swahili_coastal",
        "home": "Pilot Residence", "workplace": "Coral Customs & Sounding House",
        "spawn_offset": {"x": -4.5, "z": 3.5},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Rest at Pilot Residence", "location": "Pilot Residence"},
            {"hour_start": 6, "hour_end": 12, "activity": "Sounding ledger inspection", "location": "Coral Customs & Sounding House"},
            {"hour_start": 12, "hour_end": 18, "activity": "Reef tide charting at harbour plaza", "location": "Mina Al-Bahar Plaza"},
            {"hour_start": 18, "hour_end": 24, "activity": "Evening tea at Navigators Courtyard", "location": "Navigators Courtyard"},
        ],
        "relationships": [{"npc_id": "rnpc_mr_02", "relation": "harbour_partner", "trust": 78}],
        "family": "Sister: Halima; Nephew: Baraka",
        "interests": ["monsoon_winds", "reef_soundings", "salt_trade"],
        "economic_status": "Comfortable Maritime Guild",
        "knowledge": ["monsoon_schedule", "sea_salt_arbitrage", "harbour_depth_shift"],
        "goals": ["Keep the outer reef markers reliable for autumn spice dhows."],
        "dialogue_profile": {
            "greeting": "Salt and steady winds in Mina Al-Bahar. Bring millet or iron from the highlands and the factors will smile.",
            "tone": "warm_practical",
            "topics": ["monsoon_schedule", "sea_salt_arbitrage", "harbour_depth_shift"],
            "attitude": 1,
            "mystery_stance": ["great_discontinuity"],
        },
        "current_activity": "Sounding ledger inspection",
    },
    {
        "id": "rnpc_mr_02", "name": "Safiya Al-Zahrani", "occupation": "Spice Factor & Broker",
        "district_id": "outer_maritime_republics", "territory_id": "maritime_republics",
        "cultural_origin": "Indian Ocean Merchant Lineage", "architectural_affinity": "persian",
        "home": "Navigators Courtyard", "workplace": "Spice Arcade",
        "spawn_offset": {"x": 5.2, "z": 2.8},
        "schedule": [
            {"hour_start": 0, "hour_end": 7, "activity": "Rest at Navigators Courtyard", "location": "Navigators Courtyard"},
            {"hour_start": 7, "hour_end": 13, "activity": "Grading cardamom crates", "location": "Spice Arcade"},
            {"hour_start": 13, "hour_end": 19, "activity": "Negotiating inland caravan manifests", "location": "Mina Al-Bahar Plaza"},
            {"hour_start": 19, "hour_end": 24, "activity": "Balancing silver weights", "location": "Navigators Courtyard"},
        ],
        "relationships": [{"npc_id": "rnpc_mr_01", "relation": "harbour_partner", "trust": 78}],
        "family": "Husband: Tariq; Daughter: Aisha",
        "interests": ["cardamom_grading", "bead_glasswork", "market_poetry"],
        "economic_status": "Prosperous Broker",
        "knowledge": ["spice_prices", "glass_bead_origins", "inland_tariffs"],
        "goals": ["Expand reliable sea-salt shipments toward the Sacred stepwells."],
        "dialogue_profile": {
            "greeting": "Fresh cardamom sells cheap at the quay—carry a sack north to Aurelia Forum if you want fair profit.",
            "tone": "crisp_generous",
            "topics": ["spice_prices", "glass_bead_origins", "inland_tariffs"],
            "attitude": 1,
            "mystery_stance": ["lost_continuum"],
        },
        "current_activity": "Grading cardamom crates",
    },
    {
        "id": "rnpc_ic_01", "name": "Cassian Bellini", "occupation": "Civic Assay Magistrate",
        "district_id": "outer_imperial_cities", "territory_id": "imperial_cities",
        "cultural_origin": "Mediterranean Forum Guild", "architectural_affinity": "classical",
        "home": "Senators House", "workplace": "Basilica of Weights & Charters",
        "spawn_offset": {"x": -4.8, "z": 3.0},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Rest at Senators House", "location": "Senators House"},
            {"hour_start": 6, "hour_end": 12, "activity": "Auditing brass scales", "location": "Basilica of Weights & Charters"},
            {"hour_start": 12, "hour_end": 18, "activity": "Inspecting olive-oil amphorae", "location": "Aurelia Forum Plaza"},
            {"hour_start": 18, "hour_end": 24, "activity": "Reading civic charters", "location": "Senators House"},
        ],
        "relationships": [{"npc_id": "rnpc_ic_02", "relation": "colleague", "trust": 74}],
        "family": "Partner: Livia; Son: Marco",
        "interests": ["metrology", "roman_inspired_law", "mosaic_restoration"],
        "economic_status": "Upper Civic",
        "knowledge": ["brass_standards", "pre_compact_charters", "olive_oil_surplus"],
        "goals": ["Standardise forum weights with the Great Exchange caravanserais."],
        "dialogue_profile": {
            "greeting": "Measure twice, sign once. Aurelia's brass scales stay honest even when distant harvests turn lean.",
            "tone": "measured_courteous",
            "topics": ["brass_standards", "pre_compact_charters", "olive_oil_surplus"],
            "attitude": 0,
            "mystery_stance": ["deliberate_erasure"],
        },
        "current_activity": "Auditing brass scales",
    },
    {
        "id": "rnpc_ic_02", "name": "Elena Papadopoulos", "occupation": "Optician & Vellum Conservator",
        "district_id": "outer_imperial_cities", "territory_id": "imperial_cities",
        "cultural_origin": "Eastern Mediterranean Artisan House", "architectural_affinity": "byzantine",
        "home": "Senators House", "workplace": "Lens Workshop",
        "spawn_offset": {"x": 5.0, "z": 3.4},
        "schedule": [
            {"hour_start": 0, "hour_end": 7, "activity": "Rest at Senators House", "location": "Senators House"},
            {"hour_start": 7, "hour_end": 13, "activity": "Grinding survey lenses", "location": "Lens Workshop"},
            {"hour_start": 13, "hour_end": 19, "activity": "Cataloguing vellum folios", "location": "Civic Obelisk Hall"},
            {"hour_start": 19, "hour_end": 24, "activity": "Polishing brass frames", "location": "Lens Workshop"},
        ],
        "relationships": [{"npc_id": "rnpc_ic_01", "relation": "colleague", "trust": 74}],
        "family": "Brother: Nikos",
        "interests": ["optics", "vellum_binding", "gold_leaf_mosaics"],
        "economic_status": "Skilled Artisan",
        "knowledge": ["lens_grinding", "indigo_demand", "palimpsest_margins"],
        "goals": ["Send ground glass lenses west to Tepalco astronomers."],
        "dialogue_profile": {
            "greeting": "Good light reveals what scraped vellum hides. If you carry indigo or cacao, our guild buys briskly.",
            "tone": "observant_dry",
            "topics": ["lens_grinding", "indigo_demand", "palimpsest_margins"],
            "attitude": 1,
            "mystery_stance": ["deliberate_erasure", "lost_continuum"],
        },
        "current_activity": "Grinding survey lenses",
    },
    {
        "id": "rnpc_ge_01", "name": "Farhad Shirazi", "occupation": "Caravan Astronomer",
        "district_id": "outer_great_exchange", "territory_id": "great_exchange",
        "cultural_origin": "Silk Road Oasis Scholar", "architectural_affinity": "persian",
        "home": "Drover Lodge", "workplace": "Domed Observatory & Caravan Ledger",
        "spawn_offset": {"x": -4.6, "z": 3.2},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Horizon altitude sighting", "location": "Domed Observatory & Caravan Ledger"},
            {"hour_start": 6, "hour_end": 12, "activity": "Resting after night watch", "location": "Drover Lodge"},
            {"hour_start": 12, "hour_end": 18, "activity": "Checking astrolabe rings", "location": "Astrolabe Gallery"},
            {"hour_start": 18, "hour_end": 24, "activity": "Entering star tables", "location": "Domed Observatory & Caravan Ledger"},
        ],
        "relationships": [{"npc_id": "rnpc_ge_02", "relation": "guild_ally", "trust": 81}],
        "family": "Wife: Yasmin; Son: Darius",
        "interests": ["brass_astrolabes", "celestial_drift", "oasis_hydrology"],
        "economic_status": "Respected Scholar",
        "knowledge": ["khor_star_table", "silk_route_days", "sealed_north_trail"],
        "goals": ["Reconcile Khor's transit tables with the southern solstice markers."],
        "dialogue_profile": {
            "greeting": "Between desert dust and turquoise tile, the stars stay patient. Only our old calendars seem to disagree.",
            "tone": "reflective_warm",
            "topics": ["khor_star_table", "silk_route_days", "sealed_north_trail"],
            "attitude": 1,
            "mystery_stance": ["lost_continuum"],
        },
        "current_activity": "Checking astrolabe rings",
    },
    {
        "id": "rnpc_ge_02", "name": "Gulnar Karimova", "occupation": "Silk & Paper Caravan Master",
        "district_id": "outer_great_exchange", "territory_id": "great_exchange",
        "cultural_origin": "Central Asian Trade Confederation", "architectural_affinity": "byzantine",
        "home": "Drover Lodge", "workplace": "Silk Vault",
        "spawn_offset": {"x": 5.0, "z": 2.9},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Rest at Drover Lodge", "location": "Drover Lodge"},
            {"hour_start": 6, "hour_end": 12, "activity": "Inspecting rag-paper bales", "location": "Paper Mill Court"},
            {"hour_start": 12, "hour_end": 18, "activity": "Weighing silk & lapis lots", "location": "Silk Vault"},
            {"hour_start": 18, "hour_end": 24, "activity": "Briefing caravan scouts", "location": "Caravanserai Khor Plaza"},
        ],
        "relationships": [{"npc_id": "rnpc_ge_01", "relation": "guild_ally", "trust": 81}],
        "family": "Sister: Nigora",
        "interests": ["lapis_trade", "water_stops", "multilingual_ledgers"],
        "economic_status": "Prosperous Caravan Master",
        "knowledge": ["caravan_ripples", "silk_arbitrage", "iron_tool_shortage"],
        "goals": ["Keep the southern pass supplied when coastal salt caravans slow down."],
        "dialogue_profile": {
            "greeting": "Silk and lapis leave Khor at oasis rates—salt, olive oil, and sturdy iron tools fetch a handsome margin here.",
            "tone": "brisk_kind",
            "topics": ["caravan_ripples", "silk_arbitrage", "iron_tool_shortage"],
            "attitude": 1,
            "mystery_stance": ["great_discontinuity"],
        },
        "current_activity": "Weighing silk & lapis lots",
    },
    {
        "id": "rnpc_st_01", "name": "Ananya Deshmukh", "occupation": "Chief Botanical Archivist",
        "district_id": "outer_sacred_territories", "territory_id": "sacred_territories",
        "cultural_origin": "Stepwell Monastic College", "architectural_affinity": "indian",
        "home": "Pilgrim Rest", "workplace": "Monastic Herbarium & Reading Hall",
        "spawn_offset": {"x": -4.4, "z": 3.4},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Dawn meditation at Stepwell", "location": "Stepwell Pavilion"},
            {"hour_start": 6, "hour_end": 12, "activity": "Pressing herbal specimens", "location": "Monastic Herbarium & Reading Hall"},
            {"hour_start": 12, "hour_end": 18, "activity": "Logging cotton dye formulas", "location": "Indigo Dye House"},
            {"hour_start": 18, "hour_end": 24, "activity": "Study in Timber Cloister", "location": "Timber Cloister"},
        ],
        "relationships": [{"npc_id": "rnpc_st_02", "relation": "fellow_steward", "trust": 84}],
        "family": "Parents: Rajesh and Meera",
        "interests": ["medicinal_flora", "indigo_chemistry", "water_architecture"],
        "economic_status": "Monastic Stipend",
        "knowledge": ["botanical_exchanges", "monsoon_tonics", "stepwell_silt_strata"],
        "goals": ["Document highland millet and coastal spice cultivars alongside local tonics."],
        "dialogue_profile": {
            "greeting": "Listen to the rain along the stepwell. Good soil knowledge binds distant territories tighter than treaties.",
            "tone": "calm_scholarly",
            "topics": ["botanical_exchanges", "monsoon_tonics", "stepwell_silt_strata"],
            "attitude": 2,
            "mystery_stance": ["great_discontinuity", "lost_continuum"],
        },
        "current_activity": "Pressing herbal specimens",
    },
    {
        "id": "rnpc_st_02", "name": "Wei-Lin Zhou", "occupation": "Joinery & Cloister Steward",
        "district_id": "outer_sacred_territories", "territory_id": "sacred_territories",
        "cultural_origin": "Eastern Timber Guild Exchange", "architectural_affinity": "east_asian",
        "home": "Pilgrim Rest", "workplace": "Timber Cloister",
        "spawn_offset": {"x": 5.1, "z": 3.0},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Rest at Pilgrim Rest", "location": "Pilgrim Rest"},
            {"hour_start": 6, "hour_end": 12, "activity": "Checking roof mortises", "location": "Timber Cloister"},
            {"hour_start": 12, "hour_end": 18, "activity": "Inspecting woven cotton bales", "location": "Weavers Hall"},
            {"hour_start": 18, "hour_end": 24, "activity": "Lantern upkeep on stepwell", "location": "Stepwell Pavilion"},
        ],
        "relationships": [{"npc_id": "rnpc_st_01", "relation": "fellow_steward", "trust": 84}],
        "family": "Sister: Mei-Ling",
        "interests": ["bracket_joinery", "incense_woods", "acoustic_courtyards"],
        "economic_status": "Master Craftsperson",
        "knowledge": ["roof_geometry", "sandalwood_preservation", "lapis_inlay"],
        "goals": ["Keep the cloister eaves weatherproof through heavy monsoon seasons."],
        "dialogue_profile": {
            "greeting": "No iron nails hold these eaves—only honest timber joints and patience. Lapis and brass scales are always welcome here.",
            "tone": "quiet_warm",
            "topics": ["roof_geometry", "sandalwood_preservation", "lapis_inlay"],
            "attitude": 1,
            "mystery_stance": ["deliberate_erasure"],
        },
        "current_activity": "Checking roof mortises",
    },
    {
        "id": "rnpc_ar_01", "name": "Itzel Cuauhtemoc", "occupation": "Solar Calendar Keeper",
        "district_id": "outer_ancestral_republics", "territory_id": "ancestral_republics",
        "cultural_origin": "Highland Ceremonial Republics", "architectural_affinity": "mesoamerican",
        "home": "Terrace Steward Home", "workplace": "Stepped Solar Calendar Chamber",
        "spawn_offset": {"x": -4.6, "z": 3.0},
        "schedule": [
            {"hour_start": 0, "hour_end": 6, "activity": "Pre-dawn horizon marker check", "location": "Solstice Platform"},
            {"hour_start": 6, "hour_end": 12, "activity": "Logging maize planting counts", "location": "Stepped Solar Calendar Chamber"},
            {"hour_start": 12, "hour_end": 18, "activity": "Receiving cacao tallies", "location": "Cacao Granary"},
            {"hour_start": 18, "hour_end": 24, "activity": "Evening community recount", "location": "Tepalco Plaza"},
        ],
        "relationships": [{"npc_id": "rnpc_ar_02", "relation": "workshop_partner", "trust": 79}],
        "family": "Partner: Tlaloc; Daughter: Xochitl",
        "interests": ["solar_alignments", "maize_genetics", "stone_terraces"],
        "economic_status": "Civic Steward",
        "knowledge": ["solstice_offsets", "cacao_pricing", "cochineal_harvests"],
        "goals": ["Compare Tepalco's sunrise shadow angles with Great Exchange star tables."],
        "dialogue_profile": {
            "greeting": "The plaza holds steady while clouds drift over the peaks. Share lenses or paper and we can compare skies.",
            "tone": "steady_curious",
            "topics": ["solstice_offsets", "cacao_pricing", "cochineal_harvests"],
            "attitude": 1,
            "mystery_stance": ["lost_continuum"],
        },
        "current_activity": "Logging maize planting counts",
    },
    {
        "id": "rnpc_ar_02", "name": "Mateo Ixtlil", "occupation": "Obsidian Toolmaker & Dyer",
        "district_id": "outer_ancestral_republics", "territory_id": "ancestral_republics",
        "cultural_origin": "Valley Guild Confederation", "architectural_affinity": "mesoamerican",
        "home": "Terrace Steward Home", "workplace": "Obsidian Bench",
        "spawn_offset": {"x": 4.9, "z": 3.5},
        "schedule": [
            {"hour_start": 0, "hour_end": 7, "activity": "Rest at Terrace Steward Home", "location": "Terrace Steward Home"},
            {"hour_start": 7, "hour_end": 13, "activity": "Knapping precision chisels", "location": "Obsidian Bench"},
            {"hour_start": 13, "hour_end": 19, "activity": "Checking cochineal drying trays", "location": "Cochineal Press"},
            {"hour_start": 19, "hour_end": 24, "activity": "Packing trade crates", "location": "Cacao Granary"},
        ],
        "relationships": [{"npc_id": "rnpc_ar_01", "relation": "workshop_partner", "trust": 79}],
        "family": "Brother: Diego",
        "interests": ["volcanic_glass", "cochineal_crimson", "cacao_roasting"],
        "economic_status": "Independent Craftsperson",
        "knowledge": ["obsidian_edges", "dye_fastness", "maritime_freight"],
        "goals": ["Trade crimson cochineal lots for brass astrolabes and highland iron."],
        "dialogue_profile": {
            "greeting": "Obsidian cuts cleaner than steel for fine carving, yet good iron hinges still win our coin at the plaza.",
            "tone": "frank_friendly",
            "topics": ["obsidian_edges", "dye_fastness", "maritime_freight"],
            "attitude": 1,
            "mystery_stance": ["great_discontinuity"],
        },
        "current_activity": "Knapping precision chisels",
    },
    {
        "id": "rnpc_st7_01", "name": "Soraia Benali", "occupation": "Field Strata Surveyor",
        "district_id": "outer_sealed_territories", "territory_id": "sealed_territories",
        "cultural_origin": "Joint Archive Survey Corps", "architectural_affinity": "african_monumental",
        "home": "Surveyors Quarters", "workplace": "Sealed Survey Vault & Cylinder Room",
        "spawn_offset": {"x": -4.2, "z": 3.2},
        "schedule": [
            {"hour_start": 0, "hour_end": 7, "activity": "Rest at Surveyors Quarters", "location": "Surveyors Quarters"},
            {"hour_start": 7, "hour_end": 13, "activity": "Cataloguing brass survey marks", "location": "Sealed Survey Vault & Cylinder Room"},
            {"hour_start": 13, "hour_end": 19, "activity": "Sighting Zero Meridian Cairn", "location": "Zero Meridian Cairn"},
            {"hour_start": 19, "hour_end": 24, "activity": "Transcribing strata notes", "location": "Instrument Dome"},
        ],
        "relationships": [{"npc_id": "rnpc_st7_02", "relation": "survey_partner", "trust": 86}],
        "family": "Sister: Nadia (lives in First City)",
        "interests": ["geodetic_marks", "acoustic_wax_cylinders", "honest_preservation"],
        "economic_status": "Research Stipend",
        "knowledge": ["station_seven_null_seal", "unrecorded_layer", "supply_line_gaps"],
        "goals": ["Record every intact brass marker without damaging the sealed masonry."],
        "dialogue_profile": {
            "greeting": "Quiet out here, isn't it? Leave the wax seals untouched until we measure them—answers are optional, care is not.",
            "tone": "composed_thoughtful",
            "topics": ["station_seven_null_seal", "unrecorded_layer", "supply_line_gaps"],
            "attitude": 0,
            "mystery_stance": ["great_discontinuity", "deliberate_erasure", "lost_continuum"],
        },
        "current_activity": "Cataloguing brass survey marks",
    },
    {
        "id": "rnpc_st7_02", "name": "Kofi Mensah", "occupation": "Wax Cylinder Conservator",
        "district_id": "outer_sealed_territories", "territory_id": "sealed_territories",
        "cultural_origin": "Terraced Kingdoms Archive Guild", "architectural_affinity": "byzantine",
        "home": "Surveyors Quarters", "workplace": "Wax Archive Shed",
        "spawn_offset": {"x": 4.8, "z": 3.3},
        "schedule": [
            {"hour_start": 0, "hour_end": 7, "activity": "Rest at Surveyors Quarters", "location": "Surveyors Quarters"},
            {"hour_start": 7, "hour_end": 13, "activity": "Sealing dry-salt cases", "location": "Strata Depot"},
            {"hour_start": 13, "hour_end": 19, "activity": "Preserving wax cylinders", "location": "Wax Archive Shed"},
            {"hour_start": 19, "hour_end": 24, "activity": "Checking supply rations", "location": "Surveyors Quarters"},
        ],
        "relationships": [{"npc_id": "rnpc_st7_01", "relation": "survey_partner", "trust": 86}],
        "family": "Parents: Yaw and Abena",
        "interests": ["salt_preservation", "archival_paper", "tea_brewing"],
        "economic_status": "Research Stipend",
        "knowledge": ["cylinder_preservation", "tea_shortage", "caravan_intervals"],
        "goals": ["Keep the camp stocked with herbal tonics, terrace tea, and dry rag paper."],
        "dialogue_profile": {
            "greeting": "If you packed terrace tea or dried fish from the coast, you just made our winter inventory ten times easier.",
            "tone": "gentle_dry",
            "topics": ["cylinder_preservation", "tea_shortage", "caravan_intervals"],
            "attitude": 1,
            "mystery_stance": ["deliberate_erasure"],
        },
        "current_activity": "Preserving wax cylinders",
    },
]
save_json("outer_territory_npcs.json", {"schema_version": 1, "count": len(outer_npcs), "npcs": outer_npcs})

# 3. items_and_economy.json -> add origin_territory & demand_territories for trade arbitrage
econ = load_json("items_and_economy.json")
origin_map = {
    "millet_grain": ("terraced_kingdoms", ["maritime_republics", "sealed_territories"]),
    "flatbread": ("terraced_kingdoms", ["sealed_territories", "great_exchange"]),
    "terrace_tea": ("terraced_kingdoms", ["imperial_cities", "sealed_territories"]),
    "iron_tools": ("terraced_kingdoms", ["maritime_republics", "great_exchange", "ancestral_republics"]),
    "carved_stoneware": ("terraced_kingdoms", ["imperial_cities", "sacred_territories"]),
    "sea_salt": ("maritime_republics", ["great_exchange", "sacred_territories", "terraced_kingdoms"]),
    "cardamom_spices": ("maritime_republics", ["imperial_cities", "terraced_kingdoms"]),
    "glass_beads": ("maritime_republics", ["ancestral_republics", "great_exchange"]),
    "dried_fish": ("maritime_republics", ["sealed_territories", "terraced_kingdoms"]),
    "olive_oil": ("imperial_cities", ["maritime_republics", "great_exchange"]),
    "vellum_folios": ("imperial_cities", ["terraced_kingdoms", "sacred_territories"]),
    "brass_scales": ("imperial_cities", ["sacred_territories", "great_exchange"]),
    "glass_lenses": ("imperial_cities", ["ancestral_republics", "great_exchange"]),
    "silk_bolts": ("great_exchange", ["imperial_cities", "maritime_republics", "terraced_kingdoms"]),
    "lapis_pigment": ("great_exchange", ["sacred_territories", "imperial_cities"]),
    "brass_astrolabes": ("great_exchange", ["ancestral_republics", "maritime_republics"]),
    "rag_paper": ("great_exchange", ["ancestral_republics", "sealed_territories"]),
    "indigo_dye": ("sacred_territories", ["imperial_cities", "great_exchange"]),
    "cotton_cloth": ("sacred_territories", ["great_exchange", "maritime_republics"]),
    "herbal_tonics": ("sacred_territories", ["sealed_territories", "terraced_kingdoms"]),
    "sandalwood_incense": ("sacred_territories", ["ancestral_republics", "imperial_cities"]),
    "cacao_beans": ("ancestral_republics", ["imperial_cities", "maritime_republics"]),
    "cochineal_dye": ("ancestral_republics", ["great_exchange", "imperial_cities"]),
    "obsidian_chisels": ("ancestral_republics", ["terraced_kingdoms", "sacred_territories"]),
    "maize_flour": ("ancestral_republics", ["sacred_territories", "sealed_territories"]),
    "brass_survey_marks": ("sealed_territories", ["imperial_cities", "great_exchange"]),
    "sealed_wax_cylinders": ("sealed_territories", ["terraced_kingdoms", "sacred_territories"]),
    "salt_crystals": ("sealed_territories", ["maritime_republics", "terraced_kingdoms"]),
}
for item in econ["items"]:
    iid = item["id"]
    if iid in origin_map:
        item["origin_territory"], item["demand_territories"] = origin_map[iid]
econ["schema_version"] = 2
save_json("items_and_economy.json", econ)

# 4. atlas_entries.json -> add 12 regional discovery/trade entries (23 -> 35)
atlas = load_json("atlas_entries.json")
existing_ids = {e["id"] for e in atlas["entries"]}
new_atlas = [
    {"id": "reg_mr_customs", "category": "Regional Landmark", "title": "Coral Customs & Sounding House", "evidence_label": "historically_inspired", "unlocked_default": False, "summary": "Coral-stone harbour registry in Mina Al-Bahar tracking monsoon spice dhows, sea-salt weights, and shifting reef soundings."},
    {"id": "reg_mr_trade", "category": "Trade Route", "title": "Monsoon Salt-and-Spice Corridor", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "Maritime link connecting Mina Al-Bahar to First City, Aurelia Forum, Vihara Kund, and distant Tepalco crossings."},
    {"id": "reg_ic_basilica", "category": "Regional Landmark", "title": "Basilica of Weights & Charters", "evidence_label": "historically_inspired", "unlocked_default": False, "summary": "Symmetrical travertine civic hall in Aurelia Forum housing standard bronze balances and pre-Compact charter copies."},
    {"id": "reg_ic_trade", "category": "Trade Route", "title": "Mediterranean Olive & Lens Circuit", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "Caravan and coastal shipping route supplying optical lenses, olive oil, and vellum folios across the inner basin."},
    {"id": "reg_ge_observatory", "category": "Regional Landmark", "title": "Domed Observatory of Khor", "evidence_label": "historically_inspired", "unlocked_default": False, "summary": "Turquoise-tiled oasis observatory preserving multi-era star tables and brass astrolabe calibrations along the Silk Road analogue."},
    {"id": "reg_ge_trade", "category": "Trade Route", "title": "Overland Silk & Lapis Exchange", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "High-value overland conduit binding First City, Aurelia Forum, Vihara Kund, and the sealed northern survey track."},
    {"id": "reg_st_herbarium", "category": "Regional Landmark", "title": "Monastic Herbarium & Reading Hall", "evidence_label": "historically_inspired", "unlocked_default": False, "summary": "Carved sandstone study sanctuary in Vihara Kund preserving dye recipes, botanical pressings, and stepwell silt notes."},
    {"id": "reg_st_trade", "category": "Trade Route", "title": "Stepwell Textile & Tonic Network", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "Monsoon exchange trading indigo dyes, woven cotton, and herbal tonics toward oasis towns and northern camps."},
    {"id": "reg_ar_solar", "category": "Regional Landmark", "title": "Stepped Solar Calendar Chamber", "evidence_label": "historically_inspired", "unlocked_default": False, "summary": "Basalt ceremonial chamber in Tepalco tracking agricultural solstices, cacao tallies, and obsidian craft guilds."},
    {"id": "reg_ar_trade", "category": "Trade Route", "title": "Cross-Ocean Cacao & Cochineal Link", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "Long-haul maritime crossing pairing Tepalco cacao and crimson dye with Mediterranean glass lenses and highland iron."},
    {"id": "reg_sn_vault", "category": "Regional Landmark", "title": "Sealed Survey Vault (Station Seven-Null)", "evidence_label": "speculative_mystery", "unlocked_default": False, "summary": "Weathered joint survey camp storing intact brass markers, salt-packed wax cylinders, and unrecorded transition logs."},
    {"id": "reg_sn_trade", "category": "Trade Route", "title": "Northern Survey Supply Trail", "evidence_label": "fictional_synthesis", "unlocked_default": False, "summary": "Sparse caravan trail linking Caravanserai Khor with Station Seven-Null for dry paper, herbal tonics, and winter rations."},
]
for entry in new_atlas:
    if entry["id"] not in existing_ids:
        atlas["entries"].append(entry)
atlas["schema_version"] = 2
save_json("atlas_entries.json", atlas)

# 5. life_activities.json -> add 6 cross-territory civic contracts (12 -> 18)
acts = load_json("life_activities.json")
existing_acts = {a["id"] for a in acts["activities"]}
new_acts = [
    {
        "id": "act_m3_maritime_sounding",
        "title": "Maritime Sounding Survey",
        "profession": "navigation",
        "npc_id": "rnpc_mr_01",
        "district_id": "outer_maritime_republics",
        "territory_id": "maritime_republics",
        "difficulty": "journeyman",
        "summary": "Verify monsoon tide depth marks beside Mina Al-Bahar's Coral Customs & Sounding House.",
        "steps_text": "Log reef clearance lines with Nassir Mwinyi and cross-check older sounding figures without disturbing buoys.",
        "coin_reward": 42, "skill_xp": 70, "reputation_gain": 14,
        "atlas_unlock_id": "reg_mr_customs", "optional_clue_id": "clue_bahar_soundings", "required_item_id": "",
    },
    {
        "id": "act_m3_forum_scale_check",
        "title": "Regional Forum Scale Calibration",
        "profession": "trading",
        "npc_id": "rnpc_ic_01",
        "district_id": "outer_imperial_cities",
        "territory_id": "imperial_cities",
        "difficulty": "journeyman",
        "summary": "Compare Aurelia Forum's bronze balance standards against incoming coastal spice manifests.",
        "steps_text": "Certify weight tolerances inside the Basilica of Weights & Charters with Cassian Bellini.",
        "coin_reward": 44, "skill_xp": 72, "reputation_gain": 14,
        "atlas_unlock_id": "reg_ic_basilica", "optional_clue_id": "", "required_item_id": "",
    },
    {
        "id": "act_m3_caravan_delivery",
        "title": "Caravan Trade Delivery Ledger",
        "profession": "trading",
        "npc_id": "rnpc_ge_02",
        "district_id": "outer_great_exchange",
        "territory_id": "great_exchange",
        "difficulty": "journeyman",
        "summary": "Balance silk, lapis, and rag-paper dispatches leaving Caravanserai Khor along regional routes.",
        "steps_text": "Reconcile oasis tariffs with Gulnar Karimova and record arbitrage margins for visiting merchants.",
        "coin_reward": 48, "skill_xp": 76, "reputation_gain": 16,
        "atlas_unlock_id": "reg_ge_trade", "optional_clue_id": "clue_khor_table", "required_item_id": "",
    },
    {
        "id": "act_m3_botanical_exchange",
        "title": "Botanical Specimen Exchange",
        "profession": "field_naturalism",
        "npc_id": "rnpc_st_01",
        "district_id": "outer_sacred_territories",
        "territory_id": "sacred_territories",
        "difficulty": "journeyman",
        "summary": "Deliver dried terrace leaf pressings and catalogue stepwell herbal cultivars at Vihara Kund.",
        "steps_text": "Press moisture-safe herbarium sheets with Ananya Deshmukh and document soil-health indicators.",
        "coin_reward": 40, "skill_xp": 74, "reputation_gain": 15,
        "atlas_unlock_id": "reg_st_herbarium", "optional_clue_id": "", "required_item_id": "",
    },
    {
        "id": "act_m3_solstice_crosscheck",
        "title": "Regional Archive & Solstice Cross-Check",
        "profession": "scholarship",
        "npc_id": "rnpc_ar_01",
        "district_id": "outer_ancestral_republics",
        "territory_id": "ancestral_republics",
        "difficulty": "master",
        "summary": "Compare Tepalco's solar horizon angles with Khor's oasis star tables without forcing a single theory.",
        "steps_text": "Record dawn alignment notes inside the Stepped Solar Calendar Chamber with Itzel Cuauhtemoc.",
        "coin_reward": 52, "skill_xp": 85, "reputation_gain": 18,
        "atlas_unlock_id": "reg_ar_solar", "optional_clue_id": "clue_star_drift", "required_item_id": "",
    },
    {
        "id": "act_m3_sealed_mensuration",
        "title": "Sealed Station Mensuration Survey",
        "profession": "craftsmanship",
        "npc_id": "rnpc_st7_01",
        "district_id": "outer_sealed_territories",
        "territory_id": "sealed_territories",
        "difficulty": "master",
        "summary": "Inspect brass survey monuments and salt-packed preservation seals at Station Seven-Null.",
        "steps_text": "Verify plinth levels and log wax-cylinder humidity readings with Soraia Benali.",
        "coin_reward": 56, "skill_xp": 90, "reputation_gain": 18,
        "atlas_unlock_id": "reg_sn_vault", "optional_clue_id": "clue_station_seal", "required_item_id": "",
    },
]
for a in new_acts:
    if a["id"] not in existing_acts:
        acts["activities"].append(a)
acts["schema_version"] = 2
save_json("life_activities.json", acts)

print(f"OK: territories={len(terr['territories'])}, outer_npcs={len(outer_npcs)}, items={len(econ['items'])}, atlas={len(atlas['entries'])}, activities={len(acts['activities'])}")

