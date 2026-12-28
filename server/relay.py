#!/usr/bin/env python3
"""THE WORLD BEFORE — unified web app host + optional First City WebSocket relay.

Serves:
  GET  /health     JSON health
  GET  /           Godot Web export (and other static files)
  WS   /ws         multiplayer relay (also accepted on / for simple clients)

Stdlib-only. Solo play never needs this process. The game never claims a hosted
server exists unless a player successfully connects to one.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import mimetypes
import os
import re
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, Optional, Set
from urllib.parse import unquote, urlparse

from ws_lite import (
    OPCODE_CLOSE,
    OPCODE_PING,
    OPCODE_PONG,
    OPCODE_TEXT,
    FrameDecoder,
    encode_frame,
    encode_text,
    handshake_response,
)

DEFAULT_ROOM = "grand-square"
ROOM_CAP = 18
MAX_NAME = 24
MAX_CHAT = 280
MAX_PACKET = 16_384
STATE_HZ = 20.0
CHAT_HZ = 4.0
INVITE_COOLDOWN = 2.5
ROOM_RE = re.compile(r"^[a-z0-9][a-z0-9\-]{0,31}$")
MOVE_STATES = {"idle", "walk", "run"}
APPEARANCE_KEYS = (
    "skin",
    "hair_style",
    "hair_color",
    "headwear",
    "accessory",
    "outfit",
    "primary",
    "accent",
    "silhouette",
)

MIME_OVERRIDES = {
    ".wasm": "application/wasm",
    ".pck": "application/octet-stream",
    ".js": "application/javascript",
    ".json": "application/json",
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".webp": "image/webp",
}

ROOT = Path(__file__).resolve().parent
DEFAULT_WEB_ROOT = ROOT / "web"


def _now() -> float:
    return time.monotonic()


def sanitize_name(raw: Any) -> str:
    text = re.sub(r"\s+", " ", str(raw or "").strip())
    text = "".join(ch for ch in text if ch.isprintable())
    if not text:
        return "Traveller"
    return text[:MAX_NAME]


def sanitize_room(raw: Any) -> Optional[str]:
    text = str(raw or DEFAULT_ROOM).strip().lower().replace(" ", "-")
    if text in ("", "public", "public-plaza", "plaza"):
        return DEFAULT_ROOM
    if ROOM_RE.match(text):
        return text
    return None


def sanitize_appearance(raw: Any) -> Dict[str, Any]:
    src = raw if isinstance(raw, dict) else {}
    out: Dict[str, Any] = {}
    for key in APPEARANCE_KEYS:
        if key in src:
            out[key] = src[key]
    return out


def clamp_float(value: Any, lo: float, hi: float, default: float = 0.0) -> float:
    try:
        num = float(value)
    except (TypeError, ValueError):
        return default
    if num != num:
        return default
    return max(lo, min(hi, num))


@dataclass
class Client:
    reader: asyncio.StreamReader
    writer: asyncio.StreamWriter
    player_id: str = field(default_factory=lambda: uuid.uuid4().hex[:12])
    decoder: FrameDecoder = field(default_factory=FrameDecoder)
    display_name: str = "Traveller"
    appearance: Dict[str, Any] = field(default_factory=dict)
    room: Optional[str] = None
    joined: bool = False
    x: float = 0.0
    y: float = 0.2
    z: float = 12.0
    yaw: float = 0.0
    visual_yaw: float = 0.0
    move: str = "idle"
    in_chat: bool = False
    session_id: Optional[str] = None
    muted: Set[str] = field(default_factory=set)
    blocked: Set[str] = field(default_factory=set)
    last_state_at: float = 0.0
    last_chat_at: float = 0.0
    last_invite_at: float = 0.0
    closed: bool = False

    def public_state(self) -> Dict[str, Any]:
        return {
            "player_id": self.player_id,
            "display_name": self.display_name,
            "appearance": self.appearance,
            "x": self.x,
            "y": self.y,
            "z": self.z,
            "yaw": self.yaw,
            "visual_yaw": self.visual_yaw,
            "move": self.move,
            "in_chat": self.in_chat,
        }


@dataclass
class Invite:
    invite_id: str
    from_id: str
    to_id: str
    room: str


@dataclass
class ChatSession:
    session_id: str
    a: str
    b: str
    room: str

    def other(self, player_id: str) -> Optional[str]:
        if player_id == self.a:
            return self.b
        if player_id == self.b:
            return self.a
        return None

    def members(self) -> Set[str]:
        return {self.a, self.b}


class Relay:
    def __init__(self, web_root: Path) -> None:
        self.web_root = web_root.resolve()
        self.clients: Dict[str, Client] = {}
        self.rooms: Dict[str, Set[str]] = {}
        self.invites: Dict[str, Invite] = {}
        self.sessions: Dict[str, ChatSession] = {}

    async def handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        client = Client(reader=reader, writer=writer)
        upgraded = False
        try:
            request = await self._read_http(client)
            if request is None:
                return
            path, headers, method = request
            upgrade = headers.get("upgrade", "").lower() == "websocket"
            if upgrade:
                if path not in ("/ws", "/", "/ws/"):
                    await self._http_response(client, 404, b"WebSocket endpoint is /ws\n", "text/plain")
                    return
                key = headers.get("sec-websocket-key", "")
                if not key:
                    await self._http_response(client, 400, b"Missing Sec-WebSocket-Key\n", "text/plain")
                    return
                client.writer.write(handshake_response(key))
                await client.writer.drain()
                upgraded = True
                self.clients[client.player_id] = client
                await self._loop(client)
                return
            await self._serve_http(client, method, path)
        except (asyncio.IncompleteReadError, ConnectionResetError, BrokenPipeError):
            pass
        finally:
            if upgraded:
                await self._drop(client)
            else:
                try:
                    client.writer.close()
                    await client.writer.wait_closed()
                except Exception:
                    pass

    async def _read_http(self, client: Client) -> Optional[tuple]:
        try:
            header = await asyncio.wait_for(client.reader.readuntil(b"\r\n\r\n"), timeout=8.0)
        except (asyncio.TimeoutError, asyncio.IncompleteReadError, asyncio.LimitOverrunError):
            return None
        text = header.decode("iso-8859-1", errors="replace")
        lines = text.split("\r\n")
        request = lines[0] if lines else ""
        parts = request.split(" ")
        method = parts[0] if parts else "GET"
        raw_path = parts[1] if len(parts) > 1 else "/"
        path = urlparse(raw_path).path or "/"
        headers = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()
        return path, headers, method

    async def _serve_http(self, client: Client, method: str, path: str) -> None:
        if method not in ("GET", "HEAD"):
            await self._http_response(client, 405, b"Method not allowed\n", "text/plain")
            return
        if path == "/health":
            body = json.dumps({
                "ok": True,
                "service": "the-world-before-relay",
                "rooms": len(self.rooms),
                "players": len(self.clients),
                "web_root_ready": (self.web_root / "index.html").is_file(),
            }).encode("utf-8")
            await self._http_response(client, 200, body, "application/json", head=(method == "HEAD"))
            return
        rel = "index.html" if path in ("/", "/index.html") else unquote(path.lstrip("/"))
        target = (self.web_root / rel).resolve()
        if not str(target).startswith(str(self.web_root)) or not target.is_file():
            fallback = self._loading_page()
            if path in ("/", "/index.html"):
                await self._http_response(client, 200, fallback, "text/html; charset=utf-8", head=(method == "HEAD"))
                return
            await self._http_response(client, 404, b"Not found\n", "text/plain")
            return
        data = b"" if method == "HEAD" else target.read_bytes()
        mime = MIME_OVERRIDES.get(target.suffix.lower()) or mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        extra = ""
        if target.suffix.lower() == ".wasm":
            extra = "Cache-Control: public, max-age=3600\r\n"
        await self._http_response(client, 200, data if method != "HEAD" else b"", mime, head=(method == "HEAD"), extra=extra, content_length=target.stat().st_size)

    def _loading_page(self) -> bytes:
        html = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>THE WORLD BEFORE</title>
<style>
body{margin:0;background:#1b2420;color:#f3ead2;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center}
main{max-width:36rem;padding:2rem;text-align:center}
h1{letter-spacing:.08em}
p{line-height:1.5;color:#d7ccb0}
</style></head>
<body><main>
<h1>THE WORLD BEFORE</h1>
<p>The web export is not in <code>server/web</code> yet. Export the Godot Web preset, then reload.</p>
<p>Health: <a href="/health" style="color:#e6c98a">/health</a> · Relay: <code>/ws</code></p>
</main></body></html>
"""
        return html.encode("utf-8")

    async def _http_response(
        self,
        client: Client,
        status: int,
        body: bytes,
        content_type: str,
        head: bool = False,
        extra: str = "",
        content_length: Optional[int] = None,
    ) -> None:
        reason = {200: "OK", 400: "Bad Request", 404: "Not Found", 405: "Method Not Allowed"}.get(status, "OK")
        length = content_length if content_length is not None else len(body)
        header = (
            f"HTTP/1.1 {status} {reason}\r\n"
            f"Content-Type: {content_type}\r\n"
            f"Content-Length: {length}\r\n"
            "Access-Control-Allow-Origin: *\r\n"
            f"{extra}"
            "Connection: close\r\n\r\n"
        ).encode("ascii")
        client.writer.write(header if head else header + body)
        await client.writer.drain()

    async def _loop(self, client: Client) -> None:
        while not client.closed:
            chunk = await client.reader.read(4096)
            if not chunk:
                break
            client.decoder.feed(chunk)
            while True:
                frame = client.decoder.next_frame()
                if frame is None:
                    break
                opcode, payload = frame
                if opcode == OPCODE_CLOSE:
                    return
                if opcode == OPCODE_PING:
                    await self._send_raw(client, encode_frame(payload, OPCODE_PONG))
                    continue
                if opcode == OPCODE_PONG:
                    continue
                if opcode != OPCODE_TEXT:
                    await self._error(client, "unsupported", "Only text JSON frames are accepted.")
                    continue
                if len(payload) > MAX_PACKET:
                    await self._error(client, "too_large", "Packet exceeds size limit.")
                    continue
                try:
                    msg = json.loads(payload.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    await self._error(client, "bad_json", "Packet was not valid JSON.")
                    continue
                if not isinstance(msg, dict):
                    await self._error(client, "bad_json", "Packet must be a JSON object.")
                    continue
                await self._dispatch(client, msg)

    async def _dispatch(self, client: Client, msg: Dict[str, Any]) -> None:
        kind = str(msg.get("type", ""))
        if kind == "ping":
            await self._send(client, {"type": "pong", "t": msg.get("t", 0)})
            return
        if kind == "hello":
            await self._hello(client, msg)
            return
        if not client.joined:
            await self._error(client, "not_joined", "Send hello before other messages.")
            return
        if kind == "state":
            await self._state(client, msg)
        elif kind == "appearance":
            await self._appearance(client, msg)
        elif kind == "invite":
            await self._invite(client, msg)
        elif kind == "invite_response":
            await self._invite_response(client, msg)
        elif kind == "private_message":
            await self._private_message(client, msg)
        elif kind == "leave_chat":
            await self._leave_chat(client, str(msg.get("session_id", "")))
        elif kind == "mute":
            await self._set_mute(client, str(msg.get("target_id", "")), True)
        elif kind == "unmute":
            await self._set_mute(client, str(msg.get("target_id", "")), False)
        elif kind == "block":
            await self._set_block(client, str(msg.get("target_id", "")), True)
        elif kind == "unblock":
            await self._set_block(client, str(msg.get("target_id", "")), False)
        else:
            await self._error(client, "unknown_type", f"Unknown message type '{kind}'.")

    async def _hello(self, client: Client, msg: Dict[str, Any]) -> None:
        if client.joined:
            await self._error(client, "already_joined", "Already joined a room.")
            return
        room = sanitize_room(msg.get("room", DEFAULT_ROOM))
        if room is None:
            await self._error(client, "bad_room", "Room code must be 1-32 letters, numbers, or hyphens.")
            return
        members = self.rooms.setdefault(room, set())
        if len(members) >= ROOM_CAP:
            await self._error(client, "room_full", f"Room is full ({ROOM_CAP} players).")
            return
        client.display_name = sanitize_name(msg.get("display_name", "Traveller"))
        client.appearance = sanitize_appearance(msg.get("appearance", {}))
        client.room = room
        client.joined = True
        members.add(client.player_id)
        roster = [self.clients[pid].public_state() for pid in members if pid != client.player_id and pid in self.clients]
        await self._send(
            client,
            {
                "type": "welcome",
                "player_id": client.player_id,
                "room": room,
                "room_label": "Public Plaza" if room == DEFAULT_ROOM else room,
                "player_count": len(members),
                "players": roster,
            },
        )
        await self._broadcast(
            room,
            {"type": "player_joined", "player": client.public_state(), "player_count": len(members)},
            exclude=client.player_id,
        )

    async def _state(self, client: Client, msg: Dict[str, Any]) -> None:
        now = _now()
        if now - client.last_state_at < (1.0 / STATE_HZ):
            return
        client.last_state_at = now
        client.x = clamp_float(msg.get("x"), -400.0, 400.0, client.x)
        client.y = clamp_float(msg.get("y"), -20.0, 80.0, client.y)
        client.z = clamp_float(msg.get("z"), -400.0, 400.0, client.z)
        client.yaw = clamp_float(msg.get("yaw"), -12.6, 12.6, client.yaw)
        client.visual_yaw = clamp_float(msg.get("visual_yaw"), -12.6, 12.6, client.visual_yaw)
        move = str(msg.get("move", "idle"))
        client.move = move if move in MOVE_STATES else "idle"
        if client.room:
            await self._broadcast(
                client.room,
                {
                    "type": "player_state",
                    "player_id": client.player_id,
                    "x": client.x,
                    "y": client.y,
                    "z": client.z,
                    "yaw": client.yaw,
                    "visual_yaw": client.visual_yaw,
                    "move": client.move,
                    "in_chat": client.in_chat,
                },
                exclude=client.player_id,
            )

    async def _appearance(self, client: Client, msg: Dict[str, Any]) -> None:
        client.appearance = sanitize_appearance(msg.get("appearance", client.appearance))
        if "display_name" in msg:
            client.display_name = sanitize_name(msg.get("display_name"))
        if client.room:
            await self._broadcast(
                client.room,
                {
                    "type": "player_appearance",
                    "player_id": client.player_id,
                    "display_name": client.display_name,
                    "appearance": client.appearance,
                },
                exclude=client.player_id,
            )

    async def _invite(self, client: Client, msg: Dict[str, Any]) -> None:
        now = _now()
        if now - client.last_invite_at < INVITE_COOLDOWN:
            await self._error(client, "rate_limited", "Please wait before sending another invite.")
            return
        target_id = str(msg.get("target_id", ""))
        target = self.clients.get(target_id)
        if target is None or not target.joined or target.room != client.room:
            await self._error(client, "no_target", "That player is not in this room.")
            return
        if target_id == client.player_id:
            await self._error(client, "bad_target", "You cannot invite yourself.")
            return
        if client.player_id in target.blocked or target_id in client.blocked:
            await self._error(client, "blocked", "Invite blocked.")
            return
        if client.session_id or target.session_id:
            await self._error(client, "busy", "One of you is already in a private conversation.")
            return
        client.last_invite_at = now
        invite = Invite(uuid.uuid4().hex[:10], client.player_id, target_id, client.room or DEFAULT_ROOM)
        self.invites[invite.invite_id] = invite
        await self._send(client, {"type": "invite_sent", "invite_id": invite.invite_id, "target_id": target_id})
        await self._send(
            target,
            {
                "type": "invite_received",
                "invite_id": invite.invite_id,
                "from_id": client.player_id,
                "from_name": client.display_name,
            },
        )

    async def _invite_response(self, client: Client, msg: Dict[str, Any]) -> None:
        invite_id = str(msg.get("invite_id", ""))
        invite = self.invites.get(invite_id)
        if invite is None or invite.to_id != client.player_id:
            await self._error(client, "no_invite", "Invite is no longer available.")
            return
        self.invites.pop(invite_id, None)
        sender = self.clients.get(invite.from_id)
        accept = bool(msg.get("accept", False))
        if sender is None or not sender.joined:
            await self._error(client, "gone", "The inviting player left.")
            return
        if not accept:
            await self._send(sender, {"type": "invite_declined", "invite_id": invite_id, "from_id": client.player_id})
            await self._send(client, {"type": "invite_declined", "invite_id": invite_id, "from_id": client.player_id})
            return
        if sender.session_id or client.session_id:
            await self._error(client, "busy", "One of you is already in a private conversation.")
            return
        if sender.player_id in client.blocked or client.player_id in sender.blocked:
            await self._error(client, "blocked", "Invite blocked.")
            return
        session = ChatSession(uuid.uuid4().hex[:10], sender.player_id, client.player_id, invite.room)
        self.sessions[session.session_id] = session
        sender.session_id = session.session_id
        client.session_id = session.session_id
        sender.in_chat = True
        client.in_chat = True
        await self._send(
            sender,
            {
                "type": "chat_started",
                "session_id": session.session_id,
                "peer_id": client.player_id,
                "peer_name": client.display_name,
            },
        )
        await self._send(
            client,
            {
                "type": "chat_started",
                "session_id": session.session_id,
                "peer_id": sender.player_id,
                "peer_name": sender.display_name,
            },
        )
        await self._broadcast_chat_flag(sender)
        await self._broadcast_chat_flag(client)

    async def _private_message(self, client: Client, msg: Dict[str, Any]) -> None:
        now = _now()
        if now - client.last_chat_at < (1.0 / CHAT_HZ):
            await self._error(client, "rate_limited", "You are sending messages too quickly.")
            return
        session_id = str(msg.get("session_id", client.session_id or ""))
        session = self.sessions.get(session_id)
        if session is None or client.player_id not in session.members():
            await self._error(client, "no_session", "No active private conversation.")
            return
        peer_id = session.other(client.player_id)
        peer = self.clients.get(peer_id or "")
        if peer is None:
            await self._error(client, "gone", "The other player left.")
            return
        if client.player_id in peer.blocked or peer.player_id in client.blocked:
            await self._error(client, "blocked", "Message blocked.")
            return
        text = str(msg.get("text", "")).strip()
        text = "".join(ch for ch in text if ch.isprintable() or ch in "\n\t")
        if not text:
            return
        text = text[:MAX_CHAT]
        client.last_chat_at = now
        payload = {
            "type": "private_message",
            "session_id": session.session_id,
            "from_id": client.player_id,
            "from_name": client.display_name,
            "text": text,
        }
        await self._send(client, payload)
        if client.player_id not in peer.muted:
            await self._send(peer, payload)

    async def _leave_chat(self, client: Client, session_id: str) -> None:
        sid = session_id or (client.session_id or "")
        session = self.sessions.get(sid)
        if session is None or client.player_id not in session.members():
            return
        await self._end_session(session, reason="left")

    async def _set_mute(self, client: Client, target_id: str, muted: bool) -> None:
        if not target_id or target_id == client.player_id:
            return
        if muted:
            client.muted.add(target_id)
        else:
            client.muted.discard(target_id)
        await self._send(client, {"type": "mute_updated", "target_id": target_id, "muted": muted})

    async def _set_block(self, client: Client, target_id: str, blocked: bool) -> None:
        if not target_id or target_id == client.player_id:
            return
        if blocked:
            client.blocked.add(target_id)
            drop = [iid for iid, inv in self.invites.items() if {inv.from_id, inv.to_id} == {client.player_id, target_id}]
            for iid in drop:
                self.invites.pop(iid, None)
            if client.session_id:
                session = self.sessions.get(client.session_id)
                if session and target_id in session.members():
                    await self._end_session(session, reason="blocked")
        else:
            client.blocked.discard(target_id)
        await self._send(client, {"type": "block_updated", "target_id": target_id, "blocked": blocked})

    async def _broadcast_chat_flag(self, client: Client) -> None:
        if not client.room:
            return
        await self._broadcast(
            client.room,
            {"type": "player_chat_flag", "player_id": client.player_id, "in_chat": client.in_chat},
            exclude=None,
        )

    async def _end_session(self, session: ChatSession, reason: str) -> None:
        self.sessions.pop(session.session_id, None)
        for pid in session.members():
            member = self.clients.get(pid)
            if member is None:
                continue
            member.session_id = None
            member.in_chat = False
            await self._send(member, {"type": "chat_ended", "session_id": session.session_id, "reason": reason})
            await self._broadcast_chat_flag(member)

    async def _drop(self, client: Client) -> None:
        if client.closed:
            return
        client.closed = True
        self.clients.pop(client.player_id, None)
        stale_invites = [iid for iid, inv in self.invites.items() if client.player_id in (inv.from_id, inv.to_id)]
        for iid in stale_invites:
            inv = self.invites.pop(iid)
            other_id = inv.to_id if inv.from_id == client.player_id else inv.from_id
            other = self.clients.get(other_id)
            if other is not None:
                await self._send(other, {"type": "invite_cancelled", "invite_id": iid})
        if client.session_id and client.session_id in self.sessions:
            await self._end_session(self.sessions[client.session_id], reason="disconnected")
        if client.room and client.room in self.rooms:
            self.rooms[client.room].discard(client.player_id)
            count = len(self.rooms[client.room])
            if count == 0:
                self.rooms.pop(client.room, None)
            else:
                await self._broadcast(
                    client.room,
                    {"type": "player_left", "player_id": client.player_id, "player_count": count},
                )
        try:
            client.writer.close()
            await client.writer.wait_closed()
        except Exception:
            pass

    async def _broadcast(self, room: str, payload: Dict[str, Any], exclude: Optional[str] = None) -> None:
        for pid in list(self.rooms.get(room, set())):
            if exclude is not None and pid == exclude:
                continue
            member = self.clients.get(pid)
            if member is not None:
                await self._send(member, payload)

    async def _error(self, client: Client, code: str, message: str) -> None:
        await self._send(client, {"type": "error", "code": code, "message": message})

    async def _send(self, client: Client, payload: Dict[str, Any]) -> None:
        if client.closed:
            return
        await self._send_raw(client, encode_text(json.dumps(payload, separators=(",", ":"))))

    async def _send_raw(self, client: Client, frame: bytes) -> None:
        if client.closed:
            return
        try:
            client.writer.write(frame)
            await client.writer.drain()
        except (ConnectionResetError, BrokenPipeError):
            client.closed = True


async def main_async(host: str, port: int, web_root: Path) -> None:
    relay = Relay(web_root)
    server = await asyncio.start_server(relay.handle, host=host, port=port)
    sockets = ", ".join(str(s.getsockname()) for s in server.sockets or [])
    print(f"THE WORLD BEFORE listening on {sockets}", flush=True)
    print(f"Web app: http://{host}:{port}/   health: /health   relay: /ws", flush=True)
    print(f"Static root: {web_root}", flush=True)
    async with server:
        await server.serve_forever()


def main() -> None:
    parser = argparse.ArgumentParser(description="THE WORLD BEFORE web app + optional online relay")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8765")))
    parser.add_argument("--web-root", default=str(DEFAULT_WEB_ROOT))
    args = parser.parse_args()
    try:
        asyncio.run(main_async(args.host, args.port, Path(args.web_root)))
    except KeyboardInterrupt:
        print("Server stopped.", flush=True)


if __name__ == "__main__":
    main()
