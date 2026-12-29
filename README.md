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

## Web edition (`web/`) — THE WORLD BEFORE: VESPER CITY
The browser edition has been transformed into a **GTA-style open-world crime sandbox** set in Vesper City, a
520 m × 520 m city built on the ruins of the old world. `web/index.html` is now Vesper City; the previous voxel
expedition ("Codex of the Old World") is preserved at `web/expedition.html` and still works.

- **Living 3D city** — five districts (Downtown, Old Quarter, Neon Strip, Docks, Crown Heights) with a road grid,
  lane markings, crosswalks, traffic lights, streetlights, parks, parking lots, containers, a 92 m Vesper Tower,
  an Old World plaza with an obelisk, and landmarks: The Rusty Anchor, Ironworks Arms, Vesper General,
  VCPD Precinct 9, Dockside Customs and Rook's apartment. Dusk turns into night with lit windows and neon signs.
- **Third-person character** — articulated figure, over-the-shoulder camera, walk/sprint/jump, melee, four weapons
  (fists, 9mm pistol, SMG, shotgun) with aiming, reloading, hitmarkers and tracers.
- **Vehicles** — sedans, taxis, sports cars, vans and police cruisers with arcade driving physics, handbrake
  drifting, damage, smoke and explosions. Cars are parked around town and can be stolen (including carjacking
  traffic and cruisers); `F` enters and exits, `H` sounds the horn.
- **Traffic and pedestrians** — cars follow road lanes and intersections with braking and honking; pedestrians
  walk the sidewalks, panic at gunfire and can be hit; they flee and call the police.
- **Wanted level and police** — 1–5 stars for witnessed crimes, cruisers that navigate the road grid, deploy
  officers, shoot at higher heat, a circling helicopter with a searchlight, arrest → BUSTED and death → WASTED
  flows, respray at Dockside Customs to clear your stars.
- **Six-mission story chain for Mara** — steal a car, run hot cargo, clear bad debts, repo a red GT, survive a
  heat wave and pull the Old World Score; each has markers, dialogue, payouts and a MISSION PASSED banner.
- **Economy and HUD** — cash, Ironworks Arms shop (weapons, ammo, armour, medkits), health/armour pickups, a
  rotating radar with blips and north marker, full city map (`M`), mission box, wanted stars, weapon/speed readout,
  radio with seven stations from the Godot edition's ambient tracks, pause menu with stats, and touch controls.
- **Save** — cash, weapons, stats, mission progress, time of day and position are stored in `localStorage` and
  offered as "Continue".

```bash
cd web && node server.mjs        # http://localhost:3000  (Vesper City)  ·  /expedition.html (classic expedition)
```
See `web/README.md` for controls, architecture and deploy notes. The Godot edition under `godot/` is unchanged.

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
