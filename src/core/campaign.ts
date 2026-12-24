import type { Game, Save } from "./game";
import type { Body } from "../entities";
import { REALMS, getRealm, type RealmId } from "../data/realms";
import {
  ALL_STAGES,
  MAIN_STAGES,
  getStage,
  getRealmStages,
  type StageDef,
  type ArenaFeatureDef,
} from "../data/stages";
import {
  getModifier,
  type ModifierEffects,
  type ModifierId,
} from "../data/modifiers";
import {
  RELIC_SLOT_UNLOCKS,
  computeRelicBonuses,
  getAncientRelic,
  type ComputedRelicBonuses,
} from "../data/ancientRelics";
import {
  getV9Archetype,
  getV9Boss,
  type V9BossId,
} from "../data/v9Enemies";
import { getBossAI } from "../data/bossAI";
import { draft, bosses } from "./relics";
import { safeInt, safeNum } from "./v7Systems";

export interface ActiveBossMeta {
  id: string;
  name: string;
  title: string;
  atlasBossIndex: number;
  phases: readonly { skillName: string; counterplay: string }[];
  currentPhaseSkill: string;
  counterTip: string;
  lore: string;
  rewards: { crystals: number; relicId?: string };
}

export function getActiveBossMeta(
  g: Game,
  boss?: Body | null,
): ActiveBossMeta {
  const b = boss ?? g.boss;
  if (g.mode === 6 || b?.v9BossId) {
    const bossId =
      b?.v9BossId ||
      g.activeStage?.bossId ||
      getStage(g.campaignStageId)?.bossId ||
      "";
    const def = bossId ? getV9Boss(bossId) : undefined;
    if (def) {
      const pIdx = Math.max(0, Math.min(def.phases.length - 1, (b?.bossPhase ?? 1) - 1));
      const p = def.phases[pIdx];
      const realmIdx = getRealm(def.realmId)?.index ?? 0;
      return {
        id: def.id,
        name: def.name,
        title: def.title,
        atlasBossIndex: realmIdx,
        phases: def.phases.map((ph) => ({
          skillName: ph.skillName,
          counterplay: ph.counterplay,
        })),
        currentPhaseSkill: p.skillName,
        counterTip: p.counterplay,
        lore: def.lore,
        rewards: {
          crystals: def.rewardCrystals,
          relicId: def.rewardRelicId,
        },
      };
    }
  }
  const idx = g.bossIndex;
  const ai = getBossAI(idx);
  const pIdx = Math.max(0, Math.min(ai.phases.length - 1, (b?.bossPhase ?? 1) - 1));
  const p = ai.phases[pIdx];
  return {
    id: `classic_${idx}`,
    name: ai.name || bosses[idx] || "Boss",
    title: "",
    atlasBossIndex: idx,
    phases: ai.phases.map((ph) => ({
      skillName: ph.skillName,
      counterplay: ph.counterplayHint,
    })),
    currentPhaseSkill: p.skillName,
    counterTip: p.counterplayHint,
    lore: "",
    rewards: { crystals: 0 },
  };
}

export interface CampaignStageRecord {
  stars: [boolean, boolean, boolean];
  bestSec: number;
  bestHpPct: number;
  clears: number;
}

export interface CampaignSave {
  unlockedStages: string[];
  completedStages: Record<string, CampaignStageRecord>;
  claimedRewards: string[];
  realmMastery: Record<string, number>;
  ownedRelics: string[];
  equippedRelics: string[];
  discoveredLore: string[];
  unlockedCosmetics: string[];
  equippedCosmetic: string;
  lastRealmId: string;
  lastStageId: string;
}

export interface StageCompletionResult {
  stageId: string;
  realmId: RealmId;
  stars: [boolean, boolean, boolean];
  newStarsEarned: number;
  firstClear: boolean;
  crystalsAwarded: number;
  relicUnlocked?: string;
  loreUnlocked?: string;
  cosmeticUnlocked?: string;
  unlockedNextStages: string[];
  realmUnlocked?: RealmId;
  masteryDelta: number;
}

export interface MasteryBonusTotals {
  dmgPct: number;
  hpPct: number;
  goldPct: number;
  crystalPct: number;
  barrierPct: number;
}

export interface AggregatedModifiers {
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpdMult: number;
  goldMult: number;
  crystalMult: number;
  eliteBonus: number;
  shrineCdMult: number;
  burstCdMult: number;
  towerRangeMult: number;
  towerRateMult: number;
  dotMult: number;
  slowResist: number;
  reflectPct: number;
  periodicHazard: boolean;
  portalWaves: boolean;
  silencePulse: boolean;
  healingZone: boolean;
  heatBuildup: boolean;
}

export const defaultAggregatedModifiers = (): AggregatedModifiers => ({
  enemyHpMult: 1,
  enemyDmgMult: 1,
  enemySpdMult: 1,
  goldMult: 1,
  crystalMult: 1,
  eliteBonus: 0,
  shrineCdMult: 1,
  burstCdMult: 1,
  towerRangeMult: 1,
  towerRateMult: 1,
  dotMult: 1,
  slowResist: 0,
  reflectPct: 0,
  periodicHazard: false,
  portalWaves: false,
  silencePulse: false,
  healingZone: false,
  heatBuildup: false,
});

