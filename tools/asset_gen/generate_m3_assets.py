#!/usr/bin/env python3
"""Generate compact, 100% offline procedural audio & tileable PBR texture assets for THE WORLD BEFORE M3."""
import math
import os
import random
import struct
import subprocess
import wave
import zlib

ROOT = os.path.expanduser("~/the-world-before/godot/assets")
AUDIO_DIR = os.path.join(ROOT, "audio")
TEX_DIR = os.path.join(ROOT, "textures")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)


def write_png_rgb(path: str, width: int, height: int, rows: list[bytes]) -> None:
    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    raw = b"".join(b"\x00" + r for r in rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def periodic_hash(ix: int, iy: int, period: int, seed: int) -> float:
    x = ix % period
    y = iy % period
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0xFFFFFF)


def periodic_noise(u: float, v: float, period: int, seed: int) -> float:
    x = u * period
    y = v * period
    ix = int(math.floor(x))
    iy = int(math.floor(y))
    fx = x - ix
    fy = y - iy
    sx = fx * fx * (3.0 - 2.0 * fx)
    sy = fy * fy * (3.0 - 2.0 * fy)
    n00 = periodic_hash(ix, iy, period, seed)
    n10 = periodic_hash(ix + 1, iy, period, seed)
    n01 = periodic_hash(ix, iy + 1, period, seed)
    n11 = periodic_hash(ix + 1, iy + 1, period, seed)
    nx0 = n00 * (1.0 - sx) + n10 * sx
    nx1 = n01 * (1.0 - sx) + n11 * sx
    return nx0 * (1.0 - sy) + nx1 * sy


def fbm_tileable(u: float, v: float, base_p: int, seed: int) -> float:
    val = 0.0
    amp = 0.5
    p = base_p
    norm = 0.0
    for oct_i in range(4):
        val += amp * periodic_noise(u, v, p, seed + oct_i * 31)
        norm += amp
        p *= 2
        amp *= 0.5
    return val / norm


def clamp_u8(x: float) -> int:
    return max(0, min(255, int(round(x))))


