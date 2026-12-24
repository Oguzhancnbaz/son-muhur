import { AnimatedSprite, Spritesheet, Texture } from "pixi.js";
import { type Theme, root } from "../themes/theme";
declare const __FLOW__: Record<string,{json:unknown;png:string}>;
export const embedded = __FLOW__;
const local = new Map<string, { json: File; png: File }>();
export class Atlases {
  clips = new Map<
    string,
    { sprite: AnimatedSprite; fps: number; sheet: Spritesheet }
  >();
  dead = false;
  async load(key: string, path: string) {
    const pair = local.get(path);
    const built = location.protocol === "file:" ? embedded[path] : undefined;
    if (
      (!pair && !built && location.protocol === "file:") ||
      this.dead ||
      this.clips.has(key)
    )
      return;
    try {
      const url = new URL(path, location.href);
      let json = pair
        ? JSON.parse(await pair.json.text())
        : built?.json;
      if (!json) {
        const res = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
        if (
          !res.ok ||
          !(res.headers.get("content-type") || "").includes("json")
        ) {
          void res.body?.cancel();
          return;
        }
        json = await res.json();
      }
      if (!json.frames || !json.meta?.image || this.dead) return;
      const img = new Image();
      const png = new URL(json.meta.image, url);
      png.searchParams.set("v", String(Date.now()));
      img.src = pair ? URL.createObjectURL(pair.png) : built?.png ?? png.href;
      try {
        await img.decode();
      } finally {
        if (pair) URL.revokeObjectURL(img.src);
      }
      if (this.dead) return;
      const tex = Texture.from(img, true),
        sheet = new Spritesheet(tex, json);
      // Namlular çok küçük çizilir; ara boyutlar ince kirişlerin tırtıklanmasını önler.
      if (key === "turret") tex.source.autoGenerateMipmaps = true;
      try {
        await sheet.parse();
        const frames =
          sheet.animations.default ?? Object.values(sheet.textures);
        if (!frames.length || this.dead || this.clips.has(key)) {
          sheet.destroy(true);
          return;
        }
        this.clips.set(key, {
          sprite: new AnimatedSprite({ textures: frames, autoUpdate: false }),
          fps: json.meta.fps || 24,
          sheet,
        });
        window.dispatchEvent(
          new CustomEvent("atlas-ready", {
            detail: { key, frames: frames.length },
          }),
        );
      } catch {
        sheet.destroy(true);
      }
    } catch {
      /* Unavailable slots keep their procedural art. */
    }
  }
  async attach(t: Theme, key: string, files: File[]) {
    const json = files.find((x) => x.name === "atlas.json"),
      png = files.find((x) => x.name === "sheet.png");
    if (!json || !png || !t.assets[key] || this.dead) return false;
    const path = root(t) + t.assets[key];
    const previous = local.get(path);
    const pending = new Atlases();
    local.set(path, { json, png });
    await pending.load(key, path);
    const replacement = pending.clips.get(key);
    if (!replacement || this.dead) {
      pending.destroy();
      if (previous) local.set(path, previous);
      else local.delete(path);
      return false;
    }
    const old = this.clips.get(key);
    this.clips.set(key, replacement);
    pending.clips.clear();
    old?.sprite.destroy();
    old?.sheet.destroy(true);
    return true;
  }
  scan(t: Theme) {
    for (const [k, path] of Object.entries(t.assets))
      if (path) this.load(k, root(t) + path);
  }
  get(key: string, time: number, once = false) {
    const clip = this.clips.get(key);
    if (!clip) return;
    const s = clip.sprite,
      n = Math.floor(time * clip.fps);
    s.gotoAndStop(once ? Math.min(s.totalFrames - 1, n) : n % s.totalFrames);
    return s.texture;
  }
  destroy() {
    this.dead = true;
    for (const { sprite, sheet } of this.clips.values()) {
      sprite.destroy();
      sheet.destroy(true);
    }
    this.clips.clear();
  }
}
