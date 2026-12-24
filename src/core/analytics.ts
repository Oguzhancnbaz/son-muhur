import type { RouteResult } from "../data/routes";

export interface DamageSample {
  t: number;
  source: string;
  amount: number;
}

export interface GoldSpendBreakdown {
  upgrades: number;
  overcharge: number;
  fortify: number;
  gamble: number;
}

export interface RunSummary {
  id: number;
  timestamp: number;
  mode: number;
  heat: number;
  element: number;
  spec: string;
  specPath: string;
  won: boolean;
  wave: number;
  duration: number;
  kills: number;
  crystals: number;
  goldEarned: number;
  goldSpent: GoldSpendBreakdown;
  totalDamage: number;
  elementDamage: number;
  fusionDamage: number;
  specDamage: number;
  shrineDamage: number;
  critRate: number;
  peakDps: number;
  avgDps: number;
  topThreat: string;
  deathCause: string;
  last10sDamageBy: Record<string, number>;
  topCard: string;
  topShrine: string;
  bossKillTimes: Record<string, number>;
  missedTreasures: number;
  jackpots: number;
  fevers: number;
  maxStreak: number;
  fusionsUnlocked: string[];
  routeHistory?: RouteResult[];
  advice: string | null;
  deltaFromPrev: {
    waveDelta: number;
    dpsDelta: number;
    crystalsDelta: number;
  } | null;
}

export const MAX_RUN_HISTORY = 20;

export interface RunAnalyticsState {
  damageSamples: DamageSample[];
  dpsBuckets: { sec: number; dmg: number }[];
  peakDps: number;
  elementDamage: number;
  fusionDamage: number;
  specDamage: number;
  shrineDamage: number;
  cardDamage: Record<string, number>;
  shrineDamageByIndex: [number, number, number];
  goldSpent: GoldSpendBreakdown;
  bossSpawnClock: Record<number, number>;
  bossKillTimes: Record<string, number>;
  missedTreasures: number;
  lastHitSource: string;
}

export function freshAnalytics(): RunAnalyticsState {
  return {
    damageSamples: [],
    dpsBuckets: [],
    peakDps: 0,
    elementDamage: 0,
    fusionDamage: 0,
    specDamage: 0,
    shrineDamage: 0,
    cardDamage: {},
    shrineDamageByIndex: [0, 0, 0],
    goldSpent: { upgrades: 0, overcharge: 0, fortify: 0, gamble: 0 },
    bossSpawnClock: {},
    bossKillTimes: {},
    missedTreasures: 0,
    lastHitSource: "",
  };
}

export function recordIncomingDamage(
  a: RunAnalyticsState,
  clock: number,
  source: string,
  amount: number,
) {
  if (amount <= 0) return;
  a.lastHitSource = source;
  a.damageSamples.push({ t: clock, source, amount });
  // Keep bounded to last 12s & max 256 samples to prevent memory growth
  const cutoff = clock - 12;
  let trim = 0;
  while (
    trim < a.damageSamples.length &&
    (a.damageSamples[trim].t < cutoff || a.damageSamples.length - trim > 256)
  ) {
    trim++;
  }
  if (trim > 0) a.damageSamples.splice(0, trim);
}

export function recordOutgoingDamage(
  a: RunAnalyticsState,
  clock: number,
  amount: number,
  category: "tower" | "element" | "fusion" | "spec" | "shrine",
  subKey?: string | number,
) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  const sec = Math.floor(clock);
  const last = a.dpsBuckets[a.dpsBuckets.length - 1];
  if (last && last.sec === sec) {
    last.dmg += amount;
    if (last.dmg > a.peakDps) a.peakDps = Math.round(last.dmg);
  } else {
    a.dpsBuckets.push({ sec, dmg: amount });
    if (amount > a.peakDps) a.peakDps = Math.round(amount);
    if (a.dpsBuckets.length > 16) a.dpsBuckets.shift();
  }
  if (category === "element") a.elementDamage += amount;
  else if (category === "fusion") a.fusionDamage += amount;
  else if (category === "spec") a.specDamage += amount;
  else if (category === "shrine") {
    a.shrineDamage += amount;
    if (typeof subKey === "number" && subKey >= 0 && subKey <= 2) {
      a.shrineDamageByIndex[subKey] += amount;
    }
  }
  if (typeof subKey === "string" && subKey) {
    a.cardDamage[subKey] = (a.cardDamage[subKey] || 0) + amount;
  }
}

