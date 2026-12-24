import { type Game, T } from "../core/game";
const NEVER = 99;
export const EVOLVE_TIME = 1.7;
export const UPGRADE_TIME = 0.75;
export const SHOT_TIME = 0.32;
export const HIRE_TIME = 0.7;
/** Kule ve asker canlandırmalarının zamanı. Yalnızca görseldir, kayda girmez. */
export class TowerState {
  evolve = NEVER;
  shot = NEVER;
  /** Üst üste atışla ısınan namlu (0–1). */
  heat = 0;
  hit = NEVER;
  hitAngle = 0;
  hitPower = 0;
  upgrade = NEVER;
  upgradeIndex = 0;
  /** Şok dalgasının doluluğu (0–1) ve dolduğu andan beri geçen süre. */
  charge = 1;
  ready = NEVER;
  hire = [NEVER, NEVER];
  /** Askerlerin yürüdüğü yol: adım karesi zamana değil yola bağlıdır, ayak kaymaz. */
  walk = [0, 0];
  private spots = [0, 0, 0, 0];
  private rank = 0;
  private burstFrom = 0;
  private levels: number[] = [];
  private troops = [0, 0];
  private clock = 0;
  private allyLevel = (g: Game, kind: number) => g.allies.find((a) => a.kind === kind)?.level ?? 0;
  event(g: Game, s: string, n = 0) {
    if (s === "wave" && g.rank > this.rank) this.evolve = 0;
    if (s === "burst") this.burstFrom = g.burst;
    if (s === "shot") {
      this.shot = 0;
      this.heat = Math.min(1, this.heat + 0.14);
    }
    if (s === "hurt") {
      this.hit = 0;
      this.hitPower = Math.min(1, 0.35 + (n / Math.max(1, g.max)) * 4);
      this.hitAngle = this.source(g);
    }
    if (s === "upgrade") {
      const i = g.levels.findIndex((l, k) => l > (this.levels[k] ?? 0));
      if (i >= 0) {
        this.upgrade = 0;
        this.upgradeIndex = i;
      }
      for (const k of [0, 1]) if (this.allyLevel(g, k) > this.troops[k]) this.hire[k] = 0;
    }
    this.remember(g);
  }
  /** Vuruşun geldiği yön: kuleye değen mermi, yoksa en yakın düşman. */
  private source(g: Game) {
    let best = Infinity,
      angle = this.hitAngle;
    for (const p of g.shots.active) {
      const d = Math.hypot(p.x, p.y);
      if (!p.friendly && d < T.radius + 6 && d < best) {
        best = d;
        angle = Math.atan2(p.y, p.x);
      }
    }
    if (best < Infinity) return angle;
    for (const b of g.mobs.active) {
      const d = Math.hypot(b.x, b.y);
      if (b.live && d < best) {
        best = d;
        angle = Math.atan2(b.y, b.x);
      }
    }
    return angle;
  }
  private remember(g: Game) {
    this.rank = g.rank;
    for (let i = 0; i < g.levels.length; i++) this.levels[i] = g.levels[i];
    this.troops[0] = this.allyLevel(g, 0);
    this.troops[1] = this.allyLevel(g, 1);
  }
  update(dt: number, g: Game) {
    // Yeni tur ya da kayıttan dönüş: önceki turun canlandırmaları sürmesin.
    if (g.clock < this.clock || g.clock - this.clock > 1) this.reset();
    this.clock = g.clock;
    this.remember(g);
    this.evolve += dt;
    this.shot += dt;
    this.hit += dt;
    this.upgrade += dt;
    this.ready += dt;
    this.hire[0] += dt;
    this.hire[1] += dt;
    for (const a of g.allies) {
      const k = a.kind,
        d = Math.hypot(a.x - this.spots[k * 2], a.y - this.spots[k * 2 + 1]);
      if (d < 40) this.walk[k] += d;
      this.spots[k * 2] = a.x;
      this.spots[k * 2 + 1] = a.y;
    }
    this.heat *= Math.exp(-dt * 1.5);
    // Kayıttan dönüşte başlangıç süresi bilinmez; temel bekleme süresi esas alınır.
    this.burstFrom = Math.max(this.burstFrom || T.burstCool, g.burst);
    const charge = g.burst > 0 ? 1 - g.burst / this.burstFrom : 1;
    if (charge === 1 && this.charge < 1) this.ready = 0;
    this.charge = charge;
  }
  reset() {
    this.evolve = this.shot = this.hit = this.upgrade = this.ready = NEVER;
    this.hire[0] = this.hire[1] = NEVER;
    this.heat = this.burstFrom = 0;
    this.charge = 1;
  }
}
