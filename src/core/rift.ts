import type { Game } from "./game";
import { freshRift, type LegendSave } from "./legend";

export const RIFT_MODE = 7;
export const RIFT_WAVES = 30;
export type Twist = {
  name: string;
  desc: string;
  count: number;
  hp: number;
  attack: number;
  speed: number;
  gold: number;
  damage: number;
  rate: number;
  life: number;
  burst: number;
  shrine: number;
  bossEvery: number;
  bossHP: number;
  cards: boolean;
};
const NONE: Twist = {
  name: "", desc: "", count: 1, hp: 1, attack: 1, speed: 1, gold: 1, damage: 1, rate: 1, life: 1,
  burst: 1, shrine: 1, bossEvery: 0, bossHP: 1, cards: false,
};
const t = (name: string, desc: string, over: Partial<Twist>): Twist => ({ ...NONE, name, desc, ...over });
export const RIFTS: Twist[] = [
  t("Cüce Sürüsü", "Düşman sayısı %60 fazla, canları %40 az.", { count: 1.6, hp: 0.6, gold: 0.7 }),
  t("Cam Kule", "Kule %80 fazla hasar verir ama canı yarıya iner.", { damage: 1.8, life: 0.5, hp: 1.15 }),
  t("Devler Haftası", "Düşmanlar yarı yarıya az, ama iki kat sağlam ve daha zengin.", { count: 0.5, hp: 2, gold: 1.8, attack: 1.2 }),
  t("Yıldırım Zamanı", "Düşmanlar da kule de üçte bir daha hızlı.", { speed: 1.33, rate: 1.33 }),
  t("Boss Bayramı", "Her üç dalgada bir boss gelir.", { bossEvery: 3, bossHP: 0.6 }),
  t("Altın Humması", "Altın iki kat, düşman saldırısı %35 fazla.", { gold: 2, attack: 1.35, hp: 1.3 }),
  t("Kart Yağmuru", "Her dalgadan sonra kart seçersin, düşmanlar %35 sağlam.", { cards: true, hp: 1.35 }),
  t("Şok Haftası", "Şok dalgası iki kat sık, sunaklar yarı hızda dolar.", { burst: 0.5, shrine: 1.8, hp: 1.1 }),
];
/** Pazartesi başlayan hafta numarası (UTC). */
export const weekOf = (ms = Date.now()) => Math.floor((Math.floor(ms / 864e5) + 3) / 7);
export const twistOf = (week: number) => RIFTS[((week % RIFTS.length) + RIFTS.length) % RIFTS.length];
export const riftSeed = (week: number) => (Math.imul(week + 11, 2654435761) >>> 0) || 1;
export const twist = (g: Game) => (g.mode === RIFT_MODE ? twistOf(g.riftWeek) : NONE);

export const RIFT_GOALS = [
  { wave: 5, crystals: 40 },
  { wave: 10, crystals: 80 },
  { wave: 18, crystals: 160 },
];
/** Bu haftanın kaydı; hafta değiştiyse boş sayfa. */
export const riftOf = (l: LegendSave, week: number) => (l.rift.week === week ? l.rift : freshRift(week));

/** Dalga puanı: ilerleme, hız ve hasarsız bitirme. */
export function scoreRift(g: Game) {
  if (g.mode !== RIFT_MODE) return;
  const spent = g.clock - g.riftWaveStart;
  g.riftScore += 100 + 20 * g.wave + Math.round(Math.max(0, 40 - spent) * 4) + (g.waveHpLost ? 0 : 50);
  g.riftScores.push(g.riftScore);
  g.riftTimes.push(Math.round(g.clock));
}
/** Hayalet şu anki sürede kaçıncı dalgayı bitirmişti ve puanı kaçtı. */
export function ghostAt(g: Game) {
  const r = riftOf(g.save.legend, g.riftWeek);
  if (!r.scores.length) return null;
  let i = 0;
  while (i < r.times.length && r.times[i] <= g.clock) i++;
  return { wave: i, score: i ? r.scores[i - 1] : 0, done: i >= r.times.length, best: r.best };
}
export function finishRift(g: Game) {
  if (g.mode !== RIFT_MODE || g.practice) return;
  const l = g.save.legend;
  if (l.rift.week > g.riftWeek) return; // Hafta tur sırasında değiştiyse yeni haftanın kaydı korunur.
  const r = (l.rift = riftOf(l, g.riftWeek)),
    waves = g.riftScores.length;
  g.riftPrev = r.best;
  RIFT_GOALS.forEach((goal, i) => {
    if (waves >= goal.wave && !(r.paid & (1 << i))) {
      r.paid |= 1 << i;
      g.reward(goal.crystals);
    }
  });
  r.wave = Math.max(r.wave, waves);
  if (g.riftScore > r.best) {
    r.best = g.riftScore;
    r.scores = [...g.riftScores];
    r.times = [...g.riftTimes];
  }
}
