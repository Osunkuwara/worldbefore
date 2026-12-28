#!/usr/bin/env python3
"""Multi-client protocol tests for the optional First City relay."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SERVER = os.path.join(ROOT, "server", "relay.py")
PORT = 18765

sys.path.insert(0, os.path.dirname(__file__))
from mp_ws_client import WsClient  # noqa: E402

results = []


def record(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(("[PASS] " if ok else "[FAIL] ") + name + (f" — {detail}" if detail else ""))


def wait_port(port: int, timeout: float = 5.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.3):
                return True
        except OSError:
            time.sleep(0.05)
    return False


def drain_non_chat(client: WsClient, window: float = 0.35) -> list:
    seen = []
    deadline = time.time() + window
    client.sock.settimeout(0.1)
    while time.time() < deadline:
        try:
            seen.append(client.recv(0.1))
        except Exception:
            pass
    return seen


def main() -> int:
    proc = subprocess.Popen(
        [sys.executable, SERVER, "--host", "127.0.0.1", "--port", str(PORT)],
        cwd=os.path.join(ROOT, "server"),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    try:
        if not wait_port(PORT):
            record("Relay starts", False, "port never opened")
            return 1
        record("Relay starts", True)

        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/health", timeout=3) as resp:
            health = json.loads(resp.read().decode("utf-8"))
        record("GET /health reports relay", bool(health.get("ok")), str(health))

        a = WsClient(port=PORT)
        b = WsClient(port=PORT)
        c = WsClient(port=PORT)
        a.connect()
        b.connect()
        c.connect()
        wa = a.hello("Amina", appearance={"skin": 5, "hair_style": "braids", "outfit": "apron", "primary": 2, "silhouette": "tall"})
        wb = b.hello("Kwame", appearance={"skin": 1, "hair_style": "bun", "outfit": "jacket", "primary": 4, "headwear": "hat"})
        wc = c.hello("Soren", appearance={"skin": 3, "outfit": "vest", "primary": 7})
        joined_b = b.recv_until("player_joined")
        record("Room join shares real roster", wa.get("player_count") == 1 and wc.get("player_count") == 3 and joined_b.get("player", {}).get("display_name") == "Soren",
               f"a={wa.get('player_count')} c={wc.get('player_count')}")

        a.send({"type": "state", "x": 1.5, "y": 0.2, "z": 12.0, "yaw": 0.3, "visual_yaw": 0.1, "move": "walk"})
        st = b.recv_until("player_state")
        record("Avatar position and move sync", st.get("player_id") == a.player_id and abs(float(st.get("x", 0)) - 1.5) < 0.01 and st.get("move") == "walk",
               str(st))

        a.send({"type": "appearance", "display_name": "Amina", "appearance": {"skin": 6, "hair_style": "long", "outfit": "vest", "primary": 8}})
        ap = b.recv_until("player_appearance")
        record("Appearance payload sync", int(ap.get("appearance", {}).get("skin", -1)) == 6 and ap.get("appearance", {}).get("hair_style") == "long",
               str(ap.get("appearance")))

        a.send({"type": "invite", "target_id": b.player_id})
        inv = b.recv_until("invite_received")
        record("Private invite reaches recipient", inv.get("from_name") == "Amina", str(inv))
        b.send({"type": "invite_response", "invite_id": inv.get("invite_id"), "accept": False})
        declined = a.recv_until("invite_declined")
        record("Invite decline is delivered", declined.get("type") == "invite_declined")

        time.sleep(2.6)
        a.send({"type": "invite", "target_id": b.player_id})
        inv2 = b.recv_until("invite_received")
        b.send({"type": "invite_response", "invite_id": inv2.get("invite_id"), "accept": True})
        chat_a = a.recv_until("chat_started")
        chat_b = b.recv_until("chat_started")
        record("Invite accept starts 1-on-1 session", chat_a.get("session_id") == chat_b.get("session_id") and chat_a.get("peer_name") == "Kwame")

        secret = "plaza-secret-only-for-two"
        a.send({"type": "private_message", "session_id": chat_a.get("session_id"), "text": secret})
        msg_a = a.recv_until("private_message")
        msg_b = b.recv_until("private_message")
        leaked = [m for m in drain_non_chat(c) if m.get("type") == "private_message" or secret in json.dumps(m)]
        record("Private message stays between the two participants",
               msg_a.get("text") == secret and msg_b.get("text") == secret and leaked == [],
               f"leaked={leaked}")

        c.send({"type": "invite", "target_id": a.player_id})
        busy = c.recv_until("error")
        record("Busy players cannot start a second private chat", busy.get("code") == "busy", str(busy))

        b.send({"type": "mute", "target_id": a.player_id})
        b.recv_until("mute_updated")
        time.sleep(0.3)
        a.send({"type": "private_message", "session_id": chat_a.get("session_id"), "text": "muted-line"})
        a.recv_until("private_message")
        muted_seen = [m for m in drain_non_chat(b) if m.get("type") == "private_message"]
        record("Mute hides private messages on the server", muted_seen == [], f"seen={muted_seen}")

        b.send({"type": "block", "target_id": a.player_id})
        b.recv_until("block_updated")
        ended = a.recv_until("chat_ended")
        record("Block ends the private session", ended.get("reason") == "blocked", str(ended))
        time.sleep(2.6)
        a.send({"type": "invite", "target_id": b.player_id})
        blocked = a.recv_until("error")
        record("Blocked invite is rejected", blocked.get("code") == "blocked", str(blocked))

        b.close()
        left = a.recv_until("player_left")
        record("Disconnect cleans room membership", left.get("player_id") == wb.get("player_id"), str(left))

        a.close()
        c.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()

    failed = sum(1 for _, ok, _ in results if not ok)
    print(f"\nPROTOCOL SUMMARY: {len(results) - failed}/{len(results)} PASSED.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
