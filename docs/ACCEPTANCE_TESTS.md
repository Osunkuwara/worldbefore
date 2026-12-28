# ACCEPTANCE TESTS — THE WORLD BEFORE (Milestones 1–3)
Every test maps to automated checks in `tests/run_qa_audit.py` (`QA-01..30`), `tests/godot_headless_verify.gd` (31 checks), or pending hardware/visual playtesting.

| ID | Category | Criterion | Verification Method | State (M3) |
|---|---|---|---|---|
| AT-01 | Docs | All 15 canonical & governance docs exist and are substantive | `QA-01` | Pass |
| AT-02 | Data | All 8 JSON registries parse cleanly with valid cross-references | `QA-02`, `QA-14`, `QA-21`, `QA-24` | Pass |
| AT-03 | World | Exact 7 territories reachable; First City `authored_full_m1`, outer 6 `settlement_m3` | `QA-03`, `QA-20`, Headless | Pass |
| AT-04 | First City | 8 districts with unique coords, 8 authored interiors, warm lights & portals | `QA-04`, `QA-15`, Headless | Pass |
| AT-05 | Architecture | AGE supports all 8 families, 18 PBR textures, triplanar UV, LOD & tri/dc budgets | `QA-05`, `QA-23`, `QA-25`, Headless | Pass (60 structs, 8,792 tris, 549 dc) |
| AT-06 | NPCs | 30 First City named + 12 regional named (2/outer territory) + 16 routine + 24 crowd | `QA-06`, `QA-21`, Headless | Pass (82 total NPCs) |
| AT-07 | Mystery | Optional Reset mystery: 4 stages, 12 balanced clues, 3 interpretations, no forced ending | `QA-07`, `QA-19`, Headless | Pass |
| AT-08 | Offline-first | Solo play makes zero network/telemetry calls; online is opt-in; Android `INTERNET` enabled for Connect | `QA-08`, `QA-09` | Pass |
| AT-09 | Mobile | Landscape locked (`orientation=4`), Mobile renderer, repositionable HUD, 5 UI panels | `QA-13`, `QA-16`, Headless | Pass |
| AT-10 | Economy | 6-system sim cascade, trade-route ripple & cross-territory arbitrage | Headless | Pass (`arb=+10 CM`) |
| AT-11 | Activities | 5 non-combat professions, 21 civic contracts (18 M3 + 3 M4 errands), zero combat XP | `QA-14`, `QA-17`, `QA-30`, Headless | Pass |
| AT-12 | Audio | 7 offline regional `.ogg` loops + 3 `.wav` SFX cues, crossfade & dummy-driver safe | `QA-22`, `QA-25`, Headless | Pass (193.0 KB) |
| AT-13 | Save | Schema `v4` offline JSON round-trip, 3 slots, `v0->v4` migration, Slot 0 path preserved | `QA-12`, `QA-18`, `QA-28`, Headless | Pass (headless; device upgrade of a real player save not re-tested) |
| AT-14 | Disk Budget | Total M3 new binary assets under 5 MB | `QA-26` | Pass (502.5 KB / 0.49 MB) |
| AT-15 | Android APK | Build signed/debug APK using Godot export templates & Android SDK | Manual / Device | Debug APK built and signature-verified; device install pending |
| AT-16 | Hardware | Playtest on low-end & mid-range Android devices (30/60 FPS, audio, touch) | Physical Device | Pending |
| AT-17 | Visual QA | Interactive GPU visual/aural inspection of PBR textures, lighting & soundscapes | GPU Playtest | Pending |
| AT-18 | GLB collision | Override collision generated; missing GLB keeps procedural colliders | `QA-27`, Headless | Pass (QA cube fixture; no authored landmark GLBs) |
| AT-19 | Simulation | Weather nudges harvest; NPC rumours mention civic/weather notes | `QA-29`, Headless | Pass |
| AT-20 | Saves | Slot rename and two-tap delete; pre-v4 backup retained | `QA-30`, Headless | Pass (headless; touch QA pending) |
| AT-21 | CI | GitHub Actions runs Python QA and Godot 4.4.1 headless checks | `.github/workflows/qa.yml` | Pending first workflow run |