def generate_height_and_albedo(family: str, size: int = 128):
    heights = [[0.5] * size for _ in range(size)]
    albedo_rows = []
    for y in range(size):
        v = y / float(size)
        row = bytearray()
        for x in range(size):
            u = x / float(size)
            n = fbm_tileable(u, v, 8, hash(family) & 0xFFFF)
            fine = fbm_tileable(u, v, 16, (hash(family) + 19) & 0xFFFF)
            h = 0.5
            r, g, b = 180, 170, 150

            if family == "african_monumental":
                # Dry-stone terraced masonry courses with staggered joints & subtle chevron relief
                courses = 8
                cy = v * courses
                cidx = int(cy)
                fy = cy - cidx
                offset = 0.5 if (cidx % 2 == 1) else 0.0
                bx = (u * 4.0 + offset) % 1.0
                mortar = 1.0 if (fy < 0.08 or fy > 0.94 or bx < 0.04 or bx > 0.96) else 0.0
                block_tone = periodic_hash(int(u * 4.0 + offset), cidx, 8, 101) * 0.22 - 0.11
                chev = 0.08 if (cidx == 3 and abs((u * 8.0 % 1.0) - 0.5) < 0.22) else 0.0
                h = 0.22 if mortar else (0.68 + block_tone + (n - 0.5) * 0.22 + chev)
                base = 0.72 + block_tone + (n - 0.5) * 0.18 + chev * 0.6
                if mortar:
                    base *= 0.52
                r, g, b = base * 208, base * 176, base * 134

            elif family == "swahili_coastal":
                # Coral stone lime plaster with porous flecks and turquoise mineral tint
                pores = 1.0 if fine < 0.27 else 0.0
                block_line = 1.0 if (abs((v * 4.0) % 1.0) < 0.035 or abs((u * 4.0) % 1.0) < 0.03) else 0.0
                h = 0.30 if (pores or block_line) else (0.72 + (n - 0.5) * 0.18)
                base = 0.88 + (n - 0.5) * 0.10 - pores * 0.16 - block_line * 0.14
                r, g, b = base * 238, base * 231, base * 214

            elif family == "classical":
                # Fluted travertine / marble ashlar blocks with fine vertical fluting hints
                flute = 0.5 + 0.5 * math.sin(u * math.tau * 8.0)
                joint = 1.0 if (abs((v * 4.0) % 1.0) < 0.04 or abs(((u * 2.0 + (0.5 if int(v * 4.0) % 2 else 0.0)) % 1.0)) < 0.03) else 0.0
                h = 0.20 if joint else (0.66 + flute * 0.14 + (n - 0.5) * 0.10)
                vein = math.sin((u * 3.0 + v * 2.0 + n * 1.8) * math.tau) * 0.04
                base = 0.89 + vein + (flute - 0.5) * 0.06 - joint * 0.24
                r, g, b = base * 238, base * 229, base * 211

            elif family == "byzantine":
                # Alternating terracotta brick bands & warm stone with subtle gold-fleck mosaic
                band = int(v * 8.0)
                is_brick = (band % 2 == 0)
                fy = (v * 8.0) - band
                if is_brick:
                    bx = (u * 6.0 + (0.5 if (band % 4 == 2) else 0.0)) % 1.0
                    mortar = 1.0 if (fy < 0.12 or bx < 0.06) else 0.0
                    h = 0.25 if mortar else (0.68 + (n - 0.5) * 0.16)
                    if mortar:
                        r, g, b = 188, 175, 152
                    else:
                        t = 0.88 + (n - 0.5) * 0.18
                        r, g, b = t * 194, t * 112, t * 84
                else:
                    tile = ((int(u * 16.0) + int(v * 16.0)) % 2 == 0)
                    h = 0.72 + (0.05 if tile else -0.04) + (fine - 0.5) * 0.12
                    if (int(u * 16.0) % 5 == 0) and (band == 5):
                        r, g, b = 212, 176, 92
                    else:
                        t = 0.90 + (n - 0.5) * 0.10 + (0.04 if tile else -0.03)
                        r, g, b = t * 224, t * 208, t * 176

            elif family == "persian":
                # Geometric turquoise, cobalt & ochre glazed courtyard tilework over warm plaster
                gx = (u * 4.0) % 1.0 - 0.5
                gy = (v * 4.0) % 1.0 - 0.5
                man = abs(gx) + abs(gy)
                grout = 1.0 if (abs(abs(gx) - 0.48) < 0.025 or abs(abs(gy) - 0.48) < 0.025 or abs(man - 0.34) < 0.025) else 0.0
                if grout:
                    h = 0.22
                    r, g, b = 192, 172, 138
                elif man < 0.20:
                    h = 0.78 + (fine - 0.5) * 0.08
                    r, g, b = 38 + n * 24, 146 + n * 28, 168 + n * 24
                elif man < 0.34:
                    h = 0.70 + (n - 0.5) * 0.10
                    r, g, b = 214 + (n - 0.5) * 20, 176 + (n - 0.5) * 18, 118 + (n - 0.5) * 16
                else:
                    h = 0.64 + (n - 0.5) * 0.12
                    r, g, b = 204 + (n - 0.5) * 26, 168 + (n - 0.5) * 22, 128 + (n - 0.5) * 18

            elif family == "indian":
                # Carved sandstone horizontal frieze bands & lotus-like scallop relief
                band = int(v * 6.0)
                fy = (v * 6.0) - band
                scallop = math.sin(u * math.tau * 8.0) * 0.5 + 0.5
                in_carving = 1.0 if (band in (1, 4) and fy > 0.2 and fy < 0.8 and scallop > 0.45) else 0.0
                groove = 1.0 if (fy < 0.08 or fy > 0.92) else 0.0
                h = 0.24 if groove else (0.84 if in_carving else (0.58 + (n - 0.5) * 0.18))
                base = 0.84 + (n - 0.5) * 0.18 + in_carving * 0.12 - groove * 0.26
                r, g, b = base * 214, base * 144, base * 108

            elif family == "east_asian":
                # Layered curved clay roof tile & timber frame accents
                beam = 1.0 if (v < 0.08 or v > 0.92 or (u < 0.06 or u > 0.94)) else 0.0
                if beam:
                    h = 0.82 + (fine - 0.5) * 0.10
                    r, g, b = 78 + n * 20, 52 + n * 16, 36 + n * 12
                else:
                    tile_x = math.sin(u * math.tau * 8.0) * 0.5 + 0.5
                    tile_y = (v * 6.0) % 1.0
                    lip = 1.0 if tile_y < 0.12 else 0.0
                    h = 0.30 if lip else (0.52 + tile_x * 0.26 + (n - 0.5) * 0.08)
                    base = 0.80 + (tile_x - 0.5) * 0.16 - lip * 0.22 + (n - 0.5) * 0.10
                    r, g, b = base * 188, base * 184, base * 172

            elif family == "mesoamerican":
                # Stepped volcanic basalt blocks with red-ochre stucco traces
                cidx = int(v * 6.0)
                fy = (v * 6.0) - cidx
                off = 0.35 if (cidx % 2 == 1) else 0.0
                bx = (u * 3.0 + off) % 1.0
                joint = 1.0 if (fy < 0.09 or bx < 0.05) else 0.0
                step_band = 1.0 if (cidx == 2 and int(u * 6.0) % 2 == 0) else 0.0
                h = 0.20 if joint else (0.66 + step_band * 0.16 + (fine - 0.5) * 0.22)
                base = 0.72 + (n - 0.5) * 0.22 - joint * 0.32
                if step_band:
                    r, g, b = base * 194, base * 126, base * 94
                else:
                    r, g, b = base * 162, base * 152, base * 138

            else:  # plaza_stone
                bx = (u * 4.0 + (0.5 if int(v * 4.0) % 2 else 0.0)) % 1.0
                by = (v * 4.0) % 1.0
                grout = 1.0 if (bx < 0.06 or by < 0.06) else 0.0
                bt = periodic_hash(int(u * 4.0), int(v * 4.0), 8, 555) * 0.16 - 0.08
                h = 0.24 if grout else (0.68 + bt + (fine - 0.5) * 0.18)
                base = (0.58 if grout else (0.86 + bt)) + (n - 0.5) * 0.16
                r, g, b = base * 184, base * 168, base * 142

            heights[y][x] = h
            row.extend((clamp_u8(r), clamp_u8(g), clamp_u8(b)))
        albedo_rows.append(bytes(row))

    # Build tangent-space normal map from tileable height field
    normal_rows = []
    strength = 2.6
    for y in range(size):
        row = bytearray()
        ym = (y - 1) % size
        yp = (y + 1) % size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (heights[y][xp] - heights[y][xm]) * strength
            dy = (heights[yp][x] - heights[ym][x]) * strength
            nx, ny, nz = -dx, -dy, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            row.extend((
                clamp_u8((nx * inv * 0.5 + 0.5) * 255.0),
                clamp_u8((ny * inv * 0.5 + 0.5) * 255.0),
                clamp_u8((nz * inv * 0.5 + 0.5) * 255.0),
            ))
        normal_rows.append(bytes(row))

    write_png_rgb(os.path.join(TEX_DIR, f"{family}_albedo.png"), size, size, albedo_rows)
    write_png_rgb(os.path.join(TEX_DIR, f"{family}_normal.png"), size, size, normal_rows)


