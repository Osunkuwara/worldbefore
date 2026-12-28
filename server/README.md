# THE WORLD BEFORE — web app + optional online relay

This folder is a **single-service** host:

- `GET /` serves the Godot 4.4.1 Web export (HTML5 / WebGL2, single-threaded)
- `GET /health` reports relay status
- `WS /ws` is the First City multiplayer relay

The game stays fully playable offline. Online mode is opt-in. This process does not exist until you start it; the game never claims a hosted server is running unless a player successfully connects.

## What the relay does

- Named rooms: default `grand-square` (**Public Plaza**) plus custom room codes (`a-z`, `0-9`, hyphen, 1–32 chars)
- Cap: **18 players** per room
- Syncs display name, full character appearance, position, yaw, and idle/walk/run
- Invite-based **1-on-1 private conversations**. A third player in the same room never receives those chat packets
- Mute, block, invite decline, and disconnect cleanup

## Export the web app

From the repository root, with Godot 4.4.1 and the matching export templates:

```bash
mkdir -p server/web
./tools/godot/godot --headless --path godot --export-release "Web" ../server/web/index.html
python3 tools/web/disable_unused_pem_labels.py
```

The second command overwrites the engine's unused private-key PEM labels in `index.wasm` with same-length placeholders. Those labels are empty parser constants from the official Godot template, but secret scanners flag them as private keys. The game never loads or saves private keys, and the browser handles TLS for `wss://`.

The Web preset uses `variant/thread_support=false`, so the page does not need SharedArrayBuffer, COOP, or COEP headers. That keeps desktop Chrome/Firefox/Edge, Android Chrome, and iOS Safari simpler to host.

## Run locally

Python 3.10+ is enough. There are no third-party packages.

```bash
cd server
python3 relay.py --host 0.0.0.0 --port 8765
```

Then open `http://127.0.0.1:8765/`.

In the browser Online panel, Connect uses `ws://<this-host>/ws` automatically. Android APK players can enter `ws://YOUR-LAN-IP:8765/ws` or a hosted `wss://your-domain/ws`.

Solo play in the browser uses Godot's local `user://` storage (IndexedDB). No network call is made until Connect.

## Docker

Export the web files into `server/web` first, then:

```bash
cd server
docker build -t twb-relay .
docker run --rm -p 8765:8765 twb-relay
```

## Easy cloud deploy

These hosts terminate TLS. After deploy, the web app is `https://<domain>/` and the relay is `wss://<domain>/ws`.

### Render

1. New **Web Service** from this repository
2. Root directory: `server`
3. Runtime: Docker
4. Export `server/web` before building the image, or add that export to your build command

### Fly.io

```bash
cd server
fly launch --name twb-relay --no-deploy
fly deploy
```

### Railway

1. New project from this repo, root `server`
2. Railway detects the Dockerfile
3. Generate a public domain

## Protocol (JSON text frames)

Client → server: `hello`, `state`, `appearance`, `invite`, `invite_response`, `private_message`, `leave_chat`, `mute`, `unmute`, `block`, `unblock`, `ping`.

Server → client: `welcome`, `player_joined`, `player_left`, `player_state`, `player_appearance`, `player_chat_flag`, `invite_received`, `invite_sent`, `invite_declined`, `invite_cancelled`, `chat_started`, `private_message`, `chat_ended`, `mute_updated`, `block_updated`, `error`, `pong`.

Private chat packets are addressed only to the two accepted session members.
