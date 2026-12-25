import { gearBag, gearValue, dailySeed, type WaveModId } from "./expansion";
import { bosses, cards, stats, draft } from "./relics";
import data from "../data/balance.json";
import {patrol,troops,type Ally} from "./allies";
import type { RealmId } from "../data/realms";
import { applyIncursion, incursionAt, INCURSION_LENGTH } from "./incursions";
import { FIRST_SEAL_WAVE, SEAL, SEAL_MAX, SEAL_REFILL_EVERY, SEALS, sealDraft, type SealLevels } from "./seals";
import { Body, Pool, type Kind } from "../entities";
import { Grid } from "./grid";
import {
  freshLink,
  advanceLink,
  echo,
  pickShrinePath as shrinePickPath,
} from "./shrines";
import {
  defaultV7Flags,
  type V7Event,
  type V7EventListener,
  type V7FeatureFlags,
} from "./events";
import {
  freshAnalytics,
  recordIncomingDamage,
  recordOutgoingDamage,
  appendRunHistory,
  type RunAnalyticsState,
  type RunSummary,
} from "./analytics";
import { type SpecId, type SpecPathId } from "../data/specializations";
import {
  evaluateActiveFusions,
  computeFusionHints,
  type FusionId,
  type FusionHint,
} from "../data/fusions";
import type { ActiveRoute, RouteOffer, RouteResult } from "../data/routes";
import {
  tryOpenRouteOffer,
  pickRouteAction,
  advanceRouteProgress,
  resolveActiveRoute,
  onWaveClearedRoute,
} from "./routes";
import { ELITE_AFFIXES, rollEliteAffixes, type EliteAffixId } from "../data/elites";
import { getBossAI } from "../data/bossAI";
import type { ShrinePathId } from "../data/shrineUpgrades";
import {
  MAX_VAL,
  safeNum,
  safeInt,
  rollSpecOffers,
  specElementMult,
  triggerFusionHit,
  triggerFusionKill,
  triggerFusionPulse,
  triggerFusionBarrierAbsorb,
  triggerBulletTempest,
  activateSpecUltimate,
  tickSpecEffects,
  onSpecKill,
  applyEliteAffixes,
  tickEliteAffixes,
  onEliteKill,
  initBossAI,
  tickBossAI,
  buildRunSummary,
} from "./v7Systems";
import {
  freshCampaignSave,
  applyStageVictory,
  aggregateModifiers,
  defaultAggregatedModifiers,
  getActiveRelicBonuses,
  getActiveBossMeta,
  computeMasteryBonuses,
  applyV9ArchetypeStats,
  applyV9BossStats,
  tickV9Enemy,
  onV9EnemyDeath,
  executeV9BossSpecial,
  tickArenaFeature,
  applyCampaignEventChoice,
  type CampaignSave,
  type AggregatedModifiers,
  type MasteryBonusTotals,
  type StageCompletionResult,
} from "./campaign";
import { getRealm } from "../data/realms";
import { freshLegend, track, type LegendSave } from "./legend";
import {
  tickTower,
  towerFury,
  towerImpact,
  towerKill,
  towerRate,
  towerSalvo,
  troopImpact,
  troopKill,
  waveMastery,
} from "./mastery";
import { fellBoss, inviteNemeses, markNemesis, riseNemesis } from "./nemesis";
import { finishRift, riftSeed, RIFT_WAVES, scoreRift, twist, weekOf } from "./rift";
import type { PowerStats } from "../data/towerPowers";
import { getStage, type StageDef, type ArenaFeatureDef } from "../data/stages";
import type { ModifierId } from "../data/modifiers";
import {
  pickCampaignEvent,
  type CampaignEventDef,
} from "../data/campaignEvents";
import type { ComputedRelicBonuses } from "../data/ancientRelics";
import { getV9Archetype, getV9Boss, type V9BossId } from "../data/v9Enemies";
export const D = data,
  T = D.tower,
  W = D.wave,
  E = D.enemies,
  U = D.upgrades;
export const cost = (
  u: (typeof U)[number] | (typeof D.meta)[number],
  l: number,
) => safeInt(Math.ceil(u.cost * Math.pow(u.growth, Math.min(300, l))), MAX_VAL);
export const fresh = () => ({
  crystals: 0,
  best: 0,
  levels: D.meta.map(() => 0),
  bag: gearBag(),
  equipped: [-1, -1, -1, -1, -1],
  records: [0, 0, 0, 0, 0, 0],
  daily: 0,
  owned: [] as string[],
  kills: 0,
  claimed: [] as string[],
  perk: 0,
  maxHeat: 0,
  runHistory: [] as RunSummary[],
  campaign: freshCampaignSave() as CampaignSave,
  legend: freshLegend() as LegendSave,
});
export type Save = ReturnType<typeof fresh>;
export function plan(w: number) {
  const n = Math.min(
      W.limit,
      Math.round(
        W.count * W.growth ** Math.min(w - 1, 14) +
          Math.max(0, w - 15) * W.lateCount,
      ),
    ),
    list: Kind[] = [];
  for (let i = 1; i <= n; i++)
    list.push(
      w >= W.dasherStart && i % W.dasherEvery === 0
        ? "dasher"
        : w >= W.shielderStart && i % W.shielderEvery === 0
          ? "shielder"
          : w >= W.splitterStart && i % W.splitterEvery === 0
            ? "splitter"
            : w >= W.tankStart && i % W.tankEvery === 0
              ? "tank"
              : w >= W.rangedStart && i % W.rangedEvery === 0
                ? "ranged"
                : "swarm",
    );
  if (w % W.bossEvery === 0) list.splice(Math.floor(n * 0.6), 0, "boss");
  return list;
}
export const goldFor = (k: Kind, w: number, l = 0) =>
  safeInt(
    E[k].gold *
      W.loot ** Math.min(Math.max(0, w - 1), 14) *
      W.lateLoot ** Math.min(100, Math.max(0, w - 15)) *
      (1 + l * D.meta[2].step),
  );
export const hpFor = (k: Kind, w: number) =>
  safeInt(
    E[k].hp *
      W.health ** Math.min(Math.max(0, w - 1), 14) *
      W.lateHP ** Math.min(6, Math.max(0, w - 15)) *
      1.075 ** Math.min(200, Math.max(0, w - 21)),
    1,
  );
export const EVOLUTION_WAVES = [4, 9, 15] as const;
export type Signal =
  | "link"
  | "echo"
  | "arc"
  | "resonance"
  | "allyTank"
  | "allyGuard"
  | "shot"
  | "impact"
  | "kill"
  | "coin"
  | "burst"
  | "hurt"
  | "wave"
  | "clear"
  | "end"
  | "upgrade"
  | "draft"
  | "boss"
  | "nova"
  | "breakArmor"
  | "warning"
  | "hostile"
  | "overcharge"
  | "fortify"
  | "interrupt"
  | "shieldAura"
  | "fireBurst"
  | "fever"
  | "jackpot"
  | "interest";
