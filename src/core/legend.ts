import type { Game } from "./game";

/**
 * Turlar arası bağ: görevler, kule ve asker ustalığı, ezeli düşmanlar, haftalık yarık, kale.
 * Hepsi `save.legend` altında durur; alan yoksa eski kayıt boş değerlerle açılır.
 */
export type Tier = 0 | 1 | 2;
export type PowerPath = "a" | "b";
export type QuestSlot = { n: number; tier: Tier; have: number };
export type Nemesis = {
  id: string;
  name: string;
  losses: number;
  /** Geçen dövüşten kalan yara: canının bu kadarı eksik başlar (0–0,3). */
  wound: number;
  wave: number;
};
export type RiftSave = {
  week: number;
  best: number;
  wave: number;
  /** En iyi turda her dalga sonundaki puan ve süre (sn): hayalet. */
  scores: number[];
  times: number[];
  paid: number;
};
export type LegendSave = {
  quests: { tier: Tier; done: number; swapDay: number; slots: QuestSlot[] };
  towers: Record<string, number>;
  paths: Record<string, PowerPath>;
  troops: Record<string, [number, number]>;
  nemeses: Nemesis[];
  trophies: Record<string, number>;
  felled: Record<string, number>;
  rift: RiftSave;
  read: string[];
  castle: number;
};

export const freshRift = (week = 0): RiftSave => ({
  week, best: 0, wave: 0, scores: [], times: [], paid: 0,
});
export const freshLegend = (): LegendSave => ({
  quests: {
    tier: 0,
    done: 0,
    swapDay: 0,
    slots: [0, 1, 2].map(() => ({ n: 0, tier: 0 as Tier, have: 0 })),
  },
  towers: {},
  paths: {},
  troops: {},
  nemeses: [],
  trophies: {},
  felled: {},
  rift: freshRift(),
  read: [],
  castle: 0,
});

export const MAX_NEMESES = 3;
const LIMIT = 1e9;
type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {};
const int = (v: unknown, max = LIMIT) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.max(0, Math.min(max, Math.floor(v)))
    : 0;
const safeKey = (k: string) => /^[a-z0-9_]{1,40}$/i.test(k) && k !== "__proto__";
const counts = (v: unknown) => {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(obj(v)))
    if (safeKey(k) && int(n)) out[k] = int(n);
  return out;
};
const list = (v: unknown, max: number) =>
  (Array.isArray(v) ? v : []).slice(0, max).map((x) => int(x));

export function cleanLegend(raw: unknown): LegendSave {
  const base = freshLegend(),
    src = obj(raw),
    q = obj(src.quests),
    r = obj(src.rift);
  base.quests.tier = int(q.tier, 2) as Tier;
  base.quests.done = int(q.done);
  base.quests.swapDay = int(q.swapDay);
  if (Array.isArray(q.slots))
    base.quests.slots = base.quests.slots.map((_, i) => {
      const s = obj((q.slots as unknown[])[i]);
      return { n: int(s.n), tier: int(s.tier, 2) as Tier, have: int(s.have) };
    });
  base.towers = counts(src.towers);
  for (const [k, p] of Object.entries(obj(src.paths)))
    if (safeKey(k) && (p === "a" || p === "b")) base.paths[k] = p;
  for (const [k, pair] of Object.entries(obj(src.troops)))
    if (safeKey(k) && Array.isArray(pair))
      base.troops[k] = [int(pair[0]), int(pair[1])];
  if (Array.isArray(src.nemeses))
    base.nemeses = src.nemeses
      .map(obj)
      .filter((n) => typeof n.id === "string" && safeKey(n.id) && typeof n.name === "string")
      .slice(0, MAX_NEMESES)
      .map((n) => ({
        id: n.id as string,
        name: (n.name as string).slice(0, 60),
        losses: Math.max(1, int(n.losses, 999)),
        wound: typeof n.wound === "number" && n.wound > 0 ? Math.min(0.3, n.wound) : 0,
        wave: Math.max(1, int(n.wave, 9999)),
      }));
  base.trophies = counts(src.trophies);
  base.felled = counts(src.felled);
  const scores = list(r.scores, 60),
    times = list(r.times, 60),
    n = Math.min(scores.length, times.length);
  base.rift = {
    week: int(r.week),
    best: int(r.best),
    wave: int(r.wave, 999),
    scores: scores.slice(0, n),
    times: times.slice(0, n),
    paid: int(r.paid, 7),
  };
  base.read = Array.isArray(src.read)
    ? [...new Set(src.read.filter((x): x is string => typeof x === "string" && safeKey(x)))].slice(0, 400)
    : [];
  base.castle = int(src.castle, 99);
  return base;
}

/** Kalıcı ilerlemenin işlediği turlar: herkese eşit olması gereken modlar dışarıda. */
export const legacyOn = (g: Game) => !g.stress && g.mode !== 3 && g.mode !== 4 && g.mode !== 7;

/* ---------------------------------------------------------------- Görevler */

export type Metric =
  | "kills" | "bosses" | "elites" | "treasures" | "troopKills" | "nemeses"
  | "healthyBoss" | "cleanWave" | "streak" | "fevers" | "echoes" | "sets"
  | "sefer" | "endless" | "stages" | "elementWaves" | "cards" | "waves";
