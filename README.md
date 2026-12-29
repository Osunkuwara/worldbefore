# THE WORLD BEFORE
**Subtitle:** A Civilization Lost to History  
**Status:** Flagship overhaul in progress (Godot 4.4.1 headless-verified; signed debug APKs built; physical device testing pending)

> *Do not simply show players what the old world looked like. Allow them to experience what it was like to live there.*

## Current playable build
- **Real human characters:** the player and every NPC use an articulated stylized human figure with head, face, hair, layered clothing, arms, hands, legs, and boots. Named citizens have distinct skin, hair, outfits, and role accessories.
- **Character customizer:** live 3D preview with skin, hair, headwear, accessories, outfit, clothing colours, and silhouette. Available on New Journey, from the Look button, and from the Grand Square courtyard mirror. Appearance is stored in the save file.
- **Completed First City dressing:** paved paths, pitched roofs, windows, lanterns, fountain, market stalls, gardens, trees, benches, wells, and a framed perimeter.
- **Guided first session:** title screen, Steward's Journal, waypoint cue, foraging, garden tending, crafting, and visible civic restoration.
- **Protected decisions preserved:** 100% offline, non-combat, Android-first landscape, Mobile renderer, 30 First City + 12 regional named NPCs, save schema v4 with optional appearance/stewardship keys.
- Milestone 4 dialogue, civic errands, save-slot rename/delete, and CI from the previous batch remain in this tree.

## Web edition (`web/`)
The voxel HTML expedition ("Codex of the Old World") now lives in `web/` as a modular Three.js game, hosted by a
zero-dependency Node relay. It keeps the relic/Codex/quiz content and adds:

- **Online rooms** — presence, avatars, live block edits, shared objects, shared media channels, room chat, invite links.
- **Memory Vaults** — save files (notes, images, audio, video, any file ≤12 MB) inside in-world objects; IndexedDB solo, relay storage online.
- **Media Players** — installed in the capital's six great buildings and each society hall; play building channels (the Godot ambient tracks), vault files or media URLs, with in-world video screens and proximity audio.
- **NPCs and societies** — ten societies with the 30 named citizens from `godot/data/named_npcs.json`, dialogue, standing and daily projects.
- **Rebuilt auto tour** — terrain-aware flight with safe altitude, no ground clipping, HUD stop list, next-stop control and instant takeover.

```bash
cd web && node server.mjs        # http://localhost:3000
```
See `web/README.md` for controls, architecture, the relay API and deploy notes. The Godot edition under `godot/` is unchanged.

## Verification Commands
```bash
./tools/godot/godot --headless --path godot --import --quit
python3 tests/run_qa_audit.py                                                   # 31 / 31 PASSED
./tools/godot/godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit  # 32 / 32 PASSED
./tools/godot/godot --headless --path godot --quit                              # EXIT 0
```

## Android debug export
Signed debug APKs can be produced with official Godot 4.4.1, OpenJDK 17, and Android SDK 34. The debug keystore and APKs stay out of this repository.

```bash
./tools/godot/godot --headless --path godot --export-debug "Android Offline Debug" ../build/the-world-before-debug.apk
./tools/godot/godot --headless --path godot --export-debug "Android Offline Debug ARM64" ../build/the-world-before-arm64-debug.apk
```

## Pending (Not Yet Tested)
- Physical Android hardware testing (install, launch, low-end & mid-range FPS, thermals, real audio, touch controls).
- Interactive on-device playtest of the new characters, customizer, city dressing, and first-session loop.
