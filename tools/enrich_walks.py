"""4 karelik yürüyüş atlaslarını 8 kareye çıkarır (proje kökünden, Pillow ve numpy ile).

Her özgün kare iki kez kullanılır; aralarına kol/kanat salınımı, gövde dönüşü ve
kuyruk/ayak savrulması eklenir. Yerleşim ana temadaki gibi 4x2 olur, süre değişmez.
Zaten 8 kare olan atlaslara dokunmaz ve sheet.png üzerine yazar; önce yedek al.
Ardından `make_webp.py` çalıştırılmalı.
"""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image

KEYS = ["swarm", "tank", "ranged", "dasher", "splitter", "shielder"] + [f"boss{i}" for i in range(10)]


def smooth(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def warp(px, theta, amp):
    """px: ön çarpımlı RGBA float. Hedef pikselin kaynağını bulup iki doğrusal örnekler."""
    h, w = px.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = (x - (w - 1) / 2) / (w / 2), (y - (h - 1) / 2) / (h / 2)
    s, c = np.sin(theta), np.cos(theta)
    # Kollar/kanatlar karşılıklı ileri geri, alt gövde yana savrulur, gövde hafifçe döner ve nefes alır.
    dy = amp * s * np.sign(u) * smooth(np.abs(u), 0.22, 0.85)
    dx = 0.75 * amp * c * smooth(v, 0.15, 0.95)
    turn = 0.45 * amp * s
    bob = 1 + 0.18 * amp * np.cos(2 * theta)
    su = (u - dx) / bob
    sv = v - dy
    su, sv = su * np.cos(turn) + sv * np.sin(turn), -su * np.sin(turn) + sv * np.cos(turn)
    fx = np.clip(su * (w / 2) + (w - 1) / 2, 0, w - 1.001)
    fy = np.clip(sv * (h / 2) + (h - 1) / 2, 0, h - 1.001)
    x0, y0 = fx.astype(int), fy.astype(int)
    ax, ay = (fx - x0)[..., None], (fy - y0)[..., None]
    return (px[y0, x0] * (1 - ax) + px[y0, x0 + 1] * ax) * (1 - ay) + (
        px[y0 + 1, x0] * (1 - ax) + px[y0 + 1, x0 + 1] * ax) * ay


def enrich(folder, sway=1.0):
    """sway: ek salınım çarpanı; araç gibi sert gövdelerde küçük verilir."""
    meta = json.loads((folder / "atlas.json").read_text("utf-8"))
    names = meta["animations"]["default"]
    if len(names) != 4:
        return None
    sheet = Image.open(folder / meta["meta"]["image"]).convert("RGBA")
    tiles = []
    for n in names:
        f = meta["frames"][n]["frame"]
        a = np.asarray(sheet.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"])), np.float32) / 255
        tiles.append(np.concatenate([a[..., :3] * a[..., 3:], a[..., 3:]], -1))
    # Özgün kareler zaten çok oynuyorsa (kanatlılar) ek salınım küçük kalır.
    moved = np.mean([np.abs(tiles[i][..., 3] - tiles[(i + 1) % 4][..., 3]).sum() / tiles[i][..., 3].sum() for i in range(4)])
    amp = float(np.interp(moved, [0.05, 0.4], [0.17, 0.07])) * sway
    dim = tiles[0].shape[0]
    stride = dim + 4
    out = Image.new("RGBA", (stride * 4, stride * 2))
    frames = {}
    for k in range(8):
        a = warp(tiles[k // 2], 2 * np.pi * k / 8, amp)
        rgb = np.divide(a[..., :3], a[..., 3:], out=np.zeros_like(a[..., :3]), where=a[..., 3:] > 1e-4)
        im = Image.fromarray((np.clip(np.concatenate([rgb, a[..., 3:]], -1), 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        x, y = k % 4 * stride + 2, k // 4 * stride + 2
        out.paste(im, (x, y))
        frames[str(k)] = dict(frame=dict(x=x, y=y, w=dim, h=dim), rotated=False, trimmed=False,
                              sourceSize=dict(w=dim, h=dim), spriteSourceSize=dict(x=0, y=0, w=dim, h=dim),
                              anchor=dict(x=0.5, y=0.5))
    out.save(folder / "sheet.png", optimize=True)
    meta["frames"] = frames
    meta["animations"] = {"default": list(frames)}
    meta["meta"].update(image="sheet.png", size=dict(w=out.width, h=out.height), fps=meta["meta"]["fps"] * 2)
    (folder / "atlas.json").write_text(json.dumps(meta, separators=(",", ":")), "utf-8")
    return round(float(moved), 2), round(amp, 3)


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "public/assets/themes")
    for theme in sorted(p for p in root.iterdir() if p.is_dir()):
        done = {k: enrich(theme / k) for k in KEYS if (theme / k / "atlas.json").exists()}
        print(theme.name, {k: v for k, v in done.items() if v})
