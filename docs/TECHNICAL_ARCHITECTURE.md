# TECHNICAL ARCHITECTURE — THE WORLD BEFORE
**Engine:** Godot 4.4.1-stable (GDScript)  
**Renderers:** Primary `mobile` (Vulkan Mobile), Fallback `gl_compatibility` (OpenGL ES 3.0)  
**Target Orientation:** Landscape (`1280×720` base reference, expandable aspect scaling)

## 1. Modular System Separation
Every subsystem is isolated into its own script directory under `godot/scripts/`:

| Directory | Script(s) | Responsibility | Autoload Singleton? |
|---|---|---|---|
| `save/` | `save_manager.gd` | Versioned offline JSON save/load, migration hook, settings persistence | `SaveManager` |
| `civilisation/` | `civilisation_sim.gd` | Distance-based 6-system simulation & cascading world events | `CivilisationSim` |
| `gameplay/` | `inventory_system.gd` | Player inventory, coins, background starter kits | `InventorySystem` |
| `gameplay/` | `marketplace_system.gd` | Dynamic trade pricing, buy/sell transactions linked to `CivilisationSim` | `MarketplaceSystem` |
| `gameplay/` | `discovery_system.gd` | District/landmark/territory/artefact discoveries & unlock signals | `DiscoverySystem` |
| `narrative/` | `reset_mystery_system.gd` | Optional Reset clues, 3 interpretations, neutral evidence tracker | `ResetMysterySystem` |
| `narrative/` | `atlas_journal_system.gd` | Civilisation Atlas entries & personal chronological journal | `AtlasJournalSystem` |
| `world/` | `global_travel_manager.gd` | 7-territory registry, travel days, hub switching, density labels | `GlobalTravelManager` |
| `audio/` | `ambient_audio_manager.gd` | Offline procedural/bus audio routing, weather/region mix, mute & volume | `AmbientAudioManager` |
| `architecture/` | `architectural_grammar_engine.gd` | AGE procedural builder (8 families, interiors, materials, perf validation) | Scene component (`class_name`) |
| `world/` | `world_manager.gd` | Active scene coordinator linking First City, outer hubs, travel, sim ticks | Scene root controller |
| `world/` | `day_night_weather.gd` | Day/night clock, sky/sun/moon updates, 5 weather states, fog modulation | Scene child |
| `world/` | `first_city_builder.gd` | Builds 8 First City districts, avenues, interiors, markers & 6 outer hubs | Scene child |
| `player/` | `player_controller.gd` | 3D `CharacterBody3D`, 1st/3rd person camera toggle, sprint/jump, interact raycast | Player scene |
| `npc/` | `npc_manager.gd`, `npc_agent.gd` | 3-tier NPC spawning (30 named, routine walkers, background crowds) & schedules | Scene child |
| `interface/` | `mobile_touch_hud.gd` | Repositionable touch joystick/look pad, contextual prompts, map/Atlas/inv/trade/settings | CanvasLayer HUD |

## 2. Data-Driven Content Layer (`godot/data/`)
Zero world lore, NPC bios, or price tables are hardcoded in rendering logic. All core registries live as UTF-8 JSON:
- `territories.json` — 7 territories, hubs, coordinates, trade modifiers, routes, honest density labels
- `first_city_districts.json` — 8 districts, architectural families, landmarks, interior specs, discovery IDs
- `named_npcs.json` — 30 named NPCs (full Section 11 schema)
- `items_and_economy.json` — items, base prices, professions, 7 player backgrounds with starter kits
- `atlas_entries.json` — historical periods, territories, architectural families, cultural records, evidence labels
- `mystery_clues.json` — 9 optional Reset clues mapped to 3 interpretations & 5 layers

## 3. Autoload Ordering & Offline-First Guarantee
`SaveManager` initializes first so settings/saved state can be read cleanly. Simulation autoloads have **zero** dependencies on `HTTPRequest`, `ENetMultiplayerPeer`, `OS.shell_open`, or external URLs. `OnlineSession` is optional: it creates a `WebSocketPeer` only after the player taps Connect. Solo play never opens a socket.

The unified `server/` process serves the Godot Web export at `/`, health at `/health`, and the multiplayer relay at `/ws`.

## 4. Compatibility & Portability Note
- Engine choice (Godot 4.4.1) remains open for re-evaluation if physical Android hardware testing surfaces Vulkan/GLES3 driver issues.
- Avoid C#/.NET (Mono) so mobile export remains lightweight and open-source friendly.
- No third-party plugins or closed-source SDKs are used in Milestone 1.
