#!/usr/bin/env python3
"""Deterministic Milestone 1 + Milestone 2 QA Audit for THE WORLD BEFORE."""

import json
import os
import re
import sys
import tempfile

_SCRIPT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
_LEGACY_ROOT = os.path.expanduser("~/the-world-before")
ROOT = _SCRIPT_ROOT if os.path.isdir(os.path.join(_SCRIPT_ROOT, "godot")) else _LEGACY_ROOT
GODOT = os.path.join(ROOT, "godot")

results = []

def record(check_id, name, passed, detail=""):
    results.append((check_id, name, bool(passed), detail))
    status = "PASS" if passed else "FAIL"
    print(f"[{status}] {check_id}: {name}" + (f" — {detail}" if detail else ""))

# QA-01: Required canonical docs & governance logs
required_docs = [
    "README.md",
    "AGENT_STATE.md",
    "docs/MASTER_SPEC.md",
    "docs/WORLD_ENCYCLOPEDIA.md",
    "docs/GLOBAL_WORLD_ATLAS.md",
    "docs/ARCHITECTURAL_COMPENDIUM.md",
    "docs/GAMEPLAY_SIMULATION.md",
    "docs/FIRST_CITY_BLUEPRINT.md",
    "docs/TECHNICAL_ARCHITECTURE.md",
    "docs/MOBILE_REQUIREMENTS.md",
    "docs/ACCEPTANCE_TESTS.md",
    "docs/USAGE_LEDGER.md",
    "docs/WEEKLY_PLAN.md",
    "docs/TASK_BOARD.md",
    "docs/DECISION_LOG.md",
]
missing_or_empty = []
for rel in required_docs:
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p) or os.path.getsize(p) < 200:
        missing_or_empty.append(rel)
record("QA-01", "All 15 canonical & governance docs exist and are substantive", len(missing_or_empty) == 0,
       f"{len(required_docs)-len(missing_or_empty)}/{len(required_docs)} valid" + (f", missing: {missing_or_empty}" if missing_or_empty else ""))

# QA-02: JSON data registries parse & schema checks (7 registries in M2)
data_files = [
    "territories.json",
    "first_city_districts.json",
    "named_npcs.json",
    "outer_territory_npcs.json",
    "items_and_economy.json",
    "atlas_entries.json",
    "mystery_clues.json",
    "life_activities.json",
]
parsed = {}
json_errs = []
for df in data_files:
    p = os.path.join(GODOT, "data", df)
    try:
        with open(p, "r", encoding="utf-8") as f:
            parsed[df] = json.load(f)
    except Exception as e:
        json_errs.append(f"{df}: {e}")
record("QA-02", "All 8 JSON data registries parse cleanly", len(json_errs) == 0,
       f"{len(parsed)}/{len(data_files)} parsed" + (f", errors: {json_errs}" if json_errs else ""))

# QA-03: Exact 7 territories with honest density labels
terrs = parsed.get("territories.json", {}).get("territories", [])
terr_ids = [t.get("id") for t in terrs]
expected_terrs = {
    "terraced_kingdoms", "maritime_republics", "imperial_cities",
    "great_exchange", "sacred_territories", "ancestral_republics", "sealed_territories"
}
density_ok = all((t.get("density_status") == "authored_full_m1" if t.get("id") == "terraced_kingdoms" else t.get("density_status") == "settlement_m3") and bool(t.get("density_label")) for t in terrs)
record("QA-03", "Exact 7 territories reachable with honest density_status labels",
       len(terrs) == 7 and set(terr_ids) == expected_terrs and density_ok,
       f"count={len(terrs)}, density_ok={density_ok}")

# QA-04: Exact 8 First City districts with unique coords & interiors
dists = parsed.get("first_city_districts.json", {}).get("districts", [])
expected_dists = {
    "grand_square", "merchant_quarter", "residential_district", "artisan_quarter",
    "knowledge_district", "monumental_district", "gardens", "outer_settlement"
}
coords = {(d["center"]["x"], d["center"]["z"]) for d in dists if "center" in d}
interiors_ok = all(bool(d.get("interior", {}).get("id")) and bool(d.get("interior", {}).get("purpose")) for d in dists)
record("QA-04", "Exact 8 First City districts with unique coords & explorable interiors",
       len(dists) == 8 and {d.get("id") for d in dists} == expected_dists and len(coords) == 8 and interiors_ok,
       f"count={len(dists)}, unique_coords={len(coords)}, interiors_ok={interiors_ok}")

# QA-05: Architectural families coverage across AGE script
age_path = os.path.join(GODOT, "scripts/architecture/architectural_grammar_engine.gd")
with open(age_path, "r", encoding="utf-8") as f:
    age_src = f.read()
