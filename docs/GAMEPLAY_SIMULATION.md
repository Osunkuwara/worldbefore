# GAMEPLAY & LIVING CIVILISATION SIMULATION
**Modules:** `civilisation_sim.gd`, `npc_manager.gd`, `npc_agent.gd`, `inventory_system.gd`, `marketplace_system.gd`, `discovery_system.gd`, `reset_mystery_system.gd`, `atlas_journal_system.gd`

## 1. Six Interconnected Civilisation Systems
Every territory maintains bounded numeric state `[0.0, 100.0]` (plus exact population/price multipliers) across six coupled systems:
1. **Population** — Local headcount, growth rate, migration pressure, household wellbeing.
2. **Economy** — Trade liquidity, food supply, artisan output, dynamic price index (multiplier applied to base trade prices).
3. **Environment** — Harvest yield, rainfall/moisture, soil health, seasonal weather bias.
4. **Culture** — Festival vitality, scholarly activity, cross-cultural harmony, archival integrity.
5. **Infrastructure** — Water conduits, roads, granary reserves, harbour/caravan upkeep.
6. **Social / Political** — Civic trust, guild balance, unrest level, council stability.

### Deterministic Cascading Example (Tested Headlessly)
`trigger_event("poor_harvest", territory_id)`:
1. **Environment:** `harvest_yield` drops sharply (`-32`), `soil_health` edges down.
2. **Economy:** `food_supply` falls (`-28`), `price_index` rises (`1.0 → ~1.35+`) via scarcity curve, merchant margins tighten.
3. **Infrastructure:** `granary_reserves` draw down to buffer households.
4. **Population:** `wellbeing` drops if reserves are low.
5. **Social / Political:** `civic_trust` dips and `unrest` rises unless mitigated by imports or council intervention.
6. **Culture:** Festival spending shifts toward mutual-aid markets; scholars record the anomaly in the journal stream.

## 2. Distance-Based Simulation Loop
- **Active Territory:** Detailed hourly tick updating NPC target destinations, market price drifts, weather transitions, and ambient crowds.
- **Distant Territories (6 others):** Simplified macro update once per in-game 6-hour interval — zero per-NPC continuous simulation outside the loaded scene.
- **Battery-Aware Setting:** Simulation tick cadence scales with the mobile graphics/battery preset (`low`, `medium`, `high`).

## 3. Three-Tier NPC Architecture
| Tier | Implementation | Count (M1 First City) | Cost Profile |
|---|---|---|---|
| **Tier 1: Named NPCs** | Loaded from `godot/data/named_npcs.json`, full Section 11 schema, interactive dialogue & mystery hooks | **30 Named NPCs** | Active schedule lookup only on hour change |
| **Tier 2: Routine NPCs** | Lightweight procedural schedule nodes cycling home ↔ market ↔ workshop | **16 Routine Nodes** (pooled in world) | Minimal transform lerp, no deep dialogue tree |
| **Tier 3: Background Crowds** | Visual district silhouettes animating gently in plazas/markets | **24 Crowd Nodes** (scalable by preset) | Disabled/halved on Low preset |

### Named NPC Data Schema (Section 11 Compliant)
Every entry in `godot/data/named_npcs.json` carries:
`id`, `name`, `occupation`, `district_id`, `territory_id`, `home`, `workplace`, `schedule`, `relationships`, `family`, `interests`, `economic_status`, `knowledge`, `goals`, `dialogue_profile`, `current_activity`, `cultural_origin`, `architectural_affinity`.

## 4. Marketplace, Trade & Inventory
- Currency: **Convergence Marks (`CM`)** — standard trade silver/copper weight.
- Base catalogue in `godot/data/items_and_economy.json` covers food staples, craft goods, scholarly items, rare regional imports, tools, and curiosities.
- Dynamic buy/sell price = `round(base_price * territory_price_index * category_modifier)`.
- Buying/selling updates player inventory, coin balance, local supply, and transaction journal.
- Weight/slot-friendly inventory with category filtering, equip/inspect flags, and starter kit selection by **Player Background**.

## 5. Discoveries, Atlas, Journal & Optional Reset Mystery
- **Discoveries (`discovery_system.gd`):** Triggered by entering districts/interiors, inspecting landmarks, talking to key NPCs, arriving at outer territories, or reading inscriptions. Awards Atlas entries, knowledge tags, and journal logs.
- **Civilisation Atlas & Journal (`atlas_journal_system.gd`):** Categorised encyclopedia (Periods, Territories, Architecture, Cultures, Living Systems, Evidence Notes) plus chronological personal journal entries.
- **Optional Reset Mystery (`reset_mystery_system.gd`):** 9 curated clues in `godot/data/mystery_clues.json` spanning all 5 mystery layers and supporting **3 competing interpretations** (`great_discontinuity`, `deliberate_erasure`, `lost_continuum`). Tracks evidence balance neutrally — never forces an ending, never locks exploration.

## 6. Offline Save / Load
- Default path: `user://twb_save_slot_0.json` (Slot 1). Additional slots: `user://twb_save_slot_1.json`, `user://twb_save_slot_2.json`.
- Schema version: `4` with explicit `migrate_save_data(data, from_version)` pipeline (`v0 -> v1 -> v2 -> v3 -> v4`).
- Existing Slot 0 files stay in place. The first v4 overwrite copies a pre-v4 file to `user://twb_save_slot_N.pre_v4_backup.json`.
- Settings panel exposes mobile-sized Save/Load buttons per slot, plus Rename and a two-tap Delete. Delete removes the slot JSON and keeps any `*.pre_v4_backup.json` file.
- Persists: player transform, camera mode, background, coins, inventory, discoveries, Atlas unlocks, journal, Reset clues/stance, current territory, in-game clock & weather, HUD control layout offsets, graphics/audio settings, and all 7 territories' civilisation sim states.
