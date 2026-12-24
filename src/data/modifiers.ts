export type ModifierId =
  | "blood_moon"
  | "mana_storm"
  | "ice_age"
  | "double_elite"
  | "dark_mist"
  | "gold_rain"
  | "volcanic_eruption"
  | "mirror_foes"
  | "time_fracture"
  | "silent_shrines"
  | "chaotic_portals"
  | "sacred_grounds"
  | "obsidian_resonance"
  | "toxic_spores"
  | "frost_armor"
  | "ember_heat"
  | "clockwork_overdrive"
  | "void_warp"
  | "seal_convergence"
  | "crystal_surge"
  | "rapid_march"
  | "iron_phalanx"
  | "arcane_frenzy"
  | "bounty_hunt"
  | "glass_battlefield"
  | "shrine_blessing";

export interface ModifierEffects {
  enemyHpMult?: number;
  enemyDmgMult?: number;
  enemySpdMult?: number;
  goldMult?: number;
  crystalMult?: number;
  eliteBonus?: number;
  shrineCdMult?: number;
  burstCdMult?: number;
  towerRangeMult?: number;
  towerRateMult?: number;
  dotMult?: number;
  slowResist?: number;
  reflectPct?: number;
  periodicHazard?: boolean;
  portalWaves?: boolean;
  silencePulse?: boolean;
  healingZone?: boolean;
  heatBuildup?: boolean;
}

export interface StageModifierDef {
  id: ModifierId;
  name: string;
  desc: string;
  icon: string;
  color: string;
  effects: ModifierEffects;
}