export function freshCampaignSave(): CampaignSave {
  return {
    unlockedStages: ["r1_s01"],
    completedStages: {},
    claimedRewards: [],
    realmMastery: { r1: 1 },
    ownedRelics: [],
    equippedRelics: [],
    discoveredLore: [],
    unlockedCosmetics: [],
    equippedCosmetic: "",
    lastRealmId: "r1",
    lastStageId: "r1_s01",
  };
}

export function migrateCampaignSave(raw: unknown): CampaignSave {
  const base = freshCampaignSave();
  if (!raw || typeof raw !== "object") return base;
  const src = raw as Record<string, unknown>;

  if (Array.isArray(src.unlockedStages)) {
    const set = new Set<string>(["r1_s01"]);
    for (const id of src.unlockedStages) {
      if (typeof id === "string" && getStage(id)) set.add(id);
    }
    base.unlockedStages = [...set];
  }

  if (src.completedStages && typeof src.completedStages === "object") {
    for (const [id, val] of Object.entries(
      src.completedStages as Record<string, unknown>,
    )) {
      if (!val || typeof val !== "object" || !getStage(id)) continue;
      const r = val as Record<string, unknown>;
      const rawStars = Array.isArray(r.stars) ? r.stars : [];
      base.completedStages[id] = {
        stars: [Boolean(rawStars[0]), Boolean(rawStars[1]), Boolean(rawStars[2])],
        bestSec:
          typeof r.bestSec === "number" && Number.isFinite(r.bestSec)
            ? Math.max(0, Math.round(r.bestSec))
            : 0,
        bestHpPct:
          typeof r.bestHpPct === "number" && Number.isFinite(r.bestHpPct)
            ? Math.max(0, Math.min(100, Math.round(r.bestHpPct)))
            : 0,
        clears:
          typeof r.clears === "number" && Number.isFinite(r.clears)
            ? Math.max(0, Math.floor(r.clears))
            : 0,
      };
    }
  }

  if (Array.isArray(src.claimedRewards)) {
    base.claimedRewards = [
      ...new Set(src.claimedRewards.filter((x): x is string => typeof x === "string")),
    ];
  }

  if (src.realmMastery && typeof src.realmMastery === "object") {
    for (const [rid, lv] of Object.entries(
      src.realmMastery as Record<string, unknown>,
    )) {
      if (getRealm(rid) && typeof lv === "number" && Number.isFinite(lv)) {
        base.realmMastery[rid] = Math.max(0, Math.min(5, Math.floor(lv)));
      }
    }
  }

  if (Array.isArray(src.ownedRelics)) {
    base.ownedRelics = [
      ...new Set(
        src.ownedRelics.filter(
          (x): x is string => typeof x === "string" && Boolean(getAncientRelic(x)),
        ),
      ),
    ];
  }

  if (Array.isArray(src.equippedRelics)) {
    const ownedSet = new Set(base.ownedRelics);
    base.equippedRelics = [
      ...new Set(
        src.equippedRelics.filter(
          (x): x is string => typeof x === "string" && ownedSet.has(x),
        ),
      ),
    ].slice(0, 3);
  }

  if (Array.isArray(src.discoveredLore)) {
    base.discoveredLore = [
      ...new Set(src.discoveredLore.filter((x): x is string => typeof x === "string")),
    ];
  }

  if (Array.isArray(src.unlockedCosmetics)) {
    base.unlockedCosmetics = [
      ...new Set(
        src.unlockedCosmetics.filter((x): x is string => typeof x === "string"),
      ),
    ];
  }

  if (
    typeof src.equippedCosmetic === "string" &&
    base.unlockedCosmetics.includes(src.equippedCosmetic)
  ) {
    base.equippedCosmetic = src.equippedCosmetic;
  }

  if (typeof src.lastRealmId === "string" && getRealm(src.lastRealmId)) {
    base.lastRealmId = src.lastRealmId;
  }
  if (typeof src.lastStageId === "string" && getStage(src.lastStageId)) {
    base.lastStageId = src.lastStageId;
  }

  return base;
}

export function getRealmStars(cs: CampaignSave, realmId: string): number {
  let total = 0;
  for (const s of getRealmStages(realmId as RealmId)) {
    if (s.isSecret) continue;
    const rec = cs.completedStages[s.id];
    if (!rec) continue;
    total += Number(rec.stars[0]) + Number(rec.stars[1]) + Number(rec.stars[2]);
  }
  return total;
}

export function getTotalStars(cs: CampaignSave): number {
  let total = 0;
  for (const s of ALL_STAGES) {
    const rec = cs.completedStages[s.id];
    if (!rec) continue;
    total += Number(rec.stars[0]) + Number(rec.stars[1]) + Number(rec.stars[2]);
  }
  return total;
}

