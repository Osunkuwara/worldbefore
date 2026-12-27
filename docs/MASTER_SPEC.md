# MASTER SPECIFICATION — THE WORLD BEFORE
**Version:** 1.0 (Milestone 1 Baseline)  
**Date:** 2026-12-24  
**Authority:** Derived directly from `THE_WORLD_BEFORE_MASTER_EXECUTION_INSTRUCTIONS.md`. In any conflict with companion reference files (including `Celestial-desert--main`), this document and the master instruction brief prevail.

## 1. Vision & Design Principle
> *Do not simply show players what the old world looked like. Allow them to experience what it was like to live there.*

THE WORLD BEFORE is an open-world 3D exploration, life-simulation, and alternative-history adventure set during the fictional *Golden Continuum* (a late pre-1800s convergence era synthesizing diverse real-world architectural, scholarly, and civic inspirations prior to a fictional historical *Reset*).

## 2. Protected Project Decisions (Non-Negotiable)
| ID | Decision | Status in M1 |
|---|---|---|
| PD-01 | Primary platform: Android (landscape orientation) | Configured (`export_presets.cfg`, `project.godot`) |
| PD-02 | Broad device compatibility, including lower-end Android | Scalable graphics settings, Mobile + Compatibility fallback |
| PD-03 | Offline-first & 100% playable offline (no mandatory accounts, servers, or network) | Verified by static audit & headless test |
| PD-04 | Both 1st-person and 3rd-person cameras with smooth toggle | Implemented (`player_controller.gd`, touch & `V` key) |
| PD-05 | Scalable graphics & stable performance targets (30 FPS low / 60 FPS high target, unverified on hardware) | Presets implemented; hardware profiling pending |
| PD-06 | Hybrid visual direction (grounded materials/proportions + selectively stylised atmosphere/monuments) | Material palette & sky/weather foundation in AGE + `day_night_weather.gd` |
| PD-07 | All 7 territories geographically reachable at initial release | All 7 present in `territories.json` & `global_travel_manager.gd` + 3D arrival hubs |
| PD-08 | First City receives deepest development; other 6 territories honestly labelled | `density_status` enforced in JSON, Atlas, and UI |
| PD-09 | Combat is not central and must not define the game | Zero combat loop; progression is knowledge/skill/social/discovery/trade |
| PD-10 | Reset mystery is strictly optional | Non-blocking investigation; player may live/explore indefinitely |
| PD-11 | Fictional, historically inspired, evidence-labelled world | `evidence_label` on Atlas entries, clues, and encyclopedia |
| PD-12 | No silent scope reductions or unapproved external/account/paid actions | Enforced in governance & `DECISION_LOG.md` |

## 3. Core Pillars & Progression
- **Exploration:** Terraces, districts, courtyards, explorable interiors, trade routes, artefacts, inscriptions, and inter-territory travel hubs.
- **Life Simulation:** Homes, food, clothing, work, craft, trade, finances, education, relationships, schedules, and community dynamics.
- **Adventure:** Optional discoveries, cascading world events, expeditions, and the multi-layered Reset mystery.
- **Player Backgrounds (Non-Restrictive Starting Contexts):** Traveller, Merchant, Scholar, Artisan, Sailor, Naturalist, Local Resident. Each sets starting coins, items, knowledge tags, and reputation seeds without locking future roles.
- **Progression Axes:** Knowledge, practical skills, social connections, discoveries, and district/archive access — never kill counts or combat XP.

## 4. Target Release Scope (v1.0) vs. Milestone 1
| Area | Milestone 1 (Current) | v1.0 Target |
|---|---|---|
| First City | 8 districts built procedurally via AGE, 8 explorable interiors, navigation & landmarks | Hand-authored hero landmarks, textured PBR atlases, rich props & interiors |
| Other 6 Territories | Reachable 3D arrival hubs + trade/travel loop + honest density labels | At least one substantial authored settlement cluster each |
| NPCs | 30 named NPCs (full Section 11 JSON schema) + routine & crowd tiers | Expanded branching conversations, dynamic errands, animations |
| Simulation | 6 interconnected systems with distance-based ticks & cascade events | Tuned seasonal/multi-year economic curves & deeper household simulation |
| Controls | Repositionable touch HUD + desktop keyboard/mouse | Tested & refined on physical Android phones/tablets |
| Audio | Offline procedural ambient bus routing & volume settings | Full regional soundscapes, footsteps, voices/chimes |
| Save/Load | Versioned JSON offline save/load with schema migration hook | Multi-slot UI, backup recovery, Android lifecycle auto-save |
| Mystery | 1 optional Reset investigation seeding all 3 interpretations, no forced ending | Expanded cross-continental convergence clues |

## 5. Evidence Labelling Standard
All historical/cultural claims inside the Atlas and docs use one of four labels:
- `historically_inspired` — Drawn from documented human architectural, civic, or trade traditions (adapted fictionally).
- `fictional_synthesis` — Invented convergence combining real-world design families into a new fictional place or institution.
- `in_world_record` — An artefact or text written from the perspective of a Golden Continuum citizen/institution (may be biased or incomplete).
- `contradicted_anomaly` — An object, measurement, or archive entry that conflicts with official records (optional Reset clue).

## 6. Governance & Safety Rules
- Free/open-source local tooling preferred (`Godot 4.4.1`, `Python 3.13`, `Git`).
- No purchases, paid APIs, new accounts, public deployments, or credential storage in repo.
- Companion reference repository `Celestial-desert--main` is treated as non-binding inspiration only.
