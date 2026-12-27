# FIRST CITY BLUEPRINT — CONVERGENCE METROPOLIS
**Territory:** `terraced_kingdoms` (Highland Plateau Watershed)  
**Data File:** `godot/data/first_city_districts.json`  
**Builder Script:** `godot/scripts/world/first_city_builder.gd`

## 1. Spatial Plan (Coordinate Grid, Meters)
First City is laid out around a walkable central crossroads so mobile players can reach every district on foot within 30–90 seconds while maintaining clear sightlines to major landmarks and distant outer hubs.

```
                     [N: Monumental District (0, -78)]
                      Astral Meridian Sanctuary
                                |
    [NW: Knowledge ( -62, -48)]--+--[NE: Gardens (62, -48)]
     Great Archive Dome         |    Hydrological Pavilion
                                |
    [W: Artisan (-72, 12)]---[GRAND SQUARE]---[E: Merchant (72, 12)]
     Guild Foundry & Kiln    (0, 0) Rotunda   Maritime Exchange Hall
                                |
    [SW: Residential (-48, 66)]-+-[SE: Outer Settlement (52, 68)]
     Weaver's Courtyard          |  Terrace Granary & Wayfarer Inn
```

## 2. All Eight Districts
| # | District ID | Name | Centre (X, Z) | Architectural Families | Hero Landmark & Explorable Interior | Named NPCs |
|---|---|---|---|---|---|---|
| 1 | `grand_square` | Grand Square | (0, 0) | `classical`, `african_monumental` | **Council Rotunda** — Open civic rotunda with charter tablets & central dais | 4 |
| 2 | `merchant_quarter` | Merchant Quarter | (72, 12) | `swahili_coastal`, `persian` | **Maritime Exchange Hall** — Weight scales, ledger desk, shaded bazaar stalls | 4 |
| 3 | `residential_district` | Residential District | (-48, 66) | `swahili_coastal`, `east_asian` | **Weaver's Courtyard House** — Loom room, courtyard well, hearth, living quarters | 4 |
| 4 | `artisan_quarter` | Artisan Quarter | (-72, 12) | `african_monumental`, `indian` | **Guild Foundry & Kiln** — Crucible hearth, stone-carving benches, tool racks | 4 |
| 5 | `knowledge_district` | Knowledge District | (-62, -48) | `persian`, `byzantine` | **Great Archive Reading Hall** — Scroll bays, domed skylight, redacted folio table | 4 |
| 6 | `monumental_district` | Monumental District | (0, -78) | `mesoamerican`, `african_monumental` | **Astral Meridian Sanctuary** — Stepped plinth, sighting pillar, brass gnomon | 3 |
| 7 | `gardens` | Gardens | (62, -48) | `persian`, `east_asian` | **Hydrological Pavilion** — Reflection channels, terraced herb beds, sluice gate | 3 |
| 8 | `outer_settlement` | Outer Settlement | (52, 68) | `african_monumental`, `swahili_coastal` | **Terrace Granary & Wayfarer Inn** — Raised stone grain stores, caravan post, beds | 4 |

**Total Named NPCs in First City:** 30 (meets target range 25–40).

## 3. Navigation & Wayfinding
- Paved stone axial avenues link Grand Square to all seven surrounding districts with ground-level lane markers and warm lamp bollards (unlit/soft emissive for mobile cost).
- Distinct colour-coded architectural materials and tall landmark silhouettes give players instant visual orientation from both 1st- and 3rd-person cameras.
- Every district hosts an interactive **District Signpost / Discovery Beacon** plus **Enterable Interior** with clear 2.8 m+ doorway openings, interior floor/walls/roof, and interactive interior object (ledger desk, scroll folio, kiln, charter tablet, gnomon, sluice control, granary manifest).
- A **Caravan Gate / Travel Waystone** in Grand Square (and accessible via the World Map HUD button) lets players travel cleanly between First City and all six outer territory arrival hubs.

## 4. Day/Night & Weather Mood Targets
- **Dawn:** Warm gold low sun across terraced stone.
- **Noon:** Clear highland light with turquoise garden channels.
- **Dusk:** Amber-terracotta sky framing dark cedar eaves and dome silhouettes.
- **Night:** Deep indigo sky with soft moonlight + warm amber doorway markers (zero heavy dynamic shadow cascades on Low preset).
- **Weather States:** Clear, Breeze, Highland Rain, Mist, Dust Haze (modulates fog density, light intensity, ambient audio bus, and environment sim mood).