export function getMainStars(cs: CampaignSave): number {
  let total = 0;
  for (const s of MAIN_STAGES) {
    const rec = cs.completedStages[s.id];
    if (!rec) continue;
    total += Number(rec.stars[0]) + Number(rec.stars[1]) + Number(rec.stars[2]);
  }
  return total;
}

export function isRealmUnlocked(cs: CampaignSave, realmId: RealmId): boolean {
  if (realmId === "r1") return true;
  const firstStage = `${realmId}_s01`;
  return isStageUnlocked(cs, firstStage);
}

export function getRelicSlotLimit(cs: CampaignSave): 1 | 2 | 3 {
  const stars = getTotalStars(cs);
  let limit: 1 | 2 | 3 = 1;
  for (const rule of RELIC_SLOT_UNLOCKS) {
    if (rule.slot === 1) continue;
    if (stars >= rule.minStars || isRealmUnlocked(cs, rule.unlockRealmId)) {
      limit = rule.slot;
    }
  }
  return limit;
}

export function isStageUnlocked(cs: CampaignSave, stageId: string): boolean {
  if (stageId === "r1_s01") return true;
  const st = getStage(stageId);
  if (!st) return false;
  if (cs.completedStages[stageId]?.clears > 0) return true;
  if (st.isSecret) {
    const prevOk = !st.unlock.prevStageId || (cs.completedStages[st.unlock.prevStageId]?.clears ?? 0) > 0;
    const starsOk = !st.unlock.minStars || getTotalStars(cs) >= st.unlock.minStars;
    return prevOk && starsOk;
  }
  // Main stages NEVER require star grinding — only previous stage clear or explicit unlock list
  if (cs.unlockedStages.includes(stageId)) return true;
  if (st.unlock.prevStageId) {
    return (cs.completedStages[st.unlock.prevStageId]?.clears ?? 0) > 0;
  }
  return false;
}

export function equipRelic(cs: CampaignSave, id: string): boolean {
  if (!cs.ownedRelics.includes(id) || !getAncientRelic(id)) return false;
  if (cs.equippedRelics.includes(id)) return true;
  const limit = getRelicSlotLimit(cs);
  if (cs.equippedRelics.length >= limit) return false;
  cs.equippedRelics.push(id);
  return true;
}

export function unequipRelic(cs: CampaignSave, id: string): boolean {
  const idx = cs.equippedRelics.indexOf(id);
  if (idx < 0) return false;
  cs.equippedRelics.splice(idx, 1);
  return true;
}

export function equipCosmetic(cs: CampaignSave, id: string): boolean {
  if (!id || !cs.unlockedCosmetics.includes(id)) return false;
  cs.equippedCosmetic = id;
  return true;
}

export function unequipCosmetic(cs: CampaignSave): boolean {
  if (!cs.equippedCosmetic) return false;
  cs.equippedCosmetic = "";
  return true;
}

export function getActiveRelicBonuses(cs: CampaignSave): ComputedRelicBonuses {
  const limit = getRelicSlotLimit(cs);
  return computeRelicBonuses(cs.equippedRelics.slice(0, limit));
}

export function computeMasteryBonuses(cs: CampaignSave): MasteryBonusTotals {
  const totals: MasteryBonusTotals = {
    dmgPct: 0,
    hpPct: 0,
    goldPct: 0,
    crystalPct: 0,
    barrierPct: 0,
  };
  for (const r of REALMS) {
    const lv = cs.realmMastery[r.id] ?? 0;
    for (const m of r.masteryLevels) {
      if (m.level <= lv) {
        if (m.stat === "dmg") totals.dmgPct += m.bonusValue;
        else if (m.stat === "hp") totals.hpPct += m.bonusValue;
        else if (m.stat === "gold") totals.goldPct += m.bonusValue;
        else if (m.stat === "crystal") totals.crystalPct += m.bonusValue;
        else if (m.stat === "barrier") totals.barrierPct += m.bonusValue;
      }
    }
  }
  return totals;
}

export function isRealmChestAvailable(save: Save, realmId: RealmId): boolean {
  const r = getRealm(realmId);
  if (!r) return false;
  const key = `chest_${realmId}`;
  if (save.campaign.claimedRewards.includes(key)) return false;
  const bossStageId = `${realmId}_s10`;
  return (save.campaign.completedStages[bossStageId]?.clears ?? 0) > 0;
}

export function claimRealmChest(
  save: Save,
  realmId: RealmId,
): { crystals: number; relicId: string; title: string } | null {
  const r = getRealm(realmId);
  if (!r || !isRealmChestAvailable(save, realmId)) return null;
  const key = `chest_${realmId}`;
  save.campaign.claimedRewards.push(key);
  save.crystals += r.chestReward.crystals;
  if (
    r.chestReward.relicId &&
    !save.campaign.ownedRelics.includes(r.chestReward.relicId)
  ) {
    save.campaign.ownedRelics.push(r.chestReward.relicId);
  }
  return { ...r.chestReward };
}