export function last10sBreakdown(
  a: RunAnalyticsState,
  clock: number,
): Record<string, number> {
  const cutoff = clock - 10;
  const out: Record<string, number> = {};
  for (let i = 0; i < a.damageSamples.length; i++) {
    const s = a.damageSamples[i];
    if (s.t >= cutoff) {
      out[s.source] = (out[s.source] || 0) + s.amount;
    }
  }
  return out;
}

const SOURCE_LABELS: Record<string, string> = {
  ranged: "menzilli düşmanlardan",
  swarm: "sürü düşmanlarından",
  tank: "zırhlı tanklardan",
  splitter: "bölücülerden",
  shielder: "kalkanlı düşmanlardan",
  dasher: "atılgan düşmanlardan",
  elite_explosive: "patlayıcı elitlerden",
};

export function generateRunAdvice(input: {
  won: boolean;
  last10s: Record<string, number>;
  shrineUses: number;
  wave: number;
  missedTreasures: number;
  critRate: number;
}): string | null {
  if (input.won) return null;
  const entries = Object.entries(input.last10s).sort((a, b) => b[1] - a[1]);
  const total10s = entries.reduce((sum, [, v]) => sum + v, 0);
  if (total10s < 20 || entries.length === 0) return null;

  const [topKey, topVal] = entries[0];
  const pct = Math.round((topVal / total10s) * 100);

  if (topKey === "ranged" && pct >= 40) {
    return `Son 10 saniyede hasarın %${pct}'ini menzilli düşmanlardan aldın. Menzil veya zincirleme saldırı geliştirmeyi deneyebilirsin.`;
  }
  if (topKey === "swarm" && pct >= 45) {
    return `Son 10 saniyede hasarın %${pct}'ini sürü düşmanlarından aldın. Çoklu atış, sekme veya Fırtına Efendisi uzmanlığı kalabalığı eritir.`;
  }
  if (topKey === "dasher" && pct >= 35) {
    return `Son 10 saniyede hasarın %${pct}'ini atılgan düşmanlardan aldın. Ay sunağı yavaşlatması veya Zaman Bükücü uzmanlığı hücumları keser.`;
  }
  if (topKey === "tank" && pct >= 40) {
    return `Son 10 saniyede hasarın %${pct}'ini zırhlı tanklardan aldın. Zırh delici, Dev avcısı veya Zehir/İnfazcı sinerjisi zırhları hızla kırar.`;
  }
  if (topKey === "elite_explosive" && pct >= 30) {
    return `Son 10 saniyede hasarın %${pct}'ini patlayıcı elitlerden aldın. Elitleri kuleye yaklaşmadan odakla ve bariyer biriktir.`;
  }
  if (!SOURCE_LABELS[topKey] && pct >= 45) {
    // Named boss
    const shrineHint =
      input.shrineUses < 3 && input.wave >= 5
        ? " Sunak ve Şok Dalgası Yankısı ile boss saldırılarını kesmeyi dene."
        : " Boss telgrafı çıktığında Sunak Yankısı ile kritik saldırıyı kesebilirsin.";
    return `Son 10 saniyede hasarın %${pct}'ini ${topKey} boss'undan aldın.${shrineHint}`;
  }
  if (input.shrineUses === 0 && input.wave >= 5) {
    return `Bu koşuda hiç sunak (Q/W/E) kullanmadın. Sunak bağları ve Yankı patlamaları hem alan temizler hem boss saldırılarını keser.`;
  }
  if (input.missedTreasures >= 2) {
    return `${input.missedTreasures} Hazine Goblini kaçtı. Tıklayarak odaklanma veya Şok Dalgası ile yakalayıp erken altın öne geçebilirsin.`;
  }
  const label = SOURCE_LABELS[topKey] ?? `${topKey} kaynağından`;
  return `Son 10 saniyede hasarın %${pct}'ini ${label} aldın. Bariyer, hasar azaltma veya kalabalık kontrol kartlarına öncelik verebilirsin.`;
}

export function appendRunHistory(
  history: RunSummary[],
  entry: RunSummary,
): RunSummary[] {
  const next = [...history, entry];
  if (next.length > MAX_RUN_HISTORY) {
    next.splice(0, next.length - MAX_RUN_HISTORY);
  }
  return next;
}
