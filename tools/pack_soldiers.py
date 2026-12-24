"""docs/soldiers/<tema>.(png|jpg|webp) görsellerinden ally0 ve ally1 atlaslarını üretir (proje kökünden).

Üst satır seri birlik, alt satır ağır birliktir. Dört çizilmiş kare enrich_walks ile
sekize çıkar. Ardından `make_webp.py` çalıştırılmalı.
"""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image
from enrich_walks import enrich

SIZE = 160
FPS = 5  # enrich iki katına çıkarır
ROOT = Path("public/assets/themes")
MAGENTA = {"grove"}
# Araçların gövdesi bükülmez.
RIGID = {("brass", 1), ("neon_core", 0), ("neon_core", 1)}


def cut(rgb, magenta):
    """Zemin rengini saydama çevirir, kenardaki renk sızmasını temizler."""
    r, g, b = (rgb[..., i].astype(np.float32) for i in range(3))
    over = np.minimum(r, b) - g if magenta else g - np.maximum(r, b)
    alpha = np.clip((150 - over) / 110, 0, 1)
    spill = np.maximum(over - 6, 0)
    out = np.stack([r, g, b], -1)
    if magenta:
        out[..., 0] -= spill
        out[..., 2] -= spill
    else:
        out[..., 1] -= spill
    return np.concatenate([np.clip(out, 0, 255), alpha[..., None] * 255], -1).astype(np.uint8)


def lift(rgba, target=0.36):
    """Koyu çizimin orta tonlarını açar; siyah kontur ve renk doygunluğu kalır, açık çizim değişmez."""
    a = rgba[..., 3] > 128
    rgb = rgba[..., :3].astype(np.float32) / 255
    luma = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    mean = float(luma[a].mean())
    gain = float(np.clip(target * (1 - mean) / (mean * (1 - target)), 1, 2.3))
    out = rgba.copy()
    out[..., :3] = np.clip(rgb * (gain / (1 + (gain - 1) * luma))[..., None] * 255 + 0.5, 0, 255).astype(np.uint8)
    return out, round(mean, 2), round(gain, 2)


def islands(mask):
    """Küçültülmüş maskede bağlı parçaları numaralar (scipy gerekmez)."""
    label = np.zeros(mask.shape, int)
    n = 0
    for y, x in zip(*np.nonzero(mask)):
        if label[y, x]:
            continue
        n += 1
        stack = [(y, x)]
        label[y, x] = n
        while stack:
            cy, cx = stack.pop()
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < mask.shape[0] and 0 <= nx < mask.shape[1] and mask[ny, nx] and not label[ny, nx]:
                    label[ny, nx] = n
                    stack.append((ny, nx))
    return label, n


def pack(path):
    theme = path.stem
    source = Image.open(path)
    # Saydam zeminli görsel olduğu gibi, düz renk zeminli görsel renk ayıklanarak alınır.
    clear = source.mode == "RGBA" and source.getchannel("A").getextrema()[0] == 0
    rgba = np.asarray(source).copy() if clear else cut(np.asarray(source.convert("RGB")), theme in MAGENTA)
    h, w = rgba.shape[:2]
    step = 6
    small = rgba[::step, ::step, 3] > 110
    label, n = islands(small)
    # Hücre çizgisine değil gövdeye bakılır: parça, ağırlık merkezinin düştüğü hücreye aittir.
    cells = [[] for _ in range(8)]
    for i in range(1, n + 1):
        ys, xs = np.nonzero(label == i)
        if len(ys) < 12:
            continue
        col, row = int(xs.mean() * step / w * 4), int(ys.mean() * step / h * 2)
        cells[row * 4 + col].append(i)
    boxes = []
    for i, ids in enumerate(cells):
        assert ids, f"{theme}: {i}. hücre boş"
        ys, xs = np.nonzero(np.isin(label, ids))
        boxes.append((xs.min() * step - step, ys.min() * step - step, (xs.max() + 2) * step, (ys.max() + 2) * step))
    for kind in (0, 1):
        row = boxes[kind * 4:kind * 4 + 4]
        top, end = min(b[1] for b in row), max(b[3] for b in row)
        lit, mean, gain = lift(rgba[max(top, 0):end])
        lit = np.concatenate([rgba[:max(top, 0)], lit, rgba[end:]])
        side = int(max(max(x1 - x0, y1 - y0) for x0, y0, x1, y1 in row) * 1.1)
        sheet = Image.new("RGBA", ((SIZE + 4) * 4, SIZE + 4))
        frames = {}
        for n_, (x0, y0, x1, y1) in enumerate(row):
            keep = np.isin(label, cells[kind * 4 + n_])
            keep = np.asarray(Image.fromarray(keep).resize((small.shape[1] * step, small.shape[0] * step), Image.NEAREST))[:h, :w]
            grown = keep.copy()
            for d in range(1, step + 1):
                for ax in (0, 1):
                    grown |= np.roll(keep, d, ax) | np.roll(keep, -d, ax)
            tile = lit.copy()
            tile[..., 3][~grown] = 0
            cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
            im = Image.fromarray(tile, "RGBA").crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side))
            # Ön çarpımlı küçültme: kenarda zemin rengi kalmaz.
            im = im.convert("RGBa").resize((SIZE, SIZE), Image.Resampling.LANCZOS).convert("RGBA")
            x = n_ * (SIZE + 4) + 2
            sheet.paste(im, (x, 2))
            frames[str(n_)] = dict(frame=dict(x=x, y=2, w=SIZE, h=SIZE), rotated=False, trimmed=False,
                                   sourceSize=dict(w=SIZE, h=SIZE), spriteSourceSize=dict(x=0, y=0, w=SIZE, h=SIZE),
                                   anchor=dict(x=0.5, y=0.5))
        dest = ROOT / theme / f"ally{kind}"
        dest.mkdir(exist_ok=True)
        sheet.save(dest / "sheet.png")
        meta = dict(frames=frames, animations=dict(default=list(frames)),
                    meta=dict(image="sheet.png", format="RGBA8888", size=dict(w=sheet.width, h=sheet.height), scale="1", fps=FPS))
        (dest / "atlas.json").write_text(json.dumps(meta), "utf-8")
        print(theme, kind, mean, gain, enrich(dest, 0.15 if (theme, kind) in RIGID else 1.0))
    manifest = ROOT / theme / "theme.json"
    raw = manifest.read_text("utf-8")
    data = json.loads(raw)
    if "ally0" not in data["assets"]:
        data["assets"].update(ally0="ally0/atlas.json", ally1="ally1/atlas.json")
        manifest.write_text(json.dumps(data, ensure_ascii=False, indent=2 if "\n  " in raw else None) + "\n", "utf-8")


if __name__ == "__main__":
    only = sys.argv[1:]
    for f in sorted(Path("docs/soldiers").glob("*.*")):
        if (ROOT / f.stem / "theme.json").exists() and (not only or f.stem in only):
            pack(f)
