import { Game, fresh, type Save } from "./game";
import { MAX_RUN_HISTORY, type RunSummary } from "./analytics";
import { gearBag } from "./expansion";
import { cleanLegend } from "./legend";
import {
  migrateCampaignSave,
  aggregateModifiers,
  getActiveRelicBonuses,
  computeMasteryBonuses,
  exportSaveString,
  importSaveString,
  backupLocalSave,
  recoverLocalSave,
} from "./campaign";
import { getRealm } from "../data/realms";
import { getStage } from "../data/stages";

export {
  exportSaveString,
  importSaveString,
  backupLocalSave,
  recoverLocalSave,
};
export {
  SAVE_STORAGE_KEY,
  BACKUP_STORAGE_KEY,
  PRE_IMPORT_BACKUP_KEY,
  LEGACY_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
  getCheckpointSlotForMode,
  validateCheckpoint,
  validateAndNormalizeEnvelope,
  atomicWriteEnvelope,
  loadEnvelopeWithRecovery,
  restorePreImportBackup,
  type CheckpointSlots,
  type StoredEnvelope,
  type StorageLike,
} from "./saveManager";

export const SAVE_VERSION = 9;
export const CHECKPOINT_VERSION = 9;

export function migrateSave(raw: unknown): Save {
  const base = fresh();
  if (!raw || typeof raw !== "object") return base;
  const src = raw as Record<string, unknown>;
  if (typeof src.crystals === "number" && Number.isFinite(src.crystals))
    base.crystals = Math.max(0, Math.floor(src.crystals));
  if (typeof src.best === "number" && Number.isFinite(src.best))
    base.best = Math.max(0, Math.floor(src.best));
  if (Array.isArray(src.levels)) {
    for (let i = 0; i < base.levels.length && i < src.levels.length; i++) {
      const v = Number(src.levels[i]);
      if (Number.isFinite(v) && v >= 0) base.levels[i] = Math.floor(v);
    }
  }
  if (Array.isArray(src.bag)) {
    const cleanBag = gearBag();
    for (let s = 0; s < cleanBag.length && s < src.bag.length; s++) {
      const row = src.bag[s];
      if (!Array.isArray(row)) continue;
      for (let q = 0; q < cleanBag[s].length && q < row.length; q++) {
        const v = Number(row[q]);
        if (Number.isFinite(v) && v >= 0) cleanBag[s][q] = Math.floor(v);
      }
    }
    base.bag = cleanBag;
  }
  if (Array.isArray(src.equipped)) {
    for (let i = 0; i < base.equipped.length && i < src.equipped.length; i++) {
      const v = Number(src.equipped[i]);
      if (Number.isFinite(v)) base.equipped[i] = Math.max(-1, Math.min(5, Math.floor(v)));
    }
  }
  if (Array.isArray(src.records)) {
    for (let i = 0; i < base.records.length && i < src.records.length; i++) {
      const v = Number(src.records[i]);
      if (Number.isFinite(v) && v >= 0) base.records[i] = Math.floor(v);
    }
  }
  if (typeof src.daily === "number" && Number.isFinite(src.daily))
    base.daily = Math.max(0, Math.floor(src.daily));
  if (Array.isArray(src.owned))
    base.owned = src.owned.filter((x): x is string => typeof x === "string");
  if (typeof src.kills === "number" && Number.isFinite(src.kills))
    base.kills = Math.max(0, Math.floor(src.kills));
  if (Array.isArray(src.claimed))
    base.claimed = src.claimed.filter((x): x is string => typeof x === "string");
  if (typeof src.perk === "number" && Number.isFinite(src.perk))
    base.perk = Math.max(0, Math.min(2, Math.floor(src.perk)));
  if (typeof src.maxHeat === "number" && Number.isFinite(src.maxHeat))
    base.maxHeat = Math.max(0, Math.min(5, Math.floor(src.maxHeat)));
  if (Array.isArray(src.runHistory)) {
    base.runHistory = (src.runHistory as RunSummary[])
      .filter((r) => r && typeof r === "object" && typeof r.wave === "number")
      .slice(-MAX_RUN_HISTORY)
      .map((r) => ({
        ...r,
        routeHistory: Array.isArray(r.routeHistory) ? r.routeHistory : [],
      }));
  }
  base.campaign = migrateCampaignSave(src.campaign);
  base.legend = cleanLegend(src.legend);
  return base;
}

