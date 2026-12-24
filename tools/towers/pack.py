"""run.mjs çıktısını kule atlaslarına paketler: python tools/towers/pack.py <klasör>

tower: 4 kademe gövdesi, towerglow: aynı kademelerin ışıması, rotor: dönen halka, turret: 6 duruş.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

SRC, OUT = Path(sys.argv[1]), Path("public/assets/themes")
SLOTS = {"tower": ("body", 4, 400, 2), "towerglow": ("bodyglow", 4, 200, 2), "rotor": ("rotor", 4, 400, 2), "turret": ("gun", 6, 288, 3)}


def lit(theme, part, k):
    """Dönen parçalarda ışıma ayrı katman değildir; görüntüye işlenir."""
    im = Image.open(SRC / f"{theme}-{part}-{k}.png").convert("RGBA")
    if part not in ("rotor", "gun"):
        return im
    glow = Image.open(SRC / f"{theme}-{part}glow-{k}.png").convert("RGBA")
    soft = glow.getchannel("A").point(lambda v: int(v * 0.6))
    black = Image.new("RGB", im.size)
    add = Image.composite(glow.convert("RGB"), black, soft)
    alpha = im.getchannel("A")
    rgb = Image.composite(ImageChops.add(im.convert("RGB"), add), glow.convert("RGB"), alpha)
    rgb.putalpha(ImageChops.lighter(alpha, soft))
    return rgb


for theme in sorted(p.name for p in OUT.iterdir() if (p / "theme.json").exists()):
    for slot, (part, n, size, cols) in SLOTS.items():
        step, rows = size + 4, -(-n // cols)
        sheet, frames = Image.new("RGBA", (cols * step, rows * step)), {}
        for k in range(n):
            x, y = k % cols * step + 2, k // cols * step + 2
            sheet.paste(lit(theme, part, k).resize((size, size), Image.LANCZOS), (x, y))
            box = {"x": x, "y": y, "w": size, "h": size}
            frames[str(k)] = {"frame": box, "rotated": False, "trimmed": False, "sourceSize": {"w": size, "h": size}, "spriteSourceSize": {"x": 0, "y": 0, "w": size, "h": size}}
        # fps 1: kare numarası doğrudan kademe ya da duruş olarak seçilir. "stages" yeni kule düzenini bildirir.
        meta = {"image": "sheet.png", "format": "RGBA8888", "size": {"w": sheet.width, "h": sheet.height}, "scale": "1", "fps": 1, "stages": n}
        folder = OUT / theme / slot
        folder.mkdir(exist_ok=True)
        sheet.save(folder / "sheet.png", optimize=True)
        (folder / "atlas.json").write_text(json.dumps({"frames": frames, "animations": {"default": list(frames)}, "meta": meta}), "utf-8")
    path = OUT / theme / "theme.json"
    data = json.loads(path.read_text("utf-8"))
    data["assets"].update({s: f"{s}/atlas.json" for s in SLOTS})
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", "utf-8", newline="\r\n")

# Kanlı Ay taşının eski görselinde yeşil perde kalıntısı vardı: parlama kırmızıya çevrilir.
moon = OUT / "moon/heart/sheet.png"
im = Image.open(moon).convert("RGBA")
r, g, b, a = im.split()
mask = ImageChops.subtract(g, b).point(lambda v: min(255, v * 6))
mask = Image.composite(mask, Image.new("L", im.size), ImageChops.subtract(r, g).point(lambda v: 255 if v < 6 else 0))
# Son karede parlama taşın çerçevesine kadar girer; orada eşik daha geniştir.
wide = Image.composite(ImageChops.subtract(g, b).point(lambda v: max(0, min(255, (v - 30) * 9))), Image.new("L", im.size), ImageChops.subtract(r, g).point(lambda v: 255 if v < 95 else 0))
last = (im.width * 3 // 4, 0, im.width, im.height)
mask.paste(ImageChops.lighter(mask, wide).crop(last), last)
if mask.getextrema()[1] > 90 and max(ImageChops.subtract(g, r).getextrema()) > 20:
    red = Image.merge("RGB", (ImageChops.lighter(r, g), g.point(lambda v: v // 6), g.point(lambda v: v // 3)))
    fixed = Image.composite(red, im.convert("RGB"), mask)
    fixed.putalpha(a)
    fixed.save(moon, optimize=True)
print("kuleler paketlendi")