export function aggregateModifiers(ids: readonly ModifierId[]): AggregatedModifiers {
  const agg = defaultAggregatedModifiers();
  for (const id of ids) {
    const def = getModifier(id);
    if (!def) continue;
    const e: ModifierEffects = def.effects;
    if (e.enemyHpMult) agg.enemyHpMult *= e.enemyHpMult;
    if (e.enemyDmgMult) agg.enemyDmgMult *= e.enemyDmgMult;
    if (e.enemySpdMult) agg.enemySpdMult *= e.enemySpdMult;
    if (e.goldMult) agg.goldMult *= e.goldMult;
    if (e.crystalMult) agg.crystalMult *= e.crystalMult;
    if (e.eliteBonus) agg.eliteBonus += e.eliteBonus;
    if (e.shrineCdMult) agg.shrineCdMult *= e.shrineCdMult;
    if (e.burstCdMult) agg.burstCdMult *= e.burstCdMult;
    if (e.towerRangeMult) agg.towerRangeMult *= e.towerRangeMult;
    if (e.towerRateMult) agg.towerRateMult *= e.towerRateMult;
    if (e.dotMult) agg.dotMult *= e.dotMult;
    if (e.slowResist) agg.slowResist = Math.min(0.8, agg.slowResist + e.slowResist);
    if (e.reflectPct) agg.reflectPct += e.reflectPct;
    if (e.periodicHazard) agg.periodicHazard = true;
    if (e.portalWaves) agg.portalWaves = true;
    if (e.silencePulse) agg.silencePulse = true;
    if (e.healingZone) agg.healingZone = true;
    if (e.heatBuildup) agg.heatBuildup = true;
  }
  return agg;
}

export function evaluateStageStars(
  g: Game,
  stage: StageDef,
): [boolean, boolean, boolean] {
  const hpPct = g.max > 0 ? Math.round((g.life / g.max) * 100) : 0;
  const check = (obj: StageDef["stars"][number]): boolean => {
    switch (obj.kind) {
      case "complete":
        return g.phase === "won";
      case "hp_pct":
        return hpPct >= obj.target;
      case "boss_time":
        return g.stageBossKillSec > 0 && g.stageBossKillSec <= obj.target;
      case "crits":
        return g.report.crit >= obj.target;
      case "shrine_echoes":
        return g.stageEchoes >= obj.target;
      case "boss_interrupt":
        return g.stageBossInterrupts >= obj.target;
      case "fusion":
        return g.activeFusions.length >= obj.target;
      case "element_win":
        return g.element === (obj.elementIndex ?? obj.target);
      case "no_hp_loss_waves":
        return g.stageNoHpLossWaves >= obj.target;
      case "elites":
        return g.stageElitesKilled >= obj.target;
      case "clear_time":
        return g.clock <= obj.target;
      case "max_cards":
        return g.stageCardsPicked <= obj.target;
      case "gold_limit": {
        const earned = Math.max(g.stageGoldEarned, g.report.gold);
        return earned >= obj.target;
      }
      default:
        return false;
    }
  };
  return [
    check(stage.stars[0]),
    check(stage.stars[1]),
    check(stage.stars[2]),
  ];
}

function updateRealmMastery(save: Save, realmId: RealmId): number {
  const r = getRealm(realmId);
  if (!r) return 0;
  const cs = save.campaign;
  const prev = cs.realmMastery[realmId] ?? 0;
  let cleared = 0;
  for (const s of getRealmStages(realmId)) {
    if (!s.isSecret && (cs.completedStages[s.id]?.clears ?? 0) > 0) cleared++;
  }
  const hasElite = (cs.completedStages[`${realmId}_s05`]?.clears ?? 0) > 0;
  const hasBoss = (cs.completedStages[`${realmId}_s10`]?.clears ?? 0) > 0;
  const stars = getRealmStars(cs, realmId);

  let next = Math.max(prev, 1);
  if (cleared >= 3) next = Math.max(next, 2);
  if (hasElite) next = Math.max(next, 3);
  if (hasBoss) next = Math.max(next, 4);
  if (stars >= 30) next = Math.max(next, 5);

  if (next > prev) {
    cs.realmMastery[realmId] = next;
    for (const m of r.masteryLevels) {
      const mKey = `mastery_${realmId}_${m.level}`;
      if (m.level <= next && !cs.claimedRewards.includes(mKey)) {
        cs.claimedRewards.push(mKey);
        if (!gIsPractice(save)) save.crystals += m.crystalReward;
      }
    }
  }
  return Math.max(0, next - prev);
}

function gIsPractice(_save: Save) {
  return false;
}

