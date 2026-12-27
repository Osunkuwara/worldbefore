class_name AtlasJournalPanel
extends PanelContainer
## Tabbed panel for Civilisation Atlas (with honest evidence labels), Discovery Journal,
## and 4-stage Optional Reset Investigation (3 balanced interpretations, no forced ending).

signal closed()

var _tabs: TabContainer
var _atlas_view: RichTextLabel
var _journal_view: RichTextLabel
var _mystery_view: RichTextLabel
var _interp_box: HBoxContainer


func _ready() -> void:
	visible = false
	_build_ui()


func _build_ui() -> void:
	anchor_left = 0.08
	anchor_right = 0.92
	anchor_top = 0.10
	anchor_bottom = 0.90
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.11, 0.10, 0.13, 0.96)
	style.border_color = Color(0.68, 0.56, 0.34, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.set_content_margin_all(14)
	add_theme_stylebox_override("panel", style)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 8)
	add_child(root_v)

	var header := HBoxContainer.new()
	root_v.add_child(header)
	var title := Label.new()
	title.text = "Atlas, Journal & Optional Mystery"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	header.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.custom_minimum_size = Vector2(88, 44)
	close_btn.pressed.connect(close_panel)
	header.add_child(close_btn)

	_tabs = TabContainer.new()
	_tabs.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(_tabs)

	# Tab 0: Civilisation Atlas
	var atlas_scroll := ScrollContainer.new()
	atlas_scroll.name = "Civilisation Atlas"
	_atlas_view = RichTextLabel.new()
	_atlas_view.fit_content = true
	_atlas_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_atlas_view.bbcode_enabled = false
	atlas_scroll.add_child(_atlas_view)
	_tabs.add_child(atlas_scroll)

	# Tab 1: Discovery Journal
	var journal_scroll := ScrollContainer.new()
	journal_scroll.name = "Discovery Journal"
	_journal_view = RichTextLabel.new()
	_journal_view.fit_content = true
	_journal_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_journal_view.bbcode_enabled = false
	journal_scroll.add_child(_journal_view)
	_tabs.add_child(journal_scroll)

	# Tab 2: Optional Reset Investigation
	var myst_tab := VBoxContainer.new()
	myst_tab.name = "Reset Mystery (Optional)"
	myst_tab.add_theme_constant_override("separation", 8)
	myst_tab.clip_contents = true
	var myst_scroll := ScrollContainer.new()
	myst_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	myst_scroll.clip_contents = true
	myst_scroll.custom_minimum_size = Vector2(0, 160)
	_mystery_view = RichTextLabel.new()
	_mystery_view.fit_content = true
	_mystery_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_mystery_view.bbcode_enabled = false
	myst_scroll.add_child(_mystery_view)
	myst_tab.add_child(myst_scroll)

	var hyp_lbl := Label.new()
	hyp_lbl.text = "Working Hypothesis (optional, changeable anytime — no forced ending):"
	myst_tab.add_child(hyp_lbl)
	_interp_box = HBoxContainer.new()
	_interp_box.add_theme_constant_override("separation", 6)
	myst_tab.add_child(_interp_box)
	_tabs.add_child(myst_tab)


func open_tab(tab_index: int = 0) -> void:
	refresh_all()
	if _tabs != null:
		_tabs.current_tab = clampi(tab_index, 0, _tabs.get_tab_count() - 1)
	visible = true


func close_panel() -> void:
	visible = false
	closed.emit()


func refresh_all() -> void:
	# Civilisation Atlas
	var entries: Array = AtlasJournalSystem.get_unlocked_entries()
	var atxt: String = "Unlocked Entries: %d / %d\n\n" % [entries.size(), AtlasJournalSystem.catalog.size()]
	for e in entries:
		var ev: String = str(e.get("evidence_label", "in_world_record"))
		var cat: String = str(e.get("category", "General"))
		atxt += "• %s [%s | evidence: %s]\n  %s\n\n" % [
			str(e.get("title", "")),
			cat,
			ev,
			str(e.get("summary", "")),
		]
	_atlas_view.text = atxt

	# Discovery Journal
	var jtxt: String = "Recorded Discoveries: %d\n\n" % DiscoverySystem.get_count()
	var jlist: Array = AtlasJournalSystem.journal_entries
	for i in range(jlist.size() - 1, -1, -1):
		var rec: Dictionary = jlist[i]
		jtxt += "[H%d · %s] %s\n" % [int(rec.get("hour", 0)), str(rec.get("category", "Note")), str(rec.get("text", ""))]
	_journal_view.text = jtxt

	# Optional Reset Investigation (4 stages, 3 balanced interpretations)
	var mtxt: String = "%s\nWorking Hypothesis: %s\n\n" % [
		ResetMysterySystem.get_summary_text(),
		ResetMysterySystem.preferred_interpretation.replace("_", " ").capitalize(),
	]
	for sp in ResetMysterySystem.get_stage_progress():
		var status_str: String = "Unlocked" if bool(sp.get("unlocked", false)) else "Not yet reached"
		mtxt += "=== %s (%d/%d clues · %s) ===\n%s\n" % [
			str(sp.get("title", "")),
			int(sp.get("found", 0)),
			int(sp.get("total", 0)),
			status_str,
			str(sp.get("description", "")),
		]
		var sclues: Array = ResetMysterySystem.get_clues_for_stage(str(sp.get("id", "")))
		for c in sclues:
			var cid: String = str(c.get("id", ""))
			if ResetMysterySystem.discovered_clues.has(cid):
				mtxt += "  [Found] %s [%s]\n    %s\n" % [str(c.get("title", cid)), str(c.get("evidence_label", "")), str(c.get("summary", ""))]
			else:
				mtxt += "  [Unfound] ??? (%s)\n" % str(c.get("territory_id", "terraced_kingdoms")).replace("_", " ").capitalize()
		mtxt += "\n"
	mtxt += "Interpretations (balanced — no forced ending):\n"
	for interp in ResetMysterySystem.interpretations:
		mtxt += "• %s: %s\n" % [str(interp.get("name", "")), str(interp.get("summary", ""))]
	_mystery_view.text = mtxt

	for ch in _interp_box.get_children():
		ch.queue_free()
	for choice in [["undecided", "Undecided"], ["great_discontinuity", "Discontinuity"], ["deliberate_erasure", "Erasure"], ["lost_continuum", "Lost Continuum"]]:
		var iid: String = str(choice[0])
		var b := Button.new()
		b.text = str(choice[1])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.custom_minimum_size = Vector2(0, 44)
		b.pressed.connect(func():
			ResetMysterySystem.set_preferred_interpretation(iid)
			refresh_all()
		)
		_interp_box.add_child(b)
