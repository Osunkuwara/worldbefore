extends SceneTree
## Headless Godot 4.4.1 runtime verification for THE WORLD BEFORE (Milestone 1 + Milestone 2).

var _passed: int = 0
var _failed: int = 0

func _check(label: String, ok: bool, detail: String = "") -> void:
	if ok:
		_passed += 1
		print("[PASS] ", label, (" — " + detail if detail != "" else ""))
	else:
		_failed += 1
		printerr("[FAIL] ", label, (" — " + detail if detail != "" else ""))

func _init() -> void:
	call_deferred("_run_suite")

func _run_suite() -> void:
	print("=== GODOT 4.4.1 HEADLESS VERIFICATION SUITE (M1 + M2 + M3) ===")
	var save_mgr := root.get_node_or_null("SaveManager")
	var civ := root.get_node_or_null("CivilisationSim")
	var inv := root.get_node_or_null("InventorySystem")
	var mkt := root.get_node_or_null("MarketplaceSystem")
	var disc := root.get_node_or_null("DiscoverySystem")
	var myst := root.get_node_or_null("ResetMysterySystem")
	var atlas := root.get_node_or_null("AtlasJournalSystem")
	var travel := root.get_node_or_null("GlobalTravelManager")
	var audio := root.get_node_or_null("AmbientAudioManager")
	var acts := root.get_node_or_null("LifeActivitiesSystem")

	_check("All 10 autoload singletons initialized",
		save_mgr != null and civ != null and inv != null and mkt != null and disc != null and myst != null and atlas != null and travel != null and audio != null and acts != null)

	# 1. Load main scene and verify full 3D world build
	var packed: PackedScene = load("res://scenes/main.tscn")
	_check("main.tscn loads cleanly", packed != null)
	if packed != null:
		var main_node: Node = packed.instantiate()
		root.add_child(main_node)

		var builder = main_node.get_node_or_null("FirstCityBuilder")
		var npc_mgr = main_node.get_node_or_null("NPCManager")
		var player = main_node.get_node_or_null("Player")
		var hud = main_node.get_node_or_null("MobileTouchHUD")

		_check("FirstCityBuilder constructed 8 districts", builder != null and builder.districts_data.size() == 8,
			"districts=%d" % (builder.districts_data.size() if builder != null else -1))
		_check("AGE validated all 8 architectural families & tri/draw-call budgets",
			builder != null and builder.age.get_supported_families().size() == 8 and bool(builder.age_budget_summary.get("all_ok", false)) and int(builder.age_budget_summary.get("families_covered", 0)) == 8,
			"structures=%d tris=%d dc=%d fams=%d" % [
				int(builder.age_budget_summary.get("structure_count", 0)),
				int(builder.age_budget_summary.get("total_triangles", 0)),
				int(builder.age_budget_summary.get("total_draw_calls", 0)),
				int(builder.age_budget_summary.get("families_covered", 0)),
			])
		_check("3-tier NPCManager spawned 30 named + routine + crowd NPCs",
			npc_mgr != null and npc_mgr.named_agents.size() == 30 and npc_mgr.routine_agents.size() == 16 and npc_mgr.crowd_agents.size() == 24,
			"named=%d routine=%d crowd=%d" % [npc_mgr.named_agents.size(), npc_mgr.routine_agents.size(), npc_mgr.crowd_agents.size()])
		_check("Player 1st/3rd person camera toggle works",
			player != null and player.camera_mode == "third_person" and player.toggle_camera_mode() == "first_person" and player.toggle_camera_mode() == "third_person")
		_check("MobileTouchHUD mounted cleanly", hud != null)

		# 2. All 8 authored landmark interiors built + enter/exit portal verification
		var int_count: int = builder.get_interior_count()
		var portals_ok: bool = true
		var lights_ok: bool = true
		for d in builder.districts_data:
			var did: String = str(d.get("id", ""))
			var info: Dictionary = builder.get_interior(did)
			if info.is_empty() or not bool(info.get("has_warm_light", false)):
				lights_ok = false
			var enter_r: Dictionary = main_node.enter_interior(did)
			var exit_r: Dictionary = main_node.exit_interior(did)
			if not bool(enter_r.get("ok", false)) or not bool(exit_r.get("ok", false)):
				portals_ok = false
		_check("8 authored landmark interiors built with warm lighting & props",
			int_count == 8 and lights_ok, "interiors=%d" % int_count)
		_check("All 8 interior enter/exit portals function & track visited interiors",
			portals_ok and acts.unlocked_interiors.size() == 8, "visited=%d" % acts.unlocked_interiors.size())

		# 3. All 5 dedicated interactive UI panels mounted & operate cleanly
		var panels_mounted: bool = (
			hud.dialogue_panel != null and
			hud.marketplace_panel != null and
			hud.atlas_journal_panel != null and
			hud.world_map_panel != null and
			hud.activities_inventory_panel != null
		)
		hud.open_market("terraced_kingdoms")
		var mkt_open_ok: bool = hud.marketplace_panel.visible
		hud.open_atlas_tab(2)
		var atlas_open_ok: bool = hud.atlas_journal_panel.visible and not hud.marketplace_panel.visible
		hud.open_map_tab(1)
		var map_open_ok: bool = hud.world_map_panel.visible
		hud.open_activities_tab(1)
		var act_open_ok: bool = hud.activities_inventory_panel.visible
		hud.close_all_panels()
		_check("All 5 interactive UI panels mounted & toggle cleanly without overlap",
			panels_mounted and mkt_open_ok and atlas_open_ok and map_open_ok and act_open_ok and not hud.is_any_panel_open())

		# 4. NPC schedule phase transitions & stateful multi-turn dialogue
		var sample_npc = npc_mgr.get_npc_by_id("npc_01")
		sample_npc.update_schedule(9)
		var pos_morning: Vector3 = sample_npc.position
		sample_npc.update_schedule(13)
		var pos_midday: Vector3 = sample_npc.position
		sample_npc.update_schedule(20)
		var pos_evening: Vector3 = sample_npc.position
		sample_npc.update_schedule(23)
		var phase_night: String = sample_npc.current_schedule_phase
		_check("NPC day/night schedule transitions phases & positions",
			pos_morning != pos_midday and pos_midday != pos_evening and phase_night == "night",
			"phase=%s moved=%.1fm" % [phase_night, pos_morning.distance_to(pos_evening)])

		var before_rel: int = sample_npc.relationship_score
		hud.open_dialogue(sample_npc)
		var d1: Dictionary = hud.dialogue_panel.select_topic("lore")
		var d2: Dictionary = hud.dialogue_panel.select_topic("mystery")
		hud.close_all_panels()
		_check("DialoguePanel updates relationship, flags & optional mystery clues",
			bool(d1.get("ok", false)) and bool(d2.get("ok", false)) and sample_npc.relationship_score > before_rel and sample_npc.has_dialogue_flag("asked_lore") and sample_npc.times_spoken >= 1,
			"rel %d->%d (%s) clue=%s" % [before_rel, sample_npc.relationship_score, sample_npc.get_relationship_tier(), str(d2.get("clue_found", ""))])

		# 5. All 7 territories reachable via GlobalTravelManager
		var all_terrs: Array = travel.get_all_territories()
		_check("GlobalTravelManager exposes 7 territories", all_terrs.size() == 7, "count=%d" % all_terrs.size())
		var travel_ok: bool = true
		for t in all_terrs:
			var r: Dictionary = travel.travel_to(str(t["id"]))
			if not bool(r.get("ok", false)):
				travel_ok = false
		_check("All 7 territories reachable via travel_to()", travel_ok, "visited=%d" % travel.visited_territories.size())
		travel.travel_to("terraced_kingdoms")

		# 6. 6-system living civilisation cascade test
		var before_food: float = float(civ.get_territory_state("terraced_kingdoms")["economy"]["food_supply"])
		var before_price: float = civ.get_price_index("terraced_kingdoms")
		civ.trigger_event("poor_harvest", "terraced_kingdoms")
		var after_food: float = float(civ.get_territory_state("terraced_kingdoms")["economy"]["food_supply"])
		var after_price: float = civ.get_price_index("terraced_kingdoms")
		civ.advance_hour(6)
		_check("Living sim cascade: poor_harvest lowers food & raises prices",
			after_food < before_food and after_price > before_price,
			"food %.1f->%.1f, price %.2f->%.2f" % [before_food, after_food, before_price, after_price])

		# 7. MarketplacePanel + MarketplaceSystem live buy/sell round-trip
		inv.apply_background("merchant")
		var start_coins: int = inv.coins
		hud.marketplace_panel.open_market("terraced_kingdoms")
		var buy_res: Dictionary = hud.marketplace_panel.execute_buy("millet_grain", 1)
		var sell_res: Dictionary = hud.marketplace_panel.execute_sell("millet_grain", 1)
		hud.close_all_panels()
		_check("MarketplacePanel buy/sell executes cleanly with dynamic pricing",
			bool(buy_res.get("ok", false)) and bool(sell_res.get("ok", false)) and inv.coins < start_coins,
			"coins %d->%d (buy %d, sell %d)" % [start_coins, inv.coins, int(buy_res.get("total_price", 0)), int(sell_res.get("total_price", 0))])

		# 8. Practical non-combat Life Activities & skill progression
		var pre_act_coins: int = inv.coins
		var a_res: Dictionary = acts.accept_activity("act_brass_pin_calibration")
		var c_res: Dictionary = acts.complete_activity("act_brass_pin_calibration")
		var a_res2: Dictionary = acts.accept_activity("act_kiln_glaze_trial")
		var c_res2: Dictionary = acts.complete_activity("act_kiln_glaze_trial")
		_check("LifeActivitiesSystem completes contracts & levels practical skills (non-combat)",
			acts.non_combat_only and bool(a_res.get("ok", false)) and bool(c_res.get("ok", false)) and bool(a_res2.get("ok", false)) and bool(c_res2.get("ok", false)) and acts.get_skill_level("craftsmanship") >= 2 and inv.coins > pre_act_coins,
			"craft_lvl=%d xp=%d coins=%d->%d" % [acts.get_skill_level("craftsmanship"), acts.get_skill_xp("craftsmanship"), pre_act_coins, inv.coins])

		# 9. 4-stage optional Reset mystery progression & balanced evidence
		myst.discover_clue("clue_silver_weight")
		myst.discover_clue("clue_charter_gap")
		myst.discover_clue("clue_star_drift")
		myst.discover_clue("clue_station_seal")
		var scores: Dictionary = myst.get_interpretation_scores()
		var stage_prog: Array = myst.get_stage_progress()
		myst.set_preferred_interpretation("undecided")
		_check("4-stage optional Reset mystery tracks stages & all 3 interpretations (no forced ending)",
			stage_prog.size() == 4 and myst.unlocked_stages.size() == 4 and int(scores["great_discontinuity"]) > 0 and int(scores["deliberate_erasure"]) > 0 and int(scores["lost_continuum"]) > 0 and not myst.forced_ending,
			"stages=%d/%d scores=%s" % [myst.unlocked_stages.size(), stage_prog.size(), str(scores)])

		# 10. Outer 6 territories built as multi-building settlements + explorable landmark interiors (M3)
		var outer_sb = builder.settlement_builder
		var outer_ok: bool = outer_sb != null and outer_sb.settlements.size() == 6 and builder.get_outer_interior_count() == 6
		var outer_bldg_total: int = 0
		var outer_portals_ok: bool = true
		var outer_tids: Array[String] = ["maritime_republics", "imperial_cities", "great_exchange", "sacred_territories", "ancestral_republics", "sealed_territories"]
		for otid in outer_tids:
			var ssum: Dictionary = builder.get_outer_settlement_summary(otid)
			outer_bldg_total += int(ssum.get("building_count", 0))
			var o_en: Dictionary = main_node.enter_interior("outer_" + otid)
			var o_ex: Dictionary = main_node.exit_interior("outer_" + otid)
			if not bool(o_en.get("ok", false)) or not bool(o_ex.get("ok", false)):
				outer_portals_ok = false
		_check("All 6 outer territories construct 6-building settlements & explorable interiors",
			outer_ok and outer_bldg_total >= 36 and outer_portals_ok and travel.unlocked_outer_interiors.size() == 6,
			"settlements=%d buildings=%d outer_interiors=%d" % [outer_sb.settlements.size() if outer_sb != null else 0, outer_bldg_total, travel.unlocked_outer_interiors.size()])

		# 11. Regional named NPCs (12 total, 2/outer territory) spawn & interact cleanly via DialoguePanel (M3)
		var rnpc_sample = npc_mgr.get_npc_by_id("rnpc_mr_01")
		var rnpc_ok: bool = npc_mgr.regional_named_agents.size() == 12 and rnpc_sample != null
		if rnpc_sample != null:
			var r_before: int = rnpc_sample.relationship_score
			hud.open_dialogue(rnpc_sample)
			var rd_res: Dictionary = hud.dialogue_panel.select_topic("lore")
			hud.close_all_panels()
			rnpc_ok = rnpc_ok and bool(rd_res.get("ok", false)) and rnpc_sample.relationship_score > r_before
		_check("12 regional named NPCs spawn across outer 6 territories & dialogue works",
			rnpc_ok, "regional_named=%d" % npc_mgr.regional_named_agents.size())

		# 12. Cross-territory trade route ripple (M3)
		civ.load_defaults()
		var mr_before_p: float = civ.get_price_index("maritime_republics")
		var ge_before_p: float = civ.get_price_index("great_exchange")
		civ.trigger_event("poor_harvest", "terraced_kingdoms")
		var mr_after_p: float = civ.get_price_index("maritime_republics")
		var ge_after_p: float = civ.get_price_index("great_exchange")
		_check("Trade-route ripple propagates harvest shocks to connected territories",
			mr_after_p > mr_before_p and ge_after_p > ge_before_p,
			"mr %.2f->%.2f ge %.2f->%.2f" % [mr_before_p, mr_after_p, ge_before_p, ge_after_p])

		# 13. Cross-territory marketplace arbitrage & trade stats tracking (M3)
		civ.load_defaults()
		inv.coins = 200
		var mkt_sys = get_root().get_node_or_null("MarketplaceSystem")
		var buy_card: Dictionary = mkt_sys.buy_item("cardamom_spices", 1, "maritime_republics")
		var sell_card: Dictionary = mkt_sys.sell_item("cardamom_spices", 1, "imperial_cities")
		var tstats: Dictionary = mkt_sys.get_trade_stats()
		_check("Cross-territory marketplace arbitrage yields real price spread & stats",
			bool(buy_card.get("ok", false)) and bool(sell_card.get("ok", false)) and int(sell_card.get("unit_price", 0)) > int(buy_card.get("unit_price", 0)) and int(tstats.get("realized_arbitrage_cm", 0)) > 0,
			"buy@MR=%d sell@IC=%d arb=+%d" % [int(buy_card.get("unit_price", 0)), int(sell_card.get("unit_price", 0)), int(tstats.get("realized_arbitrage_cm", 0))])

		# 14. AmbientAudioManager loads all 7 regional OGG loops & 3 WAV SFX cleanly (headless safe) (M3)
		var aud_mgr = get_root().get_node_or_null("AmbientAudioManager")
		var aud_stats: Dictionary = aud_mgr.get_loaded_stream_stats() if aud_mgr != null else {}
		if aud_mgr != null:
			aud_mgr.set_environment("sacred_territories", "highland_rain")
			aud_mgr.play_ui_chime(1.05)
			aud_mgr.play_portal_cue()
			aud_mgr.play_footstep()
		_check("AmbientAudioManager loads 7 regional OGG loops & 3 WAV cues without errors",
			int(aud_stats.get("regional_loops_loaded", 0)) == 7 and int(aud_stats.get("sfx_cues_loaded", 0)) == 3,
			"loops=%d sfx=%d dummy=%s" % [int(aud_stats.get("regional_loops_loaded", 0)), int(aud_stats.get("sfx_cues_loaded", 0)), str(aud_stats.get("headless_dummy", false))])

		# 15. AGE PBR textures & LOD culling across all 8 architectural families (M3)
		var bsum: Dictionary = builder.age_budget_summary
		builder.age.set_graphics_quality("low")
		var low_lod: float = builder.age.get_lod_distance("ordinary")
		builder.age.set_graphics_quality("high")
		var high_lod: float = builder.age.get_lod_distance("ordinary")
		builder.age.set_graphics_quality("medium")
		_check("AGE loads PBR textures for all 8 families & applies LOD quality scaling within budget",
			int(bsum.get("families_textured", 0)) == 8 and int(bsum.get("textures_loaded", 0)) >= 18 and low_lod < high_lod and bool(bsum.get("all_ok", false)),
			"tex=%d fams_tex=%d lod_meshes=%d structures=%d tris=%d dc=%d" % [
				int(bsum.get("textures_loaded", 0)),
				int(bsum.get("families_textured", 0)),
				int(bsum.get("lod_managed_meshes", 0)),
				int(bsum.get("structure_count", 0)),
				int(bsum.get("total_triangles", 0)),
				int(bsum.get("total_draw_calls", 0)),
			])

		# 16. Save/load schema v3 round-trip + v2 -> v3 & v0 -> v3 migration (M3)
		save_mgr.apply_setting("sfx_volume", 0.62)
		var test_save_path: String = "user://twb_headless_test_save_v3.json"
		var saved_ok: bool = save_mgr.save_game({
			"player": player.get_save_state(),
			"world": {"time_of_day": 14.5, "day_count": 3, "weather": "mist"},
			"npc_states": npc_mgr.serialize_states(),
		}, test_save_path)
		var loaded: Dictionary = save_mgr.load_game(test_save_path)
		var migrated_v2: Dictionary = save_mgr.migrate_save_data({
			"schema_version": 2,
			"settings": {"camera_mode": "first_person", "graphics_preset": "low", "resolution_scale": 0.85},
			"travel": {"current_territory_id": "maritime_republics", "visited_territories": ["terraced_kingdoms", "maritime_republics"]},
			"life_activities": {"non_combat_only": true, "skills": {}, "active_activity_ids": [], "completed_activity_ids": [], "district_reputation": {}, "unlocked_interiors": []},
		}, 2)
		var migrated_v0: Dictionary = save_mgr.migrate_save_data({"player": {"rotation_y": 0.3}}, 0)
		_check("Save/load schema v3 round-trip & v2->v3 / v0->v3 migration preserve M3 state",
			saved_ok and int(loaded.get("schema_version", 0)) == 3 and loaded.get("visited_outer_settlements", []).size() == 6 and loaded.get("unlocked_outer_interiors", []).size() == 6 and loaded.get("regional_npc_states", {}).size() >= 1 and loaded.has("trade_stats") and int(migrated_v2.get("schema_version", 0)) == 3 and migrated_v2.get("visited_outer_settlements", []).has("maritime_republics") and int(migrated_v0.get("schema_version", 0)) == 3 and migrated_v0.has("trade_stats"),
			"saved_v=%d outer_vis=%d rnpc=%d mig_v2=%d mig_v0=%d" % [
				int(loaded.get("schema_version", 0)),
				loaded.get("visited_outer_settlements", []).size(),
				loaded.get("regional_npc_states", {}).size(),
				int(migrated_v2.get("schema_version", 0)),
				int(migrated_v0.get("schema_version", 0)),
			])

		main_node.queue_free()

	print("HEADLESS SUMMARY: %d passed, %d failed." % [_passed, _failed])
	quit(0 if _failed == 0 else 1)
