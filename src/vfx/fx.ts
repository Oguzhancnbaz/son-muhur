import { shortNumber } from "../core/numbers";
import { level, settings } from "../themes/options";
import { shrines } from "../core/shrines";
import { Pool, type Body, type Kind } from "../entities";
import { type Signal, type Game, T, D } from "../core/game";
import { BOSS_PANEL, DEATH } from "../rendering/pose";
import { TowerState } from "./towerState";
class FX {
  live = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  age = 0;
  ttl = 0;
  size = 0;
  type = "";
  color = 0;
  value = "";
  // Yalnızca "corpse": ölen gövdenin son görünümü.
  kind: Kind = "swarm";
  id = 0;
  angle = 0;
  clip = 0;
  boss = -1;
  tint = 0;
  // Yalnızca "text": sayının toplamı ve ait olduğu düşman.
  sum = 0;
  owner = -1;
}
/** Aynı anda çizilen ölüm canlandırması sınırı; kalabalıkta savaş alanı okunur kalsın. */
const MAX_CORPSES = 36;
/** Aynı düşmana bu süre içinde gelen vuruşlar tek sayıda toplanır. */
const MERGE = 0.3;
/** Yürüyüş klibinin zamanı; canlı gövde ile ölüm karesi aynı yerden sürer. */
export const clipTime = (b: Body) =>
  b.age * Math.min(1.55, b.speed / D.enemies[b.kind].speed);
