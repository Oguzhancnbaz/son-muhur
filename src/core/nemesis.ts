import type { Game } from "./game";
import type { Body } from "../entities";
import { getActiveBossMeta } from "./campaign";
import { MAX_NEMESES, type LegendSave, type Nemesis } from "./legend";

/** Seni yenen boss adını yazdırır; yenilene kadar her karşılaşmada geri döner. */
export const NEMESIS_HP = 1.1;
export const nemesisTitle = (losses: number) => (losses >= 4 ? "Ezeli" : losses >= 2 ? "Kinli" : "Yaralı");
export const nemesisReward = (losses: number) => 40 + 20 * Math.min(6, losses);
/** Günlük ve Yarık herkese aynı dizilimi verir; orada ezeli düşman çıkmaz. */
const allowed = (g: Game) => !g.practice && g.mode !== 3 && g.mode !== 7;
export const nemesisOf = (g: Game, b?: Body | null): Nemesis | undefined => {
  if (!allowed(g) || !(b ?? g.boss)) return;
  const id = getActiveBossMeta(g, b).id;
  return g.save.legend.nemeses.find((n) => n.id === id);
};
/** Sefer ve Çetin bosslarını karıştırır; ezeli düşman kendi sırasında mutlaka gelir. */
export function inviteNemeses(g: Game, tiers: number[][]) {
  if (!allowed(g) || (g.mode !== 0 && g.mode !== 4)) return;
  const wanted = g.save.legend.nemeses.map((n) => /^classic_(\d)$/.exec(n.id)).filter((m) => m !== null).map((m) => +m[1]);
  tiers.forEach((tier, i) => {
    const hit = wanted.find((k) => tier.includes(k));
    if (hit !== undefined) g.bossOrder[i] = hit;
  });
}
/** Boss sahaya çıkınca: biraz daha sağlam, ama geçen dövüşün yarasıyla. */
export function markNemesis(g: Game, b: Body) {
  const n = nemesisOf(g, b);
  if (!n) return;
  b.nemesis = n.losses;
  b.max = Math.max(1, Math.round(b.max * NEMESIS_HP));
  b.hp = Math.max(1, Math.round(b.max * (1 - n.wound)));
  g.emit({ type: "nemesis", kind: "enter", name: n.name, losses: n.losses });
}
export function riseNemesis(g: Game) {
  const b = g.boss;
  if (!allowed(g) || !b) return;
  const meta = getActiveBossMeta(g, b),
    all = g.save.legend.nemeses,
    old = all.find((n) => n.id === meta.id),
    wound = Math.min(0.3, Math.max(0, 1 - b.hp / Math.max(1, b.max)) * 0.35),
    n: Nemesis = old ?? { id: meta.id, name: meta.name, losses: 0, wound: 0, wave: 1 };
  n.losses++;
  n.wound = Math.round(wound * 1000) / 1000;
  n.wave = g.wave;
  g.save.legend.nemeses = [n, ...all.filter((o) => o !== old)].slice(0, MAX_NEMESES);
  g.nemesisNote = { kind: "risen", name: n.name, losses: n.losses, crystals: 0 };
  g.emit({ type: "nemesis", kind: "risen", name: n.name, losses: n.losses });
}
/** Yenilen her boss sayılır; ezeli düşmansa kupa ve ödül bırakır. */
export function fellBoss(g: Game, b: Body) {
  if (g.practice) return;
  const l: LegendSave = g.save.legend,
    { id, name } = getActiveBossMeta(g, b);
  l.felled[id] = (l.felled[id] ?? 0) + 1;
  if (!b.nemesis) return;
  l.nemeses = l.nemeses.filter((n) => n.id !== id);
  l.trophies[id] = (l.trophies[id] ?? 0) + 1;
  const crystals = g.reward(nemesisReward(b.nemesis));
  g.nemesisNote = { kind: "felled", name, losses: b.nemesis, crystals };
  g.emit({ type: "nemesis", kind: "felled", name, losses: b.nemesis });
}
