# THE WORLD BEFORE
**Subtitle:** A Civilization Lost to History  
**Status:** Milestone 4 in progress (Godot 4.4.1 headless-verified; signed debug APK built; physical device testing pending)

> *Do not simply show players what the old world looked like. Allow them to experience what it was like to live there.*

## Milestone 3 Summary (Verified)
- **7 Reachable Territories, Honest Density:** First City (`terraced_kingdoms`, `authored_full_m1` — 8 districts, 8 interiors, 30 named NPCs) + all 6 outer territories upgraded to `settlement_m3` (6 multi-family buildings, textured plaza, 1 explorable landmark interior, and 2 culturally distinct regional named NPCs each = 36 outer buildings, 6 outer interiors, 12 regional named NPCs).
- **Cross-Territory Economy & Life Simulation:** 6-system simulation ripples harvest/caravan events along connected trade routes; all 28 goods have regional origin/demand modifiers enabling non-combat merchant arbitrage; 18 non-combat civic contracts across 5 professions; 35 evidence-labelled Civilisation Atlas entries.
- **Offline Audio & Procedural PBR Textures:** 7 seamless regional `.ogg` Vorbis ambient loops + 3 `.wav` SFX cues (**193.0 KB**) with dual-player crossfade and dummy-driver safety; 18 tileable 128x128 PNG albedo/normal PBR textures (**309.5 KB**) across all 8 architectural families + plaza stone, wired with triplanar UV tiling and Low/Medium/High LOD culling (**502.5 KB total** new binary assets).
- **Save Schema `v3`:** Offline local JSON persistence with automatic `v0 -> v1 -> v2 -> v3` migration (outer settlements, unlocked outer interiors, regional NPC states, trade stats, SFX volume).
- **Protected Decisions Preserved:** Android-first landscape (`orientation=4`), Mobile renderer, `permissions/internet=false`, zero network/telemetry calls, 1st/3rd person camera, non-combat progression, optional 4-stage Reset mystery (no forced ending).

## Milestone 4 (current batch, headless-verified)
- Multi-slot offline saves (schema v4) with Settings slot buttons; Slot 0 remains `user://twb_save_slot_0.json`.
- GLB override collision with procedural fallback when a model is missing.
- Hourly weather nudges harvest/soil/water; NPC rumours mention civic and weather conditions.
- Named NPC counts unchanged: 30 First City + 12 regional.
- Additional branches for Marcus Valen, Hana Takahashi, and Amina Yusuf, plus 3 civic errands (21 activities).
- Save slots can be renamed or deleted from Settings; delete keeps the pre-v4 backup file.
- GitHub Actions workflow `.github/workflows/qa.yml` runs the Python audit and Godot 4.4.1 headless checks.

## Verification Commands
```bash
./tools/godot/godot --headless --path godot --import --quit
python3 tests/run_qa_audit.py                                                   # 30 / 30 PASSED
./tools/godot/godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit  # 31 / 31 PASSED
./tools/godot/godot --headless --path godot --quit                              # EXIT 0
```

## Android debug export
A signed debug APK can be produced with official Godot 4.4.1, OpenJDK 17, and Android SDK 34. The debug keystore and APK stay out of this repository.

```bash
./tools/godot/godot --headless --path godot --export-debug "Android Offline Debug" ../build/the-world-before-debug.apk
```

## Pending (Not Yet Tested)
- Physical Android hardware testing (install, launch, low-end & mid-range FPS, thermals, real audio, touch controls).
- Interactive GPU visual/aural playtest of textures, lighting, and soundscapes.
