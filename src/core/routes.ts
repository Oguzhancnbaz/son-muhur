import type { Game } from "./game";
import {
  buildRouteOffers,
  getRouteFamilyFromId,
  getRouteSpanForThreshold,
  getRouteThresholdsForMode,
  type ActiveRoute,
  type RouteObjective,
  type RouteResult,
} from "../data/routes";
import { getStage } from "../data/stages";
import { getV9Archetype } from "../data/v9Enemies";

export { getRouteThresholdsForMode } from "../data/routes";

function getTotalWavesForRoute(g: Game): number {
  if (g.mode === 6) {
    const st = g.campaignStageId ? getStage(g.campaignStageId) : undefined;
    return st ? st.waves : Math.max(1, g.limit || 10);
  }
  return g.limit || 20;
}

export function isRouteSelectionClear(g: Game): boolean {
  const hasCampaignEvent = Boolean(
    g.pendingCampaignEvent ||
      (g as { activeCampaignEvent?: unknown }).activeCampaignEvent,
  );
  return (
    g.offers.length === 0 &&
    g.specOffers.length === 0 &&
    !g.specPathOffered &&
    g.shrineUpgradeOffers.length === 0 &&
    !hasCampaignEvent
  );
}

export function tryOpenRouteOffer(g: Game): boolean {
  if (!g.features.routes || (g.mode !== 0 && g.mode !== 6) || g.practice)
    return false;
  if (g.phase !== "break") return false;
  if (g.pendingRouteStage <= 0) return false;
  if (g.routeOffers.length > 0 || g.activeRoute) return false;
  if (!isRouteSelectionClear(g)) return false;

  const totalWaves = getTotalWavesForRoute(g);
  const stageWave = g.pendingRouteStage;
  if (
    stageWave >= totalWaves ||
    g.wave >= totalWaves ||
    g.offeredRouteStages.includes(stageWave)
  ) {
    g.pendingRouteStage = 0;
    return false;
  }

  let offers;
  if (g.mode === 6) {
    const span = getRouteSpanForThreshold(6, stageWave, totalWaves);
    if (!span) {
      g.pendingRouteStage = 0;
      return false;
    }
    const st = g.campaignStageId ? getStage(g.campaignStageId) : undefined;
    const hasBossInSpan = Boolean(
      st?.bossId && span.startWave <= st.waves && st.waves <= span.endWave,
    );
    // Only scheduled elites count toward guaranteed targets, never random rolls.
    const scheduled = new Set([Math.max(2, Math.floor(totalWaves * .5)), Math.max(3, Math.floor(totalWaves * .8))]);
    const guaranteedElites = st?.eliteKind && getV9Archetype(st.eliteKind)?.isElite
      ? [...scheduled].filter(w => w >= span.startWave && w <= span.endWave).length *
        (1 + Math.max(0, Math.floor(g.stageMods.eliteBonus)))
      : 0;
    const hasElitesInSpan = g.features.elites && guaranteedElites > 0;

    offers = buildRouteOffers(stageWave, g.routeSeed, g.usedRouteFamilies, {
      elitesEnabled: g.features.elites,
      bossAIEnabled: g.features.bossAI,
      hasGlassCannon: g.has(36),
      hasBloodPact: g.has(37),
      endWaveOverride: span.endWave,
      stageIdxOverride: span.stageIdx,
      hasBossInSpan,
      hasElitesInSpan,
      guaranteedElites,
    });
  } else {
    offers = buildRouteOffers(stageWave, g.routeSeed, g.usedRouteFamilies, {
      elitesEnabled: g.features.elites,
      bossAIEnabled: g.features.bossAI,
      hasGlassCannon: g.has(36),
      hasBloodPact: g.has(37),
    });
  }

  g.pendingRouteStage = 0;
  g.offeredRouteStages.push(stageWave);
  if (!offers.length) return false;

  g.routeOffers = offers;
  for (const offer of offers) {
    if (offer.kind === "risky") {
      const family = getRouteFamilyFromId(offer.id);
      if (family && !g.usedRouteFamilies.includes(family)) {
        g.usedRouteFamilies.push(family);
      }
    }
  }
  g.emit({
    type: "routeOffered",
    wave: stageWave,
    offers: offers.map((o) => ({ ...o })),
  });
  return true;
}

