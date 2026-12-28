# MILESTONE 4 PROGRESS — THE WORLD BEFORE
**Updated:** 2026-12-27 (UTC)  
**Baseline:** Milestone 3 complete (headless-verified on the original ARM64 host).  
**Milestone 4 status:** In progress. Multi-slot saves, GLB collision, weather rumours, Android export prep, NPC branches/errands, save-slot rename/delete, and GitHub Actions QA are combined on this branch.

## Previously landed (re-verified this session)
1. **GLB overrides** — optional PackedScene replacement with procedural fallback (`architectural_grammar_engine.gd`, commented First City registrations).
2. **Branching NPC dialogue** — `npc_01` and `npc_17` authored branches; follow-ups gated on parent flags. Counts unchanged: 30 + 12.
3. **Multi-slot save stub** — path/listing helpers only; schema stayed v3 until this batch.

## Completed this batch
1. **Godot 4.4.1 verification of the previous M4 tree**
   - Official `Godot 4.4.1.stable.official.49a5bc7b6` Linux x86_64 binary.
   - Before new feature work: import EXIT 0, Python QA 26/26, headless 25/25.
2. **Multi-slot saves (schema v4)**
   - Active schema is v4. Default path remains `user://twb_save_slot_0.json` (Slot 1).
   - Slots: `twb_save_slot_0.json` … `twb_save_slot_2.json`. Active slot stored in `user://twb_active_slot.json`.
   - Load migrates v0→v1→v2→v3→v4 in memory.
   - First v4 overwrite of a pre-v4 managed slot copies the original bytes to `*.pre_v4_backup.json` and never deletes that backup.
   - Settings panel lists 3 slots with 44px Save/Load buttons, empty/corrupt/migration labels.
3. **GLB override collision**
   - Authored `StaticBody3D` / `-col` / `-convcol` / `-colonly` meshes are kept.
   - If a loaded override has no colliders, solid buildings get a spec box; hollow landmarks get the same walkable wall/floor/roof boxes as the procedural shell.
   - Missing or unloadable GLB still builds the procedural structure with its original colliders.
   - No authored landmark GLBs ship with the project. A 776-byte cube fixture is used only by headless QA (`tests/fixtures/qa_collision_cube.glb`).
4. **Modest simulation / dialogue depth**
   - Hourly weather nudges active-territory harvest, soil, and water (`highland_rain` +, `dust_haze` −).
   - NPC “rumour” replies append a civic/weather note from `CivilisationSim.get_civic_rumour_note()`.

## Previous verification (merged Milestone 4 batch)
- Python QA 29/29, Godot headless 29/29, import EXIT 0 on official Godot 4.4.1 x86_64.

## Android export prep (T-018)
- Installed OpenJDK 17, Android SDK Platform 34 / Build-Tools 34.0.0, and official Godot 4.4.1 export templates on this host. These tools stay outside the repository.
- Updated `godot/export_presets.cfg` for a signed debug APK: package `com.theworldbefore.game`, version `0.4.0-m4-debug` (code 4), ARM64 + ARMv7, `permissions/internet=false`.
- Built `the-world-before-debug.apk` with official `Godot 4.4.1.stable.official.49a5bc7b6`. `apksigner verify` passed (v1/v2/v3). Manifest has no INTERNET permission. Debug keystore was generated locally and is not committed.
- Desktop landscape check of the HUD found undersized tap targets, a crowded one-row utility bar, look-drag starting on action buttons, mystery-tab text overlapping hypothesis buttons, Interact shifting Sprint/Jump, and action buttons showing through dialogue. Those were tightened. Save-slot buttons remained visible and usable.
- Added `godot/icon.png` so the Android export no longer falls back to the default Godot icon.

## Verification (this session)
- `python3 tests/run_qa_audit.py` — **29 / 29 PASSED**
- `godot --headless --path godot --import --quit` — **EXIT 0**
- `godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit` — **29 / 29 PASSED, 0 failed**
- Debug APK export — **EXIT 0**, signed, aligned, 53 MB

## Not tested
- Physical Android install, launch, FPS, thermals, audio, and touch on a real phone or tablet. No device or emulator was attached (`adb devices` empty; this host has no `/dev/kvm`).
- Interactive confirmation that a player’s real on-device `user://` save survives upgrade.
- Authored Blender/Krita landmark GLBs (none in repo; example registrations remain commented out).
- Store signing or any public release.

## Protected decisions
Offline-first, non-combat, honest labelling, Android-first: unchanged. Named NPC counts remain 30 First City + 12 regional.

## Completed in the follow-up batch
1. Authored branches for `npc_02` Marcus Valen, `npc_04` Hana Takahashi, and `npc_07` Amina Yusuf, each with two follow-ups.
2. Three non-combat civic errands (`act_m4_charter_blank_index`, `act_m4_foundation_trace`, `act_m4_dual_weight_slip`). Activity count is now 21. NPC counts remain 30 + 12.
3. Rumour/work replies react modestly to relationship tier, civic trust, and low food supply.
4. Settings can rename a slot label and delete a slot after a confirm tap. Delete removes the slot JSON only; `*.pre_v4_backup.json` is kept.
5. `.github/workflows/qa.yml` runs Python QA, Godot 4.4.1 import, headless verification, and main-scene boot.

## Follow-up verification (this session)
- `python3 tests/run_qa_audit.py` — **30 / 30 PASSED**
- Godot 4.4.1 import — **EXIT 0**
- Headless suite — **31 / 31 PASSED, 0 failed**
- Main-scene boot — **EXIT 0**
- GitHub Actions result is pending until the pull request workflow runs.

## Next
- Physical Android hardware playtest (T-019).
- Author GLB landmarks and enable the commented overrides (needs art assets + import check).
- Physical Android hardware playtest and GPU/touch QA of rename/delete controls.
