# AGENT_STATE — THE WORLD BEFORE
**Last Updated:** 2026-12-28 (UTC)  
**Active Milestone:** Flagship overhaul — articulated humans, character customizer, completed environment, guided first-session loop  
**Repository:** `worldbefore` (feature branch for this batch)  
**Engine Used This Session:** `Godot 4.4.1.stable.official.49a5bc7b6` (Linux `x86_64`) at `tools/godot/godot` (gitignored)  
**Disk Headroom:** ample on this host; M3 binary assets remain **502.5 KB**. QA GLB fixture is **776 bytes**.

## Verified Facts
- Protected decisions preserved: `window/handheld/orientation=4`, Mobile renderer, `permissions/internet=false`, zero network calls, 1st/3rd person camera, 7 territories, 8 First City districts + 8 landmark interiors, 30 First City named NPCs, 12 regional named NPCs, non-combat progression, optional Reset mystery.
- Milestone 4 dialogue/slots/CI work from `cursor/milestone-4-dialogue-slots-ci-34ad` is merged onto the Android export branch: npc_02/04/07 branches, 21 activities, slot rename/delete, GitHub Actions QA.
- Overhaul systems now in tree: `HumanFigureBuilder` / `HumanAnimator`, `CharacterCustomizerPanel`, `CityDressing`, `AtmosphereFX`, `ObjectiveSystem`, `StewardshipSystem`, title screen, journal/waypoint HUD, procedural harvest/rain/bird beds.
- Automated verification this session:
  - `python3 tests/run_qa_audit.py` — **31 / 31 PASSED**
  - `godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit` — **32 / 32 PASSED**
  - Main scene boot — **EXIT 0**
- Android debug APKs exported with official Godot 4.4.1, OpenJDK 17, and Android SDK 34. Universal ARM64+ARMv7 and ARM64-only packages signed. Manifests have no INTERNET permission. APKs and debug keystore are not committed.

## Pending / Not Yet Verified
- Physical Android device testing (install, launch, low-end & mid-range hardware, real audio/touch/FPS).
- On-device confirmation that a player's existing save keeps working after the appearance/stewardship keys are added.
- Authored landmark GLB models (overrides remain commented out; collision path tested with a QA cube only).