export type QuestDef = {
  metric: Metric;
  icon: string;
  /** Kolay, orta, zor hedef. */
  goal: [number, number, number];
  /** true ise birikmez; tek seferde ulaşılan en yüksek değer sayılır. */
  peak?: boolean;
  text: (n: number, element: string) => string;
};
/** Her yuvanın kendi havuzu var; aynı anda iki aynı görev çıkmaz. */
export const QUESTS: QuestDef[][] = [
  [
    { metric: "kills", icon: "blade", goal: [150, 450, 1000], text: (n) => `${n} düşman yen` },
    { metric: "bosses", icon: "crown", goal: [2, 6, 12], text: (n) => `${n} boss yen` },
    { metric: "troopKills", icon: "shield", goal: [15, 60, 150], text: (n) => `Askerlerin ${n} düşman yensin` },
    { metric: "elites", icon: "crit", goal: [3, 9, 20], text: (n) => `${n} elit düşman yen` },
    { metric: "treasures", icon: "coin", goal: [1, 3, 6], text: (n) => `${n} Hazine Goblini yakala` },
  ],
  [
    { metric: "cleanWave", icon: "shield", goal: [3, 10, 20], text: (n) => `${n} dalgayı hiç can kaybetmeden bitir` },
    { metric: "echoes", icon: "pulse", goal: [4, 14, 30], text: (n) => `Sunak bağlıyken şok dalgasıyla ${n} yankı oluştur` },
    { metric: "healthyBoss", icon: "crown", goal: [1, 3, 6], text: (n) => `${n} boss'u canın %50'nin üstündeyken yen` },
    { metric: "streak", icon: "fast", goal: [15, 40, 80], peak: true, text: (n) => `Tek seride ${n} düşman yen` },
    { metric: "sets", icon: "tree", goal: [2, 7, 15], text: (n) => `${n} kez üçlü mühür tamamla` },
    { metric: "fevers", icon: "fast", goal: [2, 7, 15], text: (n) => `${n} kez Taşkınlık başlat` },
  ],
  [
    { metric: "sefer", icon: "play", goal: [8, 14, 20], peak: true, text: (n) => `Sefer'de ${n}. dalgayı bitir` },
    { metric: "elementWaves", icon: "pulse", goal: [8, 20, 40], text: (n, e) => `${e} elementiyle ${n} dalga bitir` },
    { metric: "stages", icon: "theme", goal: [1, 3, 6], text: (n) => `Dünya haritasında ${n} bölüm kazan` },
    { metric: "cards", icon: "multi", goal: [5, 14, 30], text: (n) => `${n} kart seç` },
    { metric: "endless", icon: "range", goal: [10, 22, 35], peak: true, text: (n) => `Sonsuz'da ${n}. dalgayı bitir` },
    { metric: "waves", icon: "blade", goal: [12, 35, 80], text: (n) => `Herhangi bir modda ${n} dalga bitir` },
  ],
];
export const TIER_NAMES = ["Kolay", "Orta", "Zor"] as const;
export const QUEST_REWARD = [30, 80, 170] as const;
export const CHEST_EVERY = 5;
export const CHEST_REWARD = 120;
export const SWAP_PRICE = 15;
const ELEMENTS = 6;

export type QuestView = {
  def: QuestDef; tier: Tier; goal: number; have: number; done: boolean; reward: number; element: number;
};
export function questAt(l: LegendSave, i: number): QuestView {
  const slot = l.quests.slots[i],
    pool = QUESTS[i],
    def = pool[slot.n % pool.length],
    goal = def.goal[slot.tier];
  return {
    def, goal, tier: slot.tier,
    have: Math.min(goal, slot.have),
    done: slot.have >= goal,
    reward: QUEST_REWARD[slot.tier],
    element: Math.floor(slot.n / pool.length) % ELEMENTS,
  };
}
export function track(g: Game, metric: Metric, amount = 1) {
  if (g.practice || amount <= 0) return;
  const l = g.save.legend;
  for (let i = 0; i < l.quests.slots.length; i++) {
    const slot = l.quests.slots[i],
      q = questAt(l, i);
    if (q.done || q.def.metric !== metric) continue;
    if (metric === "elementWaves" && g.element !== q.element) continue;
    slot.have = q.def.peak ? Math.max(slot.have, amount) : slot.have + amount;
    if (slot.have >= q.goal) {
      g.persist();
      g.emit({ type: "questDone", slot: i });
    }
  }
}
/** Biten görevin ödülünü verir ve yuvaya yenisini koyar. */
export function claimQuest(l: LegendSave, i: number) {
  if (!l.quests.slots[i]) return null;
  const q = questAt(l, i);
  if (!q.done) return null;
  l.quests.done++;
  l.quests.slots[i] = { n: l.quests.slots[i].n + 1, tier: l.quests.tier, have: 0 };
  const chest = l.quests.done % CHEST_EVERY === 0;
  return { crystals: q.reward + (chest ? CHEST_REWARD : 0), chest };
}
/** Zorluk yalnızca başlanmamış görevlere işler; ilerleme silinmez. */
export function setQuestTier(l: LegendSave, tier: Tier) {
  l.quests.tier = tier;
  for (const s of l.quests.slots) if (!s.have) s.tier = tier;
}
export const swapPrice = (l: LegendSave, day: number) => (l.quests.swapDay === day ? SWAP_PRICE : 0);
export function swapQuest(l: LegendSave, i: number, day: number) {
  if (!l.quests.slots[i] || questAt(l, i).done) return false;
  l.quests.swapDay = day;
  l.quests.slots[i] = { n: l.quests.slots[i].n + 1, tier: l.quests.tier, have: 0 };
  return true;
}
export const readyQuests = (l: LegendSave) =>
  l.quests.slots.filter((_, i) => questAt(l, i).done).length;
