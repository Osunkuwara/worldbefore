#!/usr/bin/env python3
"""Tiny masked WebSocket client for relay protocol tests."""

from __future__ import annotations

import json
import os
import socket
import sys
from typing import Any, Dict, Optional

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "server"))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from ws_lite import OPCODE_CLOSE, OPCODE_PING, OPCODE_PONG, OPCODE_TEXT, FrameDecoder, encode_frame, encode_text


class WsClient:
    def __init__(self, host: str = "127.0.0.1", port: int = 8765, path: str = "/ws") -> None:
        self.host = host
        self.port = port
        self.path = path
        self.sock: Optional[socket.socket] = None
        self.decoder = FrameDecoder()
        self.player_id = ""

    def connect(self) -> None:
        self.sock = socket.create_connection((self.host, self.port), timeout=5)
        key = "dGhlIHNhbXBsZSBub25jZQ=="
        req = (
            f"GET {self.path} HTTP/1.1\r\n"
            f"Host: {self.host}:{self.port}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n"
            "\r\n"
        )
        self.sock.sendall(req.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("handshake closed")
            buf += chunk
        header, rest = buf.split(b"\r\n\r\n", 1)
        if b"101" not in header.split(b"\r\n", 1)[0]:
            raise RuntimeError(f"handshake failed: {header!r}")
        if rest:
            self.decoder.feed(rest)

    def send(self, payload: Dict[str, Any]) -> None:
        assert self.sock is not None
        self.sock.sendall(encode_text(json.dumps(payload), mask=True))

    def recv(self, timeout: float = 2.0) -> Dict[str, Any]:
        assert self.sock is not None
        self.sock.settimeout(timeout)
        while True:
            frame = self.decoder.next_frame()
            if frame is None:
                chunk = self.sock.recv(4096)
                if not chunk:
                    raise RuntimeError("socket closed")
                self.decoder.feed(chunk)
                continue
            opcode, payload = frame
            if opcode == OPCODE_PING:
                self.sock.sendall(encode_frame(payload, OPCODE_PONG, mask=True))
                continue
            if opcode == OPCODE_CLOSE:
                raise RuntimeError("closed")
            if opcode != OPCODE_TEXT:
                continue
            return json.loads(payload.decode("utf-8"))

    def recv_until(self, kind: str, timeout: float = 2.0, limit: int = 20) -> Dict[str, Any]:
        for _ in range(limit):
            msg = self.recv(timeout)
            if msg.get("type") == kind:
                return msg
        raise RuntimeError(f"did not receive {kind}")

    def hello(self, name: str, room: str = "grand-square", appearance: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        self.send({
            "type": "hello",
            "display_name": name,
            "room": room,
            "appearance": appearance or {"skin": 2, "outfit": "tunic", "primary": 1},
        })
        welcome = self.recv_until("welcome")
        self.player_id = str(welcome.get("player_id", ""))
        return welcome

    def close(self) -> None:
        if self.sock is None:
            return
        try:
            self.sock.sendall(encode_frame(b"", OPCODE_CLOSE, mask=True))
        except OSError:
            pass
        try:
            self.sock.close()
        except OSError:
            pass
        self.sock = None
