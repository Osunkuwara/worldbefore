class_name DialoguePanel
extends PanelContainer
## Mobile-first multi-turn NPC dialogue panel with bio, schedule phase,
## relationship score/tier, contextual choices, life-activity hooks,
## and optional Reset clue inquiry.

signal closed()
signal open_market_requested()
signal activity_updated()

var active_npc: NPCAgent = null
var _title_label: Label
var _meta_label: Label
var _relation_label: Label
var _log_view: RichTextLabel
var _choices_box: VBoxContainer
var _transcript_lines: Array[String] = []


func _ready() -> void:
	visible = false
	_build_ui()


func _build_ui() -> void:
	anchor_left = 0.12
	anchor_right = 0.88
	anchor_top = 0.12
	anchor_bottom = 0.88
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.11, 0.10, 0.09, 0.96)
	style.border_color = Color(0.76, 0.61, 0.34, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.set_content_margin_all(14)
	add_theme_stylebox_override("panel", style)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 8)
	add_child(root_v)

	var header := HBoxContainer.new()
	root_v.add_child(header)

	_title_label = Label.new()
	_title_label.text = "Citizen Dialogue"
	_title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title_label.add_theme_font_size_override("font_size", 20)
	header.add_child(_title_label)

	_relation_label = Label.new()
	_relation_label.text = "Stranger (0)"
	_relation_label.add_theme_color_override("font_color", Color(0.92, 0.78, 0.44))
	header.add_child(_relation_label)

	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	var identity := HBoxContainer.new()
	identity.add_theme_constant_override("separation", 10)
	root_v.add_child(identity)
	var badge := ColorRect.new()
	badge.name = "PortraitBadge"
	badge.custom_minimum_size = Vector2(52, 52)
	badge.color = Color(0.42, 0.32, 0.24)
	identity.add_child(badge)
	_meta_label = Label.new()
	_meta_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_meta_label.add_theme_color_override("font_color", Color(0.82, 0.79, 0.72))
	_meta_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_child(_meta_label)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(scroll)

	var inner := VBoxContainer.new()
	inner.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inner.add_theme_constant_override("separation", 8)
	scroll.add_child(inner)

	_log_view = RichTextLabel.new()
	_log_view.fit_content = true
	_log_view.bbcode_enabled = false
	_log_view.custom_minimum_size = Vector2(0, 140)
	inner.add_child(_log_view)

	_choices_box = VBoxContainer.new()
	_choices_box.add_theme_constant_override("separation", 6)
	inner.add_child(_choices_box)


func open_for_npc(agent: NPCAgent) -> void:
	if agent == null:
		return
	active_npc = agent
	active_npc.times_spoken += 1
	var d: Dictionary = agent.data
	var dp: Dictionary = d.get("dialogue_profile", {})
	if active_npc.times_spoken == 1:
		active_npc.adjust_relationship(2)
	if has_node("/root/DiscoverySystem"):
		DiscoverySystem.register_discovery("disc_npc_" + agent.npc_id, "Met " + agent.display_name, "Citizen", str(d.get("occupation", "")))
	_transcript_lines.clear()
	var greeting: String = str(dp.get("greeting", "Greetings, traveller."))
	if active_npc.times_spoken > 1:
		greeting = "Good to see you again. " + greeting
	_transcript_lines.append("%s: \"%s\"" % [agent.display_name, greeting])
	_refresh_view()
	visible = true


func close_panel() -> void:
	visible = false
	closed.emit()


