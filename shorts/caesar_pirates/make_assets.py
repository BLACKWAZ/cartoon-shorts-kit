"""Stand-in skies and sail weave, made by code, for machines that cannot reach dl.polyhaven.org.
Run from the kit root:  python3 shorts/caesar_pirates/make_assets.py
Files that already exist are left alone. The visible sky is painted by kit/light.ts; these only feed the environment light."""
import os
import numpy as np
from PIL import Image

W, H = 512, 256

def sky(path, top, horizon, ground, sun):
    if os.path.exists(path):
        return
    lat = np.linspace(np.pi / 2, -np.pi / 2, H)[:, None]
    lon = np.linspace(-np.pi, np.pi, W)[None, :]
    up = np.clip(np.sin(lat), 0, 1) ** 0.5
    c = np.where((lat > 0)[..., None], np.array(horizon) * (1 - up[..., None]) + np.array(top) * up[..., None], np.array(ground))
    c = np.broadcast_to(c, (H, W, 3)).copy()
    d = np.hypot((lat - 0.6), lon * np.cos(0.6))
    c += np.array(sun) * np.exp(-(d / 0.05) ** 2)[..., None]
    m = c.max(axis=2)
    e = np.ceil(np.log2(np.maximum(m, 1e-9)))
    rgbe = np.dstack([np.clip(c / (2.0 ** e)[..., None] * 256, 0, 255), e + 128]).astype(np.uint8)
    with open(path, "wb") as f:
        f.write(f"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {H} +X {W}\n".encode())
        f.write(rgbe.tobytes())

os.makedirs("public/sky", exist_ok=True)
os.makedirs("public/tex", exist_ok=True)
sky("public/sky/kloppenheim_06_puresky_2k.hdr", (0.25, 0.5, 1.0), (0.9, 0.95, 1.0), (0.45, 0.4, 0.32), (60, 55, 45))
sky("public/sky/rogland_moonlit_night_2k.hdr", (0.03, 0.06, 0.2), (0.1, 0.18, 0.4), (0.03, 0.04, 0.08), (12, 14, 20))
sky("public/sky/spruit_sunrise_2k.hdr", (0.3, 0.5, 0.9), (1.0, 0.8, 0.7), (0.4, 0.35, 0.3), (60, 45, 30))

n, threads = 1024, 64
y, x = np.mgrid[0:n, 0:n] / n
over = (np.floor(x * threads) + np.floor(y * threads)) % 2
h = np.where(over > 0, np.abs(np.sin(np.pi * threads * x)), np.abs(np.sin(np.pi * threads * y)))
gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2
nor = np.dstack([-gx, gy, np.ones_like(h)])
nor /= np.linalg.norm(nor, axis=2, keepdims=True)
maps = {"nor": (nor * 0.5 + 0.5) * 255,
        "col": (0.8 + 0.12 * h)[..., None] * np.array([235, 222, 196]),
        "rough": np.repeat((0.85 + 0.1 * h)[..., None], 3, 2) * 255}
for k, a in maps.items():
    p = f"public/tex/rough_linen_{k}_1k.jpg"
    if not os.path.exists(p):
        Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(p, quality=92)
