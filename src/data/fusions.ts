export type FusionId =
  | "polar_storm"
  | "inferno_plague"
  | "godspear"
  | "bullet_tempest"
  | "mirror_citadel"
  | "supernova"
  | "crimson_harvest"
  | "eternal_echo"
  | "golden_apocalypse"
  | "soul_legion";

export interface FusionClause {
  clauseId: string;
  label: string;
  cards?: readonly number[];
  elements?: readonly number[];
  specs?: readonly string[];
}

export interface FusionConditionState {
  clauseId: string;
  label: string;
  met: boolean;
  candidateSatisfies: boolean;
}

export interface FusionHint {
  id: FusionId;
  name: string;
  enName: string;
  desc: string;
  active: boolean;
  metConditions: string[];
  missingConditions: string[];
  candidateSatisfies: string[];
  wouldUnlockNow: boolean;
  clauses: FusionConditionState[];
}

export interface FusionDef {
  id: FusionId;
  name: string;
  enName: string;
  desc: string;
  requirementsDesc: string;
  clauses: readonly FusionClause[];
  cardsAny?: number[];
  cardsAll?: number[];
  elementsAny?: number[];
  specAny?: string[];
  minMatches: number;
  cooldown: number;
  damageMult: number;
  radius: number;
  maxTriggersPerSec: number;
  maxChain: number;
  bossMult: number;
  vfxEvent: string;
}

