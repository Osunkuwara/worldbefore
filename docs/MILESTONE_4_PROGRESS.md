# MILESTONE 4 PROGRESS — THE WORLD BEFORE
**Updated:** 2026-12-27 (UTC+2 / SAST)  
**Baseline:** Milestone 3 complete (headless-verified on the original ARM64 host).  
**Milestone 4 status:** Started. Changes below are implemented; **Godot runtime verification is pending.**

## Completed
1. **GLB overrides**
   - `architectural_grammar_engine.gd`: added `glb_overrides` registry, `register_glb_override()`, `unregister_glb_override()`, `get_glb_override_path()`. `build_structure()` instantiates a registered GLB only if `ResourceLoader.exists()` and it loads as a `PackedScene`; otherwise the procedural building is unchanged. The override is parented under the usual root so interiors/portals still attach.
   - Note: the override path was **not** present in the archived Milestone 3 source, so it was added here.
   - `first_city_builder.gd`: `_register_glb_overrides()` called at the start of `build_all()`, with 3 example landmark overrides (`Landmark_grand_square`, `Landmark_knowledge_district`, `Landmark_gardens`) **commented out** because no GLB files exist.
   - Usage documented in `docs/GLB_OVERRIDES.md`.
2. **Branching NPC dialogue**
   - `named_npcs.json`: `npc_01` (Damaris Osei) gained branch `branch_water_shares` with follow-ups `branch_water_shares_dispute` and `branch_water_shares_grain`; `npc_17` (Dr. Zainab Haddad) gained branch `branch_redacted_folios` with follow-ups `branch_redacted_folios_reading` and `branch_redacted_folios_sealed`.
   - Counts unchanged: 30 First City NPCs + 12 regional NPCs.
   - `npc_agent.gd`: `build_dialogue_options()` appends authored branches, and follow-ups once the parent branch was asked; new `find_dialogue_branch()`.
   - `dialogue_panel.gd`: unknown topic ids resolve against authored branches; a follow-up only answers after its parent was asked. Relationship gain applies once per branch (dialogue flags, already saved in `npc_states`).
3. **Multi-slot save stub (v4)**
   - `save_manager.gd`: documented stub with `PLANNED_SCHEMA_VERSION_V4 = 4`, `MULTI_SLOT_COUNT = 3`, `get_slot_path()` and `list_save_slots()`. Active `CURRENT_SCHEMA_VERSION` remains 3 and the default path remains `user://twb_save_slot_0.json`.

## Verification
- `python3 tests/run_qa_audit.py` — **26 / 26 PASSED** (run from this Milestone 4 tree; the script reads `~/the-world-before`).
- JSON parse + NPC counts: `named_npcs.json` 30, `outer_territory_npcs.json` 12; branches present on `npc_01` and `npc_17` only.
- Static bracket/indentation balance on the 5 edited GDScript files: balanced. This is not a GDScript compile.
- Godot 4.4.1 headless import/verification: **not run** in this session (bundled `tools/godot/godot` is an ARM64 binary; this host is x86_64).

## Protected decisions
Offline-first (no network calls added), non-combat, honest labelling, Android-first: unchanged.

## Next
- Run Godot 4.4.1 headless import + `tests/godot_headless_verify.gd`.
- Author GLB landmarks, add collision, enable overrides.
- Activate multi-slot saves with HUD selection and `v3 -> v4` migration.
