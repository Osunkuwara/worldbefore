# AGENT_STATE — THE WORLD BEFORE
**Last Updated:** 2026-12-28 (UTC)  
**Active Milestone:** v0.6.0 optional online multiplayer + browser web app  
**Repository:** `worldbefore` (feature branch for this batch)  
**Engine Used This Session:** `Godot 4.4.1.stable.official.49a5bc7b6` (Linux `x86_64`) at `tools/godot/godot` (gitignored)  
**Disk Headroom:** ample on this host; M3 binary assets remain **502.5 KB**. QA GLB fixture is **776 bytes**. Web export is **43 MB** uncompressed / **9.9 MB** gzipped.

## Verified Facts
- Protected decisions preserved: `window/handheld/orientation=4`, Mobile renderer, offline-first solo play, optional online multiplayer, Android `INTERNET` enabled for Connect, 1st/3rd person camera, 7 territories, 8 First City districts + 8 landmark interiors, 30 First City named NPCs, 12 regional named NPCs, non-combat progression, optional Reset mystery.
- Solo boot leaves `OnlineSession` offline with no socket. Connect is required before any WebSocket traffic.
- Unified `server/relay.py` serves the Godot Web export at `/`, health at `/health`, and the relay at `/ws`. `.wasm` is sent as `application/wasm`.
- Automated verification this session:
  - `python3 tests/run_qa_audit.py` — **33 / 33 PASSED**
  - `python3 tests/test_relay_protocol.py` — **14 / 14 PASSED** (join/leave, appearance/position sync, invite accept/decline, 1-on-1 isolation from a 3rd client, mute/block)
  - `godot --headless --path godot --script ../tests/godot_headless_verify.gd --quit` — **34 / 34 PASSED**
  - Main scene boot — **EXIT 0**
- In-engine screenshots captured against a live local relay: Online panel, two customized humans in First City, private invite, 1-on-1 chat.
- Browser screenshot captured from `http://127.0.0.1:8765/` showing the title screen and First City.
- Android debug APKs exported with official Godot 4.4.1, OpenJDK 21, and Android SDK 34. Universal ARM64+ARMv7 and ARM64-only packages signed (v1/v2/v3). Manifests request `INTERNET`. APKs and debug keystore are not committed.
  - `the-world-before-debug.apk` SHA-256 `ee4bf8ec81f9f2e32f13a91f1237093a8a24d938bc82316e95058977c06ebe53`
  - `the-world-before-arm64-debug.apk` SHA-256 `bee5f78d4ae0d333fd948e34ecd47b2c283d93e0e9673a0dc3e891647c57684e`

## Pending / Not Yet Verified
- Physical Android device testing (install, launch, low-end & mid-range hardware, real audio/touch/FPS).
- Physical phone/tablet browser playtest of the web export.
- On-device confirmation that a player's existing save keeps working after the appearance/stewardship keys are added.
- Authored landmark GLB models (overrides remain commented out; collision path tested with a QA cube only).
