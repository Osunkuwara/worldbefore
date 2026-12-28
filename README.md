# THE WORLD BEFORE
**Subtitle:** A Civilization Lost to History  
**Status:** v0.6.0 optional online + web app (Godot 4.4.1; physical Android device testing pending)

> *Do not simply show players what the old world looked like. Allow them to experience what it was like to live there.*

## Current playable build
- **Real human characters:** the player and every NPC use an articulated stylized human figure with head, face, hair, layered clothing, arms, hands, legs, and boots. Named citizens have distinct skin, hair, outfits, and role accessories.
- **Character customizer:** live 3D preview with skin, hair, headwear, accessories, outfit, clothing colours, and silhouette. Available on New Journey, from the Look button, and from the Grand Square courtyard mirror. Appearance is stored in the save file.
- **Completed First City dressing:** paved paths, pitched roofs, windows, lanterns, fountain, market stalls, gardens, trees, benches, wells, and a framed perimeter.
- **Guided first session:** title screen, Steward's Journal, waypoint cue, foraging, garden tending, crafting, and visible civic restoration.
- **Optional online multiplayer:** First City rooms, synced human avatars, invite-based private chat, mute/block. Solo play stays offline until Connect.
- **Web app:** single-threaded Godot Web export served with the relay so the game can be opened in a desktop or mobile browser.
- **Protected decisions preserved:** offline-first, non-combat, Android-first landscape, Mobile renderer, 30 First City + 12 regional named NPCs, save schema v4 with optional appearance/stewardship keys.
- Milestone 4 dialogue, civic errands, save-slot rename/delete, and CI from the previous batch remain in this tree.

## Verification Commands
```bash
./tools/godot/godot --headless --path godot --import --quit
python3 tests/run_qa_audit.py
python3 tests/test_relay_protocol.py
./tools/godot/godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit
./tools/godot/godot --headless --path godot --quit
```

## Optional online + web app
```bash
./tools/godot/godot --headless --path godot --export-release "Web" ../server/web/index.html
python3 tools/web/disable_unused_pem_labels.py
python3 server/relay.py --host 0.0.0.0 --port 8765
```
Open `http://127.0.0.1:8765/`. Browser Connect uses the same host at `/ws`. No hosted public server is claimed unless this process (or your deploy) is actually running.

## Android debug export
Signed debug APKs can be produced with official Godot 4.4.1, OpenJDK 17, and Android SDK 34. The debug keystore and APKs stay out of this repository.

```bash
./tools/godot/godot --headless --path godot --export-debug "Android Debug" ../build/the-world-before-debug.apk
./tools/godot/godot --headless --path godot --export-debug "Android Debug ARM64" ../build/the-world-before-arm64-debug.apk
```

## Pending (Not Yet Tested)
- Physical Android hardware testing (install, launch, low-end & mid-range FPS, thermals, real audio, touch controls).
- Physical phone/tablet browser playtest of the web export.
- Interactive on-device playtest of optional online rooms and private chat.
