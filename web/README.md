# The World Before — web edition: VESPER CITY

A browser **open-world crime sandbox** in the spirit of classic GTA games, built with vanilla Three.js (r128) and
zero build steps. `index.html` is Vesper City; the earlier voxel expedition ("Codex of the Old World") is kept at
`expedition.html` and still runs with its online rooms, vaults, media players and societies.

```
web/
  index.html        Vesper City shell, HUD, panels, title screen, touch controls
  expedition.html   classic Codex of the Old World expedition
  js/gta-*.js       Vesper City game modules (see below)
  js/data.js …      classic expedition modules (unchanged)
  assets/img/       title art
  assets/audio/     ambient tracks used as in-car radio stations
  server.mjs        zero-dependency static host (+ the classic expedition relay API)
```

## Run

```bash
cd web
node server.mjs            # http://localhost:3000  (PORT env respected)
```

Node 20+; no packages to install. As a static export (`vercel.json` points Vercel at `web/`) the whole game,
including saves, works without the Node server.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move / drive | WASD or arrows (W throttle, S brake/reverse, A/D steer) | left stick |
| Look / aim | Mouse (click the view to capture the pointer, or drag) · hold right button to aim | drag on the view |
| Fire / punch | Left click | Fire |
| Sprint / jump (foot) · handbrake (car) | Shift / Space | Run / Jump |
| Steal or exit a vehicle | F | Car |
| Interact (Mara, shops, safehouse, hospital, respray) | E | Use |
| Reload (foot) · next radio station (car) | R | — |
| Weapons | 1–4 or Q / mouse wheel | — |
| Horn | H | — |
| City map | M or Tab | — |
| Pause | Esc | II |

## What is in the game

- **City** — 7×7 block grid (520 m²), five districts, merged vertex-coloured geometry for buildings, neon signs,
  streetlights, traffic lights, crosswalks, parks, parking lots, docks containers, landmark buildings and a skyline.
  Day/night cycle with lit windows, streetlight pools and neon.
- **Player** — third-person articulated character; walk, sprint, jump, aim (over-the-shoulder), melee and four
  weapons (fists, 9mm pistol, SMG, shotgun) with spread, tracers, hit markers, reload, recoil shake, health/armour.
- **Vehicles** — sedan, taxi, Vesper GT, van, VCPD cruiser; arcade physics with grip/drift/handbrake, OBB-vs-AABB
  collisions, damage, smoke, explosions and wreck removal. Parked cars, kerbside cars and traffic can all be stolen
  (`F`); carjacking spawns a fleeing driver and is a crime if witnessed.
- **Traffic AI** — lane-following cars on a spline-free rail with turn curves, gap sensing, braking and horn.
- **Pedestrians** — sidewalk loops around every block, idle pauses, panic/flee from gunfire and explosions.
- **Police and wanted** — 1–5 stars from witnessed crimes (gunfire, assault, murder, carjacking, ramming or hurting
  officers) with a per-crime cooldown; road-aware cruiser pathfinding, crew deployment, gunfire at 2+ stars,
  helicopter with searchlight at 3+, evasion countdown once you break line of sight, arrest (BUSTED) and death
  (WASTED) respawns with fines/bail; respray at Dockside Customs clears heat.
- **Missions (6)** — Fresh Off the Bus, Hot Cargo, Bad Debts, Repo Man, Heat Wave, The Old World Score: markers,
  dialogue with Mara, staged spawns (vans, thugs, crates, guards), scripted heat, objective list on the HUD.
- **Economy** — cash pickups, Ironworks Arms shop (SMG, shotgun, ammo, armour, medkits), Vesper General healing,
  safehouse rest & save, Dockside Customs respray/repair.
- **HUD/UI** — cash, wanted stars, rotating radar with POIs/police/mission blips/health & armour arcs, mission box,
  notifications, crosshair & hitmarker, damage vignette, vehicle speed/radio readout, full city map, pause menu with
  stats/controls, dialogue and shop panels, title screen with Continue/New Game, WASTED/BUSTED overlays, touch UI.
- **Audio** — WebAudio synth effects (guns, impacts, explosions, engine, skid, siren, horn, pickups, mission
  jingles) and seven in-car radio stations using the Godot edition's ambient tracks.
- **Saving** — `localStorage` (`twb_vesper_city_save_v1`): cash, armour, health, weapons, stats, mission progress,
  position/heading, time of day, radio station.

## Modules (`js/gta-*.js`)

| File | Role |
| --- | --- |
| `gta-config.js` | grid constants, districts, special blocks, weapon/vehicle tables, radio list, palettes |
| `gta-util.js` | math/RNG helpers, vertex-colour geometry merger, canvas textures, sign maker |
| `gta-city.js` | procedural city, colliders + spatial hash, 2D ray casts, landmark builders, map bitmap |
| `gta-character.js` | human rig (merged parts per palette) and procedural walk/run/aim/punch/dead animation |
| `gta-fx.js` | pooled glow sprites, tracers, explosions, smoke |
| `gta-audio.js` | synth SFX, engine/skid/siren loops, HTMLAudio radio |
| `gta-vehicles.js` | car meshes, arcade physics, OBB-vs-AABB SAT, traffic rail, manager |
| `gta-people.js` | Person class (ped/thug/cop/mara), pickups, car-hit handling |
| `gta-player.js` | controller, cameras, weapons/hitscan, enter/exit vehicles, health, interactions |
| `gta-police.js` | wanted level, crime reporting, cruiser/foot/heli AI, busted logic |
| `gta-missions.js` | mission chain, markers, dialogue flow, cleanup |
| `gta-ui.js` | HUD, radar, map, panels, notifications, shop, dialogue |
| `gta-main.js` | renderer, day/night, input (keyboard/mouse/touch), loop, save/load, debug hooks (`window.VC`) |

## Debug hooks

`window.VC` exposes helpers used for automated checks: `VC.state()`, `VC.tpTo('bar'|'gun'|'plaza'|…)`,
`VC.teleport(x,z,h)`, `VC.wanted(n)`, `VC.startMission(i)`, `VC.skipStep()`, `VC.cash(n)`, `VC.giveAll()`,
`VC.spawnCar(type,x,z,h)`, `VC.setDay(t)`.

## Classic expedition

`expedition.html` loads the original modular voxel game and its modules (`js/data.js`, `state.js`, `world.js`,
`game.js`, `tour.js`, `media.js`, `society.js`, `interact.js`, `net.js`, `loop.js`). Its relay API in `server.mjs`
(`/api/room/*`, `/api/upload`, `/uploads/<id>`) is unchanged.