def write_wav_mono(path: str, samples: list[float], sr: int = 22050) -> None:
    buf = bytearray()
    for s in samples:
        v = max(-1.0, min(1.0, s))
        buf.extend(struct.pack("<h", int(v * 30000)))
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(buf))


def synth_ambient_loop(name: str, cfg: dict, duration: float = 6.0, sr: int = 22050) -> None:
    rng = random.Random(cfg["seed"])
    n = int(duration * sr)
    samples = [0.0] * n
    lp = 0.0
    lp2 = 0.0
    alpha = cfg["noise_lp"]
    noise_amp = cfg["noise_amp"]
    freqs = cfg["freqs"]
    chime_hz = cfg.get("chime_hz", 0.0)
    surf_rate = cfg.get("surf_rate", 0.0)

    for i in range(n):
        t = i / float(sr)
        # Periodic envelope so loop endpoints blend seamlessly (zero clicks)
        env = 0.85 + 0.15 * math.sin(math.tau * t / duration)
        w = rng.uniform(-1.0, 1.0)
        lp = lp + alpha * (w - lp)
        lp2 = lp2 + (alpha * 0.6) * (lp - lp2)
        surf = 1.0
        if surf_rate > 0.0:
            surf = 0.55 + 0.45 * math.sin(math.tau * surf_rate * t)
        sig = lp2 * noise_amp * surf

        # Warm integer-cycle harmonic drones (seamlessly periodic over duration)
        for idx, f_hz in enumerate(freqs):
            cycles = max(1, round(f_hz * duration))
            pf = cycles / duration
            wob = 0.88 + 0.12 * math.sin(math.tau * (idx + 1) * t / duration)
            sig += (cfg["drone_amp"] / len(freqs)) * wob * math.sin(math.tau * pf * t + idx * 0.7)

        if chime_hz > 0.0:
            # Gentle bell shimmer twice per 6s loop
            local_t = t % (duration * 0.5)
            bell_env = math.exp(-local_t * 1.8) * (1.0 - math.exp(-local_t * 40.0))
            sig += cfg["chime_amp"] * bell_env * (
                math.sin(math.tau * chime_hz * local_t) + 0.35 * math.sin(math.tau * chime_hz * 2.01 * local_t)
            )
        samples[i] = sig * env

    # Crossfade last 0.15s into first 0.15s for guaranteed seamless looping
    xf = int(0.15 * sr)
    for k in range(xf):
        a = k / float(xf)
        tail_idx = n - xf + k
        samples[k] = samples[k] * a + samples[tail_idx] * (1.0 - a)
    samples = samples[: n - xf]

    wav_tmp = os.path.join(AUDIO_DIR, f"_tmp_{name}.wav")
    ogg_out = os.path.join(AUDIO_DIR, f"ambient_{name}.ogg")
    write_wav_mono(wav_tmp, samples, sr)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_tmp, "-c:a", "libvorbis", "-q:a", "2", "-ar", str(sr), "-ac", "1", ogg_out],
        check=True,
    )
    os.remove(wav_tmp)


