export type EliteAffixId =
  | "berserker"
  | "vampiric"
  | "regenerating"
  | "explosive"
  | "commander"
  | "spectral"
  | "splitting"
  | "arcane_ward"
  | "siegebreaker"
  | "time_thief";

export interface EliteAffixDef {
  id: EliteAffixId;
  name: string;
  desc: string;
  colorHex: string;
  vfxKey: string;
}

export const ELITE_AFFIXES: readonly EliteAffixDef[] = [
  {
    id: "berserker",
    name: "Öfkeli",
    desc: "Canı %50 altına inince hızı ve saldırısı +%40 artar.",
    colorHex: "#ff4d4d",
    vfxKey: "affix_berserker",
  },
  {
    id: "vampiric",
    name: "Vampir",
    desc: "Kuleye verdiği hasarın %120'si kadar can yeniler.",
    colorHex: "#c0266c",
    vfxKey: "affix_vampiric",
  },
  {
    id: "regenerating",
    name: "Yenilenen",
    desc: "Son 1,8 sn içinde hasar almadıysa saniyede azami canın %4'ünü yeniler.",
    colorHex: "#4ade80",
    vfxKey: "affix_regenerating",
  },
  {
    id: "explosive",
    name: "Patlayıcı",
    desc: "Öldüğünde kısa uyarıyla patlayarak yakındaki düşmanlara/kuleye (yakınsa) şok dalgası salar.",
    colorHex: "#ff8c24",
    vfxKey: "affix_explosive",
  },
  {
    id: "commander",
    name: "Komutan",
    desc: "110 birim çevresindeki müttefiklerin hızını ve saldırısını +%18 güçlendirir.",
    colorHex: "#facc15",
    vfxKey: "affix_commander",
  },
  {
    id: "spectral",
    name: "Hayalet",
    desc: "Kule vuruşlarından %20 kaçınma şansı vardır; yavaşlatma etkisi yarıya iner.",
    colorHex: "#93c5fd",
    vfxKey: "affix_spectral",
  },
  {
    id: "splitting",
    name: "Bölünen",
    desc: "Öldüğünde daha küçük 2 minyon yaratır (Bölücü düşmanda çıkmaz).",
    colorHex: "#2dd4bf",
    vfxKey: "affix_splitting",
  },
  {
    id: "arcane_ward",
    name: "Büyü Kalkanlı",
    desc: "Doğuşta azami canın %35'i kadar büyü zırhı taşır ve ilk donmayı engeller.",
    colorHex: "#a78bfa",
    vfxKey: "affix_arcane_ward",
  },
  {
    id: "siegebreaker",
    name: "Kuşatmacı",
    desc: "Bariyere %50 fazla vurur ve kuleye ağır sarsıntı bırakır.",
    colorHex: "#fb7185",
    vfxKey: "affix_siegebreaker",
  },
  {
    id: "time_thief",
    name: "Zaman Hırsızı",
    desc: "Ölmeden kuleye ulaşırsa Şok Dalgası süresini 1,5 sn uzatır.",
    colorHex: "#67e8f9",
    vfxKey: "affix_time_thief",
  },
];

export const INCOMPATIBLE_AFFIX_PAIRS: readonly [EliteAffixId, EliteAffixId][] =
  [
    ["vampiric", "regenerating"],
    ["spectral", "arcane_ward"],
    ["splitting", "explosive"],
    ["berserker", "time_thief"],
    ["commander", "splitting"],
  ];

function areIncompatible(a: EliteAffixId, b: EliteAffixId): boolean {
  return INCOMPATIBLE_AFFIX_PAIRS.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

export function eliteChance(wave: number, heat: number): number {
  if (wave <= 4) return 0;
  const wavePart = Math.min(0.22, (wave - 4) * 0.015);
  const heatPart = Math.max(0, heat) * 0.026;
  return Math.min(0.35, wavePart + heatPart);
}

export function secondAffixChance(wave: number, heat: number): number {
  if (wave < 11 && heat < 3) return 0;
  const wavePart = wave >= 11 ? Math.min(0.3, (wave - 10) * 0.03) : 0;
  const heatPart = Math.max(0, heat) * 0.06;
  return Math.min(0.55, wavePart + heatPart);
}

export function rollEliteAffixes(
  kind: string,
  wave: number,
  heat: number,
  rng: () => number,
): EliteAffixId[] {
  if (kind === "boss" || kind === "treasure") return [];
  if (rng() >= eliteChance(wave, heat)) return [];

  const pool = ELITE_AFFIXES.map((a) => a.id).filter(
    (id) => !(kind === "splitter" && id === "splitting"),
  );
  if (!pool.length) return [];

  const first = pool[Math.floor(rng() * pool.length)];
  const result: EliteAffixId[] = [first];

  if (rng() < secondAffixChance(wave, heat)) {
    const secondPool = pool.filter(
      (id) => id !== first && !areIncompatible(first, id),
    );
    if (secondPool.length) {
      result.push(secondPool[Math.floor(rng() * secondPool.length)]);
    }
  }

  return result;
}