export const FUSIONS: readonly FusionDef[] = [
  {
    id: "polar_storm",
    name: "Kutup Fırtınası",
    enName: "Polar Storm",
    desc: "Yavaşlatılmış veya donmuş hedeflere sıçrayan yıldırım şok dalgası patlatır ve alanı dondurarak parçalar.",
    requirementsDesc: "Buz (elem) / Kırağı (13) + Yıldırım (elem) / Yıldırım (14)",
    clauses: [
      { clauseId: "frost", label: "Buz elementi veya Kırağı (13)", elements: [1], cards: [13] },
      { clauseId: "lightning", label: "Yıldırım elementi veya Yıldırım (14)", elements: [2], cards: [14] },
    ],
    cardsAny: [13, 14],
    elementsAny: [1, 2],
    minMatches: 2,
    cooldown: 1.4,
    damageMult: 1.45,
    radius: 110,
    maxTriggersPerSec: 1.2,
    maxChain: 4,
    bossMult: 0.72,
    vfxEvent: "fusion_polar_storm",
  },
  {
    id: "inferno_plague",
    name: "Cehennem Salgını",
    enName: "Inferno Plague",
    desc: "Yanma ve zehir aynı anda bulunan hedefler ölünce çevredeki düşmanlara patlayıcı asit-alev yayar.",
    requirementsDesc: "Ateş (elem) / Kor (12) + Zehir (elem) / Zehir (15)",
    clauses: [
      { clauseId: "fire", label: "Ateş elementi veya Kor (12)", elements: [0], cards: [12] },
      { clauseId: "poison", label: "Zehir elementi veya Zehir (15)", elements: [3], cards: [15] },
    ],
    cardsAny: [12, 15],
    elementsAny: [0, 3],
    minMatches: 2,
    cooldown: 0.9,
    damageMult: 1.35,
    radius: 120,
    maxTriggersPerSec: 1.5,
    maxChain: 3,
    bossMult: 0.65,
    vfxEvent: "fusion_inferno_plague",
  },
  {
    id: "godspear",
    name: "Tanrı Mızrağı",
    enName: "Godspear",
    desc: "Kritik vuruşlar tüm zırhı delip hattaki hedefleri biçen ilahi bir ışık mızrağına dönüşür.",
    requirementsDesc: "(Acımasız 18 veya Aşırı Kritik 33) + Zırh delici (20)",
    clauses: [
      { clauseId: "pierce", label: "Zırh delici (20)", cards: [20] },
      { clauseId: "crit_power", label: "Acımasız (18) veya Aşırı Kritik (33)", cards: [18, 33] },
    ],
    cardsAny: [18, 33, 20],
    cardsAll: [20],
    minMatches: 2,
    cooldown: 1.2,
    damageMult: 1.9,
    radius: 56,
    maxTriggersPerSec: 1.4,
    maxChain: 5,
    bossMult: 1.0,
    vfxEvent: "fusion_godspear",
  },
  {
    id: "bullet_tempest",
    name: "Mermi Kasırgası",
    enName: "Bullet Tempest",
    desc: "Her 3. salvoda tüm çoklu mermiler ek yüksek hızlı sekme kazanarak etrafı çapraz ateşle tarar.",
    requirementsDesc: "Çifte atış (24) + (Yankı 21 veya Üç diş 29)",
    clauses: [
      { clauseId: "multishot", label: "Çifte atış (24)", cards: [24] },
      { clauseId: "ricochet", label: "Yankı (21) veya Üç diş (29)", cards: [21, 29] },
    ],
    cardsAny: [24, 21, 29],
    cardsAll: [24],
    minMatches: 2,
    cooldown: 1.6,
    damageMult: 0.85,
    radius: 170,
    maxTriggersPerSec: 1.0,
    maxChain: 6,
    bossMult: 0.78,
    vfxEvent: "fusion_bullet_tempest",
  },
  {
    id: "mirror_citadel",
    name: "Ayna Kalesi",
    enName: "Mirror Citadel",
    desc: "Bariyer hasar emdiğinde dairesel kristal bir dalga salarak saldırganları geri yansıtır ve yenilenme sağlar.",
    requirementsDesc:
      "Kalkan (17) + (Çelik kalp 4 veya Kan bağı 16 veya Muhafız uzmanlığı)",
    clauses: [
      { clauseId: "shield", label: "Kalkan (17)", cards: [17] },
      { clauseId: "fortitude", label: "Çelik kalp (4), Kan bağı (16) veya Muhafız uzmanlığı", cards: [4, 16], specs: ["guardian"] },
    ],
    cardsAny: [17, 4, 16],
    cardsAll: [17],
    specAny: ["guardian"],
    minMatches: 2,
    cooldown: 1.5,
    damageMult: 1.6,
    radius: 145,
    maxTriggersPerSec: 1.0,
    maxChain: 1,
    bossMult: 0.85,
    vfxEvent: "fusion_mirror_citadel",
  },
  {
    id: "supernova",
    name: "Süpernova",
    enName: "Supernova",
    desc: "Kara delik ve Şok Dalgası patlamaları devasa bir çekim halkası yaratarak düşmanları merkeze çekip yakar.",
    requirementsDesc:
      "Kara delik (26) + (Kıyamet 28 veya Kıvılcım Halkası 34)",
    clauses: [
      { clauseId: "singularity", label: "Kara delik (26)", cards: [26] },
      { clauseId: "blast", label: "Kıyamet (28) veya Kıvılcım Halkası (34)", cards: [28, 34] },
    ],
    cardsAny: [26, 28, 34],
    cardsAll: [26],
    minMatches: 2,
    cooldown: 6.0,
    damageMult: 2.6,
    radius: 260,
    maxTriggersPerSec: 0.5,
    maxChain: 1,
    bossMult: 0.8,
    vfxEvent: "fusion_supernova",
  },
  {
    id: "crimson_harvest",
    name: "Kanlı Hasat",
    enName: "Crimson Harvest",
    desc: "Düşük canlı hedeflerin infazı kan dalgası yaratır, kuleyi iyileştirir ve yakındaki rakipleri işaretler.",
    requirementsDesc: "İnfaz (10) + (Kan bağı 16 veya Karanlık element)",
    clauses: [
      { clauseId: "execute", label: "İnfaz (10)", cards: [10] },
      { clauseId: "siphon", label: "Kan bağı (16) veya Karanlık elementi", cards: [16], elements: [4] },
    ],
    cardsAny: [10, 16],
    cardsAll: [10],
    elementsAny: [4],
    minMatches: 2,
    cooldown: 0.8,
    damageMult: 1.4,
    radius: 95,
    maxTriggersPerSec: 1.6,
    maxChain: 2,
    bossMult: 0.9,
    vfxEvent: "fusion_crimson_harvest",
  },
  {
    id: "eternal_echo",
    name: "Ebedi Yankı",
    enName: "Eternal Echo",
    desc: "Sunak yankısı bir kez daha düşük güçle yinelenir ve Şok Dalgası ile Sunak bekleme süresini azaltır.",
    requirementsDesc: "Sunak Nabzı (30) + (Yankı Odası 31 veya Akıntı 7)",
    clauses: [
      { clauseId: "shrine_pulse", label: "Sunak Nabzı (30)", cards: [30] },
      { clauseId: "echo_cd", label: "Yankı Odası (31) veya Akıntı (7)", cards: [31, 7] },
    ],
    cardsAny: [30, 31, 7],
    cardsAll: [30],
    minMatches: 2,
    cooldown: 4.5,
    damageMult: 1.55,
    radius: 220,
    maxTriggersPerSec: 0.6,
    maxChain: 2,
    bossMult: 0.95,
    vfxEvent: "fusion_eternal_echo",
  },
  {
    id: "golden_apocalypse",
    name: "Altın Kıyamet",
    enName: "Golden Apocalypse",
    desc: "Taşkınlık sırasında öldürülen düşmanlar altın meteorları yağdırarak yakındakilere altın kaynaklı alan hasarı vurur.",
    requirementsDesc:
      "Altın Hırsı (38) + (Tüccar 5 / Kasa 22 / Taşkınlık Çekirdeği 39 / Simyacı)",
    clauses: [
      { clauseId: "greed", label: "Altın Hırsı (38)", cards: [38] },
      { clauseId: "wealth", label: "Tüccar (5), Kasa (22), Taşkınlık Çekirdeği (39) veya Simyacı", cards: [5, 22, 39], specs: ["alchemist"] },
    ],
    cardsAny: [38, 5, 22, 39],
    cardsAll: [38],
    specAny: ["alchemist"],
    minMatches: 2,
    cooldown: 1.1,
    damageMult: 1.5,
    radius: 130,
    maxTriggersPerSec: 1.25,
    maxChain: 3,
    bossMult: 0.7,
    vfxEvent: "fusion_golden_apocalypse",
  },
  {
    id: "soul_legion",
    name: "Ruh Ordusu",
    enName: "Soul Legion",
    desc: "Yüksek seride veya düşük canda ruh okçuları belirip en tehlikeli hedeflere sürekli hayalet salvosu yağdırır.",
    requirementsDesc:
      "(Ruh Çağıran / Anka 27 / Karanlık elem) + (Taşkınlık Çekirdeği 39 / Son direniş 23 / İlk kan 11)",
    clauses: [
      { clauseId: "spirit_source", label: "Ruh Çağıran, Anka (27) veya Karanlık elementi", cards: [27], elements: [4], specs: ["soulbinder"] },
      { clauseId: "spirit_fuel", label: "Taşkınlık Çekirdeği (39), Son direniş (23) veya İlk kan (11)", cards: [39, 23, 11] },
    ],
    cardsAny: [27, 39, 23, 11],
    elementsAny: [4],
    specAny: ["soulbinder"],
    minMatches: 2,
    cooldown: 2.2,
    damageMult: 1.25,
    radius: 190,
    maxTriggersPerSec: 1.0,
    maxChain: 4,
    bossMult: 0.85,
    vfxEvent: "fusion_soul_legion",
  },
];