export function applyStageVictory(
  g: Game,
  stage: StageDef,
): StageCompletionResult {
  const cs = g.save.campaign;
  const existing = cs.completedStages[stage.id];
  const firstClear = !existing || existing.clears === 0;
  const earnedNow = evaluateStageStars(g, stage);
  const mergedStars: [boolean, boolean, boolean] = [
    Boolean(existing?.stars[0] || earnedNow[0]),
    Boolean(existing?.stars[1] || earnedNow[1]),
    Boolean(existing?.stars[2] || earnedNow[2]),
  ];

  let newStarsEarned = 0;
  for (let i = 0; i < 3; i++) {
    const key = `star_${stage.id}_${i}`;
    if (mergedStars[i] && !cs.claimedRewards.includes(key)) {
      cs.claimedRewards.push(key);
      newStarsEarned++;
      g.emit({
        type: "starEarned",
        stageId: stage.id,
        starIndex: i as 0 | 1 | 2,
        label: stage.stars[i].label,
      });
    }
  }

  const hpPct = g.max > 0 ? Math.round((g.life / g.max) * 100) : 0;
  const sec = Math.max(1, Math.round(g.clock));
  cs.completedStages[stage.id] = {
    stars: mergedStars,
    bestSec: existing && existing.bestSec > 0 ? Math.min(existing.bestSec, sec) : sec,
    bestHpPct: existing ? Math.max(existing.bestHpPct, hpPct) : hpPct,
    clears: (existing?.clears ?? 0) + 1,
  };
  cs.lastRealmId = stage.realmId;
  cs.lastStageId = stage.id;

  let crystalsAwarded = 0;
  let relicUnlocked: string | undefined;
  let loreUnlocked: string | undefined;
  let cosmeticUnlocked: string | undefined;

  if (firstClear && !cs.claimedRewards.includes(`clear_${stage.id}`)) {
    cs.claimedRewards.push(`clear_${stage.id}`);
    crystalsAwarded += g.reward(stage.firstClear.crystals);
    if (
      stage.firstClear.relicId &&
      !cs.ownedRelics.includes(stage.firstClear.relicId)
    ) {
      cs.ownedRelics.push(stage.firstClear.relicId);
      relicUnlocked = stage.firstClear.relicId;
    }
    if (
      stage.firstClear.loreTitle &&
      !cs.discoveredLore.includes(stage.firstClear.loreTitle)
    ) {
      cs.discoveredLore.push(stage.firstClear.loreTitle);
      loreUnlocked = stage.firstClear.loreTitle;
    }
    if (
      stage.firstClear.cosmeticId &&
      !cs.unlockedCosmetics.includes(stage.firstClear.cosmeticId)
    ) {
      cs.unlockedCosmetics.push(stage.firstClear.cosmeticId);
      cosmeticUnlocked = stage.firstClear.cosmeticId;
    }
  }
  if (newStarsEarned > 0) {
    crystalsAwarded += g.reward(newStarsEarned * 12);
  }

  // Unlock connected / subsequent stages
  const unlockedNextStages: string[] = [];
  let realmUnlocked: RealmId | undefined;
  const unlockSet = new Set(cs.unlockedStages);
  for (const s of ALL_STAGES) {
    if (!unlockSet.has(s.id) && isStageUnlocked(cs, s.id)) {
      unlockSet.add(s.id);
      unlockedNextStages.push(s.id);
      if (s.stageNumber === 1 && !s.isSecret && s.realmId !== stage.realmId) {
        realmUnlocked = s.realmId;
        cs.realmMastery[s.realmId] = Math.max(cs.realmMastery[s.realmId] ?? 0, 1);
        const rDef = getRealm(s.realmId);
        if (rDef) {
          g.emit({ type: "realmUnlocked", realmId: s.realmId, name: rDef.name });
        }
      }
    }
  }
  cs.unlockedStages = [...unlockSet];

  const masteryDelta = updateRealmMastery(g.save, stage.realmId);
  g.persist();

  const res: StageCompletionResult = {
    stageId: stage.id,
    realmId: stage.realmId,
    stars: mergedStars,
    newStarsEarned,
    firstClear,
    crystalsAwarded,
    relicUnlocked,
    loreUnlocked,
    cosmeticUnlocked,
    unlockedNextStages,
    realmUnlocked,
    masteryDelta,
  };
  g.emit({
    type: "stageCompleted",
    stageId: stage.id,
    realmId: stage.realmId,
    stars: mergedStars,
    newStars: newStarsEarned,
    firstClear,
    crystals: crystalsAwarded,
  });
  return res;
}

// === Save Export / Import / Backup / Recovery ===
export function exportSaveString(payload: unknown): string {
  return JSON.stringify(payload);
}

export function importSaveString(str: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(str);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return null;
    const rec = parsed as Record<string, unknown>;
    const keys = Object.keys(rec);
    if (!keys.length) return null;
    if (
      typeof rec.schemaVersion === "number" &&
      (!Number.isFinite(rec.schemaVersion) ||
        rec.schemaVersion < 1 ||
        rec.schemaVersion > 9)
    ) {
      return null;
    }
    const validKeys = [
      "save",
      "crystals",
      "levels",
      "bag",
      "equipped",
      "records",
      "campaign",
      "best",
      "kills",
      "owned",
      "claimed",
    ];
    if (!validKeys.some((k) => k in rec)) return null;
    return rec;
  } catch {
    return null;
  }
}

export function backupLocalSave(
  storage: Pick<Storage, "getItem" | "setItem"> | null | undefined,
  key: string,
): boolean {
  if (!storage) return false;
  try {
    const current = storage.getItem(key);
    if (!current) return false;
    storage.setItem(`${key}_backup`, current);
    return true;
  } catch {
    return false;
  }
}