export class Effects {
  pool = new Pool(() => new FX(), 4608);
  time = 0;
  shake = 0;
  kick = 0;
  velocity = 0;
  dx = 0;
  dy = 0;
  corpses = 0;
  /** Boss yıkılışı sürüyor; ekranı kapatan paneller beklemeli. */
  bossFalling = false;
  /** Kule yıkılışının üzerinden geçen süre; 0 iken kule ayakta. */
  fall = 0;
  tower = new TowerState();
  add(
    type: string,
    x: number,
    y: number,
    size: number,
    ttl: number,
    color = 0,
    vx = 0,
    vy = 0,
    value = "",
  ) {
    const f = this.pool.get();
    f.type = type;
    f.x = x;
    f.y = y;
    f.size = size;
    f.ttl = ttl;
    f.age = 0;
    f.color = color;
    f.vx = vx;
    f.vy = vy;
    f.value = value;
    f.sum = 0;
    f.owner = -1;
    return f;
  }
  private labels: FX[] = [];
  /** Hasar sayısı: hızlı vuruşlar toplanır, kalabalıkta sayılar üst üste yığılmaz. */
  damage(b: Body, n: number, crit: boolean) {
    const color = crit ? 1 : 2,
      mark = crit ? "✦" : "";
    const fresh = (this.labels = this.labels.filter((f) => f.live && f.type === "text" && f.sum > 0 && f.age < MERGE));
    const same = fresh.find((f) => f.owner === b.id && f.color === color);
    if (same) {
      same.sum += n;
      same.value = mark + shortNumber(Math.round(same.sum));
      return;
    }
    const near = fresh.filter((f) => Math.abs(f.x - b.x) < 46 && Math.abs(f.y - b.y + b.r) < 26).length;
    if (near > (crit ? 3 : 1)) return;
    const f = this.add("text", b.x, b.y - b.r - 22 * Math.min(3, near), crit ? 25 : 17, 0.69, color, Math.random() * 55 - 27, -87, mark + shortNumber(n));
    f.sum = n;
    f.owner = b.id;
    fresh.push(f);
  }
  private corpse(g: Game, b: Body, heavy: boolean) {
    const boss = b.kind === "boss";
    if (g.stress || (this.corpses >= MAX_CORPSES && !boss)) return;
    const f = this.add("corpse", b.x, b.y, b.r, DEATH[b.kind].time * (heavy && !boss ? 0.6 : 1));
    f.kind = b.kind;
    f.id = b.id;
    f.angle = b.angle;
    f.clip = clipTime(b);
    f.boss = boss ? g.bossIndex : -1;
    f.tint = b.realmTint;
    this.corpses++;
    if (boss && !settings.comfort) this.bossFalling = true;
  }
  sparks(x: number, y: number, n: number, color: number, cap = 4100) {
    const comfortScale = settings.comfort ? 0.65 : 1;
    for (
      let i = 0;
      i < Math.round(n * level("density") * comfortScale) && this.pool.active.length < cap;
      i++
    ) {
      const a = Math.random() * 6.283,
        d = Math.random() * 165 + 20;
      this.add(
        "mote",
        x,
        y,
        4 + Math.random() * 10,
        0.2 + Math.random() * 0.47,
        i % 3 ? color : 1,
        Math.cos(a) * d,
        Math.sin(a) * d,
      );
    }
  }
  event(g: Game, s: Signal | string, b?: Body, n = 0, crit = false) {
    this.tower.event(g, s, n);
    const heavy = g.stress || g.mobs.active.length > 240;
    const cap = heavy ? 1200 : 4100;
    const scale = heavy ? 0.45 : 1;
    const bumpShake = (v: number) => {
      this.shake = Math.max(this.shake, settings.comfort ? Math.min(3, v * 0.55) : v);
    };
    if (s === "resonance") {
      this.add("ring", 0, 0, 195, 0.75, 1);
      this.sparks(0, 0, Math.round(22 * scale), 1, cap);
    }
    if (s === "link" || s === "echo" || s === "arc") {
      const source = shrines[g.link.index];
      const { x, y } = b ?? source;
      this.sparks(x, y, Math.round((s === "echo" ? 30 : 9) * scale), 1, cap);
      this.add("ring", x, y, s === "echo" ? 410 : 90, 0.62, 1);
    }
    if (s === "nova") {
      this.add("ring", 0, 0, 795, 0.86, 0);
      bumpShake(7);
    }
    if (s === "breakArmor" && b) {
      this.add("ring", b.x, b.y, 190, 0.48, 0);
      this.add("ring", b.x, b.y, 120, 0.32, 2);
      this.sparks(b.x, b.y, Math.round(30 * scale), 0, cap);
      bumpShake(5);
    }
    if ((s === "boss" || s === "warning") && b) {
      this.add("ring", b.x, b.y, 241, 0.62, 3);
      this.sparks(b.x, b.y, Math.round(48 * scale), 3, cap);
      bumpShake(6);
    }
    if (s === "bossIntro") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 360, 0.85, 3);
      this.add("ring", x, y, 210, 0.58, 1);
      this.sparks(x, y, Math.round(38 * scale), 1, cap);
      bumpShake(5.5);
    }
    if (s === "bossPhase") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 340, 0.72, 3);
      this.add("ring", x, y, 220, 0.48, 1);
      this.add("impact", x, y, 220, 0.32, 1);
      this.sparks(x, y, Math.round(48 * scale), 3, cap);
      bumpShake(7.5);
    }
    if (s === "bossDeath") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("treasure", x, y, 66, 1.55, 1);
      this.add("ring", x, y, 620, 1.0, 0);
      this.add("ring", x, y, 420, 0.76, 1);
      this.add("ring", x, y, 260, 0.52, 2);
      this.add("impact", x, y, 320, 0.5, 1);
      this.sparks(x, y, Math.round(80 * scale), 1, cap);
      bumpShake(10);
    }
    if (s === "star") {
      this.add("ring", 0, 0, 260, 0.64, 1);
      this.add("ring", 0, 0, 145, 0.42, 2);
      this.sparks(0, 0, Math.round(20 * scale), 1, cap);
    }
    if (s === "chest") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("treasure", x, y, 62, 1.4, 1);
      this.add("ring", x, y, 300, 0.62, 1);
      this.sparks(x, y, Math.round(34 * scale), 1, cap);
      bumpShake(4.5);
    }
    if (s === "arenaFeature") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 130, 0.48, 0);
      this.sparks(x, y, Math.round(10 * scale), 0, cap);
    }
    if (s === "realmDiscover") {
      this.add("ring", 0, 0, 480, 0.9, 1);
      this.add("ring", 0, 0, 290, 0.6, 0);
      this.sparks(0, 0, Math.round(32 * scale), 1, cap);
    }
    if (s === "cosmeticEquip") {
      this.add("ring", 0, 0, 185, 0.55, 1);
      this.sparks(0, 0, Math.round(16 * scale), 1, cap);
    }
    if (s === "modifierHazard" || s === "hazard") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 220, 0.62, 3);
      this.add("impact", x, y, 165, 0.34, 1);
      this.sparks(x, y, Math.round(22 * scale), 3, cap);
      bumpShake(4);
    }
    if (s === "modifierSilence" || s === "silence") {
      this.add("ring", 0, 0, 250, 0.72, 2);
      this.sparks(0, 0, Math.round(12 * scale), 2, cap);
    }
    if (s === "modifierPortal" || s === "portal") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 165, 0.58, 0);
      this.sparks(x, y, Math.round(14 * scale), 0, cap);
    }
    if (s === "modifierHealing" || s === "healing") {
      this.add("ring", 0, 0, 175, 0.65, 0);
      this.sparks(0, 0, Math.round(12 * scale), 0, cap);
    }
    if (s === "modifierReflect" || s === "reflect") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 96, 0.32, 0);
      this.sparks(x, y, Math.round(8 * scale), 0, cap);
      bumpShake(1.5);
    }
    if (s === "modifierPulse") {
      const x = b?.x ?? 0, y = b?.y ?? 0;
      this.add("ring", x, y, 160, 0.52, 1);
      this.sparks(x, y, Math.round(10 * scale), 1, cap);
    }
    if (s === "shot") {
      this.add(
        "impact",
        Math.cos(g.aim) * 42,
        Math.sin(g.aim) * 42,
        68,
        0.09,
        1,
      );
      this.velocity = 106;
      this.sparks(42 * Math.cos(g.aim), 42 * Math.sin(g.aim), 5, 0);
    }
    if (s === "impact" && b) {
      const bigCrit = crit && n >= 200;
      if (crit) bumpShake(bigCrit ? 4.8 : 3.7);
      this.add("impact", b.x, b.y, bigCrit ? 108 : crit ? 84 : 46, 0.18, crit ? 1 : 0);
      this.damage(b, n, crit);
      this.sparks(b.x, b.y, Math.round((bigCrit ? 22 : crit ? 15 : 6) * scale), bigCrit ? 1 : 0, cap);
    }
    if (s === "kill" && b) {
      const boss = b.kind === "boss";
      this.corpse(g, b, heavy);
      this.add("decal", b.x, b.y, b.r * 4, 6, 3);
      this.add("death", b.x, b.y, b.r * 5, 0.42, 1);
      this.sparks(b.x, b.y, boss ? 90 : 12, 1);
      if (boss) {
        this.shake = 9;
        this.add("treasure", b.x, b.y, 58, 1.6, 1);
        this.add("impact", b.x, b.y, 300, 0.58, 1);
        this.add("ring", b.x, b.y, 520, 0.95, 0);
        this.add("ring", b.x, b.y, 350, 0.65, 1);
      }
    }
    if (s === "burst" || s === "upgrade") {
      this.add(
        "ring",
        0,
        0,
        s === "burst" ? (g.has(28) ? 810 : T.burstRadius * 2) : 150,
        s === "burst" ? 0.57 : 0.4,
        1,
      );
      this.sparks(0, 0, 34, 1);
      if (s === "burst") this.shake = 7;
    }
    if (s === "end" && g.phase === "lost") {
      this.fall = 0.001;
      this.shake = settings.comfort ? 3 : 11;
      this.add("ring", 0, 0, 420, 1, 3);
      this.sparks(0, 0, 60, 3, cap);
    }
    if (s === "hurt") {
      this.shake = 5;
      this.add("text", 0, -36, 23, 0.8, 3, 0, -75, "−" + shortNumber(n));
      // Vurulan taraftan taş kırıntısı saçılır.
      const from = this.tower.hitAngle,
        chips = heavy || settings.comfort ? 0 : Math.round(3 + 5 * this.tower.hitPower);
      for (let i = 0; i < chips; i++) {
        const a = from + (Math.random() - 0.5) * 1.3,
          v = 60 + Math.random() * 110;
        this.add("chip", Math.cos(from) * 64, Math.sin(from) * 64, 6 + Math.random() * 7, 0.45 + Math.random() * 0.35, i, Math.cos(a) * v, Math.sin(a) * v);
      }
    }
    if (s === "shieldAura" && b) {
      this.add("ring", b.x, b.y, 115, 0.42, 0);
      this.sparks(b.x, b.y, 8, 0);
    }
    if (s === "fireBurst" && b) {
      this.add("ring", b.x, b.y, 168, 0.34, 1);
      this.sparks(b.x, b.y, 14, 1);
      this.shake = Math.max(this.shake, 1.8);
    }
    if (s === "interrupt") {
      const x = b?.x ?? 0,
        y = b?.y ?? 0;
      this.add("ring", x, y, 290, 0.55, 2);
      this.add("ring", x, y, 175, 0.38, 0);
      this.add("impact", x, y, 185, 0.28, 2);
      this.sparks(x, y, 42, 2);
      this.sparks(x, y, 18, 0);
      this.shake = Math.max(this.shake, 8);
    }
    if (s === "overcharge") {
      this.add("ring", 0, 0, 240, 0.68, 1);
      this.add("ring", 0, 0, 152, 0.44, 2);
      this.add("impact", 0, 0, 130, 0.3, 1);
      const count = Math.round(28 * level("density"));
      for (let i = 0; i < count && this.pool.active.length < 4100; i++) {
        const a = (i * 6.283) / Math.max(1, count) + Math.random() * 0.25,
          r = 26 + Math.random() * 44;
        this.add(
          "mote",
          Math.cos(a) * r,
          Math.sin(a) * r,
          6 + Math.random() * 9,
          0.45 + Math.random() * 0.35,
          i % 3 ? 1 : 2,
          Math.cos(a) * 42,
          -95 - Math.random() * 85,
        );
      }
      this.shake = Math.max(this.shake, 4.5);
    }
    if (s === "fever") {
      this.add("ring", 0, 0, 620, 0.78, 1);
      this.add("ring", 0, 0, 320, 0.52, 2);
      this.add("impact", 0, 0, 220, 0.34, 1);
      const count = Math.round(52 * level("density"));
      for (let i = 0; i < count && this.pool.active.length < 4100; i++) {
        const a = (i * 6.283) / Math.max(1, count) + Math.random() * 0.25,
          r = 22 + Math.random() * 68;
        this.add(
          "mote",
          Math.cos(a) * r,
          Math.sin(a) * r,
          6 + Math.random() * 11,
          0.5 + Math.random() * 0.45,
          i % 3 ? 1 : 2,
          Math.cos(a) * 85,
          -120 - Math.random() * 110,
        );
      }
      this.shake = Math.max(this.shake, 9);
    }
    if (s === "jackpot") {
      const x = b?.x ?? 0,
        y = b?.y ?? 0;
      this.add("treasure", x, y, 64, 1.25, 1);
      this.add("ring", x, y, 280, 0.56, 1);
      this.add("ring", x, y, 160, 0.38, 2);
      this.sparks(x, y, 42, 1);
      this.shake = Math.max(this.shake, 7);
    }
    if (s === "interest") {
      this.sparks(0, 0, 14, 1);
    }
  }
  update(dt: number, g: Game, shake: boolean) {
    this.time += dt;
    this.fall = g.phase === "lost" && this.fall ? this.fall + dt : 0;
    this.tower.update(dt, g);
    this.corpses = 0;
    this.bossFalling = false;
    this.shake *= Math.exp(-dt * 12);
    this.dx = shake ? (Math.random() - 0.5) * this.shake : 0;
    this.dy = shake ? (Math.random() - 0.5) * this.shake : 0;
    for (let i = 0; i < 3; i++) {
      this.velocity += ((-this.kick * 560 - this.velocity * 32) * dt) / 3;
      this.kick += (this.velocity * dt) / 3;
    }
    for (const f of this.pool.active) {
      f.age += dt;
      if (f.age > f.ttl) f.live = false;
      else if (f.type === "corpse") {
        this.corpses++;
        if (f.boss >= 0 && f.age < BOSS_PANEL && !settings.comfort) this.bossFalling = true;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.type === "text") f.vy += 158 * dt;
      if (f.type === "mote" || f.type === "chip") {
        f.vx *= 1 - 3 * dt;
        f.vy *= 1 - 3 * dt;
      }
    }
    this.pool.sweep();
  }
}