export const STAGE_MODIFIERS: readonly StageModifierDef[] = [
  {
    id: "blood_moon",
    name: "Kanlı Ay",
    desc: "Düşman saldırısı +%25, hızı +%10 artar; kazanılan altın +%20, kristal +%15 yükselir.",
    icon: "crit",
    color: "#ef4444",
    effects: {
      enemyDmgMult: 1.25,
      enemySpdMult: 1.1,
      goldMult: 1.2,
      crystalMult: 1.15,
    },
  },
  {
    id: "mana_storm",
    name: "Mana Fırtınası",
    desc: "Sunak ve Şok Dalgası bekleme süreleri %30 kısalır; düşman canı +%18 artar.",
    icon: "pulse",
    color: "#38bdf8",
    effects: {
      shrineCdMult: 0.7,
      burstCdMult: 0.7,
      enemyHpMult: 1.18,
    },
  },
  {
    id: "ice_age",
    name: "Buzul Çağı",
    desc: "Düşmanlar yavaşlatmaya %45 direnç kazanır ve %15 daha dayanıklı olur; kristal +%15 artar.",
    icon: "shield",
    color: "#67e8f9",
    effects: {
      slowResist: 0.45,
      enemyHpMult: 1.15,
      crystalMult: 1.15,
    },
  },
  {
    id: "double_elite",
    name: "Çifte Elit",
    desc: "Elit dalgalarda ek elit düşman belirir; ödül altını +%25 ve kristal +%20 artar.",
    icon: "crown",
    color: "#f59e0b",
    effects: {
      eliteBonus: 1,
      goldMult: 1.25,
      crystalMult: 1.2,
    },
  },
  {
    id: "dark_mist",
    name: "Karanlık Sis",
    desc: "Görüş daralır ve kule menzili %14 azalır; düşmanlar %18 daha fazla altın bırakır.",
    icon: "range",
    color: "#64748b",
    effects: {
      towerRangeMult: 0.86,
      goldMult: 1.18,
    },
  },
  {
    id: "gold_rain",
    name: "Altın Yağmuru",
    desc: "Tüm düşmanlar %35 daha fazla altın bırakır, ancak %12 daha hızlı ilerler.",
    icon: "coin",
    color: "#eab308",
    effects: {
      goldMult: 1.35,
      enemySpdMult: 1.12,
    },
  },
  {
    id: "volcanic_eruption",
    name: "Volkanik Patlama",
    desc: "Arenada dönemsel lav patlamaları oluşur; süreli hasarlar +%25 güçlenir, kristal +%15 artar.",
    icon: "blade",
    color: "#f97316",
    effects: {
      periodicHazard: true,
      dotMult: 1.25,
      crystalMult: 1.15,
    },
  },
  {
    id: "mirror_foes",
    name: "Aynalı Düşmanlar",
    desc: "Düşmanlar alınan hasarın %8'ini kuleye yansıtır; buna karşılık %20 ek altın bırakır.",
    icon: "bounce",
    color: "#e879f9",
    effects: {
      reflectPct: 0.08,
      goldMult: 1.2,
    },
  },
  {
    id: "time_fracture",
    name: "Zaman Kırılması",
    desc: "Kule atış hızı +%22 ve düşman hareket hızı +%22 artar; tempo hızlanır.",
    icon: "fast",
    color: "#a78bfa",
    effects: {
      towerRateMult: 1.22,
      enemySpdMult: 1.22,
    },
  },
  {
    id: "silent_shrines",
    name: "Sessiz Sunaklar",
    desc: "Dönemsel susturma nabızları sunak beklemesini %25 uzatır; kristal kazancı +%25 artar.",
    icon: "lock",
    color: "#94a3b8",
    effects: {
      silencePulse: true,
      shrineCdMult: 1.25,
      crystalMult: 1.25,
    },
  },
  {
    id: "chaotic_portals",
    name: "Kaotik Portallar",
    desc: "Dalga ortasında açılan portallardan yan açılardan akın gelir; altın +%20, kristal +%15 artar.",
    icon: "arrow",
    color: "#c084fc",
    effects: {
      portalWaves: true,
      goldMult: 1.2,
      crystalMult: 1.15,
    },
  },
  {
    id: "sacred_grounds",
    name: "Kutsal Topraklar",
    desc: "Kule çevresindeki kutsal alan dönemsel iyileşme sağlar; düşman canı +%15 artar.",
    icon: "tree",
    color: "#4ade80",
    effects: {
      healingZone: true,
      enemyHpMult: 1.15,
    },
  },
  {
    id: "obsidian_resonance",
    name: "Obsidyen Yankısı",
    desc: "Mor kristaller Şok Dalgası süresini %20 kısaltır; düşman hasarı +%12 yükselir.",
    icon: "crystal",
    color: "#a855f7",
    effects: {
      burstCdMult: 0.8,
      enemyDmgMult: 1.12,
    },
  },
  {
    id: "toxic_spores",
    name: "Zehirli Sporlar",
    desc: "Zehir ve yakma etkileri %35 daha güçlü işler; düşman canı +%14 artar.",
    icon: "tree",
    color: "#22c55e",
    effects: {
      dotMult: 1.35,
      enemyHpMult: 1.14,
    },
  },
  {
    id: "frost_armor",
    name: "Buzul Zırhı",
    desc: "Düşmanlar +%20 can ve %30 yavaşlatma direnci taşır; ancak %10 daha yavaş yürür.",
    icon: "shield",
    color: "#38bdf8",
    effects: {
      enemyHpMult: 1.2,
      slowResist: 0.3,
      enemySpdMult: 0.9,
    },
  },
  {
    id: "ember_heat",
    name: "Kor Isısı",
    desc: "Savaş uzadıkça artan ısı hem kule atış hızını (+%15) hem düşman hasarını (+%18) yükseltir.",
    icon: "pulse",
    color: "#fb923c",
    effects: {
      heatBuildup: true,
      towerRateMult: 1.15,
      enemyDmgMult: 1.18,
    },
  },
  {
    id: "clockwork_overdrive",
    name: "Çark Aşırı Yükü",
    desc: "Mekanik ritim atış hızını +%18 ve menzili +%8 artırır; düşman canı +%18 büyür.",
    icon: "settings",
    color: "#facc15",
    effects: {
      towerRateMult: 1.18,
      towerRangeMult: 1.08,
      enemyHpMult: 1.18,
    },
  },
  {
    id: "void_warp",
    name: "Boşluk Bükülmesi",
    desc: "Portallar ve ani hızlanmalar düşman hızını +%15 artırır; Şok Dalgası %18 daha çabuk dolar.",
    icon: "multi",
    color: "#a855f7",
    effects: {
      portalWaves: true,
      enemySpdMult: 1.15,
      burstCdMult: 0.82,
    },
  },
  {
    id: "seal_convergence",
    name: "Mühür Yakınsaması",
    desc: "Altı krallığın gücü çakışır: düşman canı +%22, hasarı +%15; kristal ödülü +%30 artar.",
    icon: "crown",
    color: "#f5c56b",
    effects: {
      enemyHpMult: 1.22,
      enemyDmgMult: 1.15,
      crystalMult: 1.3,
      periodicHazard: true,
    },
  },
  {
    id: "crystal_surge",
    name: "Kristal Taşkını",
    desc: "Bölüm kristal kazancı +%30 artar; düşmanlar %16 daha yüksek canla gelir.",
    icon: "crystal",
    color: "#2dd4bf",
    effects: {
      crystalMult: 1.3,
      enemyHpMult: 1.16,
    },
  },
  {
    id: "rapid_march",
    name: "Hızlı Yürüyüş",
    desc: "Düşmanlar %20 daha hızlı hücum eder, ancak canları %10 daha düşüktür.",
    icon: "fast",
    color: "#fb7185",
    effects: {
      enemySpdMult: 1.2,
      enemyHpMult: 0.9,
    },
  },
  {
    id: "iron_phalanx",
    name: "Demir Falanks",
    desc: "Düşman canı +%26 yükselir, hareket hızı %12 düşer; altın kazancı +%18 artar.",
    icon: "shield",
    color: "#9ca3af",
    effects: {
      enemyHpMult: 1.26,
      enemySpdMult: 0.88,
      goldMult: 1.18,
    },
  },
  {
    id: "arcane_frenzy",
    name: "Arkan Çılgınlık",
    desc: "Sunak bekleme süresi %22 kısalır ve süreli hasarlar +%20 artar; düşman hasarı +%15 yükselir.",
    icon: "pulse",
    color: "#818cf8",
    effects: {
      shrineCdMult: 0.78,
      dotMult: 1.2,
      enemyDmgMult: 1.15,
    },
  },
  {
    id: "bounty_hunt",
    name: "Ödül Avı",
    desc: "Ek elit hedefler sahaya iner; yenilen her düşman %28 daha fazla altın bırakır.",
    icon: "coin",
    color: "#f59e0b",
    effects: {
      eliteBonus: 1,
      goldMult: 1.28,
    },
  },
  {
    id: "glass_battlefield",
    name: "Kırılgan Cephe",
    desc: "Düşman canı %18 azalır, ancak saldırıları %35 daha yıkıcı hale gelir.",
    icon: "blade",
    color: "#f43f5e",
    effects: {
      enemyHpMult: 0.82,
      enemyDmgMult: 1.35,
    },
  },
  {
    id: "shrine_blessing",
    name: "Sunak Bereketi",
    desc: "Sunak beklemesi %20 kısalır ve kule alanı can yeniler; ek elit düşmanlar belirir.",
    icon: "tree",
    color: "#34d399",
    effects: {
      shrineCdMult: 0.8,
      healingZone: true,
      eliteBonus: 1,
    },
  },
];

export const MODIFIER_MAP: Record<ModifierId, StageModifierDef> =
  Object.fromEntries(STAGE_MODIFIERS.map((m) => [m.id, m])) as Record<
    ModifierId,
    StageModifierDef
  >;

export function getModifier(id: string): StageModifierDef | undefined {
  return MODIFIER_MAP[id as ModifierId];
}
