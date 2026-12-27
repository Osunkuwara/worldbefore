# AGENT_STATE — THE WORLD BEFORE
**Last Updated:** 2026-12-27 (UTC)  
**Active Milestone:** Milestone 4 in progress — multi-slot save v4, GLB override collision, weather-linked civic rumours (headless-verified on Linux x86_64)  
**Repository:** `worldbefore` (feature branch for this batch)  
**Engine Used This Session:** `Godot 4.4.1.stable.official.49a5bc7b6` (Linux `x86_64`) at `tools/godot/godot` (gitignored)  
**Disk Headroom:** ample on this host; M3 binary assets remain **502.5 KB**. QA GLB fixture is **776 bytes**.

## Verified Facts
- All Milestone 1 & 2 protected decisions preserved with zero regressions (`window/handheld/orientation=4`, Mobile renderer, `permissions/internet=false`, zero network calls, 1st/3rd person camera, all 7 territories reachable, 8 First City districts + 8 landmark interiors, 30 First City named NPCs, non-combat progression, 4-stage optional Reset mystery with no forced ending).
- Milestone 3 added `territory_settlement_builder.gd` (6 multi-building outer settlements, 36 outer buildings, 6 outer explorable landmark interiors -> **14 total interiors**), `outer_territory_npcs.json` (**12 regional named NPCs** -> 82 total NPCs), `atlas_entries.json` v2 (**35 entries**), `life_activities.json` v2 (**18 non-combat activities**), `items_and_economy.json` v2 (origin/demand trade arbitrage + trade-route ripple propagation in `CivilisationSim`), 10 offline audio assets (**193.0 KB**), 18 tileable 128x128 PBR PNG textures (**309.5 KB**), AGE LOD culling & quality scaling, and `SaveManager` schema `v3` (`v0 -> v1 -> v2 -> v3`).
- Automated verification after final fixes:
  - `godot --headless --path godot --import --quit` — **EXIT 0 (0 errors, 0 warnings)**
  - `python3 tests/run_qa_audit.py` — **26 / 26 PASSED**
  - `godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit` — **25 / 25 PASSED, 0 failed**
  - `godot --headless --path godot --quit` — **EXIT 0**
- Bugs caught & fixed in M3 QA: (1) `AtlasJournalSystem.unlock_atlas_entry()` -> `unlock_entry()` in `global_travel_manager.gd` & `world_manager.gd`; (2) `outer_settlement` prefix collision in `world_manager.gd`; (3) added `outer_territory_npcs.json` to `data_files` in `run_qa_audit.py`; (4) `choose_topic()` -> `select_topic()` in `godot_headless_verify.gd`.

## Milestone 4 verification (this session)
- Previous M4 tree on Godot 4.4.1 x86_64: import EXIT 0, Python QA 26/26, headless 25/25.
- After this batch: Python QA 29/29, headless 29/29.
- Follow-up batch: Python QA 30/30, headless 31/31. Adds npc_02/04/07 branches, 3 civic errands, slot rename/delete, and GitHub Actions QA.
- Android SDK still absent (`Unable to open Android 'build-tools' directory` during import; import still EXIT 0).

## Pending / Not Yet Verified
- Android APK export (Android SDK / JDK / Godot 4.4.1 export templates not installed).
- Physical Android device testing (low-end & mid-range hardware, real audio/touch/FPS).
- Interactive GPU visual playtest of procedural PBR textures, lighting, audio, and the save-slot rename/delete controls.
- First GitHub Actions run of `.github/workflows/qa.yml`.
- Authored landmark GLB models (overrides remain commented out; collision path tested with a QA cube only).
- Real player-device upgrade of an existing on-disk save (headless used a synthetic v3 Slot 0 file).
