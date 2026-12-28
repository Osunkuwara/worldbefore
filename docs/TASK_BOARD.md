# TASK BOARD — THE WORLD BEFORE

## Done (Milestone 1)
- [x] T-001 Audit canonical brief & distinguish `Celestial-desert--main` companion pack
- [x] T-002 Initialize isolated git repo in `~/the-world-before` with safe `.gitignore`
- [x] T-003 Download & verify `Godot 4.4.1-stable` Linux ARM64 binary under `tools/godot/`
- [x] T-004 Author canonical docs pack & governance registries
- [x] T-005 Build Godot 4.x M1 foundation (First City 8 districts, 30 named NPCs, 6-system sim, travel, mystery, save v1)

## Done (Milestone 2)
- [x] T-006 Build `interior_builder.gd` (8 authored landmark interiors, warm lighting, portals)
- [x] T-007 Build `LifeActivitiesSystem` & `life_activities.json` (5 non-combat professions, 12 contracts)
- [x] T-008 Upgrade NPC day/night phase movement & dialogue memory; mystery v2 (4 stages, 12 clues)
- [x] T-009 Build 5 interactive mobile-first UI panels wired into `MobileTouchHUD`
- [x] T-010 Upgrade `SaveManager` to schema `v2` (`v0->v1->v2` migration) & expand QA (19/19 Py, 19/19 Godot)

## Done (Milestone 3)
- [x] T-011 Upgrade all 6 outer territories to `settlement_m3` with `territory_settlement_builder.gd` (36 buildings, 6 explorable landmark interiors)
- [x] T-012 Add `outer_territory_npcs.json` (12 regional named NPCs, 2/outer territory) & integrate with `NPCManager`/`DialoguePanel`
- [x] T-013 Expand `atlas_entries.json` to 35 evidence-labelled entries & `life_activities.json` to 18 non-combat contracts
- [x] T-014 Add cross-territory trade-route ripples (`CivilisationSim`) & regional arbitrage (`MarketplaceSystem`/`MarketplacePanel`)
- [x] T-015 Synthesize 7 offline `.ogg` regional ambient loops + 3 `.wav` SFX cues (193.0 KB) & wire dual-player crossfade in `AmbientAudioManager`
- [x] T-016 Generate 18 tileable 128x128 procedural PBR textures (309.5 KB) & wire triplanar UVs + LOD culling in AGE
- [x] T-017 Upgrade `SaveManager` to schema `v3` (`v0->v1->v2->v3` migration) & pass QA (26/26 Py, 25/25 Godot, 0 errors/warnings)

## Pending / Next Approved Candidates
- [x] T-018 Android APK export prep (JDK 17, Android SDK 34, Godot 4.4.1 templates; signed debug APK built; physical install still pending)
- [ ] T-019 Physical Android hardware playtest (low-end & mid-range FPS, thermals, audio, touch layout)
- [ ] T-020 Interactive GPU visual & audio QA pass on procedural PBR textures and synthesized loops
- [ ] T-021 Authored Blender/Krita PBR GLB landmarks & regional hero interiors (Milestone 4+)

## Milestone 4 (in progress)
- [x] T-022 Add optional GLB override path to `ArchitecturalGrammarEngine` (fallback to procedural when unregistered/missing) & register 3 commented example overrides in `FirstCityBuilder`; usage in `docs/GLB_OVERRIDES.md`
- [x] T-023 Expand 2 First City NPC dialogue entries (`npc_01` Damaris Osei, `npc_17` Dr. Zainab Haddad) with authored branching topics + follow-ups in `named_npcs.json`; wired into `NPCAgent`/`DialoguePanel` (counts unchanged: 30 + 12)
- [x] T-024 Add multi-slot save stub for planned schema `v4` in `SaveManager` (slot path/listing helpers only; active schema stays `v3`)
- [ ] T-025 Author actual GLB landmark models and enable the commented overrides (needs art assets + Godot import check)
- [x] T-026 Activate multi-slot saves (HUD slot selection, `v3 -> v4` migration, Slot 0 path preserved, pre-v4 backup on first overwrite)
- [x] T-027 Run Godot 4.4.1 headless verification for Milestone 4 changes (Linux x86_64 official 4.4.1; previous tree 25/25 then this batch 29/29)
- [x] T-028 Add collision for GLB overrides (authored `-col` meshes or hollow/solid fallback) while keeping procedural fallback
- [x] T-029 Couple hourly weather into active-territory harvest/soil/water and surface civic/weather notes in NPC rumour dialogue
- [x] T-030 Expand authored branches for `npc_02`, `npc_04`, and `npc_07` plus 3 civic errands (counts unchanged: 30 + 12; activities 18 → 21)
- [x] T-031 Add mobile save-slot rename and two-tap delete; Slot 0 pre-v4 backup is kept
- [x] T-032 Add GitHub Actions QA workflow for Python audit + Godot 4.4.1 headless import/verify/boot
