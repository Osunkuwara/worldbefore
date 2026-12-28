#!/usr/bin/env python3
"""Second player bot used while capturing multiplayer screenshots."""

from __future__ import annotations

import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
from mp_ws_client import WsClient


def main() -> int:
    port = int(os.environ.get("TWB_RELAY_PORT", "8765"))
    bot = WsClient(port=port)
    for _ in range(40):
        try:
            bot.connect()
            break
        except OSError:
            time.sleep(0.25)
    else:
        print("BOT_CONNECT_FAIL", flush=True)
        return 1
    welcome = bot.hello(
        "Kwame",
        appearance={
            "skin": 6,
            "hair_style": "bun",
            "hair_color": 2,
            "headwear": "hat",
            "accessory": "satchel",
            "outfit": "jacket",
            "primary": 0,
            "accent": 5,
            "silhouette": "broad",
        },
    )
    print("BOT_JOINED", welcome.get("player_id"), flush=True)
    # Stand near the plaza spawn so the local player can see a second human.
    for i in range(80):
        bot.send({
            "type": "state",
            "x": 2.4,
            "y": 0.2,
            "z": 13.6,
            "yaw": 3.3,
            "visual_yaw": 0.0,
            "move": "idle" if i > 8 else "walk",
        })
        time.sleep(0.12)
    # Wait until the local player is connected, then invite whoever else is here.
    target = ""
    for p in welcome.get("players", []):
        target = str(p.get("player_id", ""))
    deadline = time.time() + 12
    while time.time() < deadline and not target:
        try:
            msg = bot.recv(0.4)
            if msg.get("type") == "player_joined":
                target = str(msg.get("player", {}).get("player_id", ""))
            elif msg.get("type") == "welcome":
                pass
        except Exception:
            pass
    if target:
        time.sleep(2.6)
        bot.send({"type": "invite", "target_id": target})
        print("BOT_INVITE", target, flush=True)
    # Keep presence alive while screenshots are taken.
    end = time.time() + 70
    while time.time() < end:
        bot.send({
            "type": "state",
            "x": 2.4,
            "y": 0.2,
            "z": 13.6,
            "yaw": 3.3,
            "visual_yaw": 0.0,
            "move": "idle",
        })
        try:
            msg = bot.recv(0.15)
            if msg.get("type") == "chat_started":
                bot.send({
                    "type": "private_message",
                    "session_id": msg.get("session_id"),
                    "text": "The fountain is quiet today. Shall we walk the gardens?",
                })
                print("BOT_CHAT", flush=True)
        except Exception:
            pass
        time.sleep(0.1)
    bot.close()
    print("BOT_DONE", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
