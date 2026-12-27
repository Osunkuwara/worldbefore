# AGENT_STATE — THE WORLD BEFORE
**Last Updated:** 2026-12-24 (UTC+2 / SAST)  
**Active Milestone:** Milestone 3 — Outer Six Settlements, Regional NPCs, Cross-Territory Trade Arbitrage, Offline Ambient Audio, Procedural PBR Textures/LOD & Save `v3` (Headless-Verified)  
**Repository:** `~/the-world-before` (local branch `main`)  
**Engine Installed Locally:** `Godot 4.4.1.stable.official.49a5bc7b6` (Linux `aarch64`) at `tools/godot/godot` (gitignored)  
**Disk Headroom (`/`):** ~4.5 GB free (total M3 new binary assets: **502.5 KB / 0.49 MB**)

## Verified Facts
- All Milestone 1 & 2 protected decisions preserved with zero regressions (`window/handheld/orientation=4`, Mobile renderer, `permissions/internet=false`, zero network calls, 1st/3rd person camera, all 7 territories reachable, 8 First City districts + 8 landmark interiors, 30 First City named NPCs, non-combat progression, 4-stage optional Reset mystery with no forced ending).
- Milestone 3 added `territory_settlement_builder.gd` (6 multi-building outer settlements, 36 outer buildings, 6 outer explorable landmark interiors -> **14 total interiors**), `outer_territory_npcs.json` (**12 regional named NPCs** -> 82 total NPCs), `atlas_entries.json` v2 (**35 entries**), `life_activities.json` v2 (**18 non-combat activities**), `items_and_economy.json` v2 (origin/demand trade arbitrage + trade-route ripple propagation in `CivilisationSim`), 10 offline audio assets (**193.0 KB**), 18 tileable 128x128 PBR PNG textures (**309.5 KB**), AGE LOD culling & quality scaling, and `SaveManager` schema `v3` (`v0 -> v1 -> v2 -> v3`).
- Automated verification after final fixes:
  - `godot --headless --path godot --import --quit` — **EXIT 0 (0 errors, 0 warnings)**
  - `python3 tests/run_qa_audit.py` — **26 / 26 PASSED**
  - `godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit` — **25 / 25 PASSED, 0 failed**
  - `godot --headless --path godot --quit` — **EXIT 0**
- Bugs caught & fixed in M3 QA: (1) `AtlasJournalSystem.unlock_atlas_entry()` -> `unlock_entry()` in `global_travel_manager.gd` & `world_manager.gd`; (2) `outer_settlement` prefix collision in `world_manager.gd`; (3) added `outer_territory_npcs.json` to `data_files` in `run_qa_audit.py`; (4) `choose_topic()` -> `select_topic()` in `godot_headless_verify.gd`.

## Pending / Not Yet Verified
- Android APK export (Android SDK / JDK / Godot 4.4.1 export templates not installed; `/` has ~4.5 GB free).
- Physical Android device testing (low-end & mid-range hardware, real audio/touch/FPS).
- Interactive GPU visual playtest of procedural PBR textures, triplanar tiling, lighting, and synthesized ambient audio.
