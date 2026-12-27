# GLB OVERRIDES — THE WORLD BEFORE (Milestone 4)
**Engine hook:** `ArchitecturalGrammarEngine.register_glb_override()` in `godot/scripts/architecture/architectural_grammar_engine.gd`  
**Registration site:** `FirstCityBuilder._register_glb_overrides()` in `godot/scripts/world/first_city_builder.gd`

## Purpose
Lets an authored `.glb` model replace a procedurally generated AGE building, without changing the procedural fallback. If no override is registered, or the file is missing or cannot be loaded as a `PackedScene`, the building is generated exactly as in Milestone 3.

## Status (honest labelling)
- The override path and the registration hook are implemented.
- **No GLB files ship with the project.** The three example registrations in `FirstCityBuilder` are commented out.
- Not yet exercised in Godot on this machine (see `docs/MILESTONE_4_PROGRESS.md` for what was and was not run).

## Usage
1. Put the model under the Godot project, e.g. `godot/assets/models/council_rotunda.glb`, and let Godot import it (it becomes a `PackedScene`).
2. In `FirstCityBuilder._register_glb_overrides()`, uncomment or add a line:

```gdscript
age.register_glb_override("Landmark_grand_square", "res://assets/models/council_rotunda.glb")
```

3. Structure-name keys used by First City:
   - Landmarks: `Landmark_<district_id>` (e.g. `Landmark_grand_square`, `Landmark_knowledge_district`, `Landmark_gardens`)
   - Neighbourhood buildings: `Neighbourhood_<district_id>_0` and `Neighbourhood_<district_id>_1`
   - Outer settlement buildings built through the same AGE instance can be overridden too, if their `name` is known.

District ids: `grand_square`, `merchant_quarter`, `residential_district`, `artisan_quarter`, `knowledge_district`, `monumental_district`, `gardens`, `outer_settlement`.

To remove an override at runtime: `age.unregister_glb_override("Landmark_grand_square")`.

## Behaviour and limits
- The override is added as a child named `GLBOverride` of the usual structure root, so interiors, portals and metadata attached to the landmark node keep working.
- The validation entry for an overridden structure reports `glb_override` (the path) and zero estimated triangles/draw calls/colliders, because authored geometry is not measured. Budget totals therefore under-count overridden structures.
- Collision is **not** generated for GLB overrides. A landmark override that replaces the hollow procedural shell will not have the procedural wall colliders; add collision in the GLB (e.g. `-col` suffix meshes) before relying on it.
- Keep models within the Android budgets in `docs/MOBILE_REQUIREMENTS.md` and bundle them locally; overrides must never load from a URL (offline-first).
