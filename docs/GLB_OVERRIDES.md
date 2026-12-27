# GLB OVERRIDES — THE WORLD BEFORE (Milestone 4)
**Engine hook:** `ArchitecturalGrammarEngine.register_glb_override()` in `godot/scripts/architecture/architectural_grammar_engine.gd`  
**Registration site:** `FirstCityBuilder._register_glb_overrides()` in `godot/scripts/world/first_city_builder.gd`

## Purpose
Lets an authored `.glb` model replace a procedurally generated AGE building, without changing the procedural fallback. If no override is registered, or the file is missing or cannot be loaded as a `PackedScene` / local glTF, the building is generated exactly as in Milestone 3.

## Status (honest labelling)
- The override path, registration hook, and collision support are implemented.
- **No authored landmark GLB files ship with the project.** The three example registrations in `FirstCityBuilder` stay commented out.
- Headless QA loads a 776-byte cube fixture (`tests/fixtures/qa_collision_cube.glb`) only to prove collision generation. That fixture is not a landmark model.
- Godot 4.4.1 headless verified the missing-file fallback and cube override collision path. Interactive GPU inspection of a real landmark GLB has not been done.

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

## Collision
After a GLB instantiates, AGE calls `ensure_glb_collision()`:
1. Existing physics bodies in the imported scene are kept.
2. Mesh names ending in `-col` / `_col` get trimesh collision; `-convcol` gets convex collision; `-colonly` also hides the mesh.
3. If the override still has zero colliders:
   - **Solid** structures receive one box matching the structure spec.
   - **Hollow** landmarks receive the same podium/wall/door/floor/roof boxes as the procedural shell, so interiors stay walkable.

A single solid mesh with no authored collision and `hollow_interior=true` still uses the hollow fallback boxes rather than a sealed hull.

## Behaviour and limits
- The override is added as a child named `GLBOverride` of the usual structure root, so interiors, portals and metadata attached to the landmark node keep working.
- The validation entry for an overridden structure reports `glb_override`, `glb_collision`, and `collider_count`. Triangle/draw-call estimates stay 0 because authored geometry is not measured. Budget totals therefore under-count overridden structures.
- Keep models within the Android budgets in `docs/MOBILE_REQUIREMENTS.md` and bundle them locally; overrides must never load from a URL (offline-first).