export function recoverLocalSave(
  storage: Pick<Storage, "getItem"> | null | undefined,
  key: string,
): Record<string, unknown> | null {
  if (!storage) return null;
  try {
    const primary = storage.getItem(key);
    if (primary) {
      const p = importSaveString(primary);
      if (p) return p;
    }
    const backup = storage.getItem(`${key}_backup`);
    if (backup) return importSaveString(backup);
    return null;
  } catch {
    return null;
  }
}

// === V9 Enemy Archetype Setup & Runtime ===
export function applyV9ArchetypeStats(b: Body, archetypeId: string) {
  const def = getV9Archetype(archetypeId);
  if (!def) return;
  b.archetype = def.id;
  b.hp = b.max = safeInt(b.max * def.hpMult, 1);
  b.attack = safeInt(b.attack * def.dmgMult, 1);
  b.speed = safeNum(b.speed * def.spdMult, 5);
  b.gold = safeInt(b.gold * def.goldMult, 1);
  if (def.armorPct > 0) b.armor += Math.ceil(b.max * def.armorPct);
  if (def.isElite) b.elite = true;
  if (archetypeId === "stalker") b.stealth = 0.2;
  if (archetypeId === "burrower") b.burrow = 2.6;
  if (archetypeId === "healer") b.healTimer = 2.4;
  if (archetypeId === "summoner") b.summonTimer = 4.5;
  if (archetypeId === "void_blink") b.blinkTimer = 3.2;
  if (archetypeId === "decoy") b.decoyTimer = 2.8;
  if (archetypeId === "interceptor") b.interceptCd = 0;
  if (archetypeId === "frost_warden") b.freezeResist = 3.0;
}

export function applyV9BossStats(b: Body, bossId: V9BossId) {
  const def = getV9Boss(bossId);
  if (!def) return;
  b.v9BossId = def.id;
  b.hp = b.max = safeInt(b.max * def.hpMult, 1);
  b.attack = safeInt(b.attack * def.dmgMult, 1);
  b.speed = safeNum(b.speed * def.spdMult, 5);
  b.gold = safeInt(b.gold * def.goldMult, 1);
  b.armor = Math.max(b.armor, Math.ceil(b.max * def.armorPct));
}

export function tickV9Enemy(g: Game, b: Body, dt: number) {
  if (b.hasteBuff > 0) b.hasteBuff = Math.max(0, b.hasteBuff - dt);
  const arch = b.archetype;
  if (!arch) return;

  if (arch === "healer" || arch === "blight_matriarch") {
    b.healTimer -= dt;
    if (b.healTimer <= 0) {
      b.healTimer = arch === "blight_matriarch" ? 2.4 : 3.0;
      g.grid.forEach(b.x, b.y, 105, (o) => {
        if (o.live && o.hp < o.max && o.kind !== "boss") {
          o.hp = Math.min(o.max, o.hp + Math.ceil(o.max * 0.12));
        }
      });
    }
  }

  if (arch === "stalker") {
    b.stealth -= dt;
    if (b.stealth <= -2.2) b.stealth = 1.6;
  }

  if (arch === "burrower" && b.burrow > 0) {
    b.burrow = Math.max(0, b.burrow - dt);
    if (Math.hypot(b.x, b.y) < 125) b.burrow = 0;
  }

  if (arch === "interceptor" || arch === "aether_automaton") {
    b.interceptCd = Math.max(0, b.interceptCd - dt);
  }

  if (arch === "haste_totem") {
    b.shieldTimer -= dt;
    if (b.shieldTimer <= 0) {
      b.shieldTimer = 2.0;
      g.grid.forEach(b.x, b.y, 120, (o) => {
        if (o !== b && o.live) o.hasteBuff = Math.max(o.hasteBuff, 1.8);
      });
    }
  }

  if (arch === "summoner" || arch === "rift_archon") {
    b.summonTimer -= dt;
    if (b.summonTimer <= 0) {
      b.summonTimer = arch === "rift_archon" ? 5.0 : 6.0;
      const liveSummons = g.mobs.active.filter((m) => m.live && m.summon).length;
      if (liveSummons < 8) {
        const c = g.enemy("swarm", true, false);
        c.gold = 0;
        c.hp = c.max = Math.max(1, Math.ceil(c.max * 0.5));
        const ang = Math.atan2(b.y, b.x) + (g.rand() - 0.5) * 0.5;
        const r = Math.max(110, Math.hypot(b.x, b.y));
        c.x = Math.cos(ang) * r;
        c.y = Math.sin(ang) * r;
      }
    }
  }

  if (arch === "void_blink" || arch === "rift_archon") {
    b.blinkTimer -= dt;
    if (b.blinkTimer <= 0) {
      b.blinkTimer = 4.2;
      const r = Math.hypot(b.x, b.y);
      if (r > 90) {
        const ang = Math.atan2(b.y, b.x) + (g.rand() < 0.5 ? -0.52 : 0.52);
        b.x = Math.cos(ang) * r;
        b.y = Math.sin(ang) * r;
        b.angle = ang - Math.PI / 2;
      }
    }
  }

  if (arch === "decoy" && !b.summon) {
    b.decoyTimer -= dt;
    if (b.decoyTimer <= 0) {
      b.decoyTimer = 99;
      const clone = g.enemy("swarm", true, false);
      clone.archetype = "decoy";
      clone.gold = 0;
      clone.hp = clone.max = Math.max(1, Math.ceil(b.max * 0.25));
      clone.x = b.x + 22;
      clone.y = b.y - 22;
    }
  }

  if (arch === "gear_drone" && b.hp < b.max * 0.45) {
    b.hasteBuff = Math.max(b.hasteBuff, 0.5);
  }
}

