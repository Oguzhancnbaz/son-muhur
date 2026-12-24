import type { Game } from "../core/game";
type Mover = { x: number; y: number; age?: number; live?: boolean };
// Bir adımda bundan fazla yer değiştiren gövde ışınlanmıştır; arada süzülmez.
const JUMP = 60;
/**
 * Simülasyon saniyede 60 sabit adım atar, ekran ise her hızda ve tazelemede çizer.
 * Çizim sırasında konumlar son iki adımın arasına alınır, sonra aynen geri konur;
 * böylece oyun kuralları ve kayıt etkilenmez.
 */
export class Motion {
  private refs: Mover[] = [];
  private from: number[] = [];
  private now: number[] = [];
  private count = 0;
  private clock = NaN;
  private aim = 0;
  private aimNow = 0;
  private applied = false;
  alpha = 1;
  snapshot(g: Game) {
    this.count = 0;
    this.clock = g.clock;
    this.aim = g.aim;
    this.take(g.mobs.active);
    this.take(g.shots.active);
    this.take(g.coins.active);
    this.take(g.allies);
  }
  private take(list: readonly Mover[]) {
    for (const b of list) {
      const i = this.count++;
      this.refs[i] = b;
      this.from[i * 3] = b.x;
      this.from[i * 3 + 1] = b.y;
      this.from[i * 3 + 2] = b.age ?? 0;
    }
  }
  clear() {
    this.count = 0;
    this.refs.length = 0;
    this.clock = NaN;
  }
  apply(g: Game) {
    const step = g.clock - this.clock,
      back = 1 - Math.min(1, Math.max(0, this.alpha));
    if (!(step > 0 && step < 0.02) || !back) return;
    this.applied = true;
    for (let i = 0; i < this.count; i++) {
      const b = this.refs[i],
        k = i * 3,
        age = b.age ?? 0;
      this.now[k] = b.x;
      this.now[k + 1] = b.y;
      this.now[k + 2] = age;
      const dx = b.x - this.from[k],
        dy = b.y - this.from[k + 1];
      // Yaşı geri giden gövde havuzdan yeniden kullanılmıştır.
      if (b.live === false || age < this.from[k + 2] || dx * dx + dy * dy > JUMP * JUMP) continue;
      b.x -= dx * back;
      b.y -= dy * back;
      if (b.age !== undefined) b.age -= (age - this.from[k + 2]) * back;
    }
    this.aimNow = g.aim;
    const turn = g.aim - this.aim;
    g.aim -= Math.atan2(Math.sin(turn), Math.cos(turn)) * back;
  }
  restore(g: Game) {
    if (!this.applied) return;
    this.applied = false;
    for (let i = 0; i < this.count; i++) {
      const b = this.refs[i];
      b.x = this.now[i * 3];
      b.y = this.now[i * 3 + 1];
      if (b.age !== undefined) b.age = this.now[i * 3 + 2];
    }
    g.aim = this.aimNow;
  }
}
