export type RouteKind = "safe" | "risky";

export type RouteObjective =
  | "survive"
  | "shrine_echoes"
  | "boss_interrupt"
  | "no_hp_loss_waves"
  | "elite_kills";

export type RiskyContractFamily =
  | "echo_pact"
  | "breaker_pact"
  | "unscathed_pact"
  | "hunter_pact";

export interface RouteOffer {
  id: string;
  name: string;
  description: string;
  kind: RouteKind;
  startWave: number;
  endWave: number;
  objective: RouteObjective;
  target: number;
  rewardGold: number;
  rewardCrystals: number;
}

export interface ActiveRoute extends RouteOffer {
  progress: number;
  resolved: boolean;
}

export interface RouteResult {
  id: string;
  name: string;
  description: string;
  kind: RouteKind;
  startWave: number;
  endWave: number;
  objective: RouteObjective;
  target: number;
  progress: number;
  success: boolean;
  rewardGold: number;
  rewardCrystals: number;
  grantedGold: number;
  grantedCrystals: number;
}

export interface RouteStageConfig {
  offerAfterWave: 5 | 10 | 15;
  startWave: number;
  endWave: number;
  safeGold: number;
  safeCrystals: number;
}

export const ROUTE_STAGES: readonly RouteStageConfig[] = [
  { offerAfterWave: 5, startWave: 6, endWave: 10, safeGold: 75, safeCrystals: 8 },
  { offerAfterWave: 10, startWave: 11, endWave: 15, safeGold: 110, safeCrystals: 12 },
  { offerAfterWave: 15, startWave: 16, endWave: 20, safeGold: 150, safeCrystals: 18 },
] as const;

export interface RouteReachabilityContext {
  elitesEnabled: boolean;
  bossAIEnabled: boolean;
  hasGlassCannon: boolean;
  hasBloodPact: boolean;
  endWaveOverride?: number;
  hasBossInSpan?: boolean;
  hasElitesInSpan?: boolean;
  guaranteedElites?: number;
  stageIdxOverride?: number;
}

export interface RiskyContractTemplate {
  family: RiskyContractFamily;
  name: string;
  objective: RouteObjective;
  targets: [number, number, number];
  rewardGold: [number, number, number];
  rewardCrystals: [number, number, number];
  describe: (startWave: number, endWave: number, target: number) => string;
  isReachable: (ctx: RouteReachabilityContext) => boolean;
}

export const RISKY_CONTRACTS: readonly RiskyContractTemplate[] = [
  {
    family: "echo_pact",
    name: "Yankı Yemini",
    objective: "shrine_echoes",
    targets: [2, 3, 3],
    rewardGold: [150, 215, 290],
    rewardCrystals: [18, 26, 38],
    describe: (s, e, t) =>
      `${s}–${e}. dalgalarda en az ${t} başarılı Sunak Yankısı (en az 1 düşmana vuran) tetikle. Başarısızlıkta ek ödül verilmez.`,
    isReachable: () => true,
  },
  {
    family: "breaker_pact",
    name: "Mühür Kırıcı Sözleşmesi",
    objective: "boss_interrupt",
    targets: [1, 1, 1],
    rewardGold: [165, 235, 315],
    rewardCrystals: [20, 28, 42],
    describe: (s, e) =>
      `${s}–${e}. dalgalarda ${e}. dalga boss'unun saldırısını Sunak Yankısı ile kes. Başarısızlıkta ek ödül verilmez.`,
    isReachable: (ctx) =>
      ctx.bossAIEnabled && ctx.hasBossInSpan !== false,
  },
  {
    family: "unscathed_pact",
    name: "Kusursuz Savunma",
    objective: "no_hp_loss_waves",
    targets: [3, 3, 2],
    rewardGold: [160, 225, 305],
    rewardCrystals: [19, 27, 40],
    describe: (s, e, t) =>
      `${s}–${e}. dalgalarda en az ${t} dalgayı kule canı kaybetmeden bitir (bariyerin emdiği hasar sayılmaz; can kaybı iyileşmeyle silinmez).`,
    isReachable: () => true,
  },
  {
    family: "hunter_pact",
    name: "Elit Avı",
    objective: "elite_kills",
    targets: [3, 5, 6],
    rewardGold: [155, 220, 295],
    rewardCrystals: [18, 26, 38],
    describe: (s, e, t) =>
      `${s}–${e}. dalgalarda en az ${t} Elit düşman öldür. Başarısızlıkta ek ödül verilmez.`,
    isReachable: (ctx) =>
      ctx.elitesEnabled && ctx.hasElitesInSpan !== false,
  },
];

export function getRouteThresholdsForMode(
  mode: number,
  totalWaves: number,
): number[] {
  if (mode === 0) return [5, 10, 15];
  if (mode !== 6) return [];
  const total = Math.floor(totalWaves);
  if (total < 5) return [];

  let raw: number[];
  if (total >= 12) {
    raw = [
      Math.round(total * 0.25),
      Math.round(total * 0.5),
      Math.round(total * 0.75),
    ];
  } else if (total >= 8) {
    raw = [
      Math.max(2, Math.floor(total * 0.35)),
      Math.min(total - 2, Math.floor(total * 0.7)),
    ];
  } else {
    raw = [Math.max(2, Math.floor(total * 0.45))];
  }

  return [...new Set(raw)]
    .filter((w) => w >= 1 && w < total)
    .sort((a, b) => a - b);
}

