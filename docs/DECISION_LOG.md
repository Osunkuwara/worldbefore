# DECISION LOG — THE WORLD BEFORE

| ID | Date (UTC+2) | Decision | Rationale | Reversible? | Approval |
|---|---|---|---|---|---|
| D-001 | 2026-12-24 | Use `Godot 4.4.1-stable` (GDScript) with `mobile` renderer + `gl_compatibility` fallback | Free, open-source, native ARM64 Linux binary (61 MB), strong Android export, matches brief's proposed stack | Yes (re-evaluate after real Android hardware test) | Brief Section 13 + User autonomous build approval |
| D-002 | 2026-12-24 | Override conflicting assumptions in `Celestial-desert--main` (multiplayer, browser-first, 12 desert territories) | Master brief explicitly states protected decisions override contradictions; companion pack kept only as non-binding inspiration | Yes (user may request crossover concepts later) | Brief Section 15 |
| D-003 | 2026-12-24 | Keep `window/handheld/orientation=4` (sensor landscape) & `permissions/internet=false` | Enforces Android landscape play and strict 100% offline-first contract | Protected | Protected Decision (Section 6 / 13) |
| D-006 | 2026-12-28 | Offline-first with optional online multiplayer; enable Android `INTERNET` | Solo play stays 100% offline with zero network calls. Online rooms and private chat are opt-in. INTERNET is required only so a player can Connect. | Yes | User approval 2026-12-28 |
| D-007 | 2026-12-28 | Ship a single-threaded Godot Web export served with the relay | Browser play on desktop and mobile without SharedArrayBuffer/COOP/COEP. Same host serves `/` and `/ws`. | Yes | User request 2026-12-28 |
| D-004 | 2026-12-24 | Keep First City `named_agents` strictly at 30 and store outer 12 regional named NPCs in `regional_named_agents` | Preserves M1/M2 semantic separation & test invariants while scaling total named NPCs to 42 across all 7 territories | Yes | M3 QA Governance |
| D-005 | 2026-12-24 | Use offline procedural `.ogg` Vorbis ambient loops + `.wav` SFX cues and 128x128 tileable PNG PBR textures (502.5 KB total) | Respects tight `localhost` disk (~4.5 GB free), zero network downloads, broad low-end Android memory/load friendliness | Yes (swap in studio art/audio in M4+) | User M3 approval (`t5u`) |
