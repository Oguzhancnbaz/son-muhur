import { camera, fieldZoom } from "./camera";
import { drawCastle } from "./castle";
import { drawPower } from "./powerFx";
import { legacyOn } from "../core/legend";
import { troopRank } from "../core/mastery";
import {ELITE_AFFIXES} from "../data/elites";
const eliteColors=new Map<string,number>(ELITE_AFFIXES.map(e=>[e.id,parseInt(e.colorHex.slice(1),16)]));
import { getV9Archetype, getV9Boss, type V9Silhouette } from "../data/v9Enemies";
import { getCosmetic, type CrestStyle } from "../data/cosmetics";
import { BiomeLayer, type ArenaFeature, type ArenaFeatureKind, type BiomeKey } from "./biomeLayer";
import { Sanctum, troopArt } from "./sanctum";
const REALM_SIX_COLORS = [0x8d58f5, 0x4fd889, 0x6ad8ff, 0xff6e30, 0xdca84c, 0xb46bff] as const;
function drawCosmeticCrest(
  style: CrestStyle,
  accent: number,
  ringCol: number,
  time: number,
  top: Batch,
  art: Record<string, Texture>,
  glow: boolean,
  ink: boolean,
  comfort: boolean,
) {
  const aScale = comfort ? 0.52 : ink ? 0.58 : 0.82;
  const g = glow && !comfort && !ink;
  top.sprite(art.ring, 0, 0, 118, 118, time * 0.18, ringCol, 0.55 * aScale, g);
  if (style === "obsidian") {
    top.sprite(art.halo, 0, 0, 146, 146, -time * 0.16, accent, 0.45 * aScale, g);
    for (let i = 0; i < 4; i++) {
      const ang = time * 0.42 + (i * Math.PI) / 2;
      top.sprite(art.shard, Math.cos(ang) * 62, Math.sin(ang) * 62, 8, 18, ang, accent, 0.82 * aScale, g);
    }
  } else if (style === "thorn") {
    top.sprite(art.ring, 0, 0, 136, 136, -time * 0.25, accent, 0.5 * aScale, g);
    for (let i = 0; i < 6; i++) {
      const ang = -time * 0.3 + (i * Math.PI) / 3;
      top.sprite(art.shard, Math.cos(ang) * 60, Math.sin(ang) * 60, 7, 15, ang + 0.5, ringCol, 0.78 * aScale, g);
    }
  } else if (style === "glacier") {
    top.sprite(art.halo, 0, 0, 140, 140, time * 0.12, ringCol, 0.48 * aScale, g);
    for (let i = 0; i < 6; i++) {
      const ang = time * 0.2 + (i * Math.PI) / 3;
      top.sprite(art.shard, Math.cos(ang) * 64, Math.sin(ang) * 64, 6, 17, ang + Math.PI / 2, accent, 0.84 * aScale, g);
    }
  } else if (style === "ember") {
    const p = 0.5 + 0.5 * Math.sin(time * 3.8);
    top.sprite(art.flare, 0, 0, 165 + 16 * p, 165 + 16 * p, 0, accent, 0.26 * aScale, g);
    for (let i = 0; i < 4; i++) {
      const ang = time * 0.55 + (i * Math.PI) / 2;
      top.sprite(art.shard, Math.cos(ang) * 60, Math.sin(ang) * 60, 9, 19, ang, ringCol, 0.8 * aScale, g);
    }
  } else if (style === "brass") {
    for (let i = 0; i < 8; i++) {
      const ang = time * 0.4 + (i * Math.PI) / 4;
      top.sprite(Texture.WHITE, Math.cos(ang) * 60, Math.sin(ang) * 60, 10, 3.5, ang, accent, 0.78 * aScale, g);
    }
    top.sprite(art.ring, 0, 0, 134, 134, -time * 0.3, ringCol, 0.62 * aScale, g);
  } else if (style === "void") {
    top.sprite(art.ring, 0, 0, 142, 142, -time * 0.38, accent, 0.56 * aScale, g);
    for (let i = 0; i < 3; i++) {
      const ang = time * 0.48 + (i * Math.PI * 2) / 3;
      top.sprite(art.shard, Math.cos(ang) * 63, Math.sin(ang) * 63, 9, 20, ang + 0.6, ringCol, 0.82 * aScale, g);
    }
  } else {
    // seal (Son Mühür / Kadim Mimar)
    top.sprite(art.halo, 0, 0, 150, 150, time * 0.14, accent, 0.58 * aScale, g);
    top.sprite(art.ring, 0, 0, 138, 138, -time * 0.22, ringCol, 0.66 * aScale, g);
    for (let i = 0; i < 6; i++) {
      const ang = time * 0.28 + (i * Math.PI) / 3;
      top.sprite(art.shard, Math.cos(ang) * 66, Math.sin(ang) * 66, 6.5, 14, ang + Math.PI / 2, REALM_SIX_COLORS[i], 0.8 * aScale, g);
    }
  }
}
function mapArenaFeatureKind(kind: string): ArenaFeatureKind | null {
  if (kind === "portal") return "portal";
  if (kind === "power_zone") return "power_zone";
  if (kind === "hazard_ground" || kind === "hazard") return "hazard";
  if (kind === "ancient_pylon" || kind === "pylon") return "pylon";
  if (kind === "resource_node" || kind === "resource") return "resource";
  return null;
}
function drawSilhouetteAccent(
  sil: V9Silhouette,
  x: number,
  y: number,
  r: number,
  color: number,
  time: number,
  front: Batch,
  art: Record<string, Texture>,
  glow: boolean,
) {
  if (sil === "crystal") {
    for (let i = 0; i < 4; i++) {
      const ang = time * 0.65 + (i * Math.PI) / 2;
      front.sprite(art.shard, x + Math.cos(ang) * r * 1.12, y + Math.sin(ang) * r * 1.12, 7, 15, ang + Math.PI / 2, color, 0.85, glow);
    }
  } else if (sil === "hex") {
    front.sprite(art.halo, x, y, r * 2.65, r * 2.65, time * 0.4, color, 0.56, glow);
  } else if (sil === "diamond") {
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      front.sprite(art.shard, x + Math.cos(ang) * r * 0.95, y + Math.sin(ang) * r * 0.95, 5, 16, ang, color, 0.8, glow);
    }
  } else if (sil === "crescent") {
    for (const d of [-1, 1]) {
      const ang = Math.atan2(y, x) + d * 0.95;
      front.sprite(art.shard, x + Math.cos(ang) * r * 1.05, y + Math.sin(ang) * r * 1.05, 8, 22, ang, color, 0.82, glow);
    }
  } else if (sil === "gear") {
    for (let i = 0; i < 6; i++) {
      const ang = time * 1.2 + (i * Math.PI) / 3;
      front.sprite(Texture.WHITE, x + Math.cos(ang) * r * 1.08, y + Math.sin(ang) * r * 1.08, 9, 3.2, ang, color, 0.84, glow);
    }
  } else if (sil === "eye") {
    front.sprite(art.ring, x, y, r * 2.35, r * 1.45, 0, color, 0.72, glow);
    front.sprite(art.flare, x, y, r * 1.2, r * 1.2, 0, color, 0.48, glow);
  } else if (sil === "crown") {
    for (let i = -1; i <= 1; i++) {
      front.sprite(art.shard, x + i * r * 0.52, y - r * (i === 0 ? 1.32 : 1.1), 8, i === 0 ? 18 : 13, i * 0.28, color, 0.92, glow);
    }
  } else {
    // serpent
    const outAng = Math.atan2(y, x);
    for (let j = 1; j <= 3; j++) {
      const sway = Math.sin(time * 5 + j * 1.3) * r * 0.28;
      const dist = r * (0.7 + j * 0.48);
      front.sprite(
        art.flare,
        x + Math.cos(outAng) * dist - Math.sin(outAng) * sway,
        y + Math.sin(outAng) * dist + Math.cos(outAng) * sway,
        r * (1.25 - j * 0.22),
        r * (1.25 - j * 0.22),
        0,
        color,
        0.58 - j * 0.14,
        glow,
      );
    }
  }
}
import {
  Application,
  Container,
  Sprite,
  Particle,
  ParticleContainer,
  Texture,
  Rectangle,
} from "pixi.js";
import { handheld, relief, settings as opts, level, renderScale } from "../themes/options";
import { hues } from "../core/expansion";
import {landscape} from "./seal";
import { AdvancedBloomFilter } from "pixi-filters";
import { Game, T, D } from "../core/game";
import { themes, type Theme } from "../themes/theme";
import { paint } from "../themes/painter";
import { Effects, clipTime } from "../vfx/fx";
import type { Kind } from "../entities";
import { attackPose, wholeDeath, pieceDeath, newPiece, DEATH, FALL_TIME } from "./pose";
import { shader } from "../vfx/shaders";
import { Atlases } from "./atlas";
import { Motion } from "./motion";
import { drawSoldier, drawSoldierShot } from "./soldiers";
import { soldiersOf } from "../data/soldiers";
import { arriveOf, barrelTint, damageOf, drawBody, drawEvolve, drawMuzzle, drawSmoke, drawUpgrade, gunPose, hitOffset, liftOf } from "./towerFx";
import { shrines } from "../core/shrines";
/** Hasar sayısındaki harflerin genişliği; virgül ve r dar, M geniştir. */
const glyphWidth = (c: string) => (c === "," ? 7 : c === "r" ? 9 : c === "M" ? 18 : c === "B" ? 15 : 13);
const still = matchMedia("(prefers-reduced-motion: reduce)");
/** Halkanın çizim alanı gövdeninkinden bu kadar geniştir (tools/towers/towers.js). */
const ROTOR_SCALE = 1.36 / 1.2,
  GUN_PIVOT = 0.225;
