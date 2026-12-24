"""Build a centered, trimmed PixiJS atlas from a Google Flow clip."""
import argparse
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile
import sys

from PIL import Image, ImageChops


def key(frame, args):
    red, green, blue = frame.convert("RGB").split()
    if args.mode == "additive":
        # Straight alpha: undo premultiplication so soft glows are not dimmed twice.
        rgba = bytearray()
        for r, g, b in frame.convert("RGB").get_flattened_data() if hasattr(Image.Image, "get_flattened_data") else frame.convert("RGB").getdata():
            m = max(r, g, b)
            if m <= args.threshold:
                rgba.extend((0, 0, 0, 0))
            elif args.neutral:
                rgba.extend((255, 255, 255, m))
            else:
                rgba.extend((round(255*r/m), round(255*g/m), round(255*b/m), m))
        return Image.frombytes("RGBA", frame.size, bytes(rgba))
    other = ImageChops.lighter(red, blue)
    dominance = ImageChops.subtract(green, other)
    alpha = dominance.point(lambda x: max(0, min(255, (args.key_green-x)*255/(args.key_green-30))))
    green = ImageChops.darker(green, other.point(lambda x: min(255, x+8)))
    return Image.merge("RGBA", (red, green, blue, alpha))


def run(a):
    exe = shutil.which("ffmpeg")
    if not exe:
        raise RuntimeError("FFmpeg bulunamadı. ffmpeg komutunu PATH'e ekleyin.")
    if not a.input.is_file() or a.start < 0 or (a.end is not None and a.end <= a.start):
        raise ValueError("Girdi dosyası veya zaman aralığı geçersiz.")
    if not (8 <= a.size <= 2048 and 0 < a.fps <= 120 and 0 <= a.threshold < 255):
        raise ValueError("Boyut, FPS veya alfa eşiği sınır dışında.")
    if a.play_fps is not None and not 0 < a.play_fps <= 120:
        raise ValueError('Geçersiz oynatma hızı.')
    if a.frames is not None and not 1 <= a.frames <= 256:
        raise ValueError("Kare sayısı 1 ile 256 arasında olmalı.")
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        args = [exe, "-hide_banner", "-loglevel", "error", "-ss", str(a.start), "-i", str(a.input)]
        if a.end is not None:
            args += ["-t", str(a.end-a.start)]
        args += ["-an", "-vf", f"fps={a.fps},scale={a.size}:{a.size}:force_original_aspect_ratio=decrease:flags=lanczos",
                 "-frames:v", "257", str(base/"%05d.png")]
        subprocess.run(args, check=True)
        files = sorted(base.glob("*.png"))
        if not files or len(files) > 256:
            raise ValueError("1–256 kaynak kare gerekiyor. Süreyi veya --fps değerini değiştirin.")
        if a.frames:
            if a.frames > len(files):
                raise ValueError("--frames için yeterli kaynak kare yok.")
            files = [files[i*len(files)//a.frames] for i in range(a.frames)]
        bounds = []
        for i, path in enumerate(files):
            with Image.open(path) as raw:
                im = key(raw, a)
            canvas = Image.new("RGBA", (a.size, a.size))
            canvas.paste(im, ((a.size-im.width)//2, (a.size-im.height)//2))
            box = canvas.getchannel("A").point(lambda x: 255 if x>a.threshold else 0).getbbox()
            if box:
                bounds.append(box)
            canvas.save(base/f"k{i}.png")
        if not bounds:
            raise ValueError("Görünür piksel bulunamadı.")
        # One union crop preserves the source pivot, including empty VFX frames.
        x, y = min(r[0] for r in bounds), min(r[1] for r in bounds)
        w = max(r[2] for r in bounds)-x
        h = max(r[3] for r in bounds)-y
        n = len(files)
        cols = max(1, min(n, round(math.sqrt(n*(h+4)/(w+4)))))
        rows = math.ceil(n/cols)
        width, height = cols*(w+4), rows*(h+4)
        if max(width, height)>8192:
            raise ValueError("Atlas 8192 pikseli aşıyor. --size veya kare sayısını azaltın.")
        sheet = Image.new("RGBA", (width, height))
        frames = {}
        for i in range(n):
            dx, dy = i%cols*(w+4)+2, i//cols*(h+4)+2
            with Image.open(base/f"k{i}.png") as im:
                sheet.paste(im.crop((x, y, x+w, y+h)), (dx, dy))
            frames[f"frame_{i:04}"] = dict(frame=dict(x=dx,y=dy,w=w,h=h), rotated=False, trimmed=True,
                 spriteSourceSize=dict(x=x,y=y,w=w,h=h), sourceSize=dict(w=a.size,h=a.size),
                 anchor=dict(x=.5,y=.5))
        meta = dict(image="sheet.png", format="RGBA8888", size=dict(w=width,h=height), scale="1",
                    fps=a.play_fps or a.fps, mode=a.mode)
        atlas = dict(frames=frames, animations={"default":list(frames)}, meta=meta)
        a.out.mkdir(exist_ok=True, parents=True)
        sheet.save(a.out/"sheet.tmp.png")
        (a.out/"sheet.tmp.png").replace(a.out/"sheet.png")
        temp = a.out/"atlas.tmp.json"
        temp.write_text(json.dumps(atlas, indent=2), encoding="utf-8")
        temp.replace(a.out/"atlas.json")
        print(f"{n} kare | {width} x {height} | {a.out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--mode", choices=["chroma", "additive"], required=True)
    parser.add_argument("--start", type=float, default=0)
    parser.add_argument("--end", type=float)
    parser.add_argument("--fps", type=float, default=24)
    parser.add_argument("--frames", type=int)
    parser.add_argument("--play-fps", type=float)
    parser.add_argument("--size", type=int, default=256)
    parser.add_argument("--threshold", type=int, default=9)
    parser.add_argument("--key-green", type=int, default=155, choices=range(31,256), metavar="31..255")
    parser.add_argument("--neutral", action="store_true", help="Use a white additive sprite for runtime tinting.")
    try:
        run(parser.parse_args())
    except (ValueError, RuntimeError, OSError, subprocess.CalledProcessError) as e:
        sys.exit(str(e))