def synth_sfx() -> None:
    sr = 22050
    # 1. Warm UI chime (0.35s)
    n = int(0.35 * sr)
    s = []
    for i in range(n):
        t = i / float(sr)
        env = math.exp(-t * 9.5) * min(1.0, t / 0.012)
        s.append(0.36 * env * (math.sin(math.tau * 528.0 * t) + 0.45 * math.sin(math.tau * 792.0 * t)))
    write_wav_mono(os.path.join(AUDIO_DIR, "sfx_ui_chime.wav"), s, sr)

    # 2. Portal transition sweep (0.55s)
    n = int(0.55 * sr)
    s = []
    phase = 0.0
    for i in range(n):
        t = i / float(sr)
        u = t / 0.55
        freq = 180.0 + 260.0 * math.sin(math.pi * u)
        phase += math.tau * freq / float(sr)
        env = math.sin(math.pi * u) ** 1.4
        s.append(0.32 * env * (math.sin(phase) + 0.3 * math.sin(phase * 1.5)))
    write_wav_mono(os.path.join(AUDIO_DIR, "sfx_portal_transition.wav"), s, sr)

    # 3. Soft stone footstep (0.14s)
    rng = random.Random(909)
    n = int(0.14 * sr)
    s = []
    lp = 0.0
    for i in range(n):
        t = i / float(sr)
        env = math.exp(-t * 36.0) * min(1.0, t / 0.005)
        w = rng.uniform(-1.0, 1.0)
        lp = lp + 0.22 * (w - lp)
        s.append(0.45 * env * (lp + 0.35 * math.sin(math.tau * 115.0 * t)))
    write_wav_mono(os.path.join(AUDIO_DIR, "sfx_footstep.wav"), s, sr)


