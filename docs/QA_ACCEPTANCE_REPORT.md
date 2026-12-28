# QA ACCEPTANCE REPORT — THE WORLD BEFORE (Milestone 3)
**Generated:** 2026-12-24 (UTC+2 / SAST)  
**Verified Engine:** `Godot 4.4.1.stable.official.49a5bc7b6` (Linux `aarch64` headless)  
**Python QA Suite:** `tests/run_qa_audit.py` — **26 / 26 PASSED**  
**Godot Headless Suite:** `tests/godot_headless_verify.gd` — **25 / 25 PASSED, 0 failed**  
**Godot Asset Import:** `godot --headless --path godot --import --quit` — **EXIT 0 (0 errors, 0 warnings)**  
**Godot Main Scene Boot:** `godot --headless --path godot --quit` — **EXIT 0**

## 1. Protected Decisions Verification (Zero Regressions)
- [x] Android-first target: `window/handheld/orientation=4` (sensor landscape), Mobile renderer (`rendering_method="mobile"`), `import_etc2_astc=true`, ARM64 + ARMv7 export preset.
- [x] Offline-first: solo play makes zero network calls. Optional online uses `WebSocketPeer` only after Connect. Android `INTERNET` is enabled for that opt-in path.
- [x] Both 1st-person and 3rd-person camera modes verified in Godot headless runtime.
- [x] All 7 territories geographically accessible & honestly labelled: First City (`terraced_kingdoms`) = `authored_full_m1` (deepest 8-district hub); all 6 outer territories upgraded to `settlement_m3` (substantial 6-building regional settlements with lower density than First City).
- [x] Non-combat progression ONLY: zero combat XP, kill counts, weapon damage, or combat loops across all scripts and 18 activities.
- [x] Optional Reset mystery intact: 4 stages, 12 balanced clues across 3 interpretations (`great_discontinuity: 13`, `deliberate_erasure: 11`, `lost_continuum: 13`, spread `2`), `optional=true`, `forced_ending=false`.

## 2. Milestone 3 Deliverables Verified
1. **Outer Six Territories Substantial Settlements (`territory_settlement_builder.gd`, `territories.json` v2):**
   - All 6 outer territories upgraded from `hub_arrival_m1` to `settlement_m3`.
   - 36 outer regional buildings (6 per settlement) + 6 textured plazas + 6 explorable landmark interiors with warm non-shadow `OmniLight3D`, desks, and working enter/exit portals (14 total explorable interiors across First City + outer 6).
   - 12 culturally distinct regional named NPCs in `godot/data/outer_territory_npcs.json` (2 per outer territory, full Section 11 schema, valid relationships), spawned cleanly alongside First City's exact 30 named NPCs (82 total NPCs: 30 First City named + 12 regional named + 16 routine + 24 crowd).
   - `atlas_entries.json` expanded from 23 to **35 evidence-labelled entries** (12 regional landmark & trade-route entries).
2. **Cross-Territory Trade Routes & Regional Economy (`civilisation_sim.gd`, `marketplace_system.gd`, `marketplace_panel.gd`, `life_activities.json` v2):**
   - Harvest/caravan events ripple along `connected_to` trade routes (`poor_harvest` in `terraced_kingdoms` verified rippling `maritime_republics` `0.94 -> 1.03` and `great_exchange` `1.03 -> 1.12`).
   - All 28 items in `items_and_economy.json` v2 include `origin_territory` and `demand_territories`; verified arbitrage (`cardamom_spices` buy `@MR=18`, sell `@IC=28`, realized arbitrage `=+10 CM`).
   - Added 6 new cross-territory civic contracts (18 total non-combat activities; 7 targeting territories outside `terraced_kingdoms`).
3. **Offline Synthesized Regional Ambient Audio & Soundscapes (`godot/assets/audio/`, `ambient_audio_manager.gd`):**
   - 7 seamless regional `.ogg` Vorbis loops (mono 22050 Hz) + 3 `.wav` SFX cues (`sfx_ui_chime.wav`, `sfx_portal_transition.wav`, `sfx_footstep.wav`).
   - Dual-player crossfade, day/night mood pitch, `sfx_volume`/`ambient_volume`/`master_volume`/`muted` settings, graceful headless `Dummy` driver handling.
   - Total audio footprint: **193.0 KB** (197,595 bytes — well under 2.5 MB target).
4. **Procedural PBR Material Textures & Android LOD Culling (`godot/assets/textures/`, `architectural_grammar_engine.gd`):**
   - 18 seamless 128x128 PNG textures (albedo + tangent-space normal maps for all 8 architectural families + `plaza_stone`).
   - Triplanar world UV scaling, linear mipmapped filtering, configurable Low/Medium/High `visibility_range_end` LOD & shadow tiers.
   - Total texture footprint: **309.5 KB** (316,931 bytes — well under 1.5 MB target).
   - Combined new binary asset footprint: **502.5 KB (0.49 MB)** (`/` free space remains **4.5 GB**).
   - Full scene AGE budget check: **60 structures, 8,792 tris, 549 draw calls, 549 LOD-managed meshes, 8/8 families textured, `all_ok=true`**.
5. **Save Schema `v3` & Migration (`save_manager.gd`):**
   - Verified `v3` save/load round-trip preserving `visited_outer_settlements` (6), `unlocked_outer_interiors` (6), `regional_npc_states` (10), `trade_stats`, and `sfx_volume`.
   - Verified automatic `v2 -> v3` and `v0 -> v1 -> v2 -> v3` migrations.

## 3. Bugs Caught & Fixed During Milestone 3 QA
1. **API name mismatch (`unlock_atlas_entry` vs `unlock_entry`):** Headless test caught non-existent `AtlasJournalSystem.unlock_atlas_entry()` calls in `global_travel_manager.gd` and `world_manager.gd`; fixed to `AtlasJournalSystem.unlock_entry()`.
2. **Prefix collision on First City district `outer_settlement`:** `world_manager.gd` checked `id_or_district.begins_with("outer_")`, causing First City's `outer_settlement` interior to be misclassified as an outer-territory interior (`outer_interiors=7` instead of `6`); tightened check to verify membership in `builder.outer_interiors`.
3. **Python QA registry list omission:** `tests/run_qa_audit.py` needed `"outer_territory_npcs.json"` added to `data_files` (QA-02/QA-14/QA-21); fixed to parse all 8 registries cleanly.
4. **Headless test method mismatch:** `godot_headless_verify.gd` called `choose_topic()` instead of `DialoguePanel.select_topic()`; updated to `select_topic("lore")`.

## 4. Honestly Pending (Not Yet Tested)
- **Android APK Export:** JDK, Android SDK, and Godot 4.4.1 Android export templates are not installed on `localhost` (`/` currently has ~4.5 GB free — watch disk headroom before installing).
- **Physical Android Device Testing:** Low-end & mid-range hardware compatibility, real audio playback, touch ergonomics, thermals, and 30/60 FPS targets remain unverified.
- **Interactive GPU Visual Playtest:** Headless Linux ARM64 host only; procedural PBR textures, triplanar tiling, lighting, and audio feel should be visually/aurally inspected on a real display/device.