export function isFusionClauseMet(
  clause: FusionClause,
  cards: ReadonlySet<number>,
  element: number,
  spec: string,
  candidateCardId?: number,
): boolean {
  if (clause.elements && clause.elements.includes(element)) return true;
  if (clause.specs && spec && clause.specs.includes(spec)) return true;
  if (clause.cards) {
    for (let i = 0; i < clause.cards.length; i++) {
      const id = clause.cards[i];
      if (cards.has(id) || (candidateCardId !== undefined && id === candidateCardId)) {
        return true;
      }
    }
  }
  return false;
}

export function evaluateActiveFusions(
  cards: ReadonlySet<number>,
  element: number,
  spec: string,
): FusionId[] {
  const active: FusionId[] = [];
  for (let i = 0; i < FUSIONS.length; i++) {
    const def = FUSIONS[i];
    if (def.clauses.every((c) => isFusionClauseMet(c, cards, element, spec))) {
      active.push(def.id);
    }
  }
  return active;
}

export function computeFusionHints(
  cards: ReadonlySet<number>,
  element: number,
  spec: string,
  candidateCardId?: number,
): FusionHint[] {
  const validCandidate =
    candidateCardId !== undefined &&
    Number.isInteger(candidateCardId) &&
    candidateCardId >= 0 &&
    !cards.has(candidateCardId)
      ? candidateCardId
      : undefined;

  return FUSIONS.map((def) => {
    const metConditions: string[] = [];
    const missingConditions: string[] = [];
    const candidateSatisfies: string[] = [];
    const clauses: FusionConditionState[] = [];
    let allMetWithCandidate = true;

    for (let i = 0; i < def.clauses.length; i++) {
      const c = def.clauses[i];
      const metNow = isFusionClauseMet(c, cards, element, spec);
      const metWithCand =
        validCandidate !== undefined
          ? isFusionClauseMet(c, cards, element, spec, validCandidate)
          : metNow;
      const candMatchesClause =
        validCandidate !== undefined &&
        Boolean(c.cards && c.cards.includes(validCandidate));

      if (metNow) metConditions.push(c.label);
      else missingConditions.push(c.label);

      if (!metNow && candMatchesClause) {
        candidateSatisfies.push(c.label);
      }
      if (!metWithCand) allMetWithCandidate = false;

      clauses.push({
        clauseId: c.clauseId,
        label: c.label,
        met: metNow,
        candidateSatisfies: candMatchesClause,
      });
    }

    const active = missingConditions.length === 0;
    const wouldUnlockNow =
      !active && validCandidate !== undefined && allMetWithCandidate;

    return {
      id: def.id,
      name: def.name,
      enName: def.enName,
      desc: def.desc,
      active,
      metConditions,
      missingConditions,
      candidateSatisfies,
      wouldUnlockNow,
      clauses,
    };
  });
}