def main() -> None:
    families = [
        "african_monumental", "swahili_coastal", "classical", "byzantine",
        "persian", "indian", "east_asian", "mesoamerican", "plaza_stone",
    ]
    for fam in families:
        generate_height_and_albedo(fam, 128)

    ambients = {
        "terraced_kingdoms": {"seed": 11, "noise_lp": 0.04, "noise_amp": 0.14, "freqs": [146.8, 220.0, 293.7], "drone_amp": 0.18, "chime_hz": 587.3, "chime_amp": 0.08},
        "maritime_republics": {"seed": 22, "noise_lp": 0.06, "noise_amp": 0.26, "freqs": [130.8, 196.0], "drone_amp": 0.13, "surf_rate": 0.333, "chime_hz": 392.0, "chime_amp": 0.05},
        "imperial_cities": {"seed": 33, "noise_lp": 0.035, "noise_amp": 0.10, "freqs": [164.8, 246.9, 329.6], "drone_amp": 0.16, "chime_hz": 493.9, "chime_amp": 0.06},
        "great_exchange": {"seed": 44, "noise_lp": 0.055, "noise_amp": 0.18, "freqs": [110.0, 165.0, 233.1], "drone_amp": 0.18, "chime_hz": 440.0, "chime_amp": 0.07},
        "sacred_territories": {"seed": 55, "noise_lp": 0.07, "noise_amp": 0.16, "freqs": [123.5, 185.0, 246.9], "drone_amp": 0.20, "chime_hz": 370.0, "chime_amp": 0.11},
        "ancestral_republics": {"seed": 66, "noise_lp": 0.045, "noise_amp": 0.15, "freqs": [138.6, 207.7, 277.2], "drone_amp": 0.17, "chime_hz": 554.4, "chime_amp": 0.07},
        "sealed_territories": {"seed": 77, "noise_lp": 0.025, "noise_amp": 0.12, "freqs": [82.4, 123.5, 155.6], "drone_amp": 0.22, "chime_hz": 311.1, "chime_amp": 0.06},
    }
    for name, cfg in ambients.items():
        synth_ambient_loop(name, cfg)
    synth_sfx()

    total_tex = sum(os.path.getsize(os.path.join(TEX_DIR, f)) for f in os.listdir(TEX_DIR) if f.endswith(".png"))
    total_aud = sum(os.path.getsize(os.path.join(AUDIO_DIR, f)) for f in os.listdir(AUDIO_DIR) if f.endswith((".ogg", ".wav")))
    print(f"TEXTURES: {len([f for f in os.listdir(TEX_DIR) if f.endswith('.png')])} files, {total_tex/1024:.1f} KB")
    print(f"AUDIO: {len([f for f in os.listdir(AUDIO_DIR) if f.endswith(('.ogg', '.wav'))])} files, {total_aud/1024:.1f} KB")
    print(f"TOTAL NEW BINARY ASSETS: {(total_tex+total_aud)/1024:.1f} KB ({(total_tex+total_aud)/1024/1024:.2f} MB)")


if __name__ == "__main__":
    main()