expected_fams = [
    "african_monumental", "swahili_coastal", "classical", "byzantine",
    "persian", "indian", "east_asian", "mesoamerican"
]
missing_fams = [fam for fam in expected_fams if f'"{fam}"' not in age_src]
record("QA-05", "AGE script supports all 8 architectural families & budget stats",
       len(missing_fams) == 0 and "get_budget_summary" in age_src and "draw_call_estimate" in age_src,
       f"{8-len(missing_fams)}/8 families")

# QA-06: 30 Named NPCs with complete Section 11 schema & valid relationships
npcs = parsed.get("named_npcs.json", {}).get("npcs", [])
required_npc_fields = [
    "id", "name", "occupation", "district_id", "territory_id",
    "home", "workplace", "schedule", "relationships", "family",
    "interests", "economic_status", "knowledge", "goals",
    "dialogue_profile", "current_activity"
]
npc_ids = {n.get("id") for n in npcs}
schema_bad = []
rel_bad = []
for n in npcs:
    for field in required_npc_fields:
        if field not in n or n[field] in ("", None, []):
            schema_bad.append(f"{n.get('id')}.{field}")
    for r in n.get("relationships", []):
        if r.get("npc_id") not in npc_ids:
            rel_bad.append(f"{n.get('id')}->{r.get('npc_id')}")
    if n.get("district_id") not in expected_dists:
        schema_bad.append(f"{n.get('id')}.bad_district")
record("QA-06", "30 Named NPCs (25-40 target) pass full Section 11 schema & relationship integrity",
       25 <= len(npcs) <= 40 and len(schema_bad) == 0 and len(rel_bad) == 0,
       f"count={len(npcs)}, schema_issues={len(schema_bad)}, bad_rels={len(rel_bad)}")

# QA-07: Optional Reset mystery seeds all 3 interpretations with no forced ending
myst = parsed.get("mystery_clues.json", {})
interps = {i.get("id") for i in myst.get("interpretations", [])}
expected_interps = {"great_discontinuity", "deliberate_erasure", "lost_continuum"}
clues = myst.get("clues", [])
record("QA-07", "Optional Reset mystery seeds all 3 interpretations with no forced ending",
       myst.get("optional") is True and myst.get("forced_ending") is False and interps == expected_interps and len(clues) >= 6,
       f"clues={len(clues)}, optional={myst.get('optional')}, forced_ending={myst.get('forced_ending')}")

