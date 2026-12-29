# The World Before — web edition

The single-file Three.js expedition was folded into this repository as a modular browser game and expanded.
It shares the Godot edition's societies, citizen roster and ambient audio, and adds online rooms, in-world
save objects, building media players, a rebuilt auto tour and living NPC societies.

```
web/
  index.html        page shell, styles, panels (Codex, Build, Societies, Online, Vault, Media Player, Dialogue)
  js/data.js        research fragments, ruins, timeline, quiz (from the original HTML game)
  js/state.js       save file (schema v3, still loads v1/v2)
  js/world.js       deterministic terrain, capital, ruins, chunks
  js/game.js        renderer, meshing, movement, editing, codex/quiz UI, map, effects
  js/tour.js        auto tour (rebuilt)
  js/media.js       Memory Vaults + Media Players (files, channels, playback)
  js/society.js     ten societies, named residents, dialogue, standing, projects
  js/interact.js    E / Use contextual interaction + prompt
  js/net.js         online rooms client (long-poll sync, chat, uploads, shared objects)
  js/loop.js        frame loop, HUD, aim highlight, debug hooks (window.WB)
  assets/audio/     the Godot edition's ambient tracks (served as building channels)
  server.mjs        zero-dependency Node host: static files + relay + uploads + room persistence
```

## Run

```bash
cd web
node server.mjs            # http://localhost:3000  (PORT env respected)
```

Node 20+ only; no packages to install. Runtime data (rooms, uploads, `state.json`) lives in `web/data/` and is gitignored.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move / look | WASD or arrows, drag or pointer-lock mouse, Shift sprint, Space jump | left half drag moves, right half looks |
| Mine / place block | left click / right click (or pointer lock buttons) | Mine / Place buttons |
| Use (talk, open vault or player) | E | Use |
| Build menu (place objects) | B or the Build button | Object |
| Societies panel | K | Societies button |
| Online panel | P | Online button |
| Music player | P opens rooms; players themselves are opened with E | same |
| Auto tour | T start/stop, N next stop, or move to take over | Auto / Next stop |
| Map travel | M | Map |
| Fly | F (Space up, X or Down down) | Fly / Down |
| Codex / Quiz | C / J | Codex / Quiz |

## What was added on top of the attached HTML game

- **Auto explore fixed.** The tour now computes a safe altitude from terrain and structures around each stop,
  climbs before cruising, looks ahead for rising ground, never teleports into the ground, fast-travels only on
  planet-scale legs (arriving high above the capital), lists every stop on the HUD, supports N / Next stop, and
  hands control back the moment you press a movement key. Stops: 6 capital landmarks, the 8 ring ruins, 9 regional capitals.
- **Online multiplayer.** A small relay in `server.mjs` runs rooms: presence with avatars and name tags, live
  block edits, shared placed objects, shared media channels, room chat, room list, invite links (`?room=code`),
  "Jump to" a peer, up to 24 explorers per room. Rooms persist their world seed, edits and objects to
  `web/data/state.json`. The client is offline-first: solo play never connects until you join a room.
- **Save files in objects.** Place a **Memory Vault** (or a Media Player) and press E: upload notes, images,
  audio, video, PDFs — up to 12 MB each, 24 files per object. Solo files are stored in this browser's IndexedDB;
  in a room they upload to the relay (`/api/upload`) so everyone in the room can open them. Objects, files,
  standing and settings are saved in schema v3.
- **Multimedia players in buildings.** Six players are installed in the capital's great buildings (Enclosure,
  Council Ring, Great Library, Sacred Waterworks, Sacred Gardens, Southern Gate) and one in every society hall.
  They play the Godot edition's ambient tracks as "building channels", any audio/video saved in a vault or on the
  player, or an http(s) audio/video address. Video renders on the player's screen in the world; sound is heard by
  proximity (quieter as you walk away) and a channel chosen online is heard by everyone in the room.
- **NPCs and societies.** Ten societies are seated at the ten great places (aligned with the Godot edition's
  territories), with 30 named residents carried over from `godot/data/named_npcs.json` plus local folk, walking and
  idling around their halls. E opens a dialogue: Old World lore and topics, society values and trades, a hint to the
  nearest uncollected relic, and "share news" for standing. Each society runs a daily project (visible as
  monuments around its hall), grows in population, and its standing appears in the Societies panel and the Codex.
- **Interface.** Aim highlight, contextual prompt, top-bar Build / Societies / Online buttons, mobile pad gains Use
  and Object, societies tab in the Codex, and the HUD shows the room you are in.

## Server API (used by `js/net.js`)

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | uptime, room/player/upload counts |
| `GET /api/rooms` | open rooms with player counts and seeds |
| `POST /api/room/join` | `{room,id,name,seed,pos,color}` → room seed, `sameWorld`, peers, objects, shared edits |
| `POST /api/room/sync` | `{room,id,pos,color,since,ev:[...]}` → `{seq,events,peers}`; events: `edit`, `obj`, `objdel`, `chat` |
| `POST /api/room/leave` | drop presence (also sent with `sendBeacon`) |
| `POST /api/upload?room=&name=` | raw file body (≤12 MB) → `{id,url}`; served at `GET /uploads/<id>` with range support |
| `GET /uploads/<id>` | inline for image/audio/video/text/pdf, attachment otherwise, sandboxed CSP |

The relay validates every packet: room codes, ids, coordinates, block ids, object ownership (only the owner can
modify or delete a shared object), file ids and room scope, media channel kinds (builtin / uploaded file / http(s)
URL), chat length (240 characters) and upload size. Edits from other players are applied as session overlays and
never overwrite your saved world.

## Deploy notes

- For full functionality (rooms, uploads) deploy `web/` to any host that runs a long-lived Node process
  (Render, Fly, Railway, a VPS): start command `node server.mjs`, working directory `web`, persistent disk for `web/data`.
- As a static export (`vercel.json` at the repo root points Vercel at `web/`) the game, saves, IndexedDB files and
  media still work; the Online panel reports that the relay is unreachable and solo play continues.
- The Godot edition under `godot/` is untouched.