func select_topic(topic_id: String) -> Dictionary:
	if active_npc == null:
		return {"ok": false}
	var d: Dictionary = active_npc.data
	var dp: Dictionary = d.get("dialogue_profile", {})
	var reply: String = ""
	var rel_delta: int = 0
	var clue_found: String = ""

	match topic_id:
		"lore":
			var origin: String = str(d.get("cultural_origin", "First City"))
			var fam: String = str(d.get("family", ""))
			var goals_arr: Array = d.get("goals", [])
			var goal_str: String = str(goals_arr[0]) if not goals_arr.is_empty() else "Keep the district steady."
			reply = "My family roots are %s. %s Right now my focus is: %s" % [origin, fam, goal_str]
			if active_npc.record_dialogue_flag("asked_lore"):
				rel_delta = 5
				if has_node("/root/AtlasJournalSystem"):
					AtlasJournalSystem.add_journal_entry("Conversation", "Learned local perspective from %s (%s)." % [active_npc.display_name, str(d.get("occupation", ""))])
		"work":
			reply = "I work as %s (%s). Currently: %s." % [str(d.get("occupation", "")), str(d.get("workplace", "")), active_npc.current_activity]
			if has_node("/root/LifeActivitiesSystem"):
				var acts: Array = LifeActivitiesSystem.get_activities_for_npc(active_npc.npc_id)
				if not acts.is_empty():
					reply += " I have %d practical task(s) listed below if you wish to help." % acts.size()
			if has_node("/root/CivilisationSim"):
				var work_tid: String = str(d.get("territory_id", "terraced_kingdoms"))
				var food_now: float = float(CivilisationSim.get_territory_state(work_tid).get("economy", {}).get("food_supply", 80.0))
				if food_now < 55.0:
					reply += " The district is stretched thin, so any honest help matters more than usual."
			if active_npc.record_dialogue_flag("asked_work"):
				rel_delta = 3
		"rumour":
			var tid: String = str(d.get("territory_id", "terraced_kingdoms"))
			var sim_text: String = CivilisationSim.get_summary_text(tid) if has_node("/root/CivilisationSim") else ""
			var p_idx: float = CivilisationSim.get_price_index(tid) if has_node("/root/CivilisationSim") else 1.0
			var civic_note: String = CivilisationSim.get_civic_rumour_note(tid) if has_node("/root/CivilisationSim") else ""
			reply = "Trade stands around %.2fx normal rates right now. %s %s" % [p_idx, sim_text, civic_note]
			if active_npc.relationship_score >= 30:
				reply += " Because we have spoken plainly before, I will add this: I would rather you hear the awkward tally than a polished rumour."
			elif has_node("/root/CivilisationSim"):
				var trust_now: float = float(CivilisationSim.get_territory_state(tid).get("social_political", {}).get("civic_trust", 50.0))
				if trust_now < 40.0:
					reply += " People are measuring their words until the square feels steadier."
			if active_npc.record_dialogue_flag("asked_rumour"):
				rel_delta = 2
		"mystery":
			var stance: Array = dp.get("mystery_stance", [])
			var stance_name: String = str(stance[0]).replace("_", " ").capitalize() if not stance.is_empty() else "Unresolved"
			reply = "Old records never fully agree, and I would not force one tale over another. People in my circle lean toward %s — you can judge the evidence yourself." % stance_name
			if active_npc.record_dialogue_flag("asked_mystery"):
				rel_delta = 4
			clue_found = _resolve_npc_clue(active_npc)
			if clue_found != "" and has_node("/root/ResetMysterySystem"):
				if ResetMysterySystem.discover_clue(clue_found):
					reply += " [Optional Reset clue recorded: %s]" % clue_found
		_:
			# Milestone 4: authored branching topics (dialogue_profile.branches).
			var branch: Dictionary = active_npc.find_dialogue_branch(topic_id)
			var parent_ok: bool = not bool(branch.get("is_followup", false)) or active_npc.has_dialogue_flag("branch_" + str(branch.get("parent_id", "")))
			if not branch.is_empty() and parent_ok:
				reply = str(branch.get("reply", ""))
				if active_npc.record_dialogue_flag("branch_" + topic_id):
					rel_delta = int(branch.get("relationship_delta", 1))
			else:
				reply = "Safe roads to you."

	if rel_delta != 0:
		active_npc.adjust_relationship(rel_delta)
	_transcript_lines.append("— %s: \"%s\"" % [active_npc.display_name, reply])
	if _transcript_lines.size() > 8:
		_transcript_lines.pop_front()
	_refresh_view()
	return {
		"ok": true,
		"reply": reply,
		"relationship_score": active_npc.relationship_score,
		"relationship_tier": active_npc.get_relationship_tier(),
		"clue_found": clue_found,
	}