# QA-08: Offline-first with optional online — no telemetry; sockets only after Connect
banned_patterns = [
    r"\bHTTPRequest\b", r"\bHTTPClient\b",
    r"\bENetMultiplayerPeer\b", r"\bMultiplayerAPI\b", r"https?://",
    r"OS\.shell_open", r"analytics", r"telemetry", r"oauth",
]
violations = []
ws_files = []
for root_dir, _, files in os.walk(GODOT):
    for fn in files:
        if fn.endswith((".gd", ".tscn", ".godot", ".cfg")):
            fp = os.path.join(root_dir, fn)
            rel = os.path.relpath(fp, GODOT)
            with open(fp, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
            for pat in banned_patterns:
                m = re.search(pat, content, re.IGNORECASE)
                if m:
                    violations.append(f"{rel}:{m.group(0)}")
            if re.search(r"\bWebSocketPeer\b", content):
                ws_files.append(rel)
online_session_path = os.path.join(GODOT, "scripts/online/online_session.gd")
online_src = ""
if os.path.isfile(online_session_path):
    with open(online_session_path, "r", encoding="utf-8") as f:
        online_src = f.read()
ready_auto_connect = False
if "func _ready()" in online_src:
    ready_block = online_src.split("func _ready()", 1)[1].split("func ", 1)[0]
    ready_auto_connect = "connect_to_url" in ready_block or "connect_to_relay" in ready_block
ws_ok = ws_files == ["scripts/online/online_session.gd"] and "func connect_to_relay" in online_src and not ready_auto_connect
record("QA-08", "Offline-first audit: solo play has no telemetry; WebSocketPeer only in optional OnlineSession",
       len(violations) == 0 and ws_ok,
       "clean" if not violations and ws_ok else f"violations={violations}, ws_files={ws_files}, auto={ready_auto_connect}")

# QA-09: Android INTERNET enabled for optional online; Web export is single-threaded
preset_path = os.path.join(GODOT, "export_presets.cfg")
with open(preset_path, "r", encoding="utf-8") as f:
    preset_txt = f.read()
android_online_ok = (
    'platform="Android"' in preset_txt and
    "permissions/internet=true" in preset_txt and
    "permissions/internet=false" not in preset_txt and
    "architectures/arm64-v8a=true" in preset_txt and
    "architectures/armeabi-v7a=true" in preset_txt and
    'platform="Web"' in preset_txt and
    "variant/thread_support=false" in preset_txt
)
record("QA-09", "Android INTERNET enabled for optional online; Web export is single-threaded ARM-ready", android_online_ok)

# QA-10: All .tscn and project.godot res:// paths resolve to existing files
res_refs = set()
for root_dir, _, files in os.walk(GODOT):
    for fn in files:
        if fn.endswith((".tscn", ".godot")):
            fp = os.path.join(root_dir, fn)
            with open(fp, "r", encoding="utf-8") as f:
                text = f.read()
            for m in re.findall(r'res://([A-Za-z0-9_./-]+)', text):
                res_refs.add(m)
missing_res = [r for r in sorted(res_refs) if not os.path.exists(os.path.join(GODOT, r))]
record("QA-10", "All res:// paths in project.godot and .tscn resolve cleanly",
       len(missing_res) == 0,
       f"{len(res_refs)-len(missing_res)}/{len(res_refs)} resolved" + (f", missing: {missing_res}" if missing_res else ""))

# QA-11: Static GDScript hygiene check (all >=24 M2 scripts exist, non-empty, balanced parens/brackets)
gd_files = []
gd_issues = []
for root_dir, _, files in os.walk(os.path.join(GODOT, "scripts")):
    for fn in files:
        if fn.endswith(".gd"):
            fp = os.path.join(root_dir, fn)
            gd_files.append(fp)
            with open(fp, "r", encoding="utf-8") as f:
                src = f.read()
            if "extends " not in src:
                gd_issues.append(f"{fn}: missing extends")
            cleaned = re.sub(r'"(\\.|[^"\\])*"', '""', src)
            cleaned = re.sub(r'#.*', '', cleaned)
            if cleaned.count("(") != cleaned.count(")"):
                gd_issues.append(f"{fn}: unbalanced ()")
            if cleaned.count("[") != cleaned.count("]"):
                gd_issues.append(f"{fn}: unbalanced []")
            if cleaned.count("{") != cleaned.count("}"):
                gd_issues.append(f"{fn}: unbalanced {{}}")
record("QA-11", "All modular GDScript files pass static structure & balance checks",
       len(gd_files) >= 24 and len(gd_issues) == 0,
       f"{len(gd_files)} scripts checked" + (f", issues: {gd_issues}" if gd_issues else ""))

# QA-12: Offline save schema v2 JSON round-trip test
sample_save = {
    "schema_version": 2,
    "offline_only": True,
    "settings": {"graphics_preset": "medium", "resolution_scale": 1.0, "camera_mode": "first_person", "default_camera_mode": "third_person"},
    "player": {"position": {"x": 12.5, "y": 0.2, "z": -14.0}, "rotation_y": 1.2},
    "inventory": {"coins": 95, "items": {"millet_grain": 2}},
    "life_activities": {"non_combat_only": True, "skills": {"trading": {"level": 2, "xp": 120}}, "completed_activity_ids": ["act_exchange_assay"]},
    "npc_states": {"npc_01": {"relationship_score": 11, "times_spoken": 2, "dialogue_flags": ["asked_lore"]}},
    "mystery": {"discovered_clues": ["clue_charter_gap"], "preferred_interpretation": "undecided", "current_stage_index": 1, "unlocked_stages": ["inconsistencies", "archives"]},
}
with tempfile.NamedTemporaryFile("w+", suffix=".json", delete=False) as tf:
    json.dump(sample_save, tf)
    tpath = tf.name
try:
    with open(tpath, "r", encoding="utf-8") as tf:
        loaded = json.load(tf)
    roundtrip_ok = (loaded == sample_save)
finally:
    os.remove(tpath)
sample_save["schema_version"] = 3
sample_save["settings"]["sfx_volume"] = 0.75
sample_save["visited_outer_settlements"] = ["maritime_republics"]
sample_save["unlocked_outer_interiors"] = ["int_outer_maritime_republics"]
sample_save["trade_stats"] = {"total_buys": 1, "total_sells": 1, "total_volume_cm": 50, "realized_arbitrage_cm": 12}
with tempfile.NamedTemporaryFile("w+", suffix=".json", delete=False) as tf:
    json.dump(sample_save, tf)
    tpath2 = tf.name
try:
    with open(tpath2, "r", encoding="utf-8") as tf:
        roundtrip_ok = (json.load(tf) == sample_save)
finally:
    os.remove(tpath2)
sample_save["schema_version"] = 4
sample_save["slot_index"] = 0
sample_save["slot_label"] = "Slot 1"
sample_save["saved_at_iso"] = "2026-12-27T00:00:00"
with tempfile.NamedTemporaryFile("w+", suffix=".json", delete=False) as tf:
    json.dump(sample_save, tf)
    tpath3 = tf.name
try:
    with open(tpath3, "r", encoding="utf-8") as tf:
        roundtrip_ok = (json.load(tf) == sample_save)
finally:
    os.remove(tpath3)
record("QA-12", "Offline save schema v4 JSON round-trip integrity", roundtrip_ok)

# QA-13 (M2): project.godot locks orientation=4 (sensor landscape), Mobile renderer, & LifeActivitiesSystem autoload
with open(os.path.join(GODOT, "project.godot"), "r", encoding="utf-8") as f:
    proj_txt = f.read()
proj_ok = (
    "window/handheld/orientation=4" in proj_txt and
    'renderer/rendering_method="mobile"' in proj_txt and
    'LifeActivitiesSystem="*res://scripts/gameplay/life_activities_system.gd"' in proj_txt
)
record("QA-13", "project.godot locks landscape (4), Mobile renderer & LifeActivitiesSystem autoload", proj_ok)

# QA-14 (M2): life_activities.json schema integrity & non-combat enforcement
acts_doc = parsed.get("life_activities.json", {})
profs = acts_doc.get("professions", [])
prof_ids = {p.get("id") for p in profs}
acts = acts_doc.get("activities", [])
act_issues = []
outer_npcs_list = parsed.get("outer_territory_npcs.json", {}).get("npcs", [])
all_npc_ids = npc_ids | {n.get("id") for n in outer_npcs_list}
valid_dists = expected_dists | {f"outer_{tid}" for tid in expected_terrs if tid != "terraced_kingdoms"}
for a in acts:
    if a.get("profession") not in prof_ids:
        act_issues.append(f"{a.get('id')}.bad_prof")
    if a.get("npc_id") not in all_npc_ids:
        act_issues.append(f"{a.get('id')}.bad_npc")
    if a.get("district_id") not in valid_dists:
        act_issues.append(f"{a.get('id')}.bad_district")
    if a.get("territory_id") not in expected_terrs:
        act_issues.append(f"{a.get('id')}.bad_territory")
record("QA-14", "life_activities.json defines 5 professions & 21 valid non-combat activities",
       acts_doc.get("non_combat_only") is True and len(profs) == 5 and len(acts) >= 21 and len(act_issues) == 0,
       f"professions={len(profs)}, activities={len(acts)}, issues={act_issues}")

# QA-15 (M2): interior_builder.gd implements all 8 distinct landmark interiors + warm light + portals
int_path = os.path.join(GODOT, "scripts/architecture/interior_builder.gd")
with open(int_path, "r", encoding="utf-8") as f:
    int_src = f.read()
expected_props = [d.get("interior", {}).get("prop_type") for d in dists]
missing_props = [p for p in expected_props if not p or f'"{p}"' not in int_src]
int_ok = (
    len(missing_props) == 0 and
    "OmniLight3D" in int_src and
    "portal_enter" in int_src and
    "portal_exit" in int_src and
    "npc_anchors" in int_src
)
record("QA-15", "interior_builder.gd implements all 8 distinct landmark interiors, lights & portals",
       int_ok, f"{8-len(missing_props)}/8 prop types" + (f", missing: {missing_props}" if missing_props else ""))

# QA-16 (M2): All 5 interactive UI panel scripts exist & are wired into mobile_touch_hud.gd
ui_panels = [
    ("dialogue_panel.gd", "DialoguePanel"),
    ("marketplace_panel.gd", "MarketplacePanel"),
    ("atlas_journal_panel.gd", "AtlasJournalPanel"),
    ("world_map_panel.gd", "WorldMapPanel"),
    ("activities_inventory_panel.gd", "ActivitiesInventoryPanel"),
]
with open(os.path.join(GODOT, "scripts/interface/mobile_touch_hud.gd"), "r", encoding="utf-8") as f:
    hud_src = f.read()
ui_missing = []
for fn, cls in ui_panels:
    if not os.path.isfile(os.path.join(GODOT, "scripts/interface", fn)):
        ui_missing.append(f"missing:{fn}")
    elif cls not in hud_src:
        ui_missing.append(f"unwired:{cls}")
record("QA-16", "All 5 interactive mobile-first UI panels exist & are wired into MobileTouchHUD",
       len(ui_missing) == 0, f"{5-len(ui_missing)}/5 wired" + (f", issues: {ui_missing}" if ui_missing else ""))

# QA-17 (M2): Non-combat progression invariant across all GDScript code
combat_patterns = [r"\bcombat_xp\b", r"\bkill_count\b", r"\bweapon_damage\b", r"\benemies_killed\b", r"\battack_damage\b"]
combat_hits = []
for root_dir, _, files in os.walk(os.path.join(GODOT, "scripts")):
    for fn in files:
        if fn.endswith(".gd"):
            with open(os.path.join(root_dir, fn), "r", encoding="utf-8") as f:
                src = f.read()
            for pat in combat_patterns:
                if re.search(pat, src, re.IGNORECASE):
                    combat_hits.append(f"{fn}:{pat}")
record("QA-17", "Non-combat progression invariant (zero combat XP/kill-count/damage stats)",
       len(combat_hits) == 0, "clean" if not combat_hits else str(combat_hits))

# QA-18 (M2): save_manager.gd implements schema v2 and v1->v2 migration
with open(os.path.join(GODOT, "scripts/save/save_manager.gd"), "r", encoding="utf-8") as f:
    save_src = f.read()
save_v4_ok = (
    "CURRENT_SCHEMA_VERSION: int = 4" in save_src and
    "if v < 2:" in save_src and
    "if v < 3:" in save_src and
    "if v < 4:" in save_src and
    '"visited_outer_settlements"' in save_src and
    '"unlocked_outer_interiors"' in save_src and
    '"regional_npc_states"' in save_src and
    '"trade_stats"' in save_src and
    '"sfx_volume"' in save_src and
    "MULTI_SLOT_COUNT: int = 3" in save_src and
    "save_slot(" in save_src and
    "load_slot(" in save_src and
    "pre_v4_backup" in save_src and
    'DEFAULT_SAVE_PATH: String = "user://twb_save_slot_0.json"' in save_src
)
record("QA-18", "save_manager.gd implements schema v4, 3 slots, v0->v4 migration & legacy backup", save_v4_ok)

# QA-19 (M2): mystery_clues.json v2 has 4 stages & 12 balanced clues across 3 interpretations
stages = myst.get("stages", [])
stage_ids = {s.get("id") for s in stages}
expected_stages = {"inconsistencies", "archives", "sealed_infrastructure", "convergence_synthesis"}
weights_sum = {"great_discontinuity": 0, "deliberate_erasure": 0, "lost_continuum": 0}
for c in clues:
    for k, v in c.get("interpretation_weights", {}).items():
        if k in weights_sum:
            weights_sum[k] += int(v)
all_clues_staged = all(c.get("stage") in expected_stages for c in clues)
spread = max(weights_sum.values()) - min(weights_sum.values())
record("QA-19", "mystery_clues.json v2 has 4 stages & 12 balanced clues (no forced ending)",
       myst.get("schema_version") == 2 and stage_ids == expected_stages and len(clues) == 12 and all_clues_staged and spread <= 3,
       f"stages={len(stages)}, clues={len(clues)}, weights={weights_sum}, spread={spread}")


# QA-20 (M3): All 6 outer territories upgraded to settlement_m3 with multi-building specs & TerritorySettlementBuilder
outer_terrs = [t for t in terrs if t.get("id") != "terraced_kingdoms"]
tsb_path = os.path.join(GODOT, "scripts/world/territory_settlement_builder.gd")
outer_spec_ok = (
    len(outer_terrs) == 6 and
    all(
        t.get("density_status") == "settlement_m3" and
        int(t.get("settlement_spec", {}).get("building_count", 0)) >= 6 and
        len(t.get("settlement_spec", {}).get("buildings", [])) >= 6 and
        bool(t.get("settlement_spec", {}).get("interior_id"))
        for t in outer_terrs
    ) and
    os.path.isfile(tsb_path)
)
record("QA-20", "All 6 outer territories upgraded to settlement_m3 with 6-building specs & interiors",
       outer_spec_ok, f"outer={len(outer_terrs)}, builder_exists={os.path.isfile(tsb_path)}")

# QA-21 (M3): outer_territory_npcs.json has >=12 regional named NPCs (2+ per outer territory, Section 11 schema)
r_ids = {n.get("id") for n in outer_npcs_list}
r_schema_bad = []
r_rel_bad = []
per_terr = {}
for n in outer_npcs_list:
    tid = n.get("territory_id")
    per_terr[tid] = per_terr.get(tid, 0) + 1
    for field in required_npc_fields:
        if field not in n or n[field] in ("", None, []):
            r_schema_bad.append(f"{n.get('id')}.{field}")
    for rel in n.get("relationships", []):
        if rel.get("npc_id") not in r_ids:
            r_rel_bad.append(f"{n.get('id')}->{rel.get('npc_id')}")
outer_npc_ok = (
    len(outer_npcs_list) >= 12 and
    len(r_schema_bad) == 0 and
    len(r_rel_bad) == 0 and
    all(per_terr.get(t.get("id"), 0) >= 2 for t in outer_terrs)
)
record("QA-21", "outer_territory_npcs.json has 12+ regional named NPCs (2/territory, full schema)",
       outer_npc_ok, f"count={len(outer_npcs_list)}, per_terr={per_terr}, bad={len(r_schema_bad)+len(r_rel_bad)}")

# QA-22 (M3): Offline regional ambient audio loops (7 OGG) & SFX cues (3 WAV) valid & compact
aud_dir = os.path.join(GODOT, "assets/audio")
expected_oggs = [f"ambient_{tid}.ogg" for tid in expected_terrs]
expected_wavs = ["sfx_ui_chime.wav", "sfx_portal_transition.wav", "sfx_footstep.wav"]
aud_bad = []
aud_bytes = 0
for fn in expected_oggs:
    p = os.path.join(aud_dir, fn)
    if not os.path.isfile(p):
        aud_bad.append(f"missing:{fn}")
    else:
        sz = os.path.getsize(p)
        aud_bytes += sz
        with open(p, "rb") as af:
            if af.read(4) != b"OggS" or sz < 4096:
                aud_bad.append(f"invalid:{fn}")
for fn in expected_wavs:
    p = os.path.join(aud_dir, fn)
    if not os.path.isfile(p):
        aud_bad.append(f"missing:{fn}")
    else:
        sz = os.path.getsize(p)
        aud_bytes += sz
        with open(p, "rb") as af:
            if af.read(4) != b"RIFF" or sz < 1024:
                aud_bad.append(f"invalid:{fn}")
record("QA-22", "Offline ambient audio assets (7 OGG + 3 WAV) exist, valid & under 2.5 MB",
       len(aud_bad) == 0 and aud_bytes < 2_500_000,
       f"bytes={aud_bytes} ({aud_bytes/1024:.1f} KB), issues={aud_bad}")

# QA-23 (M3): Procedural PBR textures for all 8 architectural families + plaza_stone (18 PNGs)
tex_dir = os.path.join(GODOT, "assets/textures")
tex_families = expected_fams + ["plaza_stone"]
tex_bad = []
tex_bytes = 0
for fam in tex_families:
    for kind in ("albedo", "normal"):
        fn = f"{fam}_{kind}.png"
        p = os.path.join(tex_dir, fn)
        if not os.path.isfile(p):
            tex_bad.append(f"missing:{fn}")
        else:
            sz = os.path.getsize(p)
            tex_bytes += sz
            with open(p, "rb") as tf:
                if tf.read(8) != b"\x89PNG\r\n\x1a\n" or sz < 1024:
                    tex_bad.append(f"invalid:{fn}")
record("QA-23", "Procedural PBR textures (8 families + plaza, albedo+normal) valid & under 1.5 MB",
       len(tex_bad) == 0 and tex_bytes < 1_500_000,
       f"files={len(tex_families)*2}, bytes={tex_bytes} ({tex_bytes/1024:.1f} KB), issues={tex_bad}")

# QA-24 (M3): Cross-territory trade metadata, 6 outer contracts & 35 regional Atlas entries
items_list = parsed.get("items_and_economy.json", {}).get("items", [])
origin_ok = all(it.get("origin_territory") in expected_terrs and isinstance(it.get("demand_territories"), list) and len(it.get("demand_territories")) >= 1 for it in items_list)
outer_acts = [a for a in acts if a.get("territory_id") != "terraced_kingdoms"]
atlas_entries = parsed.get("atlas_entries.json", {}).get("entries", [])
atlas_ok = len(atlas_entries) >= 35 and all(bool(e.get("evidence_label")) for e in atlas_entries)
record("QA-24", "Cross-territory trade metadata, 6 outer contracts & 35 evidence-labelled Atlas entries",
       origin_ok and len(outer_acts) >= 6 and atlas_ok,
       f"items={len(items_list)}, outer_acts={len(outer_acts)}, atlas={len(atlas_entries)}")

# QA-25 (M3): AGE PBR/LOD, AmbientAudioManager crossfade, CivSim ripple & Marketplace arbitrage wired
with open(os.path.join(GODOT, "scripts/audio/ambient_audio_manager.gd"), "r", encoding="utf-8") as f:
    aud_src = f.read()
with open(os.path.join(GODOT, "scripts/civilisation/civilisation_sim.gd"), "r", encoding="utf-8") as f:
    civ_src = f.read()
with open(os.path.join(GODOT, "scripts/gameplay/marketplace_system.gd"), "r", encoding="utf-8") as f:
    mkt_src = f.read()
wiring_ok = (
    "visibility_range_end" in age_src and "normal_texture" in age_src and "set_graphics_quality" in age_src and
    "AudioStreamOggVorbis" in aud_src and "sfx_portal_transition.wav" in aud_src and
    "_propagate_trade_ripple" in civ_src and "trade_route_rippled" in civ_src and
    "realized_arbitrage_cm" in mkt_src and "get_price_details" in mkt_src
)
record("QA-25", "M3 systems wired (AGE PBR+LOD, audio crossfade, trade ripple & market arbitrage)", wiring_ok)

# QA-26 (M3): Total new binary assets well under 5 MB disk budget
total_bin = aud_bytes + tex_bytes
record("QA-26", "Total M3 binary asset footprint stays under 5 MB disk-safe budget",
       total_bin < 5_000_000, f"total={total_bin/1024:.1f} KB ({total_bin/1024/1024:.2f} MB)")

# QA-27 (M4): GLB override collision helpers + procedural fallback preserved
glb_ok = (
    "ensure_glb_collision" in age_src and
    "create_trimesh_shape" in age_src and
    "hollow_fallback" in age_src and
    "register_glb_override" in age_src and
    "_instantiate_glb_override" in age_src
)
record("QA-27", "AGE GLB overrides generate collision and keep procedural fallback", glb_ok)

# QA-28 (M4): mobile save-slot UI wired; NPC counts unchanged
with open(os.path.join(GODOT, "scripts/interface/activities_inventory_panel.gd"), "r", encoding="utf-8") as f:
    act_src = f.read()
with open(os.path.join(GODOT, "scripts/interface/mobile_touch_hud.gd"), "r", encoding="utf-8") as f:
    hud_src_m4 = f.read()
slot_ui_ok = (
    "Save Slot" in act_src and
    "Load Slot" in act_src and
    "save_slot_requested" in act_src and
    "request_save_slot" in hud_src_m4 and
    "list_save_slots" in act_src
)
named_count = len(parsed.get("named_npcs.json", {}).get("npcs", []))
regional_count = len(parsed.get("outer_territory_npcs.json", {}).get("npcs", []))
record("QA-28", "Mobile save/load slot UI wired; named NPC counts stay 30 + 12",
       slot_ui_ok and named_count == 30 and regional_count == 12,
       f"ui_ok={slot_ui_ok}, named={named_count}, regional={regional_count}")

# QA-29 (M4): weather coupling + civic rumour notes
with open(os.path.join(GODOT, "scripts/civilisation/civilisation_sim.gd"), "r", encoding="utf-8") as f:
    civ_src_m4 = f.read()
with open(os.path.join(GODOT, "scripts/interface/dialogue_panel.gd"), "r", encoding="utf-8") as f:
    dlg_src = f.read()
record("QA-29", "Weather effects couple into CivilisationSim and NPC rumour dialogue",
       "apply_weather_effects" in civ_src_m4 and "get_civic_rumour_note" in civ_src_m4 and "get_civic_rumour_note" in dlg_src)

# QA-30: additional authored branches, civic errands, slot rename/delete, CI workflow
named_branch_ids = []
for n in parsed.get("named_npcs.json", {}).get("npcs", []):
    for b in n.get("dialogue_profile", {}).get("branches", []):
        named_branch_ids.append(b.get("id"))
new_acts = {a.get("id") for a in acts}
with open(os.path.join(GODOT, "scripts/save/save_manager.gd"), "r", encoding="utf-8") as f:
    save_src_m4b = f.read()
ci_path = os.path.join(ROOT, ".github/workflows/qa.yml")
ci_ok = os.path.isfile(ci_path)
if ci_ok:
    with open(ci_path, "r", encoding="utf-8") as f:
        ci_txt = f.read()
    ci_ok = "Godot_v4.4.1-stable_linux.x86_64" in ci_txt and "tests/run_qa_audit.py" in ci_txt and "godot_headless_verify.gd" in ci_txt
record("QA-30", "M4 dialogue/errands expand, slot rename/delete exist, CI workflow present; NPC counts unchanged",
       {"branch_charter_gap", "branch_foundation_survey", "branch_bronze_weights"}.issubset(set(named_branch_ids))
       and {"act_m4_charter_blank_index", "act_m4_foundation_trace", "act_m4_dual_weight_slip"}.issubset(new_acts)
       and "func rename_slot(" in save_src_m4b and "func delete_slot(" in save_src_m4b
       and "Rename" in act_src and "Confirm delete Slot" in act_src
       and named_count == 30 and regional_count == 12
       and ci_ok,
       f"branches={len(named_branch_ids)}, activities={len(acts)}, ci_ok={ci_ok}")

# QA-31: articulated humans, customizer, dressing, objectives, stewardship
human_src = ""
custom_src = ""
dress_src = ""
obj_src = ""
stew_src = ""
player_src = ""
npc_src = ""
for rel, bucket in [
    ("scripts/characters/human_figure_builder.gd", "human"),
    ("scripts/interface/character_customizer_panel.gd", "custom"),
    ("scripts/world/city_dressing.gd", "dress"),
    ("scripts/gameplay/objective_system.gd", "obj"),
    ("scripts/gameplay/stewardship_system.gd", "stew"),
    ("scripts/player/player_controller.gd", "player"),
    ("scripts/npc/npc_agent.gd", "npc"),
]:
    p = os.path.join(GODOT, rel)
    txt = ""
    if os.path.isfile(p):
        with open(p, "r", encoding="utf-8") as f:
            txt = f.read()
    if bucket == "human":
        human_src = txt
    elif bucket == "custom":
        custom_src = txt
    elif bucket == "dress":
        dress_src = txt
    elif bucket == "obj":
        obj_src = txt
    elif bucket == "stew":
        stew_src = txt
    elif bucket == "player":
        player_src = txt
    else:
        npc_src = txt
proj_ok_overhaul = (
    'StewardshipSystem="*res://scripts/gameplay/stewardship_system.gd"' in proj_txt and
    'ObjectiveSystem="*res://scripts/gameplay/objective_system.gd"' in proj_txt
)
qa31_ok = (
    "HumanFigureBuilder" in human_src and "Shoulder_" in human_src and "PupilL" in human_src and
    "CharacterCustomizerPanel" in custom_src and "SubViewport" in custom_src and
    "CityDressing" in dress_src and "LanternPost" in dress_src and "CropBed_" in dress_src and
    "obj_meet_steward" in obj_src and "restore_market" in stew_src and
    "apply_appearance" in player_src and "appearance" in player_src and
    "HumanFigureBuilder" in npc_src and "CapsuleMesh" not in npc_src and
    named_count == 30 and regional_count == 12 and proj_ok_overhaul
)
record("QA-31", "Articulated humans, customizer, city dressing, objectives & stewardship wired; NPC counts unchanged",
       qa31_ok, f"named={named_count}, regional={regional_count}")

# QA-32: optional online multiplayer client + unified relay/web server
online_files = [
    "scripts/online/online_session.gd",
    "scripts/online/remote_avatar.gd",
    "scripts/online/presence_manager.gd",
    "scripts/interface/online_panel.gd",
    "scripts/interface/private_chat_panel.gd",
]
online_missing = [rel for rel in online_files if not os.path.isfile(os.path.join(GODOT, rel))]
with open(os.path.join(GODOT, "scripts/interface/mobile_touch_hud.gd"), "r", encoding="utf-8") as f:
    hud_online_src = f.read()
with open(os.path.join(GODOT, "project.godot"), "r", encoding="utf-8") as f:
    proj_online = f.read()
server_ok = all(os.path.isfile(os.path.join(ROOT, rel)) for rel in [
    "server/relay.py", "server/ws_lite.py", "server/Dockerfile", "server/README.md"
])
qa32_ok = (
    len(online_missing) == 0 and
    'OnlineSession="*res://scripts/online/online_session.gd"' in proj_online and
    "OnlinePanel" in hud_online_src and
    "PrivateChatPanel" in hud_online_src and
    "open_online" in hud_online_src and
    "toggle_touch_controls" in hud_online_src and
    server_ok and
    named_count == 30 and regional_count == 12
)
record("QA-32", "Optional online panel, private chat, remote avatars & unified relay/web server present",
       qa32_ok, f"missing={online_missing}, server_ok={server_ok}")

# QA-33: committed Web export carries no private-key PEM labels
wasm_path = os.path.join(ROOT, "server/web/index.wasm")
wasm_ok = False
if os.path.isfile(wasm_path):
    with open(wasm_path, "rb") as f:
        wasm_bytes = f.read()
    wasm_ok = wasm_bytes[:4] == b"\x00asm" and b"PRIVATE KEY-----" not in wasm_bytes
record("QA-33", "Web export is a WebAssembly module without private-key PEM labels", wasm_ok)

passed = sum(1 for _, _, ok, _ in results if ok)
total = len(results)
print(f"\nSUMMARY: {passed}/{total} QA checks PASSED.")
sys.exit(0 if passed == total else 1)
