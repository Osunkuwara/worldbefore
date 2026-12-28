# MOBILE REQUIREMENTS — THE WORLD BEFORE
**Primary Platform:** Android (ARM64 `arm64-v8a` + compatibility `armeabi-v7a`)  
**Orientation:** Landscape (sensor landscape locked)  
**Minimum Target Assumption (Unverified on Hardware):** Android 9.0+ (API 28+), 3 GB RAM floor, OpenGL ES 3.0 fallback.

## 1. Renderer & Scalability Presets
| Preset | Renderer / Scale | Shadows | Crowd Tier | Simulation Cadence | Fog & Weather |
|---|---|---|---|---|---|
| `low` | 0.65× resolution scale | Off / blob | 25% | Battery-saver (slower distant ticks) | Simplified haze |
| `medium` (default) | 0.85× resolution scale | Soft single-cascade directional | 60% | Standard hourly | Full atmospheric tint |
| `high` | 1.00× resolution scale | Crisp directional + richer distance | 100% | Detailed hourly | Full mist/rain/dust |

## 2. Touch Controls & Ergonomics
All HUD controls are implemented in `godot/scripts/interface/mobile_touch_hud.gd`:
- **Left Virtual Joystick:** Repositionable movement thumbstick (normalised X/Z input).
- **Right Camera Look Pad:** Touch-drag look controller supporting both 1st- and 3rd-person orbit smoothly.
- **Primary Action Cluster:** Sprint (toggle/hold), Jump, Contextual Interact (appears/highlights when facing NPC, door, merchant, signpost, or Reset clue).
- **Utility Bar:** Camera Toggle (1st/3rd), Inventory, Atlas/Journal, World Map, Pause/Settings.
- **Layout Customisation:** Pause/Settings includes a **Control Offset Slider / Reposition Mode** so players can shift left/right touch clusters to fit phone/tablet thumb reach, saved locally via `SaveManager`.
- **No HUD Clutter:** Secondary panels (Map, Inventory, Market, Atlas, Journal, Mystery, Dialogue, Settings) open as clean modal drawers and close in one tap.

## 3. Offline, Battery & Storage Constraints
- **Offline-first, optional online:** Solo play makes zero network calls. Android `INTERNET` is enabled so a player can opt into First City rooms. The game never auto-connects.
- **Local Save Footprint:** Up to 3 compact JSON save slots under `user://` (`twb_save_slot_0.json` remains the original default).
- **No Mandatory Downloads:** All core scenes, scripts, and JSON registries ship inside the APK/AAB package.
- **Pause/Background Safety:** Auto-save hook triggers on `NOTIFICATION_APPLICATION_PAUSED` and `NOTIFICATION_WM_CLOSE_REQUEST`.

## 4. Verification Disclaimer (Mandatory Honest Reporting)
- **APK compilation:** Signed debug APKs request `INTERNET` so optional online can work. Solo play still makes no network calls until Connect. Physical device testing remains pending.
- **Not Yet Verified:** Installation, launch, thermal throttling, battery drain, Vulkan vs. GLES3 driver bugs, touch latency, and 30/60 FPS targets have **not** been tested on physical Android hardware.
- **Desktop HUD check:** Landscape window inspection covered the utility bar, joystick, action buttons, and modal panels. That is not a substitute for a phone playtest.