export interface RouteSpanInfo {
  stageIdx: number;
  startWave: number;
  endWave: number;
}

export function getRouteSpanForThreshold(
  mode: number,
  offerAfterWave: number,
  totalWaves: number,
): RouteSpanInfo | null {
  const thresholds = getRouteThresholdsForMode(mode, totalWaves);
  const idx = thresholds.indexOf(offerAfterWave);
  if (idx < 0 || offerAfterWave >= totalWaves) return null;
  const startWave = offerAfterWave + 1;
  const endWave =
    idx + 1 < thresholds.length ? thresholds[idx + 1] : Math.floor(totalWaves);
  if (endWave < startWave) return null;
  return {
    stageIdx: Math.max(0, Math.min(2, idx)),
    startWave,
    endWave,
  };
}

// Pure deterministic hash for route selection — NEVER touches Game.rand() or Game.roll()
export function routeHash(seed: number, stageIndex: number): number {
  let h = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(stageIndex + 1, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function getRouteFamilyFromId(id: string): RiskyContractFamily | null {
  for (const tpl of RISKY_CONTRACTS) {
    if (id.startsWith(tpl.family + "_")) return tpl.family;
  }
  return null;
}

export function buildRouteOffers(
  offerAfterWave: number,
  routeSeed: number,
  usedFamilies: readonly string[],
  ctx: RouteReachabilityContext,
): RouteOffer[] {
  let stageIdx: number;
  let startWave: number;
  let endWave: number;
  let isCustomSpan = false;

  if (ctx.endWaveOverride !== undefined) {
    startWave = offerAfterWave + 1;
    endWave = Math.floor(ctx.endWaveOverride);
    if (endWave < startWave) return [];
    stageIdx = Math.max(
      0,
      Math.min(
        2,
        ctx.stageIdxOverride ??
          (offerAfterWave >= 12 ? 2 : offerAfterWave >= 7 ? 1 : 0),
      ),
    );
    isCustomSpan = true;
  } else {
    stageIdx = ROUTE_STAGES.findIndex((s) => s.offerAfterWave === offerAfterWave);
    if (stageIdx < 0) return [];
    startWave = ROUTE_STAGES[stageIdx].startWave;
    endWave = ROUTE_STAGES[stageIdx].endWave;
  }

  const stage = ROUTE_STAGES[stageIdx];
  const spanLen = endWave - startWave + 1;
  const rewardScale = isCustomSpan
    ? Math.max(0.6, Math.min(1.1, spanLen / 5))
    : 1;

  const safeOffer: RouteOffer = {
    id: `safe_w${startWave}_${endWave}`,
    name: "Güvenli Mühür Yolu",
    description: `${startWave}–${endWave}. dalgaları tamamla. Ek risk yok, sabit ganimet kazan.`,
    kind: "safe",
    startWave,
    endWave,
    objective: "survive",
    target: spanLen,
    rewardGold: Math.round(stage.safeGold * rewardScale),
    rewardCrystals: Math.max(1, Math.round(stage.safeCrystals * rewardScale)),
  };

  const candidates = RISKY_CONTRACTS.filter((c) => {
    if (usedFamilies.includes(c.family)) return false;
    if (!c.isReachable(ctx)) return false;
    if (c.objective === "no_hp_loss_waves" && spanLen < 1) return false;
    return true;
  });
  if (!candidates.length) return [safeOffer];

  const pickIdx = Math.floor(routeHash(routeSeed, stageIdx) * candidates.length);
  const chosen = candidates[pickIdx % candidates.length];
  let target = chosen.targets[stageIdx];
  if (isCustomSpan) {
    if (chosen.objective === "no_hp_loss_waves") {
      target = Math.max(1, Math.min(target, spanLen));
    } else if (chosen.objective === "shrine_echoes") {
      target = Math.max(1, Math.min(target, spanLen));
    } else if (chosen.objective === "elite_kills") {
      target = Math.max(1, Math.min(target, Math.max(1, spanLen - 1), ctx.guaranteedElites ?? target));
    }
  } else if (chosen.objective === "no_hp_loss_waves") {
    target = Math.max(1, Math.min(target, spanLen));
  }

  const riskyOffer: RouteOffer = {
    id: `${chosen.family}_w${startWave}_${endWave}`,
    name: chosen.name,
    description: chosen.describe(startWave, endWave, target),
    kind: "risky",
    startWave,
    endWave,
    objective: chosen.objective,
    target,
    rewardGold: Math.round(chosen.rewardGold[stageIdx] * rewardScale),
    rewardCrystals: Math.max(
      1,
      Math.round(chosen.rewardCrystals[stageIdx] * rewardScale),
    ),
  };

  return [safeOffer, riskyOffer];
}
