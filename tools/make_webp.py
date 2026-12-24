"""Her tema atlasının yanına sheet.webp üretir (proje kökünden, Pillow ile).

Tek dosyalık derleme webp'yi gömer, sheet.png kayıpsız kaynak olarak kalır.
Yalnızca değişen sheet.png dosyalarını yeniden çevirir; tests/assets.test.ts eski kalanı yakalar.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import json
from PIL import Image


def convert(png):
    data = png.read_bytes()
    slot, mark = png.parent.relative_to(root).as_posix(), sha256(data).hexdigest()[:16]
    if old.get(slot) == mark and png.with_suffix(".webp").exists():
        return slot, mark
    Image.open(png).convert("RGBA").save(png.with_suffix(".webp"), quality=90, alpha_quality=100, method=6)
    return slot, mark


root = Path("public/assets/themes")
index = Path("tools/webp-sources.json")
old = json.loads(index.read_text("utf-8")) if index.exists() else {}
if __name__ == "__main__":
    files = sorted(root.glob("*/*/sheet.png"))
    with ThreadPoolExecutor(4) as pool:
        made = dict(pool.map(convert, files))
    index.write_text(json.dumps(made, indent=0) + "\n", "utf-8")
    size = lambda ext: sum(p.stat().st_size for p in root.glob(f"*/*/sheet.{ext}")) / 1e6
    print(len(made), "atlas, png %.1f MB, webp %.1f MB" % (size("png"), size("webp")))