export function onV9EnemyDeath(g: Game, b: Body) {
  const arch = b.archetype;
  if (!arch) return;
  if (arch === "phoenix_imp" || arch === "magma_juggernaut") {
    if (!b.splitChild) {
      const a0 = Math.atan2(b.y, b.x),
        r0 = Math.max(54, Math.hypot(b.x, b.y));
      for (const side of [-1, 1]) {
        const child = g.enemy("swarm", true, false);
        child.splitChild = true;
        child.archetype = "phoenix_imp";
        child.gold = Math.max(1, Math.round(child.gold * 0.4));
        child.hp = child.max = Math.max(1, Math.ceil(b.max * 0.3));
        child.speed *= 1.25;
        child.x = r0 * Math.cos(a0 + side * 0.16);
        child.y = r0 * Math.sin(a0 + side * 0.16);
      }
    }
  }
  if (arch === "spore_bearer") {
    g.grid.forEach(b.x, b.y, 100, (o) => {
      if (o.live && o.kind !== "boss") {
        o.hp = Math.min(o.max, o.hp + Math.ceil(o.max * 0.18));
      }
    });
  }
}

export function executeV9BossSpecial(g: Game, b: Body, bossId: V9BossId) {
  const def = getV9Boss(bossId);
  if (!def) return;
  const phase = b.bossPhase;
  const face = Math.atan2(-b.y, -b.x);
  const liveSummons = g.mobs.active.filter((m) => m.live && m.summon).length;
  const shootFan = (n: number, spread = 0.11, dmgMult = 0.48) => {
    for (let j = 0; j < n; j++) {
      const s = g.shoot(
        b.x,
        b.y,
        face + (j - (n - 1) * 0.5) * spread,
        Math.ceil(b.attack * dmgMult),
        false,
      );
      s.source = def.name;
    }
  };
  const summonArch = (arch: string, count: number, hpRatio = 0.45) => {
    for (let j = 0; j < count && liveSummons + j < def.maxSummons; j++) {
      const c = g.enemy("swarm", true, false);
      applyV9ArchetypeStats(c, arch);
      c.gold = 0;
      c.hp = c.max = Math.max(1, Math.ceil(c.max * hpRatio));
      const a = b.angle + Math.PI / 2 + (j - (count - 1) * 0.5) * 0.35;
      const r = Math.max(150, Math.hypot(b.x, b.y));
      c.x = Math.cos(a) * r;
      c.y = Math.sin(a) * r;
    }
  };

  if (bossId === "rb_obsidian") {
    if (phase === 1) shootFan(3, 0.12, 0.65);
    else if (phase === 2) summonArch("decoy", 2, 0.45);
    else {
      b.armor = Math.max(b.armor, Math.ceil(b.max * 0.12));
      shootFan(5, 0.11, 0.52);
    }
  } else if (bossId === "rb_grove") {
    if (phase === 1) summonArch("spore_bearer", 2, 0.5);
    else if (phase === 2) {
      b.hp = Math.min(b.max, b.hp + Math.ceil(b.max * 0.06));
      summonArch("healer", 1, 0.6);
    } else shootFan(5, 0.13, 0.54);
  } else if (bossId === "rb_glacier") {
    if (phase === 1) b.armor = Math.max(b.armor, Math.ceil(b.max * 0.16));
    else if (phase === 2) {
      g.fire = Math.max(g.fire, 0.55);
      g.burst += 1.4;
    } else shootFan(7, 0.09, 0.46);
  } else if (bossId === "rb_ash") {
    if (phase === 1) shootFan(5, 0.1, 0.55);
    else if (phase === 2) summonArch("phoenix_imp", 2, 0.5);
    else shootFan(7, 0.1, 0.52);
  } else if (bossId === "rb_clockwork") {
    if (phase === 1) summonArch("gear_drone", 2, 0.55);
    else if (phase === 2) {
      b.armor = Math.max(b.armor, Math.ceil(b.max * 0.15));
      shootFan(3, 0.14, 0.72);
    } else shootFan(6, 0.1, 0.5);
  } else if (bossId === "rb_void") {
    if (phase === 1) {
      b.x *= -1;
      b.y *= -1;
      b.angle += Math.PI;
      shootFan(3, 0.12, 0.65);
    } else if (phase === 2) g.silence = 2.0;
    else summonArch("shrine_leech", 2, 0.55);
  } else if (bossId === "rb_final_seal") {
    // Convergence of all 6 realms
    if (phase === 1) {
      b.armor = Math.max(b.armor, Math.ceil(b.max * 0.12));
      shootFan(5, 0.1, 0.56);
    } else if (phase === 2) {
      g.silence = 1.4;
      summonArch("phoenix_imp", 2, 0.45);
      shootFan(5, 0.12, 0.52);
    } else {
      b.armor = Math.max(b.armor, Math.ceil(b.max * 0.1));
      g.fire = Math.max(g.fire, 0.42);
      summonArch("void_blink", 2, 0.5);
      shootFan(7, 0.09, 0.5);
    }
  } else if (bossId === "sb_eternal_architect") {
    if (phase === 1) {
      summonArch("interceptor", 2, 0.55);
      shootFan(5, 0.09, 0.58);
    } else if (phase === 2) {
      b.x *= -1;
      b.y *= -1;
      g.silence = 1.6;
      shootFan(7, 0.09, 0.52);
    } else {
      b.armor = Math.max(b.armor, Math.ceil(b.max * 0.14));
      summonArch("gear_drone", 2, 0.6);
      shootFan(9, 0.08, 0.48);
    }
  }
}