export function pickRouteAction(g: Game, id: string): boolean {
  if (!g.features.routes || !g.routeOffers.length) return false;
  const chosen = g.routeOffers.find((o) => o.id === id);
  if (!chosen) return false;
  if (g.activeRoute && !g.activeRoute.resolved) return false;

  const active: ActiveRoute = {
    ...chosen,
    progress: 0,
    resolved: false,
  };
  g.activeRoute = active;
  g.routeOffers = [];

  if (chosen.kind === "risky") {
    const family = getRouteFamilyFromId(chosen.id);
    if (family && !g.usedRouteFamilies.includes(family)) {
      g.usedRouteFamilies.push(family);
    }
  }

  g.emit({
    type: "routeChosen",
    route: { ...active },
  });
  return true;
}

export function advanceRouteProgress(
  g: Game,
  objective: RouteObjective,
  delta = 1,
): boolean {
  const r = g.activeRoute;
  if (!r || r.resolved || delta <= 0) return false;
  if (r.objective !== objective) return false;
  if (g.wave < r.startWave || g.wave > r.endWave) return false;

  const next = Math.min(r.target, r.progress + delta);
  if (next === r.progress) return false;

  r.progress = next;
  g.emit({
    type: "routeProgress",
    id: r.id,
    objective: r.objective,
    progress: r.progress,
    target: r.target,
    completed: r.progress >= r.target,
  });
  return true;
}

export function resolveActiveRoute(
  g: Game,
  forcedFailure: boolean,
): RouteResult | null {
  const r = g.activeRoute;
  if (!r || r.resolved) return null;
  r.resolved = true;

  if (g.resolvedRouteStages.includes(r.endWave)) {
    g.activeRoute = null;
    return null;
  }
  g.resolvedRouteStages.push(r.endWave);

  const success = !forcedFailure && r.progress >= r.target;
  let grantedGold = 0;
  let grantedCrystals = 0;

  if (success) {
    grantedGold = r.rewardGold;
    g.gold += grantedGold;
    g.report.gold += grantedGold;
    grantedCrystals = g.reward(r.rewardCrystals);
  }

  const result: RouteResult = {
    id: r.id,
    name: r.name,
    description: r.description,
    kind: r.kind,
    startWave: r.startWave,
    endWave: r.endWave,
    objective: r.objective,
    target: r.target,
    progress: r.progress,
    success,
    rewardGold: r.rewardGold,
    rewardCrystals: r.rewardCrystals,
    grantedGold,
    grantedCrystals,
  };

  g.routeHistory.push(result);
  g.activeRoute = null;
  g.emit({
    type: "routeResolved",
    result: { ...result },
  });
  return result;
}

export function onWaveClearedRoute(g: Game, waveHpLost: boolean) {
  const totalWaves = getTotalWavesForRoute(g);
  const r = g.activeRoute;
  if (r && !r.resolved && g.wave >= r.startWave && g.wave <= r.endWave) {
    if (r.objective === "survive") {
      advanceRouteProgress(g, "survive", 1);
    } else if (r.objective === "no_hp_loss_waves" && !waveHpLost) {
      advanceRouteProgress(g, "no_hp_loss_waves", 1);
    }
    if (g.wave >= r.endWave || (g.mode === 6 && g.wave >= totalWaves)) {
      resolveActiveRoute(g, false);
    }
  } else if (r && !r.resolved && g.mode === 6 && g.wave >= totalWaves) {
    resolveActiveRoute(g, false);
  }

  if (
    g.features.routes &&
    (g.mode === 0 || g.mode === 6) &&
    !g.practice &&
    g.wave < totalWaves
  ) {
    const thresholds = getRouteThresholdsForMode(g.mode, totalWaves);
    if (
      thresholds.includes(g.wave) &&
      !g.offeredRouteStages.includes(g.wave)
    ) {
      g.pendingRouteStage = g.wave;
    }
  }
}
