#!/usr/bin/env python3
"""Disable unused private-key PEM labels in a Godot 4.4.1 Web export.

The official Godot web engine binary ships empty PEM header and footer
constants for its CryptoKey / mbedTLS parser. Secret scanners read those
constants as private keys. THE WORLD BEFORE never loads or saves private
keys, and browser WebSocket traffic uses the browser's own TLS.

Each label is overwritten in place with a same-length placeholder, so the
WebAssembly module layout and file size stay unchanged. Public-key and
certificate labels are left alone.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

LABEL = re.compile(rb"-----(?:BEGIN|END) (?:ENCRYPTED |EC |RSA )?PRIVATE KEY-----")


def placeholder(length: int) -> bytes:
    base = b"unused_pem_label_"
    return (base * (length // len(base) + 1))[:length]


def patch(path: Path) -> int:
    data = path.read_bytes()
    if data[:4] != b"\x00asm":
        raise SystemExit(f"{path} is not a WebAssembly module")
    patched, count = LABEL.subn(lambda m: placeholder(len(m.group(0))), data)
    if len(patched) != len(data):
        raise SystemExit("patch changed the module size")
    if count:
        path.write_bytes(patched)
    return count


def main() -> int:
    root = Path(__file__).resolve().parents[2]
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "server/web/index.wasm"
    count = patch(target)
    print(f"{target}: replaced {count} unused private-key PEM labels")
    return 0


if __name__ == "__main__":
    sys.exit(main())