export function tickArenaFeature(
  g: Game,
  feat: ArenaFeatureDef | null,
  dt: number,
) {
  if (!feat || feat.kind === "none") return;
  g.arenaFeatureTimer -= dt;
  if (g.arenaFeatureTimer > 0) return;

  if (feat.kind === "portal") {
    g.arenaFeatureTimer = 11;
    const c = g.enemy("swarm", true, false);
    c.x = feat.x;
    c.y = feat.y;
    c.gold = Math.max(1, Math.round(c.gold * 0.5));
  } else if (feat.kind === "power_zone") {
    g.arenaFeatureTimer = 6;
    g.resonanceBuff = Math.max(g.resonanceBuff, 2.5);
  } else if (feat.kind === "hazard_ground") {
    g.arenaFeatureTimer = 4.5;
    g.grid.forEach(feat.x, feat.y, feat.radius, (o) => {
      if (o.live && (o.x - feat.x) ** 2 + (o.y - feat.y) ** 2 <= feat.radius ** 2) {
        g.hit(o, g.damage * 0.9, false, true);
      }
    });
  } else if (feat.kind === "ancient_pylon") {
    g.arenaFeatureTimer = 8;
    g.burst = Math.max(0, g.burst - 1.2);
    g.link.cooldown = Math.max(0, g.link.cooldown - 1.0);
  } else if (feat.kind === "resource_node") {
    g.arenaFeatureTimer = 10;
    const bonus = 12 + g.wave * 2;
    g.addRunGold(bonus, true);
  }

  g.emit({
    type: "arenaFeaturePulse",
    kind: feat.kind,
    x: feat.x,
    y: feat.y,
    radius: feat.radius,
  });
}

export function applyCampaignEventChoice(g: Game, choiceIdx: number): boolean {
  const ev = g.pendingCampaignEvent;
  if (!ev) return false;
  const choice = ev.choices[choiceIdx];
  if (!choice) return false;
  const ef = choice.effects;
  if (ef.goldDelta) {
    if (ef.goldDelta > 0) g.addRunGold(ef.goldDelta, true);
    else g.gold = Math.max(0, g.gold + ef.goldDelta);
  }
  if (ef.hpPctDelta) {
    const delta = Math.round(g.max * ef.hpPctDelta);
    g.life = Math.max(1, Math.min(g.max, g.life + delta));
  }
  if (ef.barrierPct) {
    g.barrier = Math.min(
      g.maxBarrier,
      g.barrier + Math.ceil(g.max * ef.barrierPct),
    );
  }
  if (ef.freeCard && g.cards.size < 40) {
    const opts = draft(g.cards, () => g.roll(), new Set(g.banned));
    if (opts.length) g.cards.add(opts[0]);
    g.syncFusions(false);
  }
  if (ef.freeUpgrade) {
    const avail = g.levels.findIndex((lv, i) => lv < 24 && i <= 1);
    if (avail >= 0) g.levels[avail]++;
  }
  if (ef.damageBuffWaves) g.eventDmgBuffWaves += ef.damageBuffWaves;
  if (ef.rateBuffWaves) g.eventRateBuffWaves += ef.rateBuffWaves;
  if (ef.spawnEliteBonus) g.eventExtraElites += ef.spawnEliteBonus;
  if (ef.crystalBonus) g.reward(ef.crystalBonus);
  if (ef.shrineCdReset) {
    g.link.cooldown = 0;
    g.burst = 0;
  }
  if (ef.nextWaveMod) g.forcedNextWaveMod = ef.nextWaveMod;

  g.pendingCampaignEvent = null;
  g.emit({
    type: "campaignEventChosen",
    stageId: g.campaignStageId,
    eventId: ev.id,
    choiceId: choice.id,
  });
  return true;
}