const SKIP_PACK = new Set([
  "save",
  "grid",
  "cards",
  "mobs",
  "shots",
  "coins",
  "chosen",
  "listeners",
  "processedBossDeaths", // Set: JSON kaydında {} olur; resetV7State temizler
  "powerCache",
]);

const SKIP_RESUME = new Set([
  "persist",
  "save",
  "grid",
  "mobs",
  "shots",
  "coins",
  "signal",
  "cards",
  "listeners",
  "processedBossDeaths", // Set: JSON kaydında {} olur; resetV7State temizler
  "powerCache",
]);

export function pack(g: Game) {
  if (g.practice || !["break", "battle"].includes(g.phase)) return null;
  const fields = Object.fromEntries(
    Object.entries(g).filter(
      ([k, v]) => typeof v !== "function" && !SKIP_PACK.has(k),
    ),
  );
  return {
    version: CHECKPOINT_VERSION,
    fields,
    cards: [...g.cards],
    mobs: g.mobs.active.filter((b) => b.live),
    shots: g.shots.active.filter((b) => b.live),
    coins: g.coins.active.filter((b) => b.live),
  };
}

export type Checkpoint = NonNullable<ReturnType<typeof pack>>;

export function resume(g: Game, s: Checkpoint | null | undefined) {
  if (!s || !s.fields || typeof s.fields !== "object") return false;
  // Reset V7 transient state first so loading an older v1-v6 checkpoint never leaks stale fields
  if (typeof g.resetV7State === "function") g.resetV7State();
  g.towerId = "";
  const rawFields = s.fields as Record<string, unknown>;
  for (const k of Object.keys(rawFields))
    if (
      Object.hasOwn(g, k) &&
      !SKIP_RESUME.has(k) &&
      typeof (g as any)[k] !== "function"
    )
      (g as any)[k] = structuredClone(rawFields[k]);
  // Synchronize stageGoldEarned safely when present on Game
  if (Object.hasOwn(g, "stageGoldEarned")) {
    const rawGoldEarned = rawFields.stageGoldEarned;
    (g as any).stageGoldEarned =
      typeof rawGoldEarned === "number" && Number.isFinite(rawGoldEarned)
        ? Math.max(0, Math.floor(rawGoldEarned))
        : 0;
  }
  // Synchronize activeStageId <-> campaignStageId <-> activeStage & V9 caches
  if (
    !g.campaignStageId &&
    typeof rawFields.activeStageId === "string" &&
    rawFields.activeStageId
  ) {
    g.campaignStageId = rawFields.activeStageId;
  }
  if (g.mode === 6 && g.campaignStageId) {
    const st = getStage(g.campaignStageId);
    if (Object.hasOwn(g, "activeStageId")) {
      (g as any).activeStageId = g.campaignStageId;
    }
    if (st) {
      if (Object.hasOwn(g, "activeStage")) {
        (g as any).activeStage = st;
      }
      if (!g.activeBiome) {
        g.activeBiome = getRealm(st.realmId)?.biomeKey ?? "obsidian";
      }
      (g as any).cachedModAgg = aggregateModifiers(
        Array.isArray(g.activeModifiers) ? g.activeModifiers : [],
      );
      (g as any).cachedRelicBonus = getActiveRelicBonuses(g.save.campaign);
      (g as any).cachedMastery = computeMasteryBonuses(g.save.campaign);
    }
  }
  g.cards = new Set(Array.isArray(s.cards) ? s.cards : []);
  for (const key of ["mobs", "shots", "coins"] as const) {
    const pool = g[key];
    pool.clear();
    const rows = Array.isArray(s[key]) ? s[key] : [];
    for (const row of rows) {
      const b = pool.get();
      Object.assign(b, row);
      if (Array.isArray(row.past)) b.past = [...row.past];
      if (Array.isArray(row.affixes)) b.affixes = [...row.affixes];
    }
  }
  if (typeof g.syncFusions === "function") g.syncFusions(true);
  // Prevent retroactive route offers when resuming pre-V8 checkpoints mid-run
  const cpVer = typeof (s as { version?: number }).version === "number" ? (s as { version?: number }).version! : 0;
  if (cpVer < 8) {
    g.pendingRouteStage = 0;
    g.routeOffers = [];
    g.activeRoute = null;
    for (const w of [5, 10, 15]) {
      if (g.wave >= w && !g.offeredRouteStages.includes(w)) {
        g.offeredRouteStages.push(w);
      }
    }
  }
  g.grid.rebuild(g.mobs.active);
  return true;
}