func _resolve_npc_clue(agent: NPCAgent) -> String:
	var did: String = str(agent.data.get("district_id", ""))
	match did:
		"grand_square":
			return "clue_charter_gap"
		"merchant_quarter":
			return "clue_silver_weight"
		"residential_district":
			return "clue_weaver_calendar"
		"artisan_quarter":
			return "clue_brass_benchmark"
		"knowledge_district":
			return "clue_redacted_folio" if agent.npc_id == "npc_17" else "clue_marginalia_famine"
		"monumental_district":
			return "clue_star_drift"
		"gardens":
			return "clue_dry_aqueduct"
		"outer_settlement":
			return "clue_grain_shortfall"
		_:
			return ""


func _refresh_view() -> void:
	if active_npc == null:
		return
	var d: Dictionary = active_npc.data
	_title_label.text = active_npc.display_name
	_relation_label.text = "%s (%d)" % [active_npc.get_relationship_tier(), active_npc.relationship_score]
	_meta_label.text = "%s · %s · %s (%s) · %s" % [
		str(d.get("occupation", "")),
		str(d.get("cultural_origin", "")),
		active_npc.current_schedule_phase.capitalize(),
		active_npc.current_activity,
		str(d.get("economic_status", "")),
	]
	var badge: ColorRect = find_child("PortraitBadge", true, false) as ColorRect
	if badge != null:
		var look: Dictionary = active_npc.appearance
		var cloth_i: int = int(look.get("primary", 1))
		badge.color = AppearanceCatalog.CLOTH_COLORS[clampi(cloth_i, 0, AppearanceCatalog.CLOTH_COLORS.size() - 1)]
	_log_view.text = "\n\n".join(_transcript_lines)

	for child in _choices_box.get_children():
		child.queue_free()

	for opt in active_npc.build_dialogue_options():
		var oid: String = str(opt.get("id", "lore"))
		var btn := Button.new()
		btn.text = str(opt.get("label", oid))
		btn.custom_minimum_size = Vector2(0, 44)
		btn.pressed.connect(func(): select_topic(oid))
		_choices_box.add_child(btn)

	# Contextual NPC practical Life Activities
	if has_node("/root/LifeActivitiesSystem"):
		var acts: Array = LifeActivitiesSystem.get_activities_for_npc(active_npc.npc_id)
		for act in acts:
			var aid: String = str(act.get("id", ""))
			var status: String = LifeActivitiesSystem.get_status(aid)
			var abtn := Button.new()
			abtn.custom_minimum_size = Vector2(0, 44)
			if status == "available":
				abtn.text = "Accept Task: %s (+%d CM, +%d XP)" % [str(act.get("title", aid)), int(act.get("coin_reward", 0)), int(act.get("skill_xp", 0))]
				abtn.pressed.connect(func():
					LifeActivitiesSystem.accept_activity(aid)
					_transcript_lines.append("[Task Accepted: %s]" % str(act.get("title", aid)))
					activity_updated.emit()
					_refresh_view()
				)
			elif status == "active":
				abtn.text = "Complete Task: %s" % str(act.get("title", aid))
				abtn.pressed.connect(func():
					var res: Dictionary = LifeActivitiesSystem.complete_activity(aid)
					if bool(res.get("ok", false)):
						active_npc.adjust_relationship(12)
						_transcript_lines.append("[Completed: %s · Relationship +12]" % str(act.get("title", aid)))
					activity_updated.emit()
					_refresh_view()
				)
			else:
				abtn.text = "Completed Task: %s" % str(act.get("title", aid))
				abtn.disabled = true
			_choices_box.add_child(abtn)

	if str(d.get("district_id", "")) == "merchant_quarter":
		var mbtn := Button.new()
		mbtn.text = "Open Maritime Exchange Marketplace"
		mbtn.custom_minimum_size = Vector2(0, 44)
		mbtn.pressed.connect(func():
			close_panel()
			open_market_requested.emit()
		)
		_choices_box.add_child(mbtn)