const isStaged = (clip?: { sheet: { data: { meta: object } } }) => !!clip && "stages" in clip.sheet.data.meta;
const white = 0xffffff,
  red = 0xff5566;
const flash = shader(false),
  mask = shader(true);
const toNum = (str: string) => parseInt(str.slice(1), 16);
export const shared = new Atlases();
export function scanShared() {
  for (const k of ["impact", "death", "ring", "mote", "gold"])
    shared.load(k, "./assets/shared/vfx/" + k + "/atlas.json");
}
const BOSS_ART = ["guard", "queen", "king", "dragon", "eye", "lord", "guard", "queen", "king", "lord"];
/** Atlas yüklenmediyse kullanılan yedek çizim. */
const bodyArt = (kind: Kind, boss: number) =>
  kind === "boss"
    ? BOSS_ART[boss]
    : kind === "treasure"
      ? "chest"
      : kind === "shielder"
        ? "tank"
        : kind === "splitter" || kind === "dasher"
          ? "swarm"
          : kind;
const slices = new WeakMap<Texture, Texture[]>();
/** Dokuyu n×n parçaya böler; kare başına bir kez üretilir. */
function cutTexture(tex: Texture, n: number) {
  let list = slices.get(tex);
  if (list?.length !== n * n) {
    const { x, y, width, height } = tex.frame,
      w = width / n,
      h = height / n;
    list = Array.from(
      { length: n * n },
      (_, i) =>
        new Texture({
          source: tex.source,
          frame: new Rectangle(x + (i % n) * w, y + Math.floor(i / n) * h, w, h),
        }),
    );
    slices.set(tex, list);
  }
  return list;
}
const shade = (tint: number, light: number) =>
  (Math.round(((tint >> 16) & 255) * light) << 16) |
  (Math.round(((tint >> 8) & 255) * light) << 8) |
  Math.round((tint & 255) * light);