export class Game {
  silence = 0;
  waveAngle = 0;
  directionalWave = false;
  resonanceBuff = 0;
  overchargeLevel = 0;
  fortifyLevel = 0;
  gambleLevel = 0;
  focusId = 0;
  lastSkipBonus = 0;
  waveMod: WaveModId = "";
  heat = 0;
  streak = 0;
  streakTimer = 0;
  feverCharge = 0;
  fever = 0;
  lastInterest = 0;
  lastTreasureWave = -10;
  bossOrder: number[] = [0, 1, 3, 9];
  banned: number[] = [];
  bansLeft = 1;
  features: V7FeatureFlags = defaultV7Flags();
  private listeners: V7EventListener[] = [];
  allies:Ally[]=[];
  troopPrice(kind:0|1){
    const level=this.allies.find(a=>a.kind===kind)?.level??0;
    return level>=5?Infinity:Math.ceil(troops[kind].price*1.65**level);
  }
  hire(kind:0|1){
    const cost=this.troopPrice(kind);
    if(this.gold<cost || !["battle","break"].includes(this.phase))return false;
    const ally=this.allies.find(a=>a.kind===kind);
    if(ally)ally.level++;
    else this.allies.push({kind,level:1,x:kind?-114:144,y:0,angle:-Math.PI/2,cooldown:0});
    if(this.mode!==5){
      this.gold-=cost;
      this.analytics.goldSpent.upgrades+=cost;
      if(this.mode===6)this.stageGoldSpent+=cost;
    }
    this.signal("upgrade");
    return true;
  }
  gameSpeed = 1;
  /** Tura başlanan kule. Tema sonradan değişse de yetenek ve ustalık buna aittir. */
  towerId = "";
  powerCache: PowerStats | null = null;
  powerCount = 0;
  powerTimer = 0;
  powerHeat = 0;
  powerShot = -9;
  powerWell: { x: number; y: number; left: number } | null = null;
  towerGain = 0;
  troopGain: [number, number] = [0, 0];
  troopShots: [number, number] = [0, 0];
  nemesisNote: { kind: "risen" | "felled"; name: string; losses: number; crystals: number } | null = null;
  riftWeek = 0;
  riftScore = 0;
  riftPrev = 0;
  riftWaveStart = 0;
  riftScores: number[] = [];
  riftTimes: number[] = [];
  /** Tur başındaki rekor; -1 bilinmiyor (eski kayıttan devam). */
  startRecord = -1;
  spec: SpecId | "" = "";
  specPath: SpecPathId | "" = "";
  specUltimateUnlocked = false;
  specOffers: SpecId[] = [];
  specPathOffered = false;
  specUltCd = 0;
  specUltActive = 0;
  specAegisUsedWave = -1;
  soulStacks = 0;
  soulShotTimer = 0;
  soulLinkExtended = 0;
  lastTargetId = 0;
  sameTargetHits = 0;
  nextSalvoCritBoost = 0;
  activeFusions: FusionId[] = [];
  fusionCds: Partial<Record<FusionId, number>> = {};
  fusionSecCounts: Partial<Record<FusionId, { sec: number; count: number }>> =
    {};
  fusionDepth = 0;
  shrineXp: [number, number, number] = [0, 0, 0];
  shrineLevels: [number, number, number] = [0, 0, 0];
  shrinePaths: [ShrinePathId | "", ShrinePathId | "", ShrinePathId | ""] = [
    "",
    "",
    "",
  ];
  shrineUpgradeOffers: (0 | 1 | 2)[] = [];
  seals: SealLevels = {};
  sealOffers: RealmId[] = [];
  sealsBought = 0;
  analytics: RunAnalyticsState = freshAnalytics();
  lastRunSummary: RunSummary | null = null;
  routeOffers: RouteOffer[] = [];
  activeRoute: ActiveRoute | null = null;
  routeHistory: RouteResult[] = [];
  routeSeed = 87;
  pendingRouteStage = 0;
  offeredRouteStages: number[] = [];
  resolvedRouteStages: number[] = [];
  usedRouteFamilies: string[] = [];
  waveHpLost = false;
  // V9 campaign runtime state
  campaignStageId = "";
  activeBiome = "";
  activeModifiers: ModifierId[] = [];
  activeArenaFeature: ArenaFeatureDef | null = null;
  pendingCampaignEvent: CampaignEventDef | null = null;
  usedEventIds: string[] = [];
  arenaFeatureTimer = 0;
  stageCardsPicked = 0;
  stageElitesKilled = 0;
  stageEchoes = 0;
  stageBossInterrupts = 0;
  stageNoHpLossWaves = 0;
  stageBossKillSec = 0;
  stageGoldSpent = 0;
  stageGoldEarned = 0;
  shrineSilenceTimer = 0;
  silencePulseTimer = 14;
  portalWaveTimer = 6;
  healingZoneTimer = 3;
  periodicHazardTimer = 6;
  stageHeatStack = 0;
  lastStageResult: StageCompletionResult | null = null;
  eventDmgBuffWaves = 0;
  eventRateBuffWaves = 0;
  eventExtraElites = 0;
  forcedNextWaveMod: WaveModId = "";
  private stageOrderArchetypes: string[] = [];
  private cachedModAgg: AggregatedModifiers = defaultAggregatedModifiers();
  private cachedModKey = "";
  private cachedRelicBonus: ComputedRelicBonuses | null = null;
  private cachedMastery: MasteryBonusTotals | null = null;
  private reflecting = false;
  private reflectCd = 0;
  private processedBossDeaths = new Set<number>();
  mode = 0;
  get activeStage(): StageDef | undefined {
    return this.mode === 6 && this.campaignStageId
      ? getStage(this.campaignStageId)
      : undefined;
  }
  get stageMods(): AggregatedModifiers {
    if (this.mode !== 6) return this.cachedModAgg;
    const key = this.activeModifiers.join(",");
    if (key !== this.cachedModKey) {
      this.cachedModKey = key;
      this.cachedModAgg = aggregateModifiers(this.activeModifiers);
    }
    return this.cachedModAgg;
  }
  get campaignRelicCritMult(): number {
    return this.mode === 6 ? (this.cachedRelicBonus?.critMult ?? 0) : 0;
  }
  get campaignRelicBossDmgPct(): number {
    return this.mode === 6 ? (this.cachedRelicBonus?.bossDmgPct ?? 0) : 0;
  }
  private get upgradeDiscountMult(): number {
    return this.mode === 6
      ? 1 - Math.min(0.2, this.cachedRelicBonus?.upgradeDiscount ?? 0)
      : 1;
  }
  get campaignShrineCdMult(): number {
    if (this.mode !== 6) return twist(this).shrine;
    const rel = this.cachedRelicBonus?.shrineCdReduce ?? 0;
    return Math.max(0.45, this.stageMods.shrineCdMult * (1 - rel));
  }
  addRunGold(amount: number, trackStage = true): number {
    const gained = Math.max(0, Math.round(amount));
    if (gained <= 0) return 0;
    this.gold += gained;
    this.report.gold += gained;
    if (trackStage && this.mode === 6) this.stageGoldEarned += gained;
    return gained;
  }
  startStage(stageId: string, runSeed?: number): boolean {
    const st = getStage(stageId);
    if (!st) return false;
    this.mode = 6;
    this.start(false, runSeed, st);
    return true;
  }
  resolveCampaignEvent(choiceIndex: number): boolean {
    return applyCampaignEventChoice(this, choiceIndex);
  }
  onEvent(fn: V7EventListener): () => void {
    this.listeners.push(fn);
    return () => {
      const idx = this.listeners.indexOf(fn);
      if (idx >= 0) this.listeners.splice(idx, 1);
    };
  }
  public emit(ev: V7Event) {
    let out = ev;
    if (
      (ev.type === "bossEnter" ||
        ev.type === "bossPhaseChange" ||
        ev.type === "bossTelegraph" ||
        ev.type === "bossEnrage" ||
        ev.type === "bossInterrupt" ||
        ev.type === "bossDefeated") &&
      (this.mode === 6 || this.boss?.v9BossId)
    ) {
      const meta = getActiveBossMeta(this, this.boss);
      if (meta.id && !meta.id.startsWith("classic_") && ev.name !== meta.name) {
        out = { ...ev, name: meta.name } as V7Event;
      }
    }
    for (let i = 0; i < this.listeners.length; i++) {
      try {
        this.listeners[i](out);
      } catch {
        // Isolate subscriber errors from simulation loop
      }
    }
  }
  public resetV7State() {
    this.spec = "";
    this.specPath = "";
    this.specUltimateUnlocked = false;
    this.specOffers = [];
    this.specPathOffered = false;
    this.specUltCd = 0;
    this.specUltActive = 0;
    this.specAegisUsedWave = -1;
    this.soulStacks = 0;
    this.soulShotTimer = 0;
    this.soulLinkExtended = 0;
    this.lastTargetId = 0;
    this.sameTargetHits = 0;
    this.nextSalvoCritBoost = 0;
    this.activeFusions = [];
    this.fusionCds = {};
    this.fusionSecCounts = {};
    this.fusionDepth = 0;
    this.shrineXp = [0, 0, 0];
    this.shrineLevels = [0, 0, 0];
    this.shrinePaths = ["", "", ""];
    this.shrineUpgradeOffers = [];
    this.seals = {};
    this.sealOffers = [];
    this.sealsBought = 0;
    this.analytics = freshAnalytics();
    this.lastRunSummary = null;
    this.routeOffers = [];
    this.activeRoute = null;
    this.routeHistory = [];
    this.pendingRouteStage = 0;
    this.offeredRouteStages = [];
    this.resolvedRouteStages = [];
    this.usedRouteFamilies = [];
    this.waveHpLost = false;
    this.campaignStageId = "";
    this.activeBiome = "";
    this.activeModifiers = [];
    this.activeArenaFeature = null;
    this.pendingCampaignEvent = null;
    this.usedEventIds = [];
    this.arenaFeatureTimer = 0;
    this.stageCardsPicked = 0;
    this.stageElitesKilled = 0;
    this.stageEchoes = 0;
    this.stageBossInterrupts = 0;
    this.stageNoHpLossWaves = 0;
    this.stageBossKillSec = 0;
    this.stageGoldSpent = 0;
    this.stageGoldEarned = 0;
    this.shrineSilenceTimer = 0;
    this.silencePulseTimer = 14;
    this.portalWaveTimer = 6;
    this.healingZoneTimer = 3;
    this.periodicHazardTimer = 6;
    this.stageHeatStack = 0;
    this.lastStageResult = null;
    this.eventDmgBuffWaves = 0;
    this.eventRateBuffWaves = 0;
    this.eventExtraElites = 0;
    this.forcedNextWaveMod = "";
    this.stageOrderArchetypes = [];
    this.cachedModAgg = defaultAggregatedModifiers();
    this.cachedModKey = "";
    this.cachedRelicBonus = null;
    this.cachedMastery = null;
    this.reflecting = false;
    this.reflectCd = 0;
    this.processedBossDeaths.clear();
    this.allies=[];
    this.powerCache = this.powerWell = this.nemesisNote = null;
    this.powerCount = this.powerTimer = this.powerHeat = this.towerGain = 0;
    this.powerShot = -9;
    this.troopGain = [0, 0];
    this.troopShots = [0, 0];
    this.riftWeek = this.riftScore = this.riftPrev = this.riftWaveStart = 0;
    this.riftScores = [];
    this.riftTimes = [];
    this.startRecord = -1;
    this.gameSpeed = 1;
  }
  setSpeed(s: number) {
    this.gameSpeed = Math.max(.5, Math.min(4, Number.isFinite(s) ? s : 1));
  }
  get interruptWindow() {
    return Math.min(2.6, 1.15 * Math.max(1, Math.sqrt(this.gameSpeed)));
  }
  public bossCooldown(base: number) {
    const activeHeat =
      this.mode === 0 ? Math.max(0, Math.min(5, this.heat)) : 0;
    return Math.max(0.8, base * (activeHeat >= 3 ? 0.75 : 1));
  }
  public syncFusions(silent = false) {
    if (!this.features.fusions) {
      this.activeFusions = [];
      return;
    }
    const next = evaluateActiveFusions(this.cards, this.chosenPower, this.spec);
    if (!silent) {
      for (const id of next) {
        if (!this.activeFusions.includes(id)) {
          this.emit({ type: "fusionUnlocked", fusion: id, name: id });
        }
      }
    }
    this.activeFusions = next;
  }
  pickSpecialization(id: SpecId): boolean {
    if (
      !this.features.specializations ||
      this.spec ||
      !this.specOffers.includes(id)
    )
      return false;
    this.spec = id;
    this.specOffers = [];
    this.syncFusions(false);
    this.emit({ type: "specChosen", spec: id, stage: "unlock" });
    tryOpenRouteOffer(this);
    return true;
  }
  pickSpecPath(path: SpecPathId): boolean {
    if (!this.features.specializations || !this.spec || this.specPath)
      return false;
    if (path !== "a" && path !== "b") return false;
    this.specPath = path;
    this.specPathOffered = false;
    this.emit({ type: "specChosen", spec: this.spec, stage: "upgrade", path });
    tryOpenRouteOffer(this);
    return true;
  }
  activateUltimate(): boolean {
    return activateSpecUltimate(this);
  }
  pickShrinePath(i: 0 | 1 | 2, path: ShrinePathId): boolean {
    const ok = shrinePickPath(this, i, path);
    if (ok) tryOpenRouteOffer(this);
    return ok;
  }
  pickRoute(id: string): boolean {
    return pickRouteAction(this, id);
  }
  getFusionHints(cardId?: number): FusionHint[] {
    return computeFusionHints(this.cards, this.chosenPower, this.spec, cardId);
  }
  getSpecState() {
    return {
      spec: this.spec,
      specPath: this.specPath,
      ultimateUnlocked: this.specUltimateUnlocked,
      ultimateCooldown: this.specUltCd,
      ultimateActive: this.specUltActive,
      offers: [...this.specOffers],
      pathOffered: this.specPathOffered,
      soulStacks: this.soulStacks,
    };
  }
  getV7State() {
    return {
      spec: this.getSpecState(),
      activeFusions: [...this.activeFusions],
      shrineXp: [...this.shrineXp],
      shrineLevels: [...this.shrineLevels],
      shrinePaths: [...this.shrinePaths],
      shrineUpgradeOffers: [...this.shrineUpgradeOffers],
      lastRunSummary: this.lastRunSummary,
      runHistory: this.save.runHistory ?? [],
      routeOffers: this.routeOffers.map((o) => ({ ...o })),
      activeRoute: this.activeRoute ? { ...this.activeRoute } : null,
      routeHistory: this.routeHistory.map((r) => ({ ...r })),
      gameSpeed: this.gameSpeed,
    };
  }
  public spawnElite(k: Kind, affixes?: EliteAffixId[]) {
    const b = this.enemy(k, false, false);
    const chosen =
      affixes && affixes.length
        ? affixes
        : rollEliteAffixes(
            k,
            Math.max(5, this.wave),
            this.mode === 0 ? this.heat : 0,
            () => this.rand(),
          );
    applyEliteAffixes(this, b, chosen.length ? chosen : ["berserker"]);
    return b;
  }
  element = 0;
  priority = 0;
  rerolls = 0;
  loot: string[] = [];
  day = 0;
  salvos = 0;
  second = false;
  dailyState = 0;
  get practice() {
    return this.stress || this.mode === 5;
  }
  get limit() {
    if (this.mode === 6) {
      return getStage(this.campaignStageId)?.waves ?? W.total;
    }
    return [W.total, Infinity, 10, 12, W.total, Infinity, W.total, RIFT_WAVES][this.mode];
  }
  get difficulty() {
    if (this.mode === 6) {
      const st = getStage(this.campaignStageId);
      return Math.max(1, Math.round((st?.difficulty ?? 1) + (this.wave - 1) * 0.45));
    }
    return this.mode === 2 ? Math.max(1, Math.round(this.wave * 2.1)) : this.wave;
  }
  // Sonsuz mod: silah yükseltmeleri sınırsız büyüdüğü için can onlara yetişir,
  // kule canı büyümediği için saldırı artışı yumuşar. Diğer modlarda 1 döner.
  get endlessHP() {
    return this.mode === 1
      ? W.endlessHP ** Math.min(200, Math.max(0, this.wave - W.endlessHPStart))
      : 1;
  }
  get endlessAttack() {
    return this.mode === 1
      ? W.endlessAttack **
          Math.min(200, Math.max(0, this.wave - W.endlessAttackStart))
      : 1;
  }
  /** Kalıcı gelişim ve ekipman kapalı: Günlük, Çetin ve Haftalık Yarık. */
  get fair() {
    return this.mode === 3 || this.mode === 4 || this.mode === 7;
  }
  get rank() {
    return this.difficulty >= EVOLUTION_WAVES[2]
      ? 3
      : this.difficulty >= EVOLUTION_WAVES[1]
        ? 2
        : this.difficulty >= EVOLUTION_WAVES[0]
          ? 1
          : 0;
  }
  get chosenPower() {
    return this.element;
  }
  get powerTier() {
    return this.rank ? this.rank : 0.5;
  }
  get elemScale() {
    return 1 + this.bonus(7) * 2;
  }
  hasGearPerk(p: number) {
    return (
      !this.fair &&
      this.save.equipped.some((x) => x >= 0) &&
      (this.save.perk ?? 0) === p
    );
  }
  get maxBarrier() {
    const cMult =
      this.mode === 6
        ? 1 +
          (this.cachedRelicBonus?.barrierPct ?? 0) +
          (this.cachedMastery?.barrierPct ?? 0)
        : 1;
    return safeInt(
      Math.max(
        80,
        Math.ceil(
          this.max *
            0.45 *
            (this.hasGearPerk(1) ? 1.15 : 1) *
            (this.spec === "guardian" ? 1.2 : 1) *
            (1 - SEAL.rateBarrierCost * this.sealLevel("r5")) *
            cMult,
        ),
      ),
    );
  }
  get canOvercharge() {
    return (
      ["battle", "break"].includes(this.phase) &&
      (this.levels.filter((l, i) => l >= U[i].max).length >= 2 ||
        this.levels[0] >= U[0].max ||
        this.levels[1] >= U[1].max ||
        this.wave >= 14)
    );
  }
  private get heatCostMult() {
    return this.mode === 0 && this.heat >= 4 ? 1.2 : 1;
  }
  overchargeCost() {
    return safeInt(
      Math.ceil(
        D.overcharge.cost *
          Math.pow(D.overcharge.growth, Math.min(200, this.overchargeLevel)) *
          (1 - this.bonus(17)) *
          (this.has(9) ? 0.82 : 1) *
          this.upgradeDiscountMult *
          this.heatCostMult,
      ),
      MAX_VAL,
    );
  }
  buyOvercharge() {
    const c = this.overchargeCost();
    if (!this.canOvercharge || this.gold < c) return false;
    if (this.mode !== 5) {
      this.gold -= c;
      this.analytics.goldSpent.overcharge += c;
    }
    this.overchargeLevel++;
    this.life = Math.min(this.max, Math.round(this.life + D.overcharge.heal));
    this.signal("overcharge");
    return true;
  }
  // Boss akınında zorluk her bossta iki dalga atlar; 4–8. bosslar kule güçlenmeden duvar oluyordu.
  private get bossRushStep() {
    return Math.min(D.bossRush.steps, Math.max(0, this.wave - D.bossRush.from));
  }
  get modeHP() {
    return this.mode === 2
      ? D.bossRush.hp * D.bossRush.hpStep ** this.bossRushStep
      : this.mode === 3
        ? D.daily.hp
        : twist(this).hp;
  }
  get modeAttack() {
    return this.mode === 2
      ? D.bossRush.attack * D.bossRush.attackStep ** this.bossRushStep
      : this.mode === 3
        ? D.daily.attack
        : twist(this).attack;
  }
  // Bölüm haritası ayrı ayarlandığı için evrim canı orada kapalı.
  get evolutionLife() {
    return this.mode === 6 ? 0 : D.evolutionLife;
  }
  fortifyCost() {
    return safeInt(
      Math.ceil(
        D.fortify.cost *
          Math.pow(D.fortify.growth, Math.min(200, this.fortifyLevel)) *
          (1 - this.bonus(17)) *
          (this.has(9) ? 0.82 : 1) *
          this.upgradeDiscountMult *
          this.heatCostMult,
      ),
      MAX_VAL,
    );
  }
  buyFortify() {
    const c = this.fortifyCost();
    if (!this.canOvercharge || this.gold < c) return false;
    if (this.mode !== 5) {
      this.gold -= c;
      this.analytics.goldSpent.fortify += c;
    }
    this.fortifyLevel++;
    this.barrier = Math.min(this.maxBarrier, this.barrier + D.fortify.barrier);
    this.life = Math.min(this.max, Math.round(this.life + D.fortify.heal));
    this.signal("fortify");
    return true;
  }
  gambleCost() {
    return safeInt(
      Math.ceil(
        D.gamble.cost *
          Math.pow(D.gamble.growth, Math.min(200, this.gambleLevel)) *
          (1 - this.bonus(17)) *
          (this.has(9) ? 0.82 : 1) *
          this.upgradeDiscountMult *
          this.heatCostMult,
      ),
      MAX_VAL,
    );
  }
  sealLevel(id: RealmId) {
    return this.seals[id] ?? 0;
  }
  get deckEmpty() {
    return cards.length - this.cards.size - this.banned.length < 3;
  }
  // Deste bitince 9. düğme kart yerine mühür satar.
  get gambleIsSeal() {
    return (
      this.mode === 1 &&
      this.wave >= FIRST_SEAL_WAVE &&
      this.deckEmpty &&
      SEALS.some((s) => this.sealLevel(s.id) < SEAL_MAX)
    );
  }
  sealCost() {
    return safeInt(
      Math.ceil(this.price(0) * 3 * 1.25 ** Math.min(200, this.sealsBought)),
      MAX_VAL,
    );
  }
  openSeals(first?: RealmId) {
    this.sealOffers = sealDraft(this.seals, () => this.roll(), first);
  }
  pickSeal(id: RealmId) {
    if (!this.sealOffers.includes(id)) return false;
    this.seals[id] = Math.min(SEAL_MAX, this.sealLevel(id) + 1);
    this.sealOffers = [];
    if (id === "r7") {
      const gain = Math.round(this.max * SEAL.life);
      this.max += gain;
      this.life += gain;
    }
    if (id === "r4") {
      this.max = Math.max(40, Math.round(this.max * (1 - SEAL.critLifeCost)));
      this.life = Math.min(this.life, this.max);
    }
    this.barrier = Math.min(this.barrier, this.maxBarrier);
    this.signal("upgrade");
    return true;
  }
  get canGamble() {
    return (
      this.canOvercharge &&
      !this.offers.length &&
      !this.sealOffers.length &&
      (!this.deckEmpty || this.gambleIsSeal)
    );
  }
  buyGamble() {
    if (this.gambleIsSeal) {
      const price = this.sealCost();
      if (!this.canGamble || this.gold < price) return false;
      this.gold -= price;
      this.analytics.goldSpent.gamble += price;
      this.sealsBought++;
      this.openSeals();
      return true;
    }
    const c = this.gambleCost();
    if (!this.canGamble || this.gold < c) return false;
    if (this.mode !== 5) {
      this.gold -= c;
      this.analytics.goldSpent.gamble += c;
    }
    this.gambleLevel++;
    this.offers = draft(this.cards, () => this.roll(), new Set(this.banned));
    this.signal("draft");
    return true;
  }
  skipDraftGold() {
    return 80 + this.wave * 12;
  }
  skipDraft() {
    if (!this.offers.length) return 0;
    const g = this.skipDraftGold();
    this.addRunGold(g, true);
    this.offers = [];
    this.signal("coin", undefined, g);
    tryOpenRouteOffer(this);
    return g;
  }
  banCard(id: number) {
    if (!this.offers.includes(id) || this.bansLeft <= 0) return false;
    if (!this.banned.includes(id)) this.banned.push(id);
    this.bansLeft--;
    const remaining = cards.length - this.cards.size - this.banned.length;
    this.offers =
      remaining >= 1
        ? draft(this.cards, () => this.roll(), new Set(this.banned))
        : [];
    return true;
  }
  /** `reach`: uzaklaşan kamerada dokunma alanı ekranda aynı büyüklükte kalsın. */
  focusTarget(wx: number, wy: number, reach = 1) {
    let best: Body | undefined,
      near = Infinity;
    for (const b of this.mobs.active) {
      if (!b.live) continue;
      const dist = Math.hypot(b.x - wx, b.y - wy);
      if (dist <= Math.max(36, b.r + 22) * reach && dist < near) {
        near = dist;
        best = b;
      }
    }
    this.focusId = best ? best.id : 0;
    return Boolean(best);
  }
  skipBonusPreview() {
    return this.phase === "break" && this.delay > 0.5
      ? Math.round(this.delay * (8 + this.wave * 1.5))
      : 0;
  }
  bonus(i: number) {
    return this.fair
      ? 0
      : (this.save.levels[i] || 0) * D.meta[i].step;
  }
  gear(i: number) {
    return this.fair
      ? 0
      : gearValue(i, this.save.equipped[i]);
  }
  dailyRand = () =>
    (this.dailyState =
      (Math.imul(this.dailyState, 1664525) + 1013904223) >>> 0) / 4294967296;
  roll() {
    return this.mode === 3 || this.mode === 7 ? this.dailyRand() : this.drawRandom();
  }
  reroll() {
    if (!this.offers.length || !this.rerolls) return;
    this.rerolls--;
    this.offers = draft(
      this.cards,
      () => this.roll(),
      new Set(this.banned),
      this.offers,
    );
  }
  drop() {
    if (this.practice) return;
    const i = Math.floor(this.roll() * 5),
      quality = Math.min(
        5,
        Math.floor(this.difficulty / 20) +
          Number(this.roll() < 0.25 + this.bonus(18)) +
          Number(this.roll() < 0.08),
      );
    this.save.bag[i][quality]++;
    this.save.equipped[i] = Math.max(this.save.equipped[i], quality);
    this.loot.push(i + "-" + quality);
  }
  drawRandom = Math.random;
  cards = new Set<number>();
  offers: number[] = [];
  report = stats();
  barrier = 0;
  link = freshLink();
  nova = 15;
  reborn = false;
  graves: Kind[] = [];
  has = (id: number) => this.cards.has(id);
  get extra() {
    return this.levels[4] + Number(this.has(24));
  }
  get ricochet() {
    return (
      this.levels[5] +
      (this.chosenPower === 2 ? Math.ceil(this.powerTier / 2) : 0) +
      Number(this.has(14)) +
      2 * Number(this.has(29)) +
      (this.chosenPower === 2 && this.has(21) ? 1 : 0)
    );
  }
  limitForUpgrade(i:number){
    return this.mode===1 && i<2 ? Infinity : U[i].max;
  }
  price(i: number) {
    return safeInt(
      Math.ceil(
        (this.mode===1 && i<2 && this.levels[i]>10
          ? cost(U[i],10)*1.073**(this.levels[i]-10)
          : cost(U[i], this.levels[i])) *
          (1 - this.bonus(17)) *
          (this.has(9) ? 0.82 : 1) *
          this.upgradeDiscountMult *
          this.heatCostMult,
      ),
      MAX_VAL,
    );
  }
  pick(id: number) {
    if (!this.offers.includes(id)) return;
    this.cards.add(id);
    if (this.mode === 6) this.stageCardsPicked++;
    track(this, "cards");
    this.offers = [];
    if (id === 4) {
      const gain = Math.round(this.max * 0.2) + 45;
      this.max += gain;
      this.life += gain;
    }
    if (id === 17)
      this.barrier = Math.min(
        this.maxBarrier,
        Math.max(this.barrier, 25 + Math.round(this.max * 0.12)),
      );
    if (id === 22) {
      const cash = 120 + this.wave * 18;
      this.addRunGold(cash, true);
    }
    if (id === 26) this.nova = 15;
    if (id === 36) {
      this.max = Math.max(40, Math.round(this.max * 0.7));
      this.life = Math.min(this.life, this.max);
    }
    this.syncFusions(false);
    this.signal("upgrade");
    tryOpenRouteOffer(this);
  }
  get boss() {
    return this.mobs.active.find((b) => b.live && b.kind === "boss");
  }
  get bossIndex() {
    if (this.mode === 2) return (this.wave - 1) % 10;
    if (this.mode === 0 || this.mode === 4) {
      const idx = Math.max(0, Math.floor(this.wave / 5) - 1);
      return this.bossOrder[idx % 4];
    }
    const every = twist(this).bossEvery || 5;
    return Math.max(0, Math.floor(this.difficulty / every) - 1) % 10;
  }
  mobs = new Pool(() => new Body(), 512);
  shots = new Pool(() => new Body(), 1536);
  coins = new Pool(() => new Body(), 512);
  grid = new Grid();
  wave = 0;
  gold = 0;
  earned = 0;
  kills = 0;
  life = 0;
  max = 0;
  levels = U.map(() => 0);
  phase: "menu" | "battle" | "break" | "lost" | "won" = "menu";
  delay = 0;
  clock = 0;
  fire = 0;
  burst = 0;
  aim = -Math.PI / 2;
  spawn = 0;
  order: Kind[] = [];
  index = 0;
  serial = 0;
  freeze = 0;
  stopCooldown = 0;
  seed = 87;
  shield = 0;
  stress = false;
  signal: (s: Signal, b?: Body, n?: number, crit?: boolean) => void = () => {};
  constructor(
    public save: Save,
    public persist = () => {},
  ) {}
  rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  get stage() {
    const points = this.levels.reduce((a, b) => a + b, 0);
    return T.evolution.filter((n) => n <= points).length;
  }
  get damage() {
    const soulMult =
      this.spec === "soulbinder"
        ? 1 +
          this.soulStacks * (this.chosenPower === 4 ? 0.012 * 1.26 : 0.012)
        : 1;
    const guardMult =
      this.spec === "guardian" && this.specPath === "b" && this.barrier > 0
        ? 1.15
        : 1;
    const campDmg =
      this.mode === 6
        ? (1 +
            (this.cachedRelicBonus?.dmgPct ?? 0) +
            (this.cachedMastery?.dmgPct ?? 0)) *
          (this.eventDmgBuffWaves > 0 ? 1.25 : 1)
        : 1;
    return safeNum(
      T.damage *
        (1 + this.gear(0)) *
        (1 + this.rank * 0.09) *
        (this.has(0) ? 1.25 : 1) *
        (this.has(36) ? 1.7 : 1) *
        (this.fever > 0 ? 1 + D.fever.dmgBonus : 1) *
        (this.resonanceBuff > 0 ? 1.35 : 1) *
        (1 + this.overchargeLevel * D.overcharge.damageStep) *
        (1 + SEAL.damage * this.sealLevel("r1")) *
        (1 + this.bonus(0)) *
        (1 + this.levels[0] * U[0].step) *
        (this.mode===1 ? 1.06**(Math.max(0,this.levels[0]-20)+Math.max(0,this.levels[1]-40)) : 1) *
        soulMult *
        guardMult *
        towerFury(this) *
        twist(this).damage *
        campDmg,
      1,
    );
  }
  get rate() {
    const guardRate =
      this.spec === "guardian" && this.specPath === "b" && this.barrier > 0
        ? 1.18
        : 1;
    const chronoFever =
      this.spec === "chronomancer" && this.specPath === "b" && this.fever > 0
        ? 1.2
        : 1;
    const chronoUlt =
      this.spec === "chronomancer" && this.specUltActive > 0 ? 1.6 : 1;
    const campRate =
      this.mode === 6
        ? (1 + (this.cachedRelicBonus?.ratePct ?? 0)) *
          (this.eventRateBuffWaves > 0 ? 1.22 : 1) *
          this.stageMods.towerRateMult *
          (this.stageMods.heatBuildup ? 1 + this.stageHeatStack * 0.15 : 1)
        : 1;
    return safeNum(
      T.rate *
        (1 + this.bonus(3) + this.gear(2)) *
        (this.has(1) ? 1.22 : 1) *
        (this.fever > 0 ? 1 + D.fever.rateBonus : 1) *
        (this.has(23) && this.life < this.max / 2 ? 1.65 : 1) *
        (1 + Math.min(40,this.levels[1]) * U[1].step) *
        (1 + SEAL.rate * this.sealLevel("r5")) *
        (1 - SEAL.damageRateCost * this.sealLevel("r1")) *
        guardRate *
        chronoFever *
        chronoUlt *
        towerRate(this) *
        twist(this).rate *
        campRate,
      0.5,
    );
  }
  get range() {
    const base =
      T.range +
      this.bonus(6) +
      (this.has(2) ? 50 : 0) +
      this.levels[2] * U[2].step;
    return this.mode === 6
      ? Math.round(
          base *
            (1 + (this.cachedRelicBonus?.rangePct ?? 0)) *
            this.stageMods.towerRangeMult,
        )
      : base;
  }
  get rawChance() {
    return (
      T.crit +
      this.gear(4) +
      this.bonus(4) +
      (this.mode === 6 ? (this.cachedRelicBonus?.critChance ?? 0) : 0) +
      (this.chosenPower === 5
        ? 0.06 * this.powerTier * this.elemScale
        : 0) +
      this.levels[3] * U[3].step +
      (this.has(3) ? 0.14 : 0) +
      (this.has(18) && this.has(21) ? 0.15 : 0)
    );
  }
  get chance() {
    return Math.min(1, this.rawChance);
  }
  start(stress = false, runSeed?: number, campaignStage?: StageDef) {
    this.resetV7State();
    this.link = freshLink();
    this.silence = 0;
    this.waveAngle = 0;
    this.directionalWave = false;
    this.resonanceBuff = 0;
    this.overchargeLevel = 0;
    this.fortifyLevel = 0;
    this.gambleLevel = 0;
    this.focusId = 0;
    this.lastSkipBonus = 0;
    this.waveMod = "";
    this.streak = 0;
    this.streakTimer = 0;
    this.feverCharge = 0;
    this.fever = 0;
    this.lastInterest = 0;
    this.lastTreasureWave = -10;
    this.banned = [];
    this.bansLeft = 1 + (this.bonus(20) >= 2 ? 1 : 0);
    this.stress = stress;
    this.second = false;
    this.day = dailySeed();
    if (this.mode === 7 && !stress) this.riftWeek = weekOf();
    this.dailyState = this.mode === 7 ? riftSeed(this.riftWeek) : this.day;
    this.startRecord = this.save.records[this.mode] ?? -1;
    this.loot = [];
    this.rerolls = this.bonus(20) + (this.hasGearPerk(2) ? 1 : 0);
    this.seed =
      runSeed !== undefined
        ? runSeed >>> 0
        : this.mode === 3 || this.mode === 7
          ? this.dailyState
          : 87;
    this.routeSeed = this.seed;
    const bossRng =
      runSeed !== undefined ? () => this.rand() : () => this.roll();
    const b1 = [0, 1, 2],
      b2 = [3, 4, 6],
      b3 = [5, 7, 8];
    this.bossOrder = [
      b1[Math.floor(bossRng() * b1.length)],
      b2[Math.floor(bossRng() * b2.length)],
      b3[Math.floor(bossRng() * b3.length)],
      9,
    ];
    inviteNemeses(this, [b1, b2, b3]);
    this.salvos = 0;
    this.cards.clear();
    this.offers = [];
    this.report = stats();
    this.barrier = 0;
    this.reborn = false;
    this.nova = 15;
    this.mobs.clear();
    this.shots.clear();
    this.coins.clear();
    this.levels.fill(0);
    this.wave =
      this.gold =
      this.earned =
      this.kills =
      this.burst =
      this.fire =
      this.clock =
      this.freeze =
      this.shield =
      this.stopCooldown =
        0;
    this.aim = -Math.PI / 2;
    this.gold =
      this.mode === 5 ? 999999 : this.mode === 2 ? 420 : this.bonus(16);
    this.life = this.max = Math.round(
      T.hp * (1 + this.bonus(1) + this.gear(1)) * twist(this).life,
    );
    if (campaignStage) {
      this.mode = 6;
      this.campaignStageId = campaignStage.id;
      const realm = getRealm(campaignStage.realmId);
      this.activeBiome = realm?.biomeKey ?? "obsidian";
      this.activeModifiers = [...campaignStage.modifiers];
      this.cachedModKey = this.activeModifiers.join(",");
      this.cachedModAgg = aggregateModifiers(this.activeModifiers);
      this.activeArenaFeature =
        campaignStage.arenaFeature.kind !== "none"
          ? { ...campaignStage.arenaFeature }
          : null;
      this.arenaFeatureTimer = 5;
      this.cachedRelicBonus = getActiveRelicBonuses(this.save.campaign);
      this.cachedMastery = computeMasteryBonuses(this.save.campaign);
      this.gold += this.cachedRelicBonus.startGold;
      const hpMult =
        1 + this.cachedRelicBonus.hpPct + this.cachedMastery.hpPct;
      this.life = this.max = Math.round(this.max * hpMult);
      this.save.campaign.lastRealmId = campaignStage.realmId;
      this.save.campaign.lastStageId = campaignStage.id;
    }
    this.syncFusions(true);
    this.next();
    if (stress) {
      this.levels = [1, 9, 4, 3, 4, 2];
      for (let i = 0; i < 340; i++) {
        const b = this.enemy(i % 4 === 0 ? "tank" : "swarm");
        b.max = b.hp = 1e7;
        b.speed = 5;
        const f = 0.22 + this.rand() * 0.78;
        b.x *= f;
        b.y *= f;
      }
    }
  }
  next() {
    if (this.offers.length || this.sealOffers.length || (this.features.routes && this.routeOffers.length))
      return;
    if (this.phase === "break" && this.delay > 0.5) {
      const bonus = this.skipBonusPreview();
      this.lastSkipBonus = bonus;
      this.addRunGold(bonus, true);
      const trim = Math.min(3, this.delay * 0.5);
      this.burst = Math.max(0, this.burst - trim);
      this.link.cooldown = Math.max(0, this.link.cooldown - trim);
      this.signal("coin", undefined, bonus);
    } else this.lastSkipBonus = 0;
    const rank = this.rank;
    this.wave++;
    if (this.rank > rank) {
      const gain = this.evolutionLife * (this.rank - rank);
      this.max += gain;
      this.life += gain;
    }
    this.waveHpLost = false;
    this.riftWaveStart = this.clock;
    this.graves = [];
    this.directionalWave =
      this.wave >= 4 && this.wave % 2 === 0 && this.mode !== 2;
    this.waveAngle = this.rand() * Math.PI * 2;
    if (this.has(17))
      this.barrier = Math.min(
        this.maxBarrier,
        Math.max(this.barrier, 25 + Math.round(this.max * 0.12)),
      );
    if (this.spec === "guardian")
      this.barrier = Math.min(
        this.maxBarrier,
        this.barrier +
          Math.ceil(this.max * 0.12 * (this.chosenPower === 5 ? 1.25 : 1)),
      );
    if (this.spec === "alchemist" && this.specPath === "b") {
      const bonusGold = Math.round(this.gold * 0.15);
      this.addRunGold(bonusGold, true);
    }
    this.barrier = Math.min(
      this.maxBarrier,
      Math.max(
        this.barrier,
        this.bonus(11) +
          (this.chosenPower === 5
            ? Math.round(this.powerTier * 12 * this.elemScale)
            : 0),
      ),
    );
    this.order = this.mode === 2 ? ["boss"] : plan(this.wave);
    this.stageOrderArchetypes = [];
    if (this.mode === 7) this.order = this.twistOrder(this.order);
    const incursion = incursionAt(this.mode, this.wave);
    if (incursion) {
      const { realm } = incursion;
      this.stageOrderArchetypes = applyIncursion(this.order, incursion);
      if (this.activeBiome !== realm.biomeKey) {
        this.activeBiome = realm.biomeKey;
        this.emit({
          type: "incursionStarted",
          realmId: realm.id,
          name: realm.name,
          wave: this.wave,
        });
      }
    }
    if (this.mode === 6) {
      const st = getStage(this.campaignStageId);
      if (st) {
        if (this.eventDmgBuffWaves > 0) this.eventDmgBuffWaves--;
        if (this.eventRateBuffWaves > 0) this.eventRateBuffWaves--;
        const count = Math.min(
          W.limit,
          Math.max(8, Math.round(10 + this.wave * 2.2)),
        );
        const roster = st.enemyRoster.length ? st.enemyRoster : ["swarm"];
        this.order = [];
        for (let i = 0; i < count; i++) {
          const entry = roster[i % roster.length];
          const v9Def = getV9Archetype(entry);
          this.order.push(v9Def ? v9Def.baseKind : (entry as Kind));
          this.stageOrderArchetypes.push(v9Def ? v9Def.id : "");
        }
        const needElite =
          Boolean(st.eliteKind) &&
          (this.wave === Math.max(2, Math.floor(st.waves * 0.5)) ||
            this.wave === Math.max(3, Math.floor(st.waves * 0.8)) ||
            this.eventExtraElites > 0);
        if (needElite && st.eliteKind) {
          const eDef = getV9Archetype(st.eliteKind);
          const eliteCopies = 1 + Math.max(0, Math.floor(this.stageMods.eliteBonus));
          for (let ei = 0; ei < eliteCopies; ei++) {
            const pos = Math.floor(this.order.length * (0.5 + ei * 0.12));
            this.order.splice(pos, 0, eDef ? eDef.baseKind : "tank");
            this.stageOrderArchetypes.splice(pos, 0, st.eliteKind);
          }
          if (this.eventExtraElites > 0) this.eventExtraElites--;
        }
        if (st.bossId && this.wave === st.waves) {
          const pos = Math.floor(this.order.length * 0.6);
          this.order.splice(pos, 0, "boss");
          this.stageOrderArchetypes.splice(pos, 0, st.bossId);
        }
        if (st.eventWaves.includes(this.wave) && !this.pendingCampaignEvent) {
          const ev = pickCampaignEvent(
            st.realmId,
            this.usedEventIds,
            () => this.rand(),
          );
          this.usedEventIds.push(ev.id);
          this.pendingCampaignEvent = ev;
          this.emit({
            type: "campaignEventOffered",
            stageId: st.id,
            eventId: ev.id,
            title: ev.title,
            wave: this.wave,
          });
        }
      }
    }
    if (this.forcedNextWaveMod) {
      this.waveMod = this.forcedNextWaveMod;
      this.forcedNextWaveMod = "";
    } else if (
      !this.stress &&
      this.mode !== 2 &&
      this.wave >= (this.mode === 0 && this.heat >= 2 ? 3 : 7) &&
      this.wave % 5 !== 0 &&
      this.wave % 2 === 1
    ) {
      const pool: WaveModId[] = [
        "haste",
        "armored",
        "surge",
        "storm",
        "golden",
      ];
      this.waveMod = pool[Math.floor(this.rand() * pool.length)];
    } else this.waveMod = "";
    if (this.waveMod === "surge") {
      const extra = Math.round(this.order.length * 0.25);
      for (let i = 0; i < extra; i++) this.order.push("swarm");
    }
    if (this.mode === 0 && this.heat >= 5) {
      const extra = Math.round(this.order.length * 0.25);
      for (let i = 0; i < extra; i++)
        this.order.push(
          this.wave >= 6
            ? i % 3 === 0
              ? "dasher"
              : i % 3 === 1
                ? "shielder"
                : "swarm"
            : "swarm",
        );
    }
    const goblinChance =
      this.spec === "alchemist" && this.specPath === "b" ? 0.196 : 0.14;
    if (
      !this.stress &&
      this.mode !== 2 &&
      this.wave >= 4 &&
      this.wave - this.lastTreasureWave >= 4 &&
      (this.wave === 6 ||
        this.wave === 12 ||
        this.wave === 18 ||
        this.rand() < goblinChance)
    ) {
      const pos = Math.floor(this.order.length * 0.45);
      this.order.splice(pos, 0, "treasure");
      if (this.stageOrderArchetypes.length)
        this.stageOrderArchetypes.splice(pos, 0, "");
      this.lastTreasureWave = this.wave;
    }
    this.index = this.spawn = 0;
    this.phase = "battle";
    if (!this.practice) {
      if (this.mode < 6)
        this.save.records[this.mode] = Math.max(
          this.save.records[this.mode] || 0,
          this.wave,
        );
      if (this.mode !== 2 && this.mode !== 7) this.save.best = Math.max(this.save.best, this.wave);
      this.persist();
    }
    this.signal("wave");
  }
  /** Haftanın kuralı: düşman sayısı ve boss aralığı. */
  private twistOrder(order: Kind[]) {
    const { count, bossEvery } = twist(this),
      crowd: Kind[] = order.filter((k) => k !== "boss"),
      n = Math.max(4, Math.min(W.limit, Math.round(crowd.length * count))),
      out: Kind[] = Array.from({ length: n }, (_, i) => crowd[Math.floor((i * crowd.length) / n)]);
    if (this.wave % (bossEvery || W.bossEvery) === 0) out.splice(Math.floor(n * 0.6), 0, "boss");
    return out;
  }
  public previewReward(v: number): number {
    if (this.practice) return 0;
    const heatMult =
      this.mode === 0 && this.heat > 0 ? 1 + this.heat * 0.25 : 1;
    const campMult =
      this.mode === 6
        ? (1 +
            (this.cachedRelicBonus?.crystalPct ?? 0) +
            (this.cachedMastery?.crystalPct ?? 0)) *
          this.stageMods.crystalMult
        : 1;
    return Math.round(v * (1 + this.bonus(15)) * heatMult * campMult);
  }
  reward(v: number): number {
    const gain = this.previewReward(v);
    if (gain > 0) {
      this.save.crystals += gain;
      this.earned += gain;
      this.persist();
    }
    return gain;
  }
  finish(win: boolean) {
    this.phase = win ? "won" : "lost";
    if (!win) riseNemesis(this);
    else if (this.mode === 6) track(this, "stages");
    finishRift(this);
    if (!win) {
      resolveActiveRoute(this, true);
    } else if (
      this.activeRoute &&
      !this.activeRoute.resolved &&
      this.wave >= this.activeRoute.endWave
    ) {
      resolveActiveRoute(this, false);
    }
    this.routeOffers = [];
    this.pendingRouteStage = 0;
    if (win && this.mode === 0 && !this.practice)
      this.save.maxHeat = Math.min(
        5,
        Math.max(this.save.maxHeat ?? 0, this.heat + 1),
      );
    if (win && this.mode === 3 && this.save.daily !== this.day) {
      this.save.daily = this.day;
      this.reward(60);
    }
    if (win && this.mode === 6 && !this.practice) {
      const st = getStage(this.campaignStageId);
      if (st) this.lastStageResult = applyStageVictory(this, st);
    }
    this.reward(
      W.runPerWave * (win ? this.wave : this.wave - 1) +
        (win ? W.finishBonus : 0),
    );
    if (this.features.analytics) {
      const summary = buildRunSummary(this, win);
      this.lastRunSummary = summary;
      if (!this.practice) {
        this.save.runHistory = appendRunHistory(
          this.save.runHistory ?? [],
          summary,
        );
        this.persist();
      }
      this.emit({
        type: "runAnalyzed",
        won: win,
        wave: this.wave,
        deathCause: summary.deathCause,
        advice: summary.advice,
      });
    }
    this.signal("end");
  }
  buy(i: number) {
    const c = this.price(i);
    if (
      this.gold < c ||
      this.levels[i] >= this.limitForUpgrade(i) ||
      !["battle", "break"].includes(this.phase)
    )
      return false;
    if (this.mode !== 5) {
      this.gold -= c;
      this.analytics.goldSpent.upgrades += c;
      if (this.mode === 6) this.stageGoldSpent += c;
    }
    this.levels[i]++;
    this.signal("upgrade");
    return true;
  }
  enemy(k: Kind, isSummon = false, allowElite = false, archetypeId = "") {
    const b = this.mobs.get(),
      e = E[k],
      a =
        this.directionalWave && this.rand() < 0.6
          ? this.waveAngle + (this.rand() - 0.5) * 1.3
          : this.rand() * Math.PI * 2,
      spawnR = Math.max(371, this.range + 45);
    b.kind = k;
    b.freeze = b.dot = b.slow = b.armor = 0;
    b.embers = b.scorch = 0;
    b.emberTimer = 0.5;
    b.dotTick = 0.5;
    b.special = 2.4;
    b.summon = isSummon;
    b.shieldTimer = 2.0;
    b.dashTimer = 2.0;
    b.dashBurst = 0;
    b.splitChild = false;
    b.freezeResist = b.interruptCd = 0;
    b.iceSalvo = false;
    b.fleeTimer = k === "treasure" ? 9.0 : 0;
    b.superCrit = false;
    b.source = "";
    b.v9BossId = "";
    b.nemesis = 0;
    b.archetype = "";
    const er = k === "treasure" ? 238 : spawnR;
    b.id = ++this.serial;
    b.r = e.r;
    b.age = b.hit = 0;
    b.x = er * Math.cos(a);
    b.y = er * Math.sin(a);
    b.angle = a - Math.PI / 2;
    const activeHeat =
      this.mode === 0 ? Math.max(0, Math.min(5, this.heat)) : 0;
    const heatHP = [1, 1.4, 1.95, 2.7, 3.8, 5.2][activeHeat];
    const heatAtk = [1, 1.2, 1.45, 1.8, 2.25, 2.85][activeHeat];
    const heatSpd = [1, 1.12, 1.22, 1.32, 1.42, 1.52][activeHeat];
    b.hp = b.max = safeInt(
      hpFor(k, this.difficulty) *
        this.modeHP *
        this.endlessHP *
        // Sefer'de 15. dalga boss'u 10. dalgadakinin 2,9 katı canla geliyor, 20. dalgadan zor oluyordu.
        (this.mode === 0 && k === "boss" && this.wave === 15 ? D.seferMidBossHP : 1) *
        (k === "boss" ? twist(this).bossHP : 1) *
        heatHP,
      1,
    );
    if (this.waveMod === "surge")
      b.hp = b.max = Math.max(1, Math.round(b.max * 0.85));
    else if (this.waveMod === "storm")
      b.hp = b.max = safeInt(b.max * 1.12, 1);
    const campGoldMult =
      this.mode === 6
        ? 1 +
          (this.cachedRelicBonus?.goldPct ?? 0) +
          (this.cachedMastery?.goldPct ?? 0)
        : 1;
    b.gold = safeInt(
      Math.round(
        goldFor(k, this.difficulty) *
          (1 + this.bonus(2) + this.gear(3)) *
          (this.hasGearPerk(2) ? 1.12 : 1) *
          (this.has(38) ? 1.6 : 1) *
          (this.spec === "alchemist" ? 1.18 : 1) *
          (this.spec === "alchemist" && this.specUltActive > 0 ? 1.5 : 1) *
          (1 - SEAL.bossGoldCost * this.sealLevel("r6")) *
          twist(this).gold *
          campGoldMult,
      ) + (this.has(5) ? 2 : 0),
    );
    if (this.waveMod === "haste") b.gold = Math.round(b.gold * 1.2);
    else if (this.waveMod === "armored") b.gold = Math.round(b.gold * 1.25);
    else if (this.waveMod === "golden") b.gold = Math.round(b.gold * 1.4);
    b.timer = e.cool * 0.6;
    b.speed = safeNum(
      e.speed *
        W.speed ** Math.min(14, Math.max(0, this.difficulty - 1)) *
        W.lateSpeed ** Math.min(66, Math.max(0, this.difficulty - 15)) *
        (this.waveMod === "haste" ? 1.22 : 1) *
        (this.has(38) ? 1.2 : 1) *
        (this.spec === "chronomancer" ? 0.86 : 1) *
        (1 - SEAL.slow * this.sealLevel("r3")) *
        twist(this).speed *
        heatSpd,
      5,
    );
    const heatBuildAtk =
      this.mode === 6 && this.stageMods.heatBuildup
        ? 1 + this.stageHeatStack * 0.18
        : 1;
    b.attack = safeInt(
      e.damage *
        W.damage ** Math.min(14, Math.max(0, this.difficulty - 1)) *
        W.lateAttack ** Math.min(200, Math.max(0, this.difficulty - 15)) *
        this.endlessAttack *
        this.modeAttack *
        (this.waveMod === "golden" ? 1.15 : 1) *
        heatAtk *
        heatBuildAtk,
    );
    if (k === "boss") {
      if (this.mode === 6 || archetypeId) {
        const candidate =
          archetypeId.startsWith("rb_") || archetypeId.startsWith("sb_")
            ? archetypeId
            : this.mode === 6
              ? (getStage(this.campaignStageId)?.bossId || "")
              : "";
        if (
          candidate &&
          (candidate.startsWith("rb_") || candidate.startsWith("sb_"))
        ) {
          applyV9BossStats(b, candidate as V9BossId);
        }
      }
      if (!b.v9BossId) {
        b.armor = this.bossIndex === 0 ? Math.ceil(b.max * 0.28) : 0;
      }
      b.special = this.bossCooldown(this.bossIndex === 0 ? 4 : 1.6);
      initBossAI(this, b);
      this.signal("boss", b);
    }
    if (activeHeat >= 3 && !isSummon && k !== "boss" && k !== "treasure")
      b.armor += Math.ceil(b.max * 0.15);
    if (this.waveMod === "armored" && !isSummon && k !== "treasure")
      b.armor += Math.ceil(b.max * 0.15);
    if (allowElite && this.features.elites && !isSummon) {
      let affixes = rollEliteAffixes(k, this.wave, activeHeat, () =>
        this.rand(),
      );
      if (
        !affixes.length &&
        this.mode === 6 &&
        this.stageMods.eliteBonus > 0 &&
        k !== "boss" &&
        k !== "treasure" &&
        this.rand() < Math.min(0.65, 0.25 * this.stageMods.eliteBonus)
      ) {
        const pool = ELITE_AFFIXES.map((ef) => ef.id).filter(
          (id) => !(k === "splitter" && id === "splitting"),
        );
        if (pool.length) {
          affixes = [pool[Math.floor(this.rand() * pool.length)]];
        }
      }
      if (affixes.length) applyEliteAffixes(this, b, affixes);
    }
    return b;
  }
  nearest(x: number, y: number, r: number, exclude: number[]) {
    if (x === 0 && y === 0 && this.focusId && !exclude.includes(this.focusId)) {
      const f = this.mobs.active.find(
        (b) => b.live && b.id === this.focusId && b.x * b.x + b.y * b.y <= r * r,
      );
      if (f) return f;
    }
    let best: Body | undefined,
      near = Infinity;
    const list =
      x === 0 && y === 0 ? this.mobs.active : this.grid.query(x, y, r);
    for (const b of list) {
      const d = (b.x - x) ** 2 + (b.y - y) ** 2;
      const score =
        x || y
          ? d
          : this.priority === 1
            ? -b.hp
            : this.priority === 2
              ? b.hp
              : this.priority === 3 && b.kind === "boss"
                ? -1
                : d;
      if (
        b.live &&
        d <= r * r &&
        score <= near &&
        !exclude.includes(b.id) &&
        !(x === 0 && y === 0 && b.stealth > 0) &&
        !(x === 0 && y === 0 && b.burrow > 0)
      ) {
        const effScore =
          x === 0 && y === 0 && b.archetype === "decoy" ? score * 0.6 : score;
        if (effScore <= near) {
          near = effScore;
          best = b;
        }
      }
    }
    return best;
  }
  shoot(
    x: number,
    y: number,
    a: number,
    dmg: number,
    friendly: boolean,
    crit = false,
  ) {
    const b = this.shots.get();
    b.x = x;
    b.y = y;
    b.age = 0;
    b.angle = a;
    b.friendly = friendly;
    b.crit = crit;
    b.attack = dmg;
    b.past.length = 0;
    b.bounce = this.ricochet;
    if (friendly) this.report.shots++;
    b.target = 0;
    b.iceSalvo = false;
    b.superCrit = false;
    b.source = "";
    b.id = ++this.serial;
    return b;
  }
  public applyFreeze(b: Body, dur: number) {
    if (b.freezeResist > 0) return;
    if (b.kind === "boss") {
      b.freeze = Math.max(b.freeze, Math.min(0.45, dur * 0.45));
      b.freezeResist = 5.5;
    } else {
      b.freeze = Math.max(b.freeze, dur);
      b.freezeResist = 1.6;
    }
  }
  private applyElementEffect(b: Body, iceFreeze = false) {
    const p = this.chosenPower;
    if (p === 0) {
      if (b.dot <= 0) b.dotTick = 0.5;
      b.dot = Math.max(b.dot, this.has(12) ? 3 : 2);
    }
    if (p === 1) {
      b.slow = Math.max(b.slow, this.has(13) ? 3 : 2);
      if (this.has(14) || iceFreeze)
        this.applyFreeze(
          b,
          this.has(14)
            ? 0.35 * this.elemScale
            : 0.28 * this.powerTier * this.elemScale,
        );
    }
    if (p === 3) {
      if (b.dot <= 0) b.dotTick = 0.5;
      b.dot = Math.max(b.dot, this.has(15) ? 4 : 3);
    }
  }
  public addFeverCharge(base: number) {
    if (this.fever > 0) return;
    const relMult =
      this.mode === 6 ? 1 + (this.cachedRelicBonus?.feverGainPct ?? 0) : 1;
    const gain = base * (this.has(39) ? 1.4 : 1) * relMult;
    this.feverCharge = Math.min(100, this.feverCharge + gain);
    if (this.feverCharge >= 100) {
      this.feverCharge = 0;
      this.fever = D.fever.duration + (this.has(39) ? 2 : 0);
      this.report.fevers++;
      track(this, "fevers");
      this.freeze = 0.05;
      this.signal("fever");
      for (let i = 0, len = this.mobs.active.length; i < len; i++) {
        const o = this.mobs.active[i];
        if (o.live && Math.hypot(o.x, o.y) <= 240)
          this.hit(o, this.damage * 2.5, false, true);
      }
    }
  }
  hit(
    b: Body,
    dmg: number,
    crit = false,
    dot = false,
    iceFreeze = false,
    superCrit = false,
  ) {
    if (!b.live) return;
    const wasSlowedOrFrozen = b.slow > 0 || b.freeze > 0;
    if (!dot && b.elite && b.spectralActive && this.rand() < 0.2) {
      return;
    }
    if (!dot) {
      this.applyElementEffect(b, iceFreeze);
      if (this.chosenPower === 4 && b.hp / b.max < 0.35)
        dmg *= 1 + 0.32 * this.powerTier * this.elemScale;
      if (b.kind === "boss") dmg *= 1 + this.bonus(8);
      if (b.kind === "boss" || b.elite) dmg *= 1 + SEAL.boss * this.sealLevel("r6");
      if (this.mode === 6 && (b.kind === "boss" || b.elite)) {
        dmg *= 1 + this.campaignRelicBossDmgPct;
      }
      if (this.has(13)) {
        b.slow = Math.max(b.slow, this.chosenPower === 1 ? 3 : 2);
        if (this.has(14)) this.applyFreeze(b, 0.55);
      }
      if (this.has(12) || this.has(15)) {
        if (b.dot <= 0) b.dotTick = 0.5;
        b.dot = Math.max(
          b.dot,
          this.has(15) ? (this.chosenPower === 3 ? 4 : 3) : 2,
        );
      }
      if (
        (this.has(12) && this.has(15)) ||
        (this.chosenPower === 0 && this.has(15))
      )
        dmg *= 1.35;
      if (this.chosenPower === 3 && this.has(20)) dmg *= 1.2;
      if (this.has(8))
        dmg *=
          1 +
          Math.min(0.25, (Math.hypot(b.x, b.y) / Math.max(1, this.range)) * 0.25);
      if (this.has(10) && b.hp < b.max * 0.3) dmg *= 1.6;
      if (this.has(11) && b.hp >= b.max * 0.85) dmg *= 1.45;
      if (this.has(19) && (b.kind === "boss" || b.kind === "tank")) dmg *= 1.5;
      if (this.spec === "executioner") {
        const thresh = this.specPath === "a" ? 0.45 : 0.35;
        if (b.hp / b.max < thresh) dmg *= 1.28 * specElementMult(this);
        if (this.specPath === "a" && crit && b.kind === "boss") dmg *= 1.2;
        if (this.specPath === "b") {
          if (b.id === this.lastTargetId) {
            this.sameTargetHits = Math.min(6, this.sameTargetHits + 1);
          } else {
            this.lastTargetId = b.id;
            this.sameTargetHits = 1;
          }
          dmg *= 1 + this.sameTargetHits * 0.08;
        }
      }
      if (b.kind === "boss") {
        this.addFeverCharge(crit ? 4.5 : 1.5);
        if (!b.live) return;
      }
    }
    if (b.brittle > 0) dmg *= 1.25;
    if (b.marked > 0) dmg *= 1.25;
    const armorIgnore = this.has(20) || this.chosenPower === 3;
    const armorFactor = armorIgnore
      ? 1
      : this.spec === "executioner" && this.specPath === "a" && crit
        ? 1 - E[b.kind].armor * 0.7
        : 1 - E[b.kind].armor;
    const safeDmg = safeNum(dmg, 1);
    let v = safeInt(Math.max(1, Math.round(safeDmg * armorFactor)), 1);
    const beforeTotal = b.hp + b.armor;
    const dealt = Math.min(v, beforeTotal);
    const overkill = Math.max(0, v - beforeTotal);
    this.report.damage = safeInt(this.report.damage + dealt);
    this.report.record = Math.max(this.report.record, v);
    recordOutgoingDamage(
      this.analytics,
      this.clock,
      dealt,
      dot ? "element" : "tower",
    );
    if (crit) this.report.crit++;
    if (b.armor > 0) {
      const used = Math.min(b.armor, v);
      b.armor -= used;
      v -= used;
      if (!b.armor) this.signal("breakArmor", b);
      if (!v) {
        b.hit = 0.05;
        this.signal("impact", b, used, crit);
        return;
      }
    }

    b.hp -= v;
    b.hit = 0.05;
    this.signal("impact", b, v, crit);
    if (
      !dot &&
      !this.reflecting &&
      this.reflectCd <= 0 &&
      this.mode === 6 &&
      this.stageMods.reflectPct > 0 &&
      dealt > 0
    ) {
      const refl = Math.max(
        1,
        Math.min(
          Math.ceil(this.max * 0.015),
          Math.round(dealt * this.stageMods.reflectPct),
        ),
      );
      this.reflectCd = 0.55;
      this.reflecting = true;
      try {
        this.emit({
          type: "modifierPulse",
          kind: "reflect",
          x: b.x,
          y: b.y,
          radius: 40,
          value: refl,
        });
        this.hurt(refl, "Yansıma");
      } finally {
        this.reflecting = false;
      }
      if (!this.life) return;
    }
    if ((crit || b.kind === "boss") && this.stopCooldown <= 0) {
      this.freeze = 0.03;
      this.stopCooldown = 0.19;
    }
    if (!dot && superCrit && this.has(36) && this.has(37)) {
      for (const o of this.grid.query(b.x, b.y, 90)) {
        if (
          o !== b &&
          o.live &&
          (o.x - b.x) ** 2 + (o.y - b.y) ** 2 <= 90 * 90
        )
          this.hit(o, safeDmg * 0.3, false, true);
      }
    }
    if (!dot) {
      triggerFusionHit(this, b, safeDmg, crit, wasSlowedOrFrozen);
    }
    if (!b.live || b.hp > 0) return;
    b.live = false;
    if (b.id === this.focusId) this.focusId = 0;
    this.kills++;
    if (b.kind === "treasure") {
      this.report.jackpots++;
      track(this, "treasures");
      track(this, "kills");
      const cr = this.reward(8);
      this.burst = 0;
      this.freeze = 0.05;
      if (!this.practice) this.save.kills++;
      this.signal("jackpot", b, cr);
      const total = 65 + this.wave * 14,
        count = 12;
      for (let i = 0; i < count; i++) {
        const c = this.coins.get(),
          a = this.rand() * 6.283;
        c.x = c.ox = b.x;
        c.y = c.oy = b.y;
        c.age = 0;
        c.vx = Math.cos(a) * 52;
        c.vy = Math.sin(a) * 52;
        c.timer = 0.36 + this.rand() * 0.2;
        c.gold = Math.floor(total / count) + (i < total % count ? 1 : 0);
      }
      return;
    }
    this.streak++;
    this.streakTimer = D.fever.streakWindow;
    this.report.maxStreak = Math.max(this.report.maxStreak, this.streak);
    track(this, "kills");
    track(this, "streak", this.streak);
    towerKill(this);
    if (this.fever > 0 && this.has(38) && this.has(39)) {
      this.addRunGold(3, true);
      this.barrier = Math.min(this.maxBarrier, this.barrier + 1);
    }
    if (this.fever <= 0)
      this.addFeverCharge(
        b.kind === "boss"
          ? 35
          : D.fever.chargePerKill * (1 + Math.min(1.5, this.streak * 0.03)),
      );
    if (b.kind === "boss") {
      if (!this.processedBossDeaths.has(b.id)) {
        this.processedBossDeaths.add(b.id);
        this.report.bosses++;
        track(this, "bosses");
        if (this.life >= this.max * 0.5) track(this, "healthyBoss");
        const spawnClock = this.analytics.bossSpawnClock[b.id] ?? this.clock;
        const killTime = Math.max(
          0.1,
          Math.round((this.clock - spawnClock) * 10) / 10,
        );
        const meta = getActiveBossMeta(this, b);
        const bName = meta.name || bosses[this.bossIndex] || "Boss";
        this.analytics.bossKillTimes[bName] = killTime;
        this.emit({
          type: "bossDefeated",
          bossIndex: this.bossIndex,
          name: bName,
          killTime,
          wave: this.wave,
        });
        if (this.mode === 6) {
          this.stageBossKillSec = killTime;
        }
        fellBoss(this, b);
      }
      if (this.features.specializations && this.mode !== 6) {
        if (this.wave === 5 && !this.spec && !this.specOffers.length) {
          this.specOffers = rollSpecOffers(() => this.rand());
          this.emit({
            type: "specOffer",
            wave: this.wave,
            stage: "unlock",
            options: [...this.specOffers],
          });
        } else if (
          this.wave === 10 &&
          this.spec &&
          !this.specPath &&
          !this.specPathOffered
        ) {
          this.specPathOffered = true;
          this.emit({
            type: "specOffer",
            wave: this.wave,
            stage: "upgrade",
            options: ["a", "b"],
          });
        } else if (
          this.wave === 15 &&
          this.spec &&
          !this.specUltimateUnlocked
        ) {
          this.specUltimateUnlocked = true;
          this.specUltCd = 0;
          this.emit({
            type: "specChosen",
            spec: this.spec,
            stage: "ultimate",
          });
        }
      }
    } else if (!b.summon) this.graves.push(b.kind);
    onSpecKill(this, b, overkill, dot);
    onEliteKill(this, b);
    onV9EnemyDeath(this, b);
    if (b.elite) {
      advanceRouteProgress(this, "elite_kills", 1);
      track(this, "elites");
      if (this.mode === 6) this.stageElitesKilled++;
    }
    triggerFusionKill(this, b);
    if (b.kind === "splitter" && !b.splitChild) {
      const a0 = Math.atan2(b.y, b.x),
        r0 = Math.max(48, Math.hypot(b.x, b.y));
      for (const side of [-1, 1]) {
        const child = this.enemy("swarm", true);
        child.splitChild = true;
        child.summon = true;
        child.gold = Math.max(1, Math.round(child.gold * 0.4));
        child.hp = child.max = Math.max(1, Math.ceil(b.max * 0.45));
        const ca = a0 + side * 0.14;
        child.x = r0 * Math.cos(ca);
        child.y = r0 * Math.sin(ca);
        child.angle = ca - Math.PI / 2;
      }
    }
    if (this.has(16)) {
      const heal = 2 + Math.round(this.max * 0.008);
      if (this.has(17))
        this.barrier = Math.min(
          this.maxBarrier,
          this.barrier + Math.max(0, this.life + heal - this.max),
        );
      this.life = Math.min(this.max, this.life + heal);
    }
    if (!this.practice) this.save.kills++;
    if (this.chosenPower === 4 || this.bonus(12))
      this.life = Math.min(
        this.max,
        this.life +
          this.bonus(12) +
          (this.chosenPower === 4
            ? Math.max(
                1,
                Math.round(this.powerTier * this.elemScale + this.max * 0.008),
              )
            : 0),
      );
    let bossCr = 0;
    if (b.kind === "boss") {
      this.drop();
      bossCr = this.reward(W.bossCrystals);
    }
    this.signal("kill", b, bossCr);
    const dropGold = Math.round(
      b.gold * (this.fever > 0 ? 1 + D.fever.goldBonus : 1),
    );
    const count = Math.min(dropGold, b.kind === "boss" ? 10 : 3);
    for (let i = 0; i < count; i++) {
      const c = this.coins.get(),
        a = this.rand() * 6.283;
      c.x = c.ox = b.x;
      c.y = c.oy = b.y;
      c.age = 0;
      c.vx = Math.cos(a) * 34;
      c.vy = Math.sin(a) * 34;
      c.timer = 0.36 + this.rand() * 0.18;
      c.gold = Math.floor(dropGold / count) + (i < dropGold % count ? 1 : 0);
    }
  }
  pulse() {
    if (this.phase !== "battle" || this.burst > 0 || this.silence > 0) return;
    let cd = Math.max(
      1,
      T.burstCool - this.bonus(14) - (this.has(7) ? 5 : 0),
    );
    if (this.mode === 6) {
      cd *=
        this.stageMods.burstCdMult *
        (1 - (this.cachedRelicBonus?.burstCdReduce ?? 0));
    }
    if (this.spec === "stormcaller" && this.specPath === "b") cd *= 0.8;
    if (this.waveMod === "storm") cd *= 0.7;
    cd *= twist(this).burst;
    this.burst = Math.max(1, cd);
    this.report.pulses++;
    this.signal("burst");
    if (this.spec === "chronomancer" && this.specPath === "a") {
      const cutoff = this.clock - 4;
      let recent = 0;
      for (const s of this.analytics.damageSamples)
        if (s.t >= cutoff) recent += s.amount;
      if (recent > 0)
        this.life = Math.min(this.max, Math.round(this.life + recent * 0.25));
    }
    if (this.has(7) && this.has(34))
      this.barrier = Math.min(this.maxBarrier, this.barrier + 15);
    triggerFusionPulse(this);
    echo(this);
    for (let i = 0, len = this.mobs.active.length; i < len; i++) {
      const b = this.mobs.active[i];
      if (!b.live) continue;
      if (this.has(28) || Math.hypot(b.x, b.y) < T.burstRadius) {
        if (this.has(34)) this.applyElementEffect(b);
        if (this.spec === "chronomancer" && this.specPath === "a")
          b.dilation = Math.max(b.dilation, 1.1);
        this.hit(b, this.damage * T.burstMult * (this.has(28) ? 2 : 1), false);
      }
    }
  }
  hurt(n: number, source = "Düşman", attacker?: Body) {
    if (this.practice) return;
    const guardMult =
      this.spec === "guardian"
        ? this.specUltActive > 0
          ? 0.88 * 0.35
          : 0.88
        : 1;
    const campReduce =
      this.mode === 6 ? 1 - (this.cachedRelicBonus?.dmgReduce ?? 0) : 1;
    n = safeInt(
      Math.max(
        1,
        Math.round(
          n *
            (1 - this.bonus(9)) *
            (this.hasGearPerk(1) ? 0.92 : 1) *
            guardMult *
            campReduce,
        ),
      ),
      1,
    );
    const barrierHit =
      attacker?.elite && attacker.affixes.includes("siegebreaker")
        ? Math.round(n * 1.5)
        : n;
    const absorbed = Math.min(barrierHit, this.barrier);
    if (absorbed > 0) {
      this.barrier -= absorbed;
      n = Math.max(0, Math.round(n - (absorbed / Math.max(1, barrierHit)) * n));
      if (this.spec === "guardian" && this.specPath === "a") {
        const reflect = safeNum(absorbed * 1.8);
        for (const o of this.grid.query(0, 0, 110)) {
          if (o.live) this.hit(o, reflect, false, true);
        }
      }
      triggerFusionBarrierAbsorb(this, absorbed);
    }
    if (!n) return;
    const taken = Math.max(0, Math.round(Math.min(n, this.life)));
    if (taken > 0) this.waveHpLost = true;
    this.report.taken += taken;
    this.report.damageBy[source] =
      (this.report.damageBy[source] || 0) + taken;
    recordIncomingDamage(this.analytics, this.clock, source, taken);
    if (attacker?.elite && attacker.affixes.includes("vampiric")) {
      attacker.hp = Math.min(
        attacker.max,
        attacker.hp + Math.round(taken * 1.2),
      );
    }
    if (attacker?.elite && attacker.affixes.includes("time_thief")) {
      this.burst += 1.5;
    }
    this.life = Math.max(0, Math.round(this.life - n));
    if (
      !this.life &&
      this.spec === "guardian" &&
      this.specPath === "b" &&
      this.specAegisUsedWave !== this.wave
    ) {
      this.specAegisUsedWave = this.wave;
      this.life = 1;
      this.signal("nova");
    }
    if (!this.life && this.has(27) && !this.reborn) {
      this.reborn = true;
      this.life = this.max;
      this.signal("nova");
    }
    this.shield = 0.2;
    this.signal("hurt", undefined, taken);
    if (!this.life && !this.second && this.rand() < this.bonus(13)) {
      this.life = this.max;
      this.second = true;
      this.signal("nova");
    }
    if (!this.life) this.finish(false);
  }
  tick(dt: number) {
    if (
      this.offers.length ||
      this.sealOffers.length ||
      this.pendingCampaignEvent ||
      (this.features.routes && this.routeOffers.length) ||
      (this.phase !== "battle" && this.phase !== "break")
    )
      return;
    this.clock += dt;
    const hasLeech =
      (this.mode === 6 || this.mode === 1) &&
      this.mobs.active.some((m) => m.live && m.archetype === "shrine_leech");
    const chronoCd =
      (this.spec === "chronomancer" ? 1.15 : 1) * (hasLeech ? 0.65 : 1);
    const cdTick =
      (this.phase === "battle" && this.fever > 0 ? dt * 2 : dt) * chronoCd;
    this.link.cooldown = Math.max(0, this.link.cooldown - cdTick);
    if (this.phase === "break") this.link.remaining = 0;
    this.burst = Math.max(0, this.burst - cdTick);
    this.shield -= dt;
    this.silence = Math.max(0, this.silence - dt);
    this.shrineSilenceTimer = Math.max(0, this.shrineSilenceTimer - dt);
    this.reflectCd = Math.max(0, this.reflectCd - dt);
    this.stopCooldown -= dt;
    for (const k in this.fusionCds) {
      const id = k as FusionId;
      if ((this.fusionCds[id] ?? 0) > 0)
        this.fusionCds[id] = Math.max(0, (this.fusionCds[id] ?? 0) - dt);
    }
    if (this.phase === "break") {
      if (this.mode === 6 && this.stageHeatStack > 0) {
        this.stageHeatStack = Math.max(0, this.stageHeatStack - 0.12 * dt);
      }
      this.delay -= dt;
      if (this.delay <= 0) this.next();
      return;
    }
    tickSpecEffects(this, dt);
    tickTower(this, dt);
    if (this.mode === 6) {
      tickArenaFeature(this, this.activeArenaFeature, dt);
      this.tickStageModifiers(dt);
    }
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.streak = 0;
    }
    if (this.fever > 0) this.fever = Math.max(0, this.fever - dt);
    this.resonanceBuff = Math.max(0, this.resonanceBuff - dt);
    if (this.has(26) && (this.nova -= dt) <= 0) {
      this.nova = 15;
      this.signal("nova");
      for (let i = 0, len = this.mobs.active.length; i < len; i++) {
        const b = this.mobs.active[i];
        if (!b.live) continue;
        this.applyFreeze(b, 2);
        this.hit(b, this.damage * 2);
      }
    }
    this.spawn -= dt;
    if (this.stress && this.spawn <= 0) {
      this.spawn = 0.05;
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + this.clock * 3.7;
        this.shoot(Math.cos(a) * 330, Math.sin(a) * 330, a + Math.PI, 0, false);
      }
    }
    if (!this.stress && this.index < this.order.length && this.spawn <= 0) {
      const arch = this.stageOrderArchetypes[this.index] ?? "";
      const mob = this.enemy(this.order[this.index++], false, true, arch);
      if (arch) {
        if (mob.kind === "boss") {
          if (
            !mob.v9BossId &&
            (arch.startsWith("rb_") || arch.startsWith("sb_"))
          ) {
            applyV9BossStats(mob, arch as V9BossId);
          }
        } else {
          applyV9ArchetypeStats(mob, arch);
        }
      }
      if (this.mode === 6) {
        const st = getStage(this.campaignStageId);
        const rIdx = st ? (getRealm(st.realmId)?.index ?? 0) : 0;
        const realmHpScale = [1.0, 1.18, 1.48, 1.85, 2.35, 2.95, 3.65][rIdx] ?? 1;
        const realmAtkScale = [1.0, 1.12, 1.32, 1.55, 1.82, 2.15, 2.25][rIdx] ?? 1;
        const isV9Boss =
          mob.v9BossId.startsWith("rb_") || mob.v9BossId.startsWith("sb_");
        const isFinalOrSuperBoss =
          mob.v9BossId === "rb_final_seal" ||
          mob.v9BossId === "sb_eternal_architect";
        const bossHpMult =
          mob.kind === "boss"
            ? isFinalOrSuperBoss
              ? 2.75
              : isV9Boss
                ? 3.2
                : 2.8
            : 1;
        const secretRamp =
          st?.isSecret && rIdx >= 5 && this.wave <= 2
            ? this.wave === 1
              ? 0.62
              : 0.8
            : 1;
        const mods = this.stageMods;
        mob.hp = mob.max = safeInt(
          mob.max * mods.enemyHpMult * realmHpScale * bossHpMult * secretRamp,
          1,
        );
        if (mob.kind === "boss") {
          mob.special = 2.2;
        }
        mob.attack = safeInt(
          mob.attack * mods.enemyDmgMult * realmAtkScale * secretRamp,
          1,
        );
        mob.speed = safeNum(mob.speed * mods.enemySpdMult, 5);
        mob.gold = safeInt(mob.gold * mods.goldMult, 1);
      }
      if (mob.kind === "boss") markNemesis(this, mob);
      this.spawn =
        (W.duration + Math.min(19, this.wave) * W.extraSeconds) /
        this.order.length;
    }
    for (const b of this.mobs.active) {
      if (!b.live) continue;
      b.age += dt;
      b.hit -= dt;
      b.freezeResist = Math.max(0, b.freezeResist - dt);
      b.interruptCd = Math.max(0, b.interruptCd - dt);
      b.brittle = Math.max(0, b.brittle - dt);
      b.dilation = Math.max(0, b.dilation - dt);
      b.marked = Math.max(0, b.marked - dt);
      tickEliteAffixes(this, b, dt);
      tickV9Enemy(this, b, dt);
      const campDotMult =
        this.mode === 6
          ? (1 + (this.cachedRelicBonus?.dotPct ?? 0)) * this.stageMods.dotMult
          : 1;
      if (b.embers && (b.emberTimer -= dt) <= 0.00001) {
        b.emberTimer = 0.5;
        this.hit(b, b.scorch * campDotMult, false, true);
        if (!--b.embers) b.scorch = 0;
        if (!b.live) continue;
      }
      if (b.dot > 0) {
        b.dot -= dt;
        b.dotTick -= dt;
        if (b.dotTick <= 0.00001) {
          b.dotTick = 0.5;
          const fireCard = this.has(12) ? this.damage * 0.15 : 0;
          const fireElemRaw =
            this.chosenPower === 0
              ? this.damage * 0.12 * this.powerTier * this.elemScale
              : 0;
          const fireElem =
            this.chosenPower === 0 && this.mode === 6
              ? Math.max(1.75, fireElemRaw)
              : fireElemRaw;
          const fireMult = this.has(12) && this.chosenPower === 0 ? 1.35 : 1;
          const poisonCard = this.has(15) ? b.max * 0.02 : 0;
          const poisonElem =
            this.chosenPower === 3
              ? b.max * 0.007 * this.powerTier * this.elemScale
              : 0;
          const totalPoison =
            (poisonCard + poisonElem) * (b.kind === "boss" ? 0.45 : 1);
          const alchDot = this.spec === "alchemist" ? 1.22 : 1;
          const alchUltDot =
            this.spec === "alchemist" && this.specUltActive > 0
              ? b.max * (b.kind === "boss" ? 0.005 : 0.0125)
              : 0;
          this.hit(
            b,
            (((fireCard + fireElem) * fireMult + totalPoison) * alchDot +
              alchUltDot) *
              campDotMult,
            false,
            true,
          );
          if (!b.live) continue;
        }
      }
      b.slow -= dt;
      b.freeze -= dt;
      if (b.freeze > 0) continue;
      if (b.kind === "boss") {
        tickBossAI(this, b, dt);
        b.special -= dt;
        if (b.special <= 0) {
          const ai = getV9Boss(b.v9BossId) ?? getBossAI(this.bossIndex);
          const pDef = ai.phases[b.bossPhase - 1];
          const type = this.bossIndex;
          b.special = this.bossCooldown(ai.baseCooldown * pDef.cooldownMult);
          b.telegraph = 0;
          if (b.v9BossId) {
            executeV9BossSpecial(this, b, b.v9BossId as V9BossId);
            this.signal("warning", b);
            continue;
          }
          const face = Math.atan2(-b.y, -b.x);
          const liveSummons = this.mobs.active.filter(
            (m) => m.live && m.summon,
          ).length;
          if (type >= 3) {
            const volley = (count: number) => {
              for (let j = 0; j < count; j++) {
                const s = this.shoot(
                  b.x,
                  b.y,
                  face + (j - (count - 1) * 0.5) * 0.09,
                  Math.ceil(b.attack * 0.46),
                  false,
                );
                s.source = bosses[type];
              }
            };
            if (type === 3) volley(7);
            if (type === 4) this.silence = 2.2;
            if (type === 5) {
              if (b.hp > b.max * 0.66) b.armor = Math.ceil(b.max * 0.09);
              else if (b.hp > b.max * 0.33) volley(5);
              else {
                this.silence = 1.2;
                volley(7);
              }
            }
            if (type === 6) {
              b.armor = Math.ceil(b.max * 0.11);
              volley(3);
            }
            if (type === 7) {
              b.x *= -1;
              b.y *= -1;
              b.angle += Math.PI;
              const s = this.shoot(
                b.x,
                b.y,
                face + Math.PI,
                b.attack,
                false,
              );
              s.source = bosses[type];
            }
            if (type === 8) {
              this.fire = Math.max(this.fire, 0.56);
              this.burst += 1.5;
            }
            if (type === 9) {
              volley(b.hp < b.max * 0.5 ? 7 : 3);
              this.silence = 1.3;
              b.armor = Math.ceil(b.max * 0.06);
              if (this.mode === 0 && this.heat >= 5)
                for (let j = 0; j < 2; j++) {
                  const child = this.enemy("swarm", true);
                  child.gold = 0;
                  child.armor = Math.ceil(child.max * 0.25);
                  const angle = b.angle + Math.PI / 2 + (j ? 0.35 : -0.35),
                    r = Math.max(155, Math.hypot(b.x, b.y));
                  child.x = r * Math.cos(angle);
                  child.y = r * Math.sin(angle);
                  child.angle = angle - Math.PI / 2;
                }
            }
          } else if (type === 0) {
            const s = this.shoot(
              b.x,
              b.y,
              Math.atan2(-b.y, -b.x),
              b.attack * 2,
              false,
            );
            s.source = bosses[type];
          } else
            for (let j = 0; j < (type === 1 ? 3 : 2); j++) {
              if (liveSummons + j >= ai.maxSummons) break;
              const k = type === 1 ? "swarm" : (this.graves.pop() ?? "swarm");
              if (!k) break;
              const child = this.enemy(k, true);
              child.summon = true;
              child.gold = 0;
              child.hp = child.max = Math.ceil(
                child.max * (type === 1 ? 0.48 : 0.65),
              );
              const angle = b.angle + Math.PI / 2 + (j - 1) * 0.31,
                r = Math.max(155, Math.hypot(b.x, b.y));
              child.x = r * Math.cos(angle);
              child.y = r * Math.sin(angle);
              child.angle = angle - Math.PI / 2;
            }
          this.signal("warning", b);
        }
      }
      if (b.kind === "shielder") {
        b.shieldTimer -= dt;
        if (b.shieldTimer <= 0) {
          b.shieldTimer = 3.5;
          this.grid.forEach(b.x, b.y, 90, (o) => {
            if ((o.x - b.x) ** 2 + (o.y - b.y) ** 2 <= 90 * 90) {
              const cap = Math.ceil(o.max * 0.3);
              o.armor = Math.min(cap, o.armor + Math.ceil(o.max * 0.15));
            }
          });
          this.signal("shieldAura", b);
        }
      }
      if (b.kind === "dasher") {
        b.dashBurst = Math.max(0, b.dashBurst - dt);
        b.dashTimer -= dt;
        if (b.dashTimer <= 0) {
          b.dashTimer = 3.0;
          b.dashBurst = 0.45;
        }
      }
      if (b.kind === "treasure") {
        b.fleeTimer -= dt;
        if (b.fleeTimer <= 0) {
          b.live = false;
          this.analytics.missedTreasures++;
          this.emit({
            type: "treasureMissed",
            wave: this.wave,
            x: b.x,
            y: b.y,
          });
          continue;
        }
        const r = Math.hypot(b.x, b.y) || 238,
          targetR = 238,
          nextR = r + (targetR - r) * Math.min(1, dt * 3),
          spd =
            b.speed * dt * (this.has(25) ? 0.75 : 1) * (b.slow > 0 ? 0.6 : 1),
          ang = Math.atan2(b.y, b.x) + spd / targetR;
        b.x = Math.cos(ang) * nextR;
        b.y = Math.sin(ang) * nextR;
        b.angle = ang;
        continue;
      }
      const e = E[b.kind],
        d = Math.hypot(b.x, b.y),
        rem = d - (e.range || T.radius + b.r);
      if (rem > 0) {
        let slowFactor =
          b.slow > 0
            ? this.chosenPower === 1 && this.has(13)
              ? 0.45
              : 0.6
            : 1;
        if (b.elite && b.affixes.includes("spectral") && slowFactor < 1) {
          slowFactor = 1 - (1 - slowFactor) * 0.5;
        }
        if (b.dilation > 0)
          slowFactor *=
            this.spec === "chronomancer" && this.specUltActive > 0
              ? b.kind === "boss"
                ? 0.55
                : 0.2
              : 0.65;
        if (b.slow > 0 && b.archetype === "frost_warden") {
          slowFactor = 1 - (1 - slowFactor) * 0.4;
        }
        if (
          slowFactor < 1 &&
          this.mode === 6 &&
          this.stageMods.slowResist > 0
        ) {
          slowFactor = 1 - (1 - slowFactor) * (1 - this.stageMods.slowResist);
        }
        const burrowMult = b.burrow > 0 ? 1.4 : 1;
        const hasteMult = b.hasteBuff > 0 ? 1.28 : 1;
        const dashMult = b.dashBurst > 0 ? 2.3 : 1;
        const eliteSpdMult =
          (b.commanderBuff > 0 ? 1.18 : 1) *
          (b.elite && b.affixes.includes("berserker") && b.hp < b.max * 0.5
            ? 1.4
            : 1) *
          (b.enraged ? 1.25 : 1);
        const f = Math.max(
          0,
          1 -
            Math.min(
              rem,
              b.speed *
                dt *
                dashMult *
                burrowMult *
                hasteMult *
                eliteSpdMult *
                (this.has(25) ? 0.75 : 1) *
                slowFactor,
            ) /
              d,
        );
        b.x *= f;
        b.y *= f;
      } else {
        b.timer -= dt * (b.dilation > 0 ? 0.65 : 1);
        if (b.timer <= 0) {
          b.timer = e.cool;
          const eliteAtkMult =
            (b.commanderBuff > 0 ? 1.18 : 1) *
            (b.elite && b.affixes.includes("berserker") && b.hp < b.max * 0.5
              ? 1.4
              : 1) *
            (b.enraged ? 1.25 : 1);
          const atkDmg = safeInt(b.attack * eliteAtkMult, 1);
          if (e.range) {
            const a = Math.atan2(-b.y, -b.x),
              src =
                b.kind === "boss" ? getActiveBossMeta(this, b).name : b.kind;
            this.shoot(b.x, b.y, a, atkDmg, false).source = src;
            if (b.kind === "boss") {
              // Yan mermiler bu mesafeden hep isabet eder; tam hasarla tek salvo kuleyi yıkıyordu.
              const side = this.mode === 6 ? atkDmg : safeInt(atkDmg * D.bossVolley.side, 1);
              for (const off of [-0.19, 0.19])
                this.shoot(b.x, b.y, a + off, side, false).source = src;
            }
            this.signal("hostile", b);
          } else
            this.hurt(
              atkDmg,
              b.kind === "boss" ? getActiveBossMeta(this, b).name : b.kind,
              b,
            );
          if (this.life <= 0) return;
        }
      }
    }
    this.grid.rebuild(this.mobs.active);
    if(this.allies.length)patrol(this,dt);
    advanceLink(this, dt);
    if (!this.stress) {
      for (const b of this.mobs.active) {
        if (!b.live || b.freeze > 0 || b.kind === "boss") continue;
        const radius = Math.hypot(b.x, b.y);
        let push = 0;
        this.grid.forEach(b.x, b.y, 54, (o) => {
          if (o === b) return;
          const dx = b.x - o.x,
            dy = b.y - o.y,
            rr = b.r + o.r;
          if (dx * dx + dy * dy < rr * rr)
            push +=
              Math.sign(-dx * b.y + dy * b.x || b.id - o.id) *
              Math.min(1, (rr - Math.hypot(dx, dy)) / rr);
        });
        if (push) {
          const delta = (Math.max(-1, Math.min(1, push)) * dt * 34) / radius;
          b.angle += delta;
          b.x = -Math.sin(b.angle) * radius;
          b.y = Math.cos(b.angle) * radius;
        }
      }
    }
    this.fire -= dt;
    const targets = this.chosen;
    targets.length = 0;
    const first = this.nearest(0, 0, this.range, targets);
    if (first) {
      const a = Math.atan2(first.y, first.x),
        delta = a - this.aim;
      this.aim +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 29));
      if (this.fire <= 0) {
        this.salvos++;
        const tempestBoost = triggerBulletTempest(this);
        const stormSalvo =
          this.spec === "stormcaller" && this.salvos % 4 === 0 ? 2 : 0;
        const critBonus = this.nextSalvoCritBoost;
        this.nextSalvoCritBoost = 0;
        if (this.chosenPower === 0 && this.salvos % 5 === 0) {
          for (const b of this.grid.query(first.x, first.y, 84))
            if (Math.hypot(b.x - first.x, b.y - first.y) < 84)
              this.hit(
                b,
                this.damage * this.powerTier * 0.55 * this.elemScale,
                false,
                true,
              );
          this.signal("fireBurst", first);
        }
        for (let i = 0; i <= this.extra; i++) {
          const b = i ? this.nearest(0, 0, this.range, targets) : first;
          if (!b) break;
          targets.push(b.id);
          const ang = Math.atan2(b.y, b.x),
            rawCrit = this.rawChance + critBonus,
            crit = this.rand() < Math.min(1, rawCrit),
            superCrit = crit && rawCrit > 1 && this.rand() < rawCrit - 1;
          let mult = 1;
          if (crit) {
            mult =
              T.critMult +
              this.bonus(5) +
              Number(this.has(18)) +
              (this.has(37) ? 1.5 : 0) +
              SEAL.crit * this.sealLevel("r4") +
              this.campaignRelicCritMult;
            if (superCrit) {
              mult += this.has(33) ? 1.0 : 0.5;
              if (this.has(10) && this.has(33) && b.hp / b.max < 0.35)
                mult += 0.4;
            }
          }
          const s = this.shoot(
            Math.cos(ang) * 30,
            Math.sin(ang) * 30,
            ang,
            this.damage * mult,
            true,
            crit,
          );
          s.target = b.id;
          s.bounce += stormSalvo + (tempestBoost ? 2 : 0);
          s.iceSalvo = this.chosenPower === 1 && this.salvos % 5 === 0;
          s.superCrit = superCrit;
        }
        this.fire = 1 / this.rate;
        this.signal("shot");
        towerSalvo(this, first);
      }
    }
    for (const p of this.shots.active) {
      p.age += dt;
      if (p.friendly && p.target && !this.stress) {
        const target = this.mobs.active.find(
          (m) => m.live && m.id === p.target,
        );
        if (target) {
          const diff = Math.atan2(target.y - p.y, target.x - p.x) - p.angle;
          p.angle += Math.max(
            -dt * 9,
            Math.min(dt * 9, Math.atan2(Math.sin(diff), Math.cos(diff))),
          );
        }
      }
      const step =
        (p.friendly
          ? T.projectileSpeed * (this.has(8) ? 1.6 : 1)
          : T.enemyShot *
            (this.spec === "chronomancer" && this.specUltActive > 0
              ? 0.2
              : 1)) * dt;
      const sx = p.x,
        sy = p.y,
        dx = Math.cos(p.angle) * step,
        dy = Math.sin(p.angle) * step;
      p.x += dx;
      p.y += dy;
      if (p.age > (p.friendly ? 1.6 : 4)) {
        p.live = false;
        continue;
      }
      if (!p.friendly) {
        if (Math.hypot(p.x, p.y) < T.radius + 4) {
          p.live = false;
          this.hurt(p.attack, p.source || "Düşman");
          if (!this.life) return;
        }
        continue;
      }
      let best: Body | undefined,
        tmin = 2;
      for (const b of this.grid.query(sx, sy, step + E.boss.r + 5)) {
        if (p.past.includes(b.id)) continue;
        const t = Math.max(
          0,
          Math.min(1, ((b.x - sx) * dx + (b.y - sy) * dy) / (step * step)),
        );
        if (
          t < tmin &&
          (sx + dx * t - b.x) ** 2 + (sy + dy * t - b.y) ** 2 < (b.r + 4) ** 2
        ) {
          best = b;
          tmin = t;
        }
      }
      if (best) {
        if (
          (best.archetype === "interceptor" ||
            best.archetype === "aether_automaton") &&
          best.interceptCd <= 0
        ) {
          best.interceptCd = 4.5;
          p.live = false;
          continue;
        }
        this.hit(best, p.attack, p.crit, false, p.iceSalvo, p.superCrit);
        if(p.source.startsWith("ally")){
          const reach=troopImpact(this,p,best);
          if(p.source==="allyTank")for(const other of [...this.grid.query(best.x,best.y,reach)]){
            if(other!==best && other.live && (other.x-best.x)**2+(other.y-best.y)**2<=reach**2){
              this.hit(other,p.attack*.48,false,true);
              if(!other.live)troopKill(this,1);
            }
          }
        } else towerImpact(this,p,best);
        p.past.push(best.id);
        const next =
          p.bounce > 0 ? this.nearest(p.x, p.y, 170, p.past) : undefined;
        if (next) {
          p.bounce--;
          p.target = next.id;
          p.angle = Math.atan2(next.y - p.y, next.x - p.x);
          if (this.spec === "stormcaller") {
            p.attack *= 1.12;
            if (this.specPath === "b") this.addFeverCharge(0.8);
            if (this.specPath === "a") {
              for (const o of this.grid.query(best.x, best.y, 65)) {
                if (o !== best && o.live) {
                  this.hit(o, p.attack * 0.28, false, true);
                }
              }
            }
          }
          p.attack *= this.has(21)
            ? this.chosenPower === 2
              ? 1.05
              : 1
            : Math.min(
                0.95,
                U[5].step +
                  (this.chosenPower === 2
                    ? 0.06 * this.powerTier * this.elemScale
                    : 0),
              );
        } else p.live = false;
      }
    }
    for (const c of this.coins.active) {
      c.age += dt;
      const q = Math.min(1, c.age / c.timer),
        t = Math.max(0, Math.min(1, (c.age - c.timer) / 0.38)),
        j = q * (2 - q);
      c.x = (c.ox + c.vx * j) * (1 - t * t) + c.vy * Math.sin(t * Math.PI);
      c.y =
        (c.oy + c.vy * j - 52 * q * (1 - q)) * (1 - t * t) -
        c.vx * Math.sin(t * Math.PI);
      if (t >= 1) {
        c.live = false;
        this.addRunGold(c.gold, true);
        this.signal("coin");
      }
    }
    this.mobs.sweep();
    this.shots.sweep();
    this.coins.sweep();
    if (
      this.index === this.order.length &&
      !this.mobs.active.length &&
      !this.coins.active.length &&
      !this.shots.active.some((s) => !s.friendly)
    ) {
      this.shots.clear();
      const clearCr = this.reward(
        W.crystalBase +
          Math.floor(this.wave / W.crystalInterval) +
          (this.waveMod === "surge" ? 2 : 0),
      );
      const prize =
        this.bonus(19) + (this.mode === 2 ? 320 + this.wave * 135 : 0);
      this.addRunGold(prize, true);
      if (this.gold >= 20 && this.mode !== 5) {
        const rawCap = Math.round(
          (D.interest.baseCap + this.wave * D.interest.waveCap) *
            (this.spec === "alchemist" ? 1.35 : 1),
        );
        const cap =
          this.mode === 0 && this.heat >= 4 ? Math.floor(rawCap * 0.5) : rawCap;
        const interest = Math.min(cap, Math.floor(this.gold * D.interest.rate));
        if (interest > 0) {
          this.addRunGold(interest, true);
          this.report.interest += interest;
          this.lastInterest = interest;
          this.signal("interest", undefined, interest);
        } else this.lastInterest = 0;
      } else this.lastInterest = 0;
      onWaveClearedRoute(this, this.waveHpLost);
      this.legacyWave();
      if (this.mode === 6) {
        if (!this.waveHpLost) this.stageNoHpLossWaves++;
        if (this.features.specializations) {
          const st = getStage(this.campaignStageId);
          const totalW = st?.waves ?? this.limit;
          const wUnlock = Math.max(2, Math.ceil(totalW * 0.25));
          const wUpgrade = Math.max(wUnlock + 1, Math.ceil(totalW * 0.5));
          const wUlt = Math.max(wUpgrade + 1, Math.ceil(totalW * 0.75));
          if (this.wave === wUnlock && !this.spec && !this.specOffers.length) {
            this.specOffers = rollSpecOffers(() => this.rand());
            this.emit({
              type: "specOffer",
              wave: this.wave,
              stage: "unlock",
              options: [...this.specOffers],
            });
          } else if (
            this.wave === wUpgrade &&
            this.spec &&
            !this.specPath &&
            !this.specPathOffered
          ) {
            this.specPathOffered = true;
            this.emit({
              type: "specOffer",
              wave: this.wave,
              stage: "upgrade",
              options: ["a", "b"],
            });
          } else if (
            this.wave === wUlt &&
            this.spec &&
            !this.specUltimateUnlocked
          ) {
            this.specUltimateUnlocked = true;
            this.specUltCd = 0;
            this.emit({
              type: "specChosen",
              spec: this.spec,
              stage: "ultimate",
            });
          }
        }
      }
      if (this.wave >= this.limit) this.finish(true);
      else {
        if (!this.has(37)) {
          const relicWaveHeal =
            this.mode === 6
              ? Math.round(this.max * (this.cachedRelicBonus?.waveHealPct ?? 0))
              : 0;
          this.life = Math.min(
            this.max,
            this.life +
              this.bonus(10) +
              W.waveHeal +
              (this.has(6) ? 24 + Math.round(this.max * 0.1) : 0) +
              Math.round(this.max * SEAL.heal * this.sealLevel("r2")) +
              relicWaveHeal,
          );
        }
        this.phase = "break";
        this.link.remaining = 0;
        this.delay = W.break;
        if (
          (this.mode === 2 || twist(this).cards || this.wave % 2 === 0) &&
          cards.length - this.cards.size - this.banned.length >= 3
        ) {
          this.offers = draft(
            this.cards,
            () => this.roll(),
            new Set(this.banned),
          );
          this.signal("draft", undefined, clearCr);
        } else this.signal("clear", undefined, clearCr);
        const incursion = incursionAt(this.mode, this.wave);
        if (incursion?.step === INCURSION_LENGTH)
          this.openSeals(incursion.realm.id);
        else if (this.gambleIsSeal && this.wave % SEAL_REFILL_EVERY === 0)
          this.openSeals();
        tryOpenRouteOffer(this);
      }
    }
  }
  private legacyWave() {
    track(this, "waves");
    track(this, "elementWaves");
    if (!this.waveHpLost) track(this, "cleanWave");
    if (this.mode === 0) track(this, "sefer", this.wave);
    if (this.mode === 1) track(this, "endless", this.wave);
    waveMastery(this, this.order.includes("boss"));
    scoreRift(this);
  }
  private tickStageModifiers(dt: number) {
    const mods = this.stageMods;
    if (mods.silencePulse) {
      this.silencePulseTimer -= dt;
      if (this.silencePulseTimer <= 0) {
        this.silencePulseTimer = 14;
        this.shrineSilenceTimer = 3;
        this.silence = Math.max(this.silence, 3);
        this.emit({
          type: "modifierPulse",
          kind: "silence",
          x: 0,
          y: 0,
          radius: 260,
          value: 3,
        });
      }
    }
    if (mods.portalWaves) {
      this.portalWaveTimer -= dt;
      if (this.portalWaveTimer <= 0) {
        this.portalWaveTimer = 6;
        const count = this.wave >= 6 ? 3 : 2;
        const angle = this.rand() * Math.PI * 2;
        const pr = Math.max(350, this.range + 45);
        const px = Math.cos(angle) * pr;
        const py = Math.sin(angle) * pr;
        if (this.mobs.active.length < 40) {
          for (let i = 0; i < count; i++) {
            const c = this.enemy("swarm", true, false);
            const oa = angle + (i - (count - 1) * 0.5) * 0.22;
            c.x = Math.cos(oa) * pr;
            c.y = Math.sin(oa) * pr;
            c.angle = oa - Math.PI / 2;
            c.gold = Math.max(1, Math.round(c.gold * 0.5));
          }
        }
        this.emit({
          type: "modifierPulse",
          kind: "portal",
          x: px,
          y: py,
          radius: 72,
          value: count,
        });
      }
    }
    if (mods.healingZone) {
      this.healingZoneTimer -= dt;
      if (this.healingZoneTimer <= 0) {
        this.healingZoneTimer = 3;
        const heal = Math.max(2, Math.round(this.max * 0.025));
        this.life = Math.min(this.max, this.life + heal);
        this.emit({
          type: "modifierPulse",
          kind: "healing",
          x: 0,
          y: 0,
          radius: 110,
          value: heal,
        });
      }
    }
    if (mods.heatBuildup) {
      this.stageHeatStack = Math.min(1, this.stageHeatStack + 0.04 * dt);
    }
    if (mods.periodicHazard) {
      this.periodicHazardTimer -= dt;
      if (this.periodicHazardTimer <= 0) {
        this.periodicHazardTimer = 6;
        const angle = this.rand() * Math.PI * 2;
        const hr = 110 + this.rand() * 140;
        const hx = Math.cos(angle) * hr;
        const hy = Math.sin(angle) * hr;
        this.grid.forEach(hx, hy, 95, (o) => {
          if (o.live && (o.x - hx) ** 2 + (o.y - hy) ** 2 <= 95 * 95) {
            if (o.dot <= 0) o.dotTick = 0.5;
            o.dot = Math.max(o.dot, 2.5);
            this.hit(o, this.damage * 0.85, false, true);
          }
        });
        this.emit({
          type: "modifierPulse",
          kind: "hazard",
          x: hx,
          y: hy,
          radius: 95,
        });
        this.hurt(Math.max(2, Math.round(this.max * 0.03)), "Volkanik Patlama");
      }
    }
  }
  private chosen: number[] = [];
}
