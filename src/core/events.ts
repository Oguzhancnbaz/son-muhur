import type { SpecId, SpecPathId } from "../data/specializations";
import type { FusionId } from "../data/fusions";
import type { EliteAffixId } from "../data/elites";
import type { ShrinePathId } from "../data/shrineUpgrades";
import type {
  ActiveRoute,
  RouteObjective,
  RouteOffer,
  RouteResult,
} from "../data/routes";

export interface V7FeatureFlags {
  specializations: boolean;
  fusions: boolean;
  elites: boolean;
  bossAI: boolean;
  shrineUpgrades: boolean;
  analytics: boolean;
  routes: boolean;
  // When false (default until Codex wires UI modals), new choice offers never freeze tick() or wave transitions.
  blockOnSpecOffer: boolean;
  blockOnShrineOffer: boolean;
}

export const defaultV7Flags = (): V7FeatureFlags => ({
  specializations: true,
  fusions: true,
  elites: true,
  bossAI: true,
  shrineUpgrades: true,
  analytics: true,
  routes: false,
  blockOnSpecOffer: false,
  blockOnShrineOffer: false,
});

export type V7Event =
  | {
      type: "specOffer";
      wave: number;
      stage: "unlock" | "upgrade";
      options: string[];
    }
  | {
      type: "specChosen";
      spec: SpecId;
      stage: "unlock" | "upgrade" | "ultimate";
      path?: SpecPathId;
    }
  | {
      type: "specUltimate";
      spec: SpecId;
      x: number;
      y: number;
      value: number;
    }
  | {
      type: "fusionUnlocked";
      fusion: FusionId;
      name: string;
    }
  | {
      type: "fusionTrigger";
      fusion: FusionId;
      vfxEvent: string;
      x: number;
      y: number;
      radius: number;
      damage: number;
    }
  | {
      type: "eliteSpawn";
      id: number;
      kind: string;
      affixes: EliteAffixId[];
      x: number;
      y: number;
    }
  | {
      type: "eliteAbility";
      id: number;
      affix: EliteAffixId;
      x: number;
      y: number;
      value?: number;
    }
  | {
      type: "eliteDefeated";
      id: number;
      affixes: EliteAffixId[];
      x: number;
      y: number;
      bonusGold: number;
    }
  | {
      type: "bossEnter";
      bossIndex: number;
      name: string;
      hp: number;
      wave: number;
    }
  | {
      type: "bossPhaseChange";
      bossIndex: number;
      name: string;
      phase: 2 | 3;
      hpRatio: number;
      skillName: string;
    }
  | {
      type: "bossTelegraph";
      bossIndex: number;
      name: string;
      phase: 1 | 2 | 3;
      skillName: string;
      duration: number;
      x: number;
      y: number;
    }
  | {
      type: "bossInterrupt";
      bossIndex: number;
      name: string;
      skillName: string;
      x: number;
      y: number;
      bonusDamage: number;
    }
  | {
      type: "bossEnrage";
      bossIndex: number;
      name: string;
      elapsed: number;
    }
  | {
      type: "bossDefeated";
      bossIndex: number;
      name: string;
      killTime: number;
      wave: number;
    }
  | {
      type: "shrineLevelUp";
      shrineIndex: 0 | 1 | 2;
      level: number;
      offerAvailable: boolean;
    }
  | {
      type: "shrinePathChosen";
      shrineIndex: 0 | 1 | 2;
      path: ShrinePathId;
    }
  | {
      type: "treasureMissed";
      wave: number;
      x: number;
      y: number;
    }
  | {
      type: "runAnalyzed";
      won: boolean;
      wave: number;
      deathCause: string;
      advice: string | null;
    }
  | {
      type: "routeOffered";
      wave: number;
      offers: RouteOffer[];
    }
  | {
      type: "routeChosen";
      route: ActiveRoute;
    }
  | {
      type: "routeProgress";
      id: string;
      objective: RouteObjective;
      progress: number;
      target: number;
      completed: boolean;
    }
  | {
      type: "routeResolved";
      result: RouteResult;
    }
  | {
      type: "campaignEventOffered";
      stageId: string;
      eventId: string;
      title: string;
      wave: number;
    }
  | {
      type: "campaignEventChosen";
      stageId: string;
      eventId: string;
      choiceId: string;
    }
  | {
      type: "stageCompleted";
      stageId: string;
      realmId: string;
      stars: [boolean, boolean, boolean];
      newStars: number;
      firstClear: boolean;
      crystals: number;
    }
  | {
      type: "starEarned";
      stageId: string;
      starIndex: 0 | 1 | 2;
      label: string;
    }
  | {
      type: "realmUnlocked";
      realmId: string;
      name: string;
    }
  | {
      type: "incursionStarted";
      realmId: string;
      name: string;
      wave: number;
    }
  | {
      type: "chestClaimed";
      realmId: string;
      crystals: number;
      relicId: string;
    }
  | {
      type: "arenaFeaturePulse";
      kind: string;
      x: number;
      y: number;
      radius: number;
    }
  | {
      type: "modifierPulse";
      kind: "hazard" | "silence" | "portal" | "healing" | "reflect";
      x: number;
      y: number;
      radius: number;
      value?: number;
    }
  | { type: "questDone"; slot: number }
  | { type: "towerPower"; tower: string; x: number; y: number; radius: number }
  /** kind −1 kule, 0 ve 1 asker. */
  | { type: "masteryUp"; tower: string; kind: -1 | 0 | 1; level: number }
  | { type: "nemesis"; kind: "enter" | "risen" | "felled"; name: string; losses: number };

export type V7EventListener = (event: V7Event) => void;