const piece = newPiece();
class Batch {
  root = new Container();
  items: Sprite[] = [];
  count = 0;
  sprite(
    tex: Texture,
    x: number,
    y: number,
    w: number,
    h = w,
    angle = 0,
    tint = white,
    alpha = 1,
    add = false,
  ) {
    let s = this.items[this.count];
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5);
      this.root.addChild(s);
      this.items.push(s);
    }
    this.count++;
    s.visible = true;
    s.anchor.set(0.5);
    s.texture = tex;
    s.position.set(x, y);
    s.setSize(w, h);
    s.rotation = angle;
    s.tint = tint;
    s.alpha = Math.min(1, Math.max(0, alpha));
    s.blendMode = add ? "add" : "normal";
    if (s.filters) s.filters = null;
    return s;
  }
  finish() {
    for (
      let i = this.count;
      i < this.items.length && this.items[i].visible;
      i++
    )
      this.items[i].visible = false;
    this.count = 0;
  }
}
class Scene {
  root = new Container();
  field = new Container();
  base = new Batch();
  tower = new Batch();
  front = new Batch();
  particles = new ParticleContainer({
    dynamicProperties: {
      vertex: true,
      rotation: true,
      color: true,
      position: true,
    },
  });
  labels = new Batch();
  motes: Particle[] = [];
  art: Record<string, Texture>;
  atlas = new Atlases();
  bloom: AdvancedBloomFilter;
  private sanctum: Sanctum;
  private biomeLayer = new BiomeLayer();
  constructor(public theme: Theme) {
    this.sanctum = new Sanctum(theme);
    this.art = paint(theme);
    this.atlas.scan(theme);
    this.root.addChild(this.field);
    this.biomeLayer.root.visible = false;
    this.field.addChild(
      this.base.root,
      this.biomeLayer.root,
      this.tower.root,
      this.front.root,
      this.particles,
      this.labels.root,
    );
    this.bloom = new AdvancedBloomFilter({
      threshold: 0.6,
      bloomScale: theme.vfx.bloom,
      blur: 3,
      quality: 2,
    });
    // Kule ekranla aynı çözünürlükte çizilir; varsayılan 1× telefonda tırtık bırakıyordu.
    this.bloom.resolution = "inherit";
    if (theme.vfx.bloom) this.tower.root.filters = [this.bloom];
    this.particles.blendMode = theme.vfx.pattern === "paper" ? "normal" : "add";
  }
  draw(g: Game, f: Effects, w: number, h: number, menu: boolean) {
    const t = this.theme,
      v = t.vfx,
      p = toNum(v.primary),
      a = toNum(v.accent),
      ink = v.pattern === "paper",
      time = f.time;
    const aura = opts.aura ? hues[opts.aura - 1] : white,
      power = !menu && g.rank ? hues[g.element] : p;
    this.bloom.bloomScale = v.bloom * level("bloom");
    flash.resources.fx.uniforms.uStep = level("flash") * (ink ? 0.4 : 1);
    const colors = [p, a, ink ? 0x211912 : white, ink ? a : red],
      glow = !ink,
      art = this.art,
      atlas = this.atlas;
    const base = this.base,
      front = this.front,
      top = this.tower,
      small = w / h < 0.91;
    const zoom = menu
      ? small
        ? Math.min(w / 324, h / 668)
        : Math.min(h / 386, w / 633)
      : fieldZoom(w, h);
    const x = menu ? (small ? w * 0.5 : w * 0.704) : w * 0.5,
      y = menu ? (small ? h * 0.278 : h * 0.49) : h * 0.5;
    this.field.position.set(
      x + f.dx * v.shake * level("shake"),
      y + f.dy * v.shake * level("shake"),
    );
    this.field.scale.set(zoom);
    const fieldSize = Math.max(1792, (w / zoom) * 1.02, (h / zoom) * 1.02);
    base.sprite(atlas.get("ground", time) ?? art.ground, 0, 0, fieldSize);
    if (!atlas.clips.has("ground")) this.sanctum.draw(base,art,w,h,x,y,zoom,time,menu,g.stage,g.stress);
    if (!menu) {
      const heavyLoad = g.stress || g.mobs.active.length > 240;
      const activeBiome = ((g as unknown as { activeBiome?: string }).activeBiome || "") as BiomeKey | "";
      if (activeBiome) {
        this.biomeLayer.root.visible = true;
        if (this.biomeLayer.biome !== activeBiome) this.biomeLayer.setBiome(activeBiome, ink);
        this.biomeLayer.update(time, 0, { ink, stress: heavyLoad });
        const rawFeat = (g as unknown as { activeArenaFeature?: unknown }).activeArenaFeature;
        const feats = Array.isArray(rawFeat) ? rawFeat : rawFeat ? [rawFeat] : [];
        this.biomeLayer.beginFeatures();
        for (const item of feats) {
          if (!item || typeof item !== "object") continue;
          const rec = item as Record<string, unknown>;
          const mapped = mapArenaFeatureKind(String(rec.kind || ""));
          if (!mapped) continue;
          const feat: ArenaFeature = {
            kind: mapped,
            x: typeof rec.x === "number" ? rec.x : 0,
            y: typeof rec.y === "number" ? rec.y : -190,
            r: typeof rec.r === "number" ? rec.r : 46,
            progress: typeof rec.progress === "number" ? rec.progress : undefined,
            active: rec.active !== false,
            color: typeof rec.color === "number" ? rec.color : undefined,
          };
          this.biomeLayer.renderArenaFeature(feat, time);
        }
        this.biomeLayer.endFeatures();
      } else {
        this.biomeLayer.root.visible = false;
        landscape(base,art,t,g,time);
      }
      base.sprite(
        art.ring,
        0,
        0,
        g.range * 2.12,
        g.range * 2.12,
        time * 0.011,
        p,
        ink ? 0.25 : 0.22,
        glow,
      );
      for (const q of f.pool.active)
        if (q.type === "decal")
          base.sprite(
            art.decal,
            q.x,
            q.y,
            q.size,
            q.size,
            q.x,
            ink ? a : 0x0c0513,
            0.63 * (1 - q.age / q.ttl),
          );
    }
    const echoReady =
      !menu && g.link.remaining > 0 && !g.link.echoed && g.burst <= 0;
    const echoPulse = 0.5 + 0.5 * Math.sin(time * 9);
    if (!menu) {
      if (g.directionalWave) {
        const wa = g.waveAngle,
          rimR = Math.max(352, g.range + 30),
          halfSpan = 0.68,
          segs = 11,
          warnCol = ink ? a : 0xff5a3d,
          warnPulse = 0.55 + 0.45 * Math.sin(time * 6.5);
        base.sprite(
          art.flare,
          Math.cos(wa) * (rimR + 10),
          Math.sin(wa) * (rimR + 10),
          220,
          220,
          0,
          warnCol,
          (ink ? 0.14 : 0.28) * warnPulse,
          glow,
        );
        for (let i = 0; i < segs; i++) {
          const frac = (i / (segs - 1)) * 2 - 1;
          const ang = wa + frac * halfSpan;
          const fade = Math.cos(frac * Math.PI * 0.5);
          const segLen = ((halfSpan * 2 * rimR) / segs) * 1.15;
          base.sprite(
            Texture.WHITE,
            Math.cos(ang) * rimR,
            Math.sin(ang) * rimR,
            segLen,
            5.5,
            ang + Math.PI / 2,
            warnCol,
            (0.28 + 0.58 * warnPulse) * fade,
            glow,
          );
          base.sprite(
            Texture.WHITE,
            Math.cos(ang) * (rimR + 11),
            Math.sin(ang) * (rimR + 11),
            segLen * 0.9,
            2.2,
            ang + Math.PI / 2,
            ink ? 0x211912 : 0xffc266,
            (0.2 + 0.45 * warnPulse) * fade,
            glow,
          );
        }
        for (let i = -2; i <= 2; i++) {
          const ang = wa + i * 0.27;
          const shift = (time * 36 + Math.abs(i) * 7) % 18;
          const sr = rimR - 14 - shift;
          const fade = 1 - Math.abs(i) * 0.16;
          front.sprite(
            art.shard,
            Math.cos(ang) * sr,
            Math.sin(ang) * sr,
            9,
            22,
            ang - Math.PI / 2,
            i === 0 ? (ink ? warnCol : 0xffdd88) : warnCol,
            (0.4 + 0.5 * (1 - shift / 18)) * fade,
            glow,
          );
        }
      }
      const l = g.link;
      for (const [i, node] of shrines.entries()) {
        const { x, y, color } = node;
        const on = l.index === i && l.remaining > 0;
        const ready = l.cooldown <= 0 && g.phase === "battle" && g.silence <= 0;
        const angle = Math.atan2(y, x),
          len = Math.hypot(x, y);
        if (on) {
          base.sprite(
            Texture.WHITE,
            x / 2,
            y / 2,
            len,
            2 * D.shrines.lineWidth,
            angle,
            color,
            (ink ? 0.065 : 0.12) + (echoReady ? 0.06 * echoPulse : 0),
            glow,
          );
          base.sprite(
            Texture.WHITE,
            x / 2,
            y / 2,
            len,
            echoReady ? 3.2 + 1.4 * echoPulse : 2.2,
            angle,
            echoReady && !ink ? white : color,
            echoReady ? 0.72 + 0.28 * echoPulse : 0.78,
            glow,
          );
          for (let j = 0; j < 6; j++) {
            const u = (time * 0.68 + j / 6) % 1;
            base.sprite(
              art.shard,
              x * u,
              y * u,
              6,
              17,
              angle + Math.PI / 2,
              color,
              0.9,
              glow,
            );
          }
        }
        const size = on ? 82 : 69;
        const tex = atlas.get(node.key, time + i);
        base.sprite(
          art.flare,
          x,
          y,
          size * (on && echoReady ? 2.15 + 0.25 * echoPulse : 1.9),
          size * (on && echoReady ? 2.15 + 0.25 * echoPulse : 1.9),
          0,
          color,
          on
            ? echoReady
              ? 0.8 + 0.2 * echoPulse
              : 0.84
            : ready
              ? 0.38
              : 0.11,
          glow,
        );
        if (on && echoReady) {
          front.sprite(
            art.ring,
            x,
            y,
            size * (1.35 + 0.52 * echoPulse),
            size * (1.35 + 0.52 * echoPulse),
            -time * 1.1,
            ink ? color : white,
            0.45 + 0.5 * echoPulse,
            glow,
          );
          front.sprite(
            art.ring,
            x,
            y,
            size * (1.15 + 0.22 * (1 - echoPulse)),
            size * (1.15 + 0.22 * (1 - echoPulse)),
            time * 0.9,
            0xffe066,
            0.55 + 0.35 * echoPulse,
            glow,
          );
        }
        base.sprite(
          art.ring,
          x,
          y,
          size * 1.22,
          size * 1.22,
          time * (on ? 0.55 : 0.09),
          color,
          on ? 0.9 : 0.45,
          glow,
        );
        base.sprite(
          tex ?? art.halo,
          x,
          y,
          size,
          size,
          0,
          tex ? white : color,
          on || ready ? 1 : 0.55,
        );
        if (!tex) base.sprite(art.shard, x, y, 21, 34, 0, color, 0.94);
      }
    }
    const stage = menu ? 3 : g.stage;
    if (!menu && g.rank) {
      for (let i = 0; i < g.rank * 2; i++) {
        const rot = time * 0.65 + (i * Math.PI) / g.rank;
        top.sprite(
          art.shard,
          Math.cos(rot) * 47,
          Math.sin(rot) * 47,
          10,
          21,
          rot,
          power,
          0.8,
          glow,
        );
      }
      top.sprite(art.ring, 0, 0, 105, 105, time * 0.14, power, 0.46, glow);
    }
    if (!menu) {
      const intensity =
        0.16 +
        0.04 * Math.sin(time * 3) +
        Math.min(0.32, Math.abs(f.kick) * 0.1);
      base.sprite(
        art.flare,
        0,
        0,
        318,
        318,
        0,
        power,
        intensity * (ink ? 0.35 : 1),
        glow,
      );
      if (g.barrier > 0)
        top.sprite(art.ring, 0, 0, 148, 148, time * 0.4, 0x50beff, 0.8, glow);
      const silenceRem = (g as unknown as { shrineSilenceTimer?: number }).shrineSilenceTimer ?? 0;
      if (silenceRem > 0) {
        const sp = 0.5 + 0.5 * Math.sin(time * 4.5);
        top.sprite(art.ring, 0, 0, 158 + 8 * sp, 158 + 8 * sp, -time * 0.35, 0x8f7aa8, (ink ? 0.55 : 0.68) * (opts.comfort ? 0.7 : 1), false);
      }
      const heatStack = (g as unknown as { stageHeatStack?: number }).stageHeatStack ?? 0;
      if (heatStack > 0.05) {
        top.sprite(art.ring, 0, 0, 114 + heatStack * 20, 114 + heatStack * 20, time * (0.4 + heatStack), 0xff7b3b, (0.28 + 0.36 * heatStack) * (opts.comfort ? 0.65 : 1), glow && !opts.comfort);
      }
      const cosId = (g.save as unknown as { campaign?: { equippedCosmetic?: string } })?.campaign?.equippedCosmetic || "";
      if (cosId) {
        const cos = getCosmetic(cosId);
        if (cos) {
          drawCosmeticCrest(
            cos.crestStyle,
            toNum(cos.towerAccent),
            toNum(cos.ringColor),
            time,
            top,
            art,
            glow,
            ink,
            !!opts.comfort,
          );
        }
      }
      if (echoReady) {
        const ec = shrines[g.link.index]?.color ?? 0xffe066;
        top.sprite(
          art.ring,
          0,
          0,
          126 + 46 * echoPulse,
          126 + 46 * echoPulse,
          -time * 0.85,
          ec,
          0.45 + 0.45 * echoPulse,
          glow,
        );
        top.sprite(
          art.ring,
          0,
          0,
          110 + 18 * echoPulse,
          110 + 18 * echoPulse,
          time * 1.15,
          ink ? a : white,
          0.36 + 0.38 * echoPulse,
          glow,
        );
      }
      if (g.fever > 0) {
        const fFade = Math.min(1, g.fever),
          fPulse = 0.5 + 0.5 * Math.sin(time * 10);
        base.sprite(
          art.flare,
          0,
          0,
          310 + 48 * fPulse,
          310 + 48 * fPulse,
          0,
          0xffd95a,
          (0.36 + 0.14 * fPulse) * fFade * (ink ? 0.45 : 1),
          glow,
        );
        top.sprite(
          art.ring,
          0,
          0,
          196 + 24 * fPulse,
          196 + 24 * fPulse,
          time * 1.4,
          0xffe26b,
          (0.7 + 0.25 * fPulse) * fFade,
          glow,
        );
        top.sprite(
          art.ring,
          0,
          0,
          164 + 14 * (1 - fPulse),
          164 + 14 * (1 - fPulse),
          -time * 1.85,
          ink ? a : 0xff7be5,
          (0.45 + 0.25 * fPulse) * fFade,
          glow,
        );
      }
      if (g.resonanceBuff > 0) {
        const resFade = Math.min(1, g.resonanceBuff),
          resPulse = 0.5 + 0.5 * Math.sin(time * 6);
        base.sprite(
          art.flare,
          0,
          0,
          255 + 24 * resPulse,
          255 + 24 * resPulse,
          0,
          0xffd24a,
          (0.32 + 0.1 * resPulse) * resFade * (ink ? 0.45 : 1),
          glow,
        );
        top.sprite(
          art.halo,
          0,
          0,
          176,
          176,
          -time * 0.36,
          0x9cf4ff,
          0.5 * resFade,
          glow,
        );
        top.sprite(
          art.ring,
          0,
          0,
          156 + 10 * resPulse,
          156 + 10 * resPulse,
          time * 0.55,
          0xffcf40,
          0.8 * resFade,
          glow,
        );
        for (let j = 0; j < 3; j++) {
          const ang = time * 1.35 + (j * 6.283) / 3;
          top.sprite(
            art.shard,
            Math.cos(ang) * 78,
            Math.sin(ang) * 78,
            13,
            28,
            ang,
            0xffe27a,
            0.94 * resFade,
            glow,
          );
        }
      }
      for (let j = 0; j < Math.min(6, g.cards.size); j++) {
        const q = (j * 6.283) / Math.min(6, g.cards.size) + time * 0.95;
        top.sprite(
          art.shard,
          Math.cos(q) * 65,
          Math.sin(q) * 65,
          19,
          19,
          q,
          a,
          0.9,
          glow,
        );
      }
    }
    if (stage >= 2)
      top.sprite(
        art.halo,
        0,
        0,
        menu ? 233 : 163,
        menu ? 233 : 163,
        time * 0.12,
        aura,
        0.92,
      );
    top.sprite(
      art.halo,
      0,
      0,
      menu ? 185 : 135,
      menu ? 185 : 135,
      -time * 0.16,
      aura,
      0.86,
    );
    // Kule canlandırmaları: menüde, yük testinde ve göz konforunda kapalı.
    const lively = !menu && !g.stress && !opts.comfort && !still.matches && g.phase !== "lost",
      state = f.tower,
      towerClip = atlas.clips.get("tower"),
      // Yeni kuleler: atlasın her karesi bir evrim kademesidir (tools/towers).
      staged = !opts.body && isStaged(towerClip),
      tier = Math.max(0, Math.min(3, stage)),
      runes = !staged && this.theme.id === "obsidian_arcane" && !menu && !opts.body,
      lift = lively ? liftOf(state.evolve) : 0,
      arrive = lively ? arriveOf(state.evolve) : 0;
    // Ana temanın rünleri boşuna dönmez: şok dalgasının doluluğunu gösterir.
    const foundation =
      !opts.body &&
      atlas.get("tower", staged ? tier + 0.5 : runes && towerClip ? (Math.min(7, Math.floor(state.charge * 8)) + 0.5) / towerClip.fps : time);
    if(!menu && stage>0 && !staged){
      for(const sign of [-1,1]){
        for(const row of stage===3?[-1,1]:[0]){
          const spread=1+arrive*1.6,x=sign*(stage===3?57:61)*spread,y=row*39*spread;
          const w=stage===1?46:62;
          top.sprite(foundation || art.tower,x,y,w,w,sign*.2);
          top.sprite(art.armor,x,y,w*.96,w*.96,Math.PI/4);
          top.sprite(art.heart,x,y,w*.48,w*.48,time*.3,aura);
        }
      }
    }
    const bodyTex = foundation || (opts.body ? art["body" + opts.body] : art.tower),
      bodySize = staged ? (menu ? 226 : 190 + tier * 6) : foundation ? (menu ? 199 : 166 + stage * 9) : menu ? 157 : 132+stage*8;
    const charge = menu ? 0.6 : state.charge,
      burstFlash = !menu && state.ready < 0.5 ? 1 - state.ready / 0.5 : 0;
    if (staged) {
      const ring = atlas.get("rotor", tier + 0.5),
        spin = opts.comfort || still.matches ? 0 : time * 0.11 * (this.theme.id.length % 2 ? 1 : -1),
        d = bodySize * ROTOR_SCALE * (1 + lift * 0.7 + burstFlash * 0.09);
      if (ring) top.sprite(ring, 0, 0, d, d, spin, white, 1 - lift * 0.6);
    }
    if (lift) {
      const parts = cutTexture(bodyTex, 4),
        d = bodySize / 4;
      for (let i = 0; i < 16; i++) {
        const col = (i % 4) - 1.5,
          row = Math.floor(i / 4) - 1.5,
          wild = Math.sin(i * 78.2 + 2.1);
        top.sprite(parts[i], col * d * (1 + lift), row * d * (1 + lift), d * (1 + lift * 0.18), d * (1 + lift * 0.18), wild * lift * 0.8);
      }
    } else top.sprite(bodyTex, 0, 0, bodySize);
    if (staged && !lift) {
      // Işık katmanı şok dalgası doldukça parlar.
      const light = atlas.get("towerglow", tier + 0.5),
        breath = charge >= 1 ? 0.14 * Math.sin(time * 4) : 0.05 * Math.sin(time * 1.7);
      if (light && g.phase !== "lost") top.sprite(light, 0, 0, bodySize, bodySize, 0, white, Math.min(1, 0.2 + 0.5 * charge + breath + burstFlash * 0.5), glow);
    }
    if (!staged && stage >= 1 && (!foundation || !menu))
      top.sprite(
        art.armor,
        0,
        0,
        foundation ? 163+stage*9 : menu ? 159 : 138+stage*8,
        foundation ? 163+stage*9 : menu ? 159 : 138+stage*8,
        foundation ? Math.PI/4 : menu ? time * 0.06 : 0,
      );
    if (!menu && !lift && g.phase !== "lost")
      drawBody(top, art, g, state, time, staged ? 166 + tier * 9 : foundation ? bodySize : bodySize * 1.2, g.rank ? power : p, glow, !runes && !staged);
    const aim = menu ? -Math.PI / 2 + Math.sin(time * 0.54) * 0.16 : g.aim;
    const gunTint = lively ? barrelTint(state.heat, g.element) : white;
    const wind = !menu && g.fire > 0 && g.fire < 0.045 ? 1 - g.fire / 0.045 : 0;
    const barrel = atlas.clips.get("turret"),
      posed = !opts.gun && isStaged(barrel),
      // Kanlı Ay'ın orak kolları geniştir: yan namlular küçülür, taşın altında kalmasın diye dışa açılır.
      wing = posed && this.theme.id === "moon" ? { size: 0.66, out: 24, turn: 0.98 } : { size: 1, out: 0, turn: 0.74 };
    // Duruşlu namlularda yan namlular altta kalır.
    for (const i of stage < 2 ? [0] : posed ? [1, 2, 0] : [0, 1, 2]) {
      const ang = aim + (i === 0 ? 0 : i === 1 ? wing.turn : -wing.turn),
        recoil = menu ? 0 : f.kick + wind * 2;
      const size = menu ? 138 : i ? 95 : 120;
      const cycle = menu
        ? (time * 0.42) % 1
        : Math.max(0, Math.min(1, g.fire * g.rate));
      const progress=menu?cycle:cycle>0.86?0.86:cycle>0?1-cycle:0;
      const gun=!opts.gun && barrel && atlas.get("turret",progress*barrel.sprite.totalFrames/barrel.fps,true);
      if (posed) {
        const d = (menu ? 158 : i ? (stage === 3 ? 114 : 96) : 128 + stage * 5) * (i ? wing.size : 1),
          offset = d * GUN_PIVOT + (i ? wing.out : 0) - recoil * 0.5;
        top.sprite(atlas.get("turret", gunPose(cycle) + 0.5)!, Math.cos(ang) * offset, Math.sin(ang) * offset, d, d, ang + Math.PI / 2, gunTint);
      } else if (gun) {
        const height = menu ? 117 : i ? (stage===3?102:80) : 116+stage*5;
        const offset = height * 0.31 - recoil;
        top.sprite(
          gun,
          Math.cos(ang) * offset,
          Math.sin(ang) * offset,
          height * 0.82,
          height,
          ang + Math.PI / 2,
          gunTint,
        );
      } else
        top.sprite(
          opts.gun ? art["gun" + opts.gun] : art.turret,
          -Math.cos(ang) * recoil,
          -Math.sin(ang) * recoil,
          size + recoil,
          size - recoil,
          ang + Math.PI / 2,
          gunTint,
        );
    }
    if (lively) {
      drawMuzzle(top, art, g.element, state.shot, aim, time, glow, g.rank);
      drawUpgrade(top, base, art, g, state, aim, a, glow);
    }
    const heart = !opts.heart && atlas.get("heart", time);
    const beat = 1 + 0.035 * Math.sin(time * 3),
      s = (heart ? (menu ? 94 : 73+stage*3) : menu ? 133 : 78) * beat * (1 + lift * 0.6);
    top.sprite(
      heart || (opts.heart ? art["jewel" + opts.heart] : art.heart),
      0,
      -Math.sin(time * 2.1) * (menu ? 3 : 1.4),
      s + f.kick * 1.8,
      s - f.kick,
    );
    if (wind) {
      const tex = atlas.get("charge", wind * 0.25);
      if (tex) top.sprite(tex, 0, 0, 96);
    }
    if (lively) {
      drawEvolve(front, base, art, state.evolve, power, a, glow);
      const { ruin } = damageOf(g);
      if (ruin) drawSmoke(front, art, ruin, time);
    }
    if (menu)
      drawCastle(base, front, {
        save: g.save, art, time, glow, primary: p, accent: a, calm: opts.comfort || still.matches,
        stone: ink ? 0xd9cdb8 : 0xc6c2d2,
        soldier: (kind, walk) => {
          const key = "ally" + kind,
            clip = atlas.clips.get(key);
          return (clip && atlas.get(key, (walk * 5) / clip.fps)) ?? troopArt(kind);
        },
        boss: (i) => atlas.get("boss" + i, 0) ?? art[bodyArt("boss", i)],
      });
    if (!menu && g.shield > 0)
      front.sprite(art.ring, 0, 0, 121, 121, 0, red, g.shield * 4, glow);
    let mi = 0;
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      col: number,
      alpha = 1,
    ) => front.sprite(Texture.WHITE, x, y, w, h, 0, col, alpha);
    const mote = (
      x: number,
      y: number,
      size: number,
      color: number,
      alpha: number,
      rot: number,
    ) => {
      let m = this.motes[mi];
      if (!m) {
        m = new Particle(art.mote);
        this.motes.push(m);
      }
      this.particles.particleChildren[mi++] = m;
      m.x = x;
      m.y = y;
      m.scaleX = m.scaleY = size / 32;
      m.tint = color;
      m.alpha = alpha;
      m.rotation = rot;
    };
    for (
      let i = 0;
      i < (menu ? 130 : 64) * level("density") * (ink ? 0.45 : 1);
      i++
    ) {
      const rad = menu ? 53 + ((i * 137.51) % 189) : 110 + ((i * 497.2) % 535),
        ang = i * 8.1 + time * 0.035;
      const sx = Math.cos(ang) * rad,
        sy = Math.sin(ang) * rad + Math.sin(i + time) * 6,
        alpha = 0.47 + 0.37 * Math.sin(time * 1.8 + i);
      mote(
        sx,
        sy,
        menu ? 1.5 + (i % 4) : 3 + (i % 6),
        i % 3 ? p : a,
        alpha,
        time + i,
      );
      if (i % 5 === 0)
        front.sprite(
          art.flare,
          sx,
          sy,
          menu ? 11 : 17,
          menu ? 11 : 17,
          0,
          a,
          alpha * 0.42,
          glow,
        );
    }
    if (!menu) {
      const heavyLoad = g.stress || g.mobs.active.length > 240;
      const v9Glow = glow && !opts.comfort;
      const outside=(px:number,py:number,pad:number)=>Math.abs(px)*zoom>w*.5+pad*zoom+32||Math.abs(py)*zoom>h*.5+pad*zoom+32;
      for (const b of g.mobs.active) {
        if(b.kind!=="boss"&&outside(b.x,b.y,110))continue;
        if (!b.live) continue;
        const boss = b.kind === "boss";
        const v9Def = b.archetype ? getV9Archetype(b.archetype) : undefined;
        const v9Boss = boss && b.v9BossId ? getV9Boss(b.v9BossId) : undefined;
        const v9Color = v9Boss
          ? toNum(v9Boss.colorHex)
          : v9Def
            ? toNum(v9Def.colorHex)
            : b.realmTint || 0;
        const key =
          boss && atlas.clips.has("boss" + g.bossIndex)
            ? "boss" + g.bossIndex
            : b.kind;
        const clip = atlas.clips.get(key);
        const custom = !!clip;
        const size =
            b.r * (b.summon ? 2.8 : custom ? (boss ? 4.85 : 5.15-Math.min(.85,Math.max(0,g.mobs.active.length-65)*.008)) : 3.45),
          walk = Math.sin(b.age * b.speed * 0.27 + b.id),
          stretch = 0.063 * walk + Math.max(b.hit, 0) * 3.3;
        const tex =
          clip &&
          atlas.get(
            key,
            custom
              ? clipTime(b) + (b.id % 8) / clip.fps
              : b.age,
          );
        if (custom && !boss && !g.stress)
          base.sprite(
            art.flare,
            b.x,
            b.y,
            size * 1.5,
            size * 1.5,
            0,
            b.kind === "tank"
              ? 0xff8c42
              : b.kind === "ranged"
                ? 0x3defff
                : b.kind === "splitter"
                  ? 0x2ee69c
                  : b.kind === "shielder"
                    ? 0x5ae2ff
                    : b.kind === "dasher"
                      ? 0xff5a2c
                      : b.kind === "treasure"
                        ? 0xffd95a
                        : 0xc989ff,
            0.47,
            glow,
          );
        const specialKind =
          b.kind === "splitter" ||
          b.kind === "shielder" ||
          b.kind === "dasher" ||
          b.kind === "treasure";
        const outAng = Math.atan2(b.y, b.x);
        if (b.kind === "treasure") {
          const tp = 0.5 + 0.5 * Math.sin(time * 9 + b.id);
          base.sprite(
            art.flare,
            b.x,
            b.y,
            size * (1.85 + 0.3 * tp),
            size * (1.85 + 0.3 * tp),
            0,
            0xffd95a,
            (0.62 + 0.26 * tp) * (ink ? 0.55 : 1),
            glow,
          );
          front.sprite(
            art.ring,
            b.x,
            b.y,
            size * (1.28 + 0.2 * tp),
            size * (1.28 + 0.2 * tp),
            time * 1.9,
            0xffcf40,
            0.78 + 0.2 * tp,
            glow,
          );
        }
        if (b.kind === "splitter" && !g.stress) {
          const splitCol = b.splitChild ? 0x8dffcf : 0x2ee69c;
          base.sprite(
            art.flare,
            b.x,
            b.y,
            size * 1.4,
            size * 1.4,
            0,
            splitCol,
            b.splitChild ? 0.28 : 0.42,
            glow,
          );
          if (!b.splitChild) {
            const perp = outAng + Math.PI / 2;
            const sep = b.r * (0.62 + 0.14 * Math.abs(walk));
            for (const d of [-1, 1])
              front.sprite(
                art.shard,
                b.x + Math.cos(perp) * d * sep,
                b.y + Math.sin(perp) * d * sep,
                size * 0.34,
                size * 0.52,
                perp + d * 0.3,
                0x6dffbe,
                0.86,
                glow,
              );
          }
        }
        if (b.kind === "shielder" && !g.stress) {
          const sPulse = 0.5 + 0.5 * Math.sin(time * 4.5 + b.id);
          base.sprite(
            art.flare,
            b.x,
            b.y,
            size * 1.65,
            size * 1.65,
            0,
            0x3ec8ff,
            0.38,
            glow,
          );
          front.sprite(
            art.halo,
            b.x,
            b.y,
            size * 1.28,
            size * 1.28,
            time * 0.6 + b.id,
            0xffd966,
            0.58 + 0.16 * sPulse,
            glow,
          );
          front.sprite(
            art.ring,
            b.x,
            b.y,
            size * (1.2 + 0.08 * sPulse),
            size * (1.2 + 0.08 * sPulse),
            -time * 0.45,
            0x5ae2ff,
            0.56 + 0.22 * sPulse,
            glow,
          );
          if (b.shieldTimer > 0 && b.shieldTimer < 0.65) {
            const u = 1 - b.shieldTimer / 0.65;
            base.sprite(
              art.ring,
              b.x,
              b.y,
              size + u * 120,
              size + u * 120,
              time * 0.8,
              0x6be6ff,
              (1 - u) * 0.72,
              glow,
            );
          }
        }
        if (b.kind === "dasher" && !g.stress) {
          const dashing = b.dashBurst > 0;
          base.sprite(
            art.flare,
            b.x,
            b.y,
            size * (dashing ? 1.8 : 1.35),
            size * (dashing ? 1.8 : 1.35),
            0,
            dashing ? 0xffaa33 : 0xff4722,
            dashing ? 0.62 : 0.34,
            glow,
          );
          if (dashing) {
            for (let j = 1; j <= 3; j++) {
              const dist = b.r * (0.65 + j * 0.58);
              front.sprite(
                art.shard,
                b.x + Math.cos(outAng) * dist,
                b.y + Math.sin(outAng) * dist,
                size * (0.34 - j * 0.06),
                size * (0.78 - j * 0.14),
                outAng + Math.PI / 2,
                j === 1 ? 0xffcf5a : 0xff4d28,
                0.85 - j * 0.2,
                glow,
              );
            }
          } else if (b.dashTimer > 0 && b.dashTimer < 0.55) {
            const warn = 1 - b.dashTimer / 0.55;
            front.sprite(
              art.ring,
              b.x,
              b.y,
              size * (1.35 - warn * 0.4),
              size * (1.35 - warn * 0.4),
              outAng,
              0xff8833,
              0.35 + warn * 0.5,
              glow,
            );
          }
        }
        if(b.elite && !g.stress){
          const c=eliteColors.get(b.affixes[0])??a;
          const diameter=size*1.18;
          base.sprite(art.halo,b.x,b.y,diameter,diameter,time*.5,c,.9,glow);
          for(let i=0;i<b.affixes.length;i++){
            const pos=b.x+(i-(b.affixes.length-1)/2)*10;
            front.sprite(art.shard,pos,b.y-size*.54,10,16,0,eliteColors.get(b.affixes[i])??a,.98,true);
          }
        }
        if (!boss && b.armor > 0)
          front.sprite(
            art.ring,
            b.x,
            b.y,
            size * 1.08,
            size * 1.08,
            time * 0.45 + b.id,
            0x66dcff,
            0.52 + 0.14 * Math.sin(time * 5 + b.id),
            glow,
          );
        const ang = b.angle + walk * 0.066;
        if (boss) {
          const col = v9Color || [
            0xff9628, 0xff2476, 0x56ffaf, 0xff5014, 0x9777ff, 0xd16eff,
            0xfa9b66, 0xec5275, 0x66eaff, 0xecc569,
          ][g.bossIndex];
          this.sanctum.portal(base,b.x,b.y,b.age,col);
          if(b.bossPhase>=2||b.enraged){
            const radius=b.bossPhase===3?187:166;
            base.sprite(art.halo,b.x,b.y,radius,radius,opts.comfort?0:-time*.7,b.enraged?red:col,.82,v9Glow);
            if(b.bossPhase===3)base.sprite(art.ring,b.x,b.y,157,157,0,red,.78,v9Glow);
          }
          base.sprite(art.flare, b.x, b.y, 175, 175, 0, col, 0.42, v9Glow);
          if (b.armor > 0)
            front.sprite(art.halo, b.x, b.y, 147, 147, time * 0.38, col);
          if (b.v9BossId === "rb_final_seal") {
            const fp = 0.5 + 0.5 * Math.sin(time * 3.2);
            base.sprite(art.ring, b.x, b.y, 174 + fp * 14, 174 + fp * 14, time * 0.42, 0xffd56b, opts.comfort ? 0.5 : 0.76, v9Glow);
            base.sprite(art.ring, b.x, b.y, 142, 142, -time * 0.58, 0xc084fc, opts.comfort ? 0.44 : 0.68, v9Glow);
            if (!heavyLoad) {
              for (let ri = 0; ri < 6; ri++) {
                const ang = time * 0.7 + (ri * Math.PI) / 3;
                front.sprite(art.shard, b.x + Math.cos(ang) * 76, b.y + Math.sin(ang) * 76, 8, 18, ang + Math.PI / 2, REALM_SIX_COLORS[ri], opts.comfort ? 0.6 : 0.9, v9Glow);
              }
            }
          } else if (b.v9BossId === "sb_eternal_architect") {
            base.sprite(art.halo, b.x, b.y, 182, 182, time * 0.25, 0xfef3c7, opts.comfort ? 0.45 : 0.7, v9Glow);
            base.sprite(art.ring, b.x, b.y, 152, 152, -time * 0.62, 0xe2d4b7, opts.comfort ? 0.42 : 0.68, v9Glow);
            if (!heavyLoad) {
              for (let ai = 0; ai < 4; ai++) {
                const ang = time * 0.35 + (ai * Math.PI) / 2;
                front.sprite(Texture.WHITE, b.x + Math.cos(ang) * 74, b.y + Math.sin(ang) * 74, 22, 3, ang, 0xfef3c7, opts.comfort ? 0.55 : 0.85, v9Glow);
              }
            }
          }
          if (b.telegraph>0 || b.special < g.interruptWindow) {
            const z = b.telegraph > 0 && b.telegraphMax > 0
              ? 110 + 95 * (b.telegraph / b.telegraphMax)
              : 110 + 80 * b.special;
            base.sprite(art.ring, b.x, b.y, z, z, -time, b.telegraph > 0 ? (ink ? col : red) : col, 0.95, v9Glow);
            if (b.telegraph > 0 || g.bossIndex === 0) {
              const length = Math.hypot(b.x, b.y);
              base.sprite(
                Texture.WHITE,
                b.x / 2,
                b.y / 2,
                length,
                b.telegraph > 0 ? 7 : 6,
                b.angle - Math.PI / 2,
                b.telegraph > 0 ? (ink ? col : 0xff7b42) : col,
                b.telegraph > 0 ? 0.5 : 0.4,
                v9Glow,
              );
            }
          }
        }
        if (!heavyLoad && (v9Def || v9Boss)) {
          const sil = (v9Boss?.silhouette ?? v9Def!.silhouette);
          drawSilhouetteAccent(sil, b.x, b.y, b.r, v9Color || a, time, front, art, v9Glow);
        }
        if (b.burrow > 0) {
          const rumble = 0.5 + 0.5 * Math.sin(time * 16 + b.id);
          base.sprite(art.ring, b.x, b.y, size * (1.1 + 0.25 * rumble), size * (1.1 + 0.25 * rumble), time * 2.2, 0xc78f4e, 0.72, false);
          base.sprite(art.ring, b.x, b.y, size * (0.7 + 0.2 * (1 - rumble)), size * (0.7 + 0.2 * (1 - rumble)), -time * 1.8, 0x8f5d2a, 0.65, false);
        }
        if (b.hasteBuff > 0 && !heavyLoad) {
          front.sprite(art.ring, b.x, b.y, size * 1.15, size * 1.15, time * 2.8, 0x38f2ff, 0.56, v9Glow);
        }
        if (b.freeze > 0 || b.slow > 0)
          front.sprite(
            art.ring,
            b.x,
            b.y,
            size,
            size,
            -time,
            0x5adfff,
            0.9,
            glow,
          );
        if (b.dot > 0 || b.embers > 0)
          front.sprite(
            art.flare,
            b.x,
            b.y,
            size * 1.5,
            size * 1.5,
            0,
            g.has(15) ? 0x8dfc55 : 0xff7021,
            0.6,
            glow,
          );
        if (!tex && !g.stress && !specialKind) {
          for (const d of [-1, 1]) {
            const off = walk * d * b.r * 0.46;
            front.sprite(
              art.shard,
              b.x + Math.cos(ang) * d * b.r * 0.86 - Math.sin(ang) * off,
              b.y + Math.sin(ang) * d * b.r * 0.86 + Math.cos(ang) * off,
              size * 0.43,
              size * 0.61,
              ang + d * 0.46,
              d > 0 ? red : a,
              0.79,
            );
          }
        }
        const fallback = art[bodyArt(b.kind, g.bossIndex)];
        const pose = attackPose(b.freeze > 0 || g.stress ? Infinity : b.timer, D.enemies[b.kind].cool),
          reach = pose.reach * b.r * (opts.comfort ? 0.5 : 1),
          // Yetenek hazırlayan boss gerilip titrer.
          brace = b.telegraph > 0 && !opts.comfort ? 0.06 + 0.02 * Math.sin(time * 46) : 0;
        const body = front.sprite(
          tex ?? fallback,
          b.x + Math.sin(b.angle) * reach,
          b.y - Math.cos(b.angle) * reach,
          size * (1 + stretch - pose.stretch + brace),
          size * (1 - stretch + pose.stretch - brace),
          b.kind === "treasure"
            ? Math.sin(time * 10 + b.id) * 0.14
            : b.angle + walk * 0.066,
        );
        body.anchor.set(...t.anchor);
        if (!tex) {
          if (v9Color) body.tint = v9Color;
          else if (boss && g.bossIndex >= 6)
            body.tint = [0xffba77, 0xffa6b0, 0x90d9ff, 0xffdd88][
              g.bossIndex - 6
            ];
          else if (b.kind === "splitter")
            body.tint = b.splitChild ? 0x8dffcf : 0x46f5b0;
          else if (b.kind === "shielder") body.tint = 0x6adfff;
          else if (b.kind === "dasher")
            body.tint = b.dashBurst > 0 ? 0xffaa44 : 0xff5a2c;
        }
        if (b.burrow > 0) body.alpha = 0.22;
        else if (b.stealth > 0) body.alpha = 0.26 + 0.1 * Math.sin(time * 8 + b.id);
        else if (b.spectralActive) body.alpha = 0.58;
        if (b.hit > 0 && opts.flash && !heavyLoad && !ink && !opts.comfort) body.filters = [flash];
        if (b.hp < b.max || boss) {
          const length = b.r * 1.99,
            life = b.hp / b.max,
            sy = b.y - Math.max(b.r * 1.47,size*.43);
          rect(b.x, sy, length + 3, 4 / camera.k, 0x120c19);
          rect(
            b.x - (length * (1 - life)) / 2,
            sy,
            length * life,
            2.3 / camera.k,
            boss ? a : red,
          );
        }
        if ((boss || b.kind === "ranged") && b.timer < 0.42)
          front.sprite(art.flare, b.x, b.y, size, size, 0, red, 0.9, glow);
        if (b.kind==="treasure") {
          const rr=b.r*1.92;
          for(let k=0;k<24*b.fleeTimer/9;k++){
            const angle=k*Math.PI/12-Math.PI/2;
            front.sprite(Texture.WHITE,b.x+rr*Math.cos(angle),b.y+rr*Math.sin(angle),2,rr*.21,angle,b.fleeTimer<3?0xff8060:0xffda77,.98);
          }
        }
        if (b.nemesis) {
          // Ezeli düşman: gövdede kızıl yara, çevresinde dönen kıymıklar.
          const beat = opts.comfort ? 0.8 : 0.7 + 0.3 * Math.sin(time * 3.4);
          for (let i = 0; i < 3; i++) {
            const off = (i - 1) * size * 0.15,
              long = size * (i === 1 ? 0.6 : 0.4);
            front.sprite(art.shard, b.x + off, b.y + off * 0.35, size * 0.2, long * 1.25, 0.62, 0x240306, 0.95);
            front.sprite(art.shard, b.x + off, b.y + off * 0.35, size * 0.1, long * 1.1, 0.62, 0xff5a3c, beat);
            front.sprite(art.flare, b.x + off, b.y + off * 0.35, size * 0.2, long * 1.1, 0.62, 0xff2b1c, 0.6 * beat, glow);
          }
          front.sprite(art.ring, b.x, b.y, size * 1.34, size * 1.34, opts.comfort ? 0 : -time * 0.4, 0xff4b3a, 0.95);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - (opts.comfort ? 0 : time * 0.4),
              r = size * 0.67;
            front.sprite(art.shard, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 17, 40, a + Math.PI / 2, 0xff6a52, 1);
          }
        }
        if (b.id === g.focusId) {
          const fp = 0.5 + 0.5 * Math.sin(time * 7);
          const rr = b.r * 3.1 + 14 + 8 * fp;
          const tickR = b.r * 1.55 + 5 + 4 * fp;
          const fcol = ink ? a : red;
          front.sprite(
            art.ring,
            b.x,
            b.y,
            rr,
            rr,
            time * 1.35,
            fcol,
            0.78 + 0.2 * fp,
            glow,
          );
          front.sprite(
            art.ring,
            b.x,
            b.y,
            rr * 0.78,
            rr * 0.78,
            -time * 1.8,
            ink ? 0x211912 : a,
            0.55 + 0.25 * fp,
            glow,
          );
          for (let j = 0; j < 4; j++) {
            const ang = time * 1.1 + j * (Math.PI / 2) + Math.PI / 4;
            front.sprite(
              art.shard,
              b.x + Math.cos(ang) * tickR,
              b.y + Math.sin(ang) * tickR,
              6.5,
              15,
              ang - Math.PI / 2,
              ink ? fcol : white,
              0.92,
              glow,
            );
          }
        }
      }
      const looks = soldiersOf(this.theme.id),
        skilled = g.allies.length > 0 && !!g.towerId && legacyOn(g),
        ranks = ([0, 1] as const).map((k) => (skilled ? troopRank(g.save.legend, g.towerId, k).level : 0));
      for (const unit of g.allies) {
        const key = "ally" + unit.kind,
          clip = atlas.clips.get(key),
          walk = f.tower.walk[unit.kind],
          tex = clip && atlas.get(key, (walk / 7) / clip.fps);
        drawSoldier(front, base, art, tex ?? troopArt(unit.kind) ?? art.turret, unit, looks[unit.kind], g.stress ? 9 : f.tower.hire[unit.kind], walk, !!tex, glow, opts.comfort || still.matches, ranks[unit.kind]);
      }
      for (const b of g.shots.active) {
        if(outside(b.x,b.y,120))continue;
        if (b.friendly && (b.source === "allyGuard" || b.source === "allyTank")) {
          const heavy = b.source === "allyTank";
          drawSoldierShot(front, base, art, b, looks[heavy ? 1 : 0], heavy, glow);
          continue;
        }
        const col = b.friendly
            ? b.crit
              ? a
              : g.rank
                ? power
                : toNum(v.trail)
            : red,
          sz = b.friendly ? 22 : 28;
        if (!g.stress)
          base.sprite(art.flare, b.x, b.y, 88, 88, 0, col, 0.37, glow);
        const len = b.friendly ? Math.min(b.age * T.projectileSpeed, 44) : 19;
        front.sprite(
          Texture.WHITE,
          b.x - Math.cos(b.angle) * len * 0.5,
          b.y - Math.sin(b.angle) * len * 0.5,
          len,
          2,
          b.angle,
          col,
          0.73,
          glow,
        );
        const tex = atlas.get("projectile", b.age);
        front.sprite(
          opts.bolt === 1
            ? art.shard
            : opts.bolt === 2
              ? art.flare
              : (tex ?? art.projectile),
          b.x,
          b.y,
          sz,
          sz,
          b.angle + Math.PI / 2,
          tex ? white : col,
          1,
          glow && !tex,
        );
      }
      for (const b of g.coins.active) {
        if (outside(b.x, b.y, 40)) continue;
        const shine = shared.get("gold", b.age);
        if (shine) front.sprite(shine, b.x, b.y, 24, 24, 0, a, 0.84, glow);
        front.sprite(
          art.coin,
          b.x,
          b.y,
          8 + 6 * Math.abs(Math.sin(b.age * 8)),
          14,
        );
      }
      for (const q of f.pool.active) {
        if(outside(q.x,q.y,Math.max(q.size,120)))continue;
        const u = q.age / q.ttl,
          alpha = 1 - u,
          color = colors[q.color];
        if (q.type === "power") {
          drawPower(front, base, art, q.value, q.x, q.y, q.size, u, glow, opts.comfort || still.matches);
          continue;
        }
        if(q.type==="sigil"){
          this.sanctum.magic(front,art,q.x,q.y,q.size,u,q.value);
          continue;
        }
        if (q.type === "mote") {
          const spark = shared.get("mote", q.age, true);
          if (spark)
            front.sprite(
              spark,
              q.x,
              q.y,
              q.size,
              q.size,
              u * 5,
              color,
              alpha,
              glow,
            );
          else mote(q.x, q.y, q.size * alpha, color, alpha, u * 5);
          continue;
        }
        if (q.type === "treasure") {
          const lift = q.y - 48 * Math.sin(u * 2.2),
            z = Math.min(1, u * 6) * q.size;
          front.sprite(
            art.flare,
            q.x,
            lift,
            140,
            140,
            0,
            0xffcc55,
            alpha,
            glow,
          );
          front.sprite(
            atlas.get("treasure", q.age) ?? art.chest,
            q.x,
            lift,
            z,
            z,
            0,
            white,
            Math.min(1, alpha * 4),
          );
          continue;
        }
        if (q.type === "text") {
          if (!opts.numbers) continue;
          // Sayılar uzaklaşan kamerada küçülmez.
          const scale = (q.size / 22 / camera.k) * (1 + 0.25 * Math.sin(u * 5)),
            v = q.value;
          let at = 0;
          for (let i = 0; i < v.length; i++) at -= glyphWidth(v[i]) / 2;
          for (let i = 0; i < v.length; i++) {
            const w = glyphWidth(v[i]);
            at += w;
            this.labels.sprite(
              art["num" + v[i]],
              q.x + (at - w / 2) * scale,
              q.y,
              scale * 32,
              scale * 32,
              0,
              ink ? white : color,
              Math.min(1, alpha * 3),
            );
          }
          continue;
        }
        if (q.type === "decal") continue;
        if (q.type === "chip") {
          const parts = cutTexture(atlas.get("tower", 0) ?? art.tower, 8);
          front.sprite(parts[[18, 21, 42, 45, 19, 44][q.color % 6]], q.x, q.y, q.size, q.size * 0.8, u * 9 + q.color, shade(white, 0.85), Math.min(1, alpha * 2.5));
          continue;
        }
        if (q.type === "corpse") {
          const key = q.boss >= 0 && atlas.clips.has("boss" + q.boss) ? "boss" + q.boss : q.kind,
            clip = atlas.clips.get(key),
            tex = clip
              ? atlas.get(key, q.clip + (q.id % 8) / clip.fps)!
              : art[bodyArt(q.kind, q.boss)],
            size = q.size * (clip ? (q.boss >= 0 ? 4.85 : 5.15) : 3.45),
            cut = opts.comfort ? 1 : DEATH[q.kind].cut,
            tint = clip || !q.tint ? white : q.tint,
            parts = cut > 1 ? cutTexture(tex, cut) : undefined,
            cos = Math.cos(q.angle),
            sin = Math.sin(q.angle);
          for (let i = 0; i < cut * cut; i++) {
            const m = parts
              ? pieceDeath(q.kind, u, i, cut, q.id, piece)
              : wholeDeath(q.kind, u, q.id % 2 ? 1 : -1, piece);
            base.sprite(
              parts ? parts[i] : tex,
              q.x + (m.x * cos - m.y * sin) * size,
              q.y + (m.x * sin + m.y * cos) * size,
              (size / cut) * m.sx,
              (size / cut) * m.sy,
              q.angle + m.turn,
              shade(tint, m.light),
              m.alpha,
            );
          }
          continue;
        }
        const ring = q.type === "ring" && atlas.clips.get("ring");
        const custom = atlas.get(
            q.type,
            ring ? (u * ring.sprite.totalFrames) / ring.fps : q.age,
            true,
          ),
          tex = custom ?? shared.get(q.type, q.age, true);
        if (q.type === "death" || q.type === "impact") {
          base.sprite(
            art.flare,
            q.x,
            q.y,
            q.size * 2,
            q.size * 2,
            0,
            color,
            alpha * 0.55,
            glow,
          );
          if (q.type === "death")
            for (let j = 0; j < 7; j++) {
              const angle = j * 0.898 + q.x;
              front.sprite(
                art.shard,
                q.x + Math.cos(angle) * q.size * u * 0.7,
                q.y + Math.sin(angle) * q.size * u * 0.7,
                6 * alpha,
                24 * alpha,
                angle + 1.57,
                color,
                alpha,
                glow,
              );
            }
        }
        const size = tex ? q.size : q.size * (1 - alpha ** 3);
        front.sprite(
          tex ?? (q.type === "impact" ? art.flare : art.ring),
          q.x,
          q.y,
          size,
          size,
          0,
          custom ? white : color,
          alpha,
          glow,
        );
      }
    }
    this.collapse(g, f, menu, (staged && foundation) || atlas.get("tower", 0) || art.tower, glow);
    this.labels.finish();
    this.particles.particleChildren.length = mi;
    this.particles.update();
    base.finish();
    front.finish();
    top.finish();
  }
  /** Kule yıkılışı: sarsılır, kararır, parçalara ayrılıp enkaz bırakır. */
  private collapse(g: Game, f: Effects, menu: boolean, tex: Texture, glow: boolean) {
    const root = this.tower.root,
      lost = !menu && g.phase === "lost",
      // Kamera uzaklaşınca kule biraz büyük çizilir; vurulma alanı değişmez.
      near = menu ? 1 : camera.k ** -0.35;
    if (!lost) {
      const s = f.tower,
        push = menu || g.stress || opts.comfort || still.matches ? 0 : hitOffset(s.hit, s.hitPower);
      root.alpha = 1;
      root.scale.set(near);
      root.rotation = push * 0.006;
      root.position.set(Math.cos(s.hitAngle) * push, Math.sin(s.hitAngle) * push);
      return;
    }
    // Kayıttan veya efekt sıfırlandıktan sonra açılan yenilgi doğrudan enkazı gösterir.
    const u = f.fall ? Math.min(1, f.fall / FALL_TIME) : 1,
      crack = Math.min(1, u / 0.38),
      drop = Math.max(0, (u - 0.38) / 0.62),
      out = 1 - (1 - drop) ** 3,
      calm = opts.comfort ? 0.3 : 1;
    root.position.set(Math.sin(u * 160) * 3.4 * crack * (1 - drop) * calm, 0);
    root.rotation = 0.05 * crack * calm + 0.12 * out;
    root.scale.set(near * (1 - 0.05 * crack - 0.22 * out));
    root.alpha = 1 - Math.min(1, drop * 2.4);
    if (!drop) return;
    const parts = cutTexture(tex, 4),
      size = 172 * near;
    for (let i = 0; i < 16; i++) {
      const col = (i % 4) - 1.5,
        row = Math.floor(i / 4) - 1.5,
        wild = Math.sin(i * 78.2 + 2.1),
        far = 1 + (0.55 + 0.35 * wild) * out;
      this.base.sprite(
        parts[i],
        (col / 4) * size * far,
        (row / 4) * size * far,
        (size / 4) * (1 - 0.12 * out),
        (size / 4) * (1 - 0.12 * out),
        wild * 0.9 * out,
        shade(white, 1 - 0.52 * out),
        1,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898,
        d = 30 + 75 * out;
      this.base.sprite(this.art.flare, Math.cos(a) * d, Math.sin(a) * d, 130, 130, 0, red, 0.42 * (1 - drop), glow);
    }
  }
  destroy() {
    this.root.filters = null;
    this.tower.root.filters = null;
    this.biomeLayer.destroy();
    this.root.destroy({ children: true });
    this.bloom.destroy();
    this.atlas.destroy();
    for (const tex of Object.values(this.art)) tex.source.unload();
  }
}
export class World {
  app!: Application;
  /** Cihaz grafik belleğini geri aldıysa doğru: çizim durur, oyun beklemelidir. */
  lost = false;
  losses = 0;
  current!: Scene;
  motion = new Motion();
  old?: Scene;
  private transitionStart = 0;
  async init(t: Theme) {
    this.app = await this.open(document.querySelector<HTMLCanvasElement>("#world")!);
    this.current = new Scene(t);
    this.app.stage.addChild(this.current.root);
    scanShared();
    // Telefonda öteki temalar ancak seçilince hazırlanır: açılışta onlarca MB kazandırır.
    if (handheld) return;
    for (const t of themes.slice(0, 3))
      if (t.id !== this.current.theme.id) paint(t);
  }
  private async open(canvas: HTMLCanvasElement) {
    const app = new Application();
    await app.init({
      canvas,
      preference: ["webgl"],
      preferWebGLVersion: 2,
      resizeTo: window,
      resolution: Math.min(devicePixelRatio, 1.65) * (relief.on ? renderScale() : 1),
      autoDensity: true,
      autoStart: false,
      background: "#0a0811",
      antialias: !handheld,
    });
    canvas.addEventListener("webglcontextlost", () => {
      if (this.app !== app) return;
      this.lost = true;
      this.losses++;
      relief.set(true);
    });
    canvas.addEventListener("webglcontextrestored", () => {
      if (this.app === app) this.lost = false;
    });
    return app;
  }
  /** Tarayıcı bağlamı geri vermezse sahneyi yeni bir tuvale taşır; açılamazsa hata fırlatır. */
  async revive() {
    const from = this.app.canvas as HTMLCanvasElement,
      canvas = document.createElement("canvas");
    canvas.id = from.id;
    const app = await this.open(canvas);
    if (!this.lost) {
      // Beklerken eski bağlam geri geldi.
      app.destroy();
      return;
    }
    const before = this.app;
    this.old?.destroy();
    this.old = undefined;
    this.current.root.filters = null;
    app.stage.addChild(this.current.root);
    from.replaceWith(canvas);
    this.app = app;
    this.lost = false;
    try {
      before.destroy();
    } catch (e) {
      console.warn("Eski tuval kapatılamadı", e);
    }
  }
  change(t: Theme) {
    if (t.id === this.current.theme.id) return;
    this.old?.destroy();
    this.old = this.current;
    this.old.root.filters = null;
    this.current = new Scene(t);
    this.app.stage.addChild(this.current.root);
    this.transitionStart = performance.now();
    this.current.root.filters = [mask];
  }
  render(g: Game, f: Effects, _dt: number) {
    this.motion.apply(g);
    try {
      this.paint(g, f);
    } finally {
      this.motion.restore(g);
    }
  }
  /** Çözünürlük yalnızca değiştiğinde ayarlanır; ekran değişince yoğunluk da güncellenir. */
  private fitResolution() {
    const want = Math.max(0.7, Math.min(devicePixelRatio, 1.65) * renderScale());
    if (Math.abs(this.app.renderer.resolution - want) <= 0.01) return;
    // Ölçü pencereden alınır: tuvalin yuvarlanmış ölçüsü her değişimde biraz kayardı.
    this.app.renderer.resize(innerWidth, innerHeight, want);
  }
  private paint(g: Game, f: Effects) {
    if (!this.old) this.fitResolution();
    const { width: w, height: h } = this.app.screen;
    if (this.old) {
      // Release the old scene on wall time, even when simulation steps are capped.
      const elapsed = (performance.now() - this.transitionStart) / 1000;
      if (elapsed >= 0.57) {
        this.old.destroy();
        this.old = undefined;
        this.current.root.filters = null;
      } else {
        this.old.draw(g, f, w, h, g.phase === "menu");
        this.current.root.filterArea = new Rectangle(0, 0, w, h);
        mask.resources.fx.uniforms.uStep = elapsed / 0.57;
      }
    }
    this.current.draw(g, f, w, h, g.phase === "menu");
    this.app.render();
  }
}
