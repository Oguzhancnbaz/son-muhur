import type { RealmId } from "../data/realms";

// Sonsuz mod: yenilen krallık boss'unun bıraktığı, tur boyunca biriken mühürler.
export const SEAL_MAX = 5;
export const FIRST_SEAL_WAVE = 30;
export const SEAL_REFILL_EVERY = 4; // kart destesi bitince boşalan sırayı doldurur

export const SEAL = {
  damage: 0.25,
  damageRateCost: 0.05,
  heal: 0.1,
  slow: 0.05,
  crit: 0.4,
  critLifeCost: 0.05,
  rate: 0.16,
  rateBarrierCost: 0.08,
  boss: 0.3,
  bossGoldCost: 0.05,
  life: 0.15,
} as const;
const pct = (v: number) => "%" + Math.round(v * 100);
const minus = (v: number) => "−\u2060" + pct(v); // satır sonunda eksi işareti ayrılmasın

export type SealLevels = Partial<Record<RealmId, number>>;
export type SealDef = { id: RealmId; name: string; glyph: string; desc: string };

export const SEALS: readonly SealDef[] = [
  { id: "r1", name: "Obsidyen Mührü", glyph: "blade", desc: `Hasar +${pct(SEAL.damage)}, atış hızı ${minus(SEAL.damageRateCost)}` },
  { id: "r2", name: "Koruluk Mührü", glyph: "tree", desc: `Her dalga sonunda azami canın ${pct(SEAL.heal)} kadarı onarılır` },
  { id: "r3", name: "Buzul Mührü", glyph: "pulse", desc: `Yeni gelen düşmanlar ${pct(SEAL.slow)} daha yavaş` },
  { id: "r4", name: "Kül Mührü", glyph: "crit", desc: `Kritik hasar çarpanı +${String(SEAL.crit).replace(".", ",")}, azami can ${minus(SEAL.critLifeCost)}` },
  { id: "r5", name: "Dişli Mührü", glyph: "fast", desc: `Atış hızı +${pct(SEAL.rate)}, azami bariyer ${minus(SEAL.rateBarrierCost)}` },
  { id: "r6", name: "Boşluk Mührü", glyph: "crown", desc: `Boss ve elitlere hasar +${pct(SEAL.boss)}, düşman altını ${minus(SEAL.bossGoldCost)}` },
  { id: "r7", name: "Son Mühür", glyph: "shield", desc: `Azami can +${pct(SEAL.life)}, aynı miktarda can yenilenir` },
];

export const getSeal = (id: string) => SEALS.find((s) => s.id === id);

// Yenilen krallığın mührü (dolu değilse) her zaman sunulur, kalanı rastgeledir.
export function sealDraft(levels: SealLevels, rng: () => number, first?: RealmId) {
  const pool = SEALS.map((s) => s.id).filter((id) => (levels[id] ?? 0) < SEAL_MAX),
    out: RealmId[] = [];
  if (first && pool.includes(first)) out.push(...pool.splice(pool.indexOf(first), 1));
  while (out.length < 3 && pool.length)
    out.push(...pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1));
  return out;
}

export function validSeals(levels: unknown, offers: unknown) {
  const known = (id: unknown) => typeof id === "string" && !!getSeal(id);
  if (offers !== undefined && !(Array.isArray(offers) && offers.length <= 3 && offers.every(known)))
    return false;
  if (levels === undefined) return true;
  if (!levels || typeof levels !== "object" || Array.isArray(levels)) return false;
  return Object.entries(levels).every(
    ([id, n]) => known(id) && Number.isInteger(n) && (n as number) >= 0 && (n as number) <= SEAL_MAX,
  );
}
