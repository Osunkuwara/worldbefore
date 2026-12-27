# GLOBAL WORLD ATLAS — THE WORLD BEFORE
**Version:** 3.0 (Milestone 3)  
**Scope Rule (Section 14):** Every territory below is geographically reachable in Godot via `GlobalTravelManager`. Content density is explicitly and honestly labelled; outer settlements are substantial multi-building regional hubs (`settlement_m3`) with lower density than First City (`authored_full_m1`).

## 1. World Connectivity Graph
All seven territories link through overland caravan corridors, monsoon sea lanes, and restricted charter passes originating from **First City** (`terraced_kingdoms`). Harvest/caravan shocks in `CivilisationSim` ripple across connected trade links.

## 2. Territory Status Matrix (Milestone 3)

| Territory ID | Primary Hub | Density Status | Buildings / Interiors | Local Named NPCs | Ambient Audio | Specialties (Exports) |
|---|---|---|---|---|---|---|
| `terraced_kingdoms` | First City (Convergence Metropolis) | `authored_full_m1` (deepest hub) | 8 districts (24 bldgs) + 8 landmark interiors | 30 | `ambient_terraced_kingdoms.ogg` | iron_tools, millet_grain, terrace_tea, carved_stoneware |
| `maritime_republics` | Mina Al-Bahar | `settlement_m3` | 6 bldgs + Coral Customs & Sounding House | 2 (Nassir Mwinyi, Safiya Al-Zahrani) | `ambient_maritime_republics.ogg` | sea_salt, cardamom_spices, glass_beads, dried_fish |
| `imperial_cities` | Aurelia Forum | `settlement_m3` | 6 bldgs + Basilica of Weights & Charters | 2 (Cassian Bellini, Elena Papadopoulos) | `ambient_imperial_cities.ogg` | olive_oil, vellum_folios, brass_scales, glass_lenses |
| `great_exchange` | Caravanserai Khor | `settlement_m3` | 6 bldgs + Domed Observatory & Caravan Ledger | 2 (Farhad Shirazi, Gulnar Karimova) | `ambient_great_exchange.ogg` | silk_bolts, lapis_pigment, brass_astrolabes, rag_paper |
| `sacred_territories` | Vihara Kund | `settlement_m3` | 6 bldgs + Monastic Herbarium & Reading Hall | 2 (Ananya Deshmukh, Wei-Lin Zhou) | `ambient_sacred_territories.ogg` | indigo_dye, cotton_cloth, herbal_tonics, sandalwood_incense |
| `ancestral_republics` | Tepalco Plaza | `settlement_m3` | 6 bldgs + Stepped Solar Calendar Chamber | 2 (Itzel Cuauhtemoc, Mateo Ixtlil) | `ambient_ancestral_republics.ogg` | cacao_beans, cochineal_dye, obsidian_chisels, maize_flour |
| `sealed_territories` | Station Seven-Null | `settlement_m3` | 6 bldgs + Sealed Survey Vault & Cylinder Room | 2 (Soraia Benali, Kofi Mensah) | `ambient_sealed_territories.ogg` | brass_survey_marks, sealed_wax_cylinders, salt_crystals |

## 3. Civilisation Atlas Coverage
`godot/data/atlas_entries.json` v2 contains **35 evidence-labelled entries**: 7 eras, 8 architectural families, 7 territories, 1 living-simulation primer, 6 regional landmark entries, and 6 regional trade-route entries.
