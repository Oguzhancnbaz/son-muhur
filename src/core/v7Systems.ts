import type { Game } from "./game";
import { getV9Boss } from "../data/v9Enemies";
import type { Body } from "../entities";
import {
  SPECIALIZATIONS,
  getSpec,
  type SpecId,
} from "../data/specializations";
import { FUSIONS, type FusionId } from "../data/fusions";
import { type EliteAffixId } from "../data/elites";
import { getBossAI } from "../data/bossAI";
import {
  last10sBreakdown,
  generateRunAdvice,
  recordOutgoingDamage,
  type RunSummary,
} from "./analytics";
import { bosses, cards } from "./relics";
import { shrines } from "./shrines";

export const MAX_VAL = 1e12;

export function safeNum(v: number, fallback = 0): number {
  if (!Number.isFinite(v)) return v > 0 ? MAX_VAL : fallback;
  if (v > MAX_VAL) return MAX_VAL;
  if (v < -MAX_VAL) return -MAX_VAL;
  return v;
}

export function safeInt(v: number, fallback = 0): number {
  return Math.round(safeNum(v, fallback));
}

export function rollSpecOffers(rng: () => number): SpecId[] {
  const pool = SPECIALIZATIONS.map((s) => s.id);
  const out: SpecId[] = [];
  while (out.length < 3 && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function specElementMult(g: Game): number {
  const s = getSpec(g.spec);
  if (!s) return 1;
  return s.elementSynergies[g.chosenPower]?.mult ?? 1;
}

export function getFusionDef(id: FusionId) {
  return FUSIONS.find((f) => f.id === id);
}

export function canFireFusion(g: Game, id: FusionId): boolean {
  if (!g.features.fusions || g.fusionDepth > 0) return false;
  if (!g.activeFusions.includes(id)) return false;
  const def = getFusionDef(id);
  if (!def) return false;
  if ((g.fusionCds[id] ?? 0) > 0) return false;
  const sec = Math.floor(g.clock);
  const bucket = g.fusionSecCounts[id];
  if (bucket && bucket.sec === sec && bucket.count >= Math.max(1, Math.ceil(def.maxTriggersPerSec))) {
    return false;
  }
  return true;
}

export function markFusionFired(g: Game, id: FusionId) {
  const def = getFusionDef(id);
  if (!def) return;
  g.fusionCds[id] = def.cooldown;
  const sec = Math.floor(g.clock);
  const bucket = g.fusionSecCounts[id];
  if (bucket && bucket.sec === sec) bucket.count++;
  else g.fusionSecCounts[id] = { sec, count: 1 };
}

function dealFusionDamage(
  g: Game,
  id: FusionId,
  x: number,
  y: number,
  radius: number,
  rawDmg: number,
  targets?: Body[],
  extra?: (o: Body) => void,
) {
  const def = getFusionDef(id);
  if (!def) return 0;
  markFusionFired(g, id);
  g.fusionDepth++;
  let totalDealt = 0;
  try {
    const list = targets ?? g.grid.query(x, y, radius);
    const r2 = radius * radius;
    const cap = Math.max(1, def.maxChain * 4);
    let hits = 0;
    for (let i = 0, len = list.length; i < len && hits < cap; i++) {
      const o = list[i];
      if (!o.live) continue;
      if (!targets && (o.x - x) ** 2 + (o.y - y) ** 2 > r2) continue;
      const dmg = safeNum(rawDmg * (o.kind === "boss" ? def.bossMult : 1));
      if (extra) extra(o);
      const before = o.hp + o.armor;
      g.hit(o, dmg, false, true);
      totalDealt += Math.max(0, before - (o.hp + o.armor));
      hits++;
    }
    if (totalDealt > 0) {
      recordOutgoingDamage(g.analytics, g.clock, totalDealt, "fusion", id);
    }
    g.emit({
      type: "fusionTrigger",
      fusion: id,
      vfxEvent: def.vfxEvent,
      x,
      y,
      radius,
      damage: safeInt(totalDealt),
    });
  } finally {
    g.fusionDepth--;
  }
  return totalDealt;
}

export function triggerFusionHit(
  g: Game,
  b: Body,
  dmg: number,
  crit: boolean,
  wasSlowedOrFrozen: boolean,
) {
  if (!g.features.fusions || g.fusionDepth > 0 || !g.activeFusions.length)
    return;

  // Polar Storm: ONLY on already slowed/frozen target (preserves cards.test.ts:115)
  if (wasSlowedOrFrozen && canFireFusion(g, "polar_storm")) {
    const def = getFusionDef("polar_storm")!;
    dealFusionDamage(
      g,
      "polar_storm",
      b.x,
      b.y,
      def.radius,
      g.damage * def.damageMult,
      undefined,
      (o) => g.applyFreeze(o, 0.55),
    );
  }

  // Godspear: crit line pierce
  if (crit && canFireFusion(g, "godspear")) {
    const def = getFusionDef("godspear")!;
    const lineTargets: Body[] = [];
    const ang = Math.atan2(b.y, b.x);
    const dx = Math.cos(ang),
      dy = Math.sin(ang);
    for (let i = 0, len = g.mobs.active.length; i < len; i++) {
      const o = g.mobs.active[i];
      if (!o.live || o === b) continue;
      const proj = o.x * dx + o.y * dy;
      if (proj < 0) continue;
      const perp = Math.abs(-o.x * dy + o.y * dx);
      if (perp <= def.radius) {
        lineTargets.push(o);
        if (lineTargets.length >= def.maxChain) break;
      }
    }
    if (lineTargets.length) {
      dealFusionDamage(
        g,
        "godspear",
        b.x,
        b.y,
        def.radius,
        Math.max(dmg * 0.65, g.damage * def.damageMult),
        lineTargets,
      );
    }
  }

  // Soul Legion: high streak or low HP ghost volley
  if (
    (g.streak >= 8 || g.life < g.max * 0.65) &&
    canFireFusion(g, "soul_legion")
  ) {
    const def = getFusionDef("soul_legion")!;
    const targets: Body[] = [];
    for (let i = 0, len = g.mobs.active.length; i < len; i++) {
      const o = g.mobs.active[i];
      if (o.live && o !== b) {
        targets.push(o);
        if (targets.length >= def.maxChain) break;
      }
    }
    if (targets.length) {
      dealFusionDamage(
        g,
        "soul_legion",
        0,
        0,
        def.radius,
        g.damage * def.damageMult,
        targets,
      );
    }
  }
}

export function triggerFusionKill(g: Game, b: Body) {
  if (!g.features.fusions || g.fusionDepth > 0 || !g.activeFusions.length)
    return;

  // Inferno Plague: ONLY on death (preserves cards.test.ts:115)
  if ((b.dot > 0 || b.embers > 0) && canFireFusion(g, "inferno_plague")) {
    const def = getFusionDef("inferno_plague")!;
    dealFusionDamage(
      g,
      "inferno_plague",
      b.x,
      b.y,
      def.radius,
      g.damage * def.damageMult,
      undefined,
      (o) => {
        if (o.dot <= 0) o.dotTick = 0.5;
        o.dot = Math.max(o.dot, 2.5);
      },
    );
  }

  // Crimson Harvest: low-HP execute kill heals & marks nearby
  if (canFireFusion(g, "crimson_harvest")) {
    const def = getFusionDef("crimson_harvest")!;
    g.life = Math.min(g.max, Math.round(g.life + 4));
    dealFusionDamage(
      g,
      "crimson_harvest",
      b.x,
      b.y,
      def.radius,
      g.damage * def.damageMult,
      undefined,
      (o) => {
        o.marked = Math.max(o.marked, 4);
      },
    );
  }

  // Golden Apocalypse: kill during Fever rains gold meteors
  if (g.fever > 0 && canFireFusion(g, "golden_apocalypse")) {
    const def = getFusionDef("golden_apocalypse")!;
    dealFusionDamage(
      g,
      "golden_apocalypse",
      b.x,
      b.y,
      def.radius,
      g.damage * def.damageMult,
    );
  }
}

export function triggerFusionPulse(g: Game) {
  if (canFireFusion(g, "supernova")) {
    const def = getFusionDef("supernova")!;
    dealFusionDamage(
      g,
      "supernova",
      0,
      0,
      def.radius,
      g.damage * def.damageMult,
      undefined,
      (o) => {
        if (o.kind !== "boss") {
          const d = Math.hypot(o.x, o.y);
          if (d > 90) {
            const pull = (d - Math.max(90, d * 0.72)) / d;
            o.x *= 1 - pull;
            o.y *= 1 - pull;
          }
        }
        g.applyFreeze(o, 0.8);
      },
    );
  }
}

export function triggerFusionEcho(
  g: Game,
  x: number,
  y: number,
  radius: number,
) {
  if (canFireFusion(g, "eternal_echo")) {
    const def = getFusionDef("eternal_echo")!;
    g.burst = Math.max(0, g.burst - 1.5);
    g.link.cooldown = Math.max(0, g.link.cooldown - 1.5);
    dealFusionDamage(
      g,
      "eternal_echo",
      x,
      y,
      Math.max(radius * 0.9, def.radius),
      g.damage * def.damageMult * (g.spec === "soulbinder" && g.specPath === "b" ? 1.25 : 1),
    );
  }
}

export function triggerFusionBarrierAbsorb(g: Game, absorbed: number) {
  if (absorbed <= 0 || !canFireFusion(g, "mirror_citadel")) return;
  const def = getFusionDef("mirror_citadel")!;
  g.life = Math.min(g.max, Math.round(g.life + Math.min(12, Math.ceil(absorbed * 0.15))));
  dealFusionDamage(
    g,
    "mirror_citadel",
    0,
    0,
    def.radius,
    Math.max(g.damage * def.damageMult, absorbed * 1.4),
    undefined,
    (o) => {
      if (o.kind !== "boss") {
        const d = Math.hypot(o.x, o.y) || 1;
        o.x += (o.x / d) * 28;
        o.y += (o.y / d) * 28;
      }
    },
  );
}

export function triggerBulletTempest(g: Game) {
  if (g.salvos % 3 !== 0 || !canFireFusion(g, "bullet_tempest")) return false;
  const def = getFusionDef("bullet_tempest")!;
  markFusionFired(g, "bullet_tempest");
  g.emit({
    type: "fusionTrigger",
    fusion: "bullet_tempest",
    vfxEvent: def.vfxEvent,
    x: 0,
    y: 0,
    radius: def.radius,
    damage: safeInt(g.damage * def.damageMult),
  });
  return true;
}

export function activateSpecUltimate(g: Game): boolean {
  if (
    !g.features.specializations ||
    !g.spec ||
    !g.specUltimateUnlocked ||
    g.specUltCd > 0 ||
    g.phase !== "battle"
  )
    return false;
  const def = getSpec(g.spec);
  if (!def) return false;
  const elemMult = specElementMult(g);
  g.specUltCd = def.ultimate.cooldown;
  let value = 0;

  if (g.spec === "executioner") {
    const target =
      g.boss ??
      g.mobs.active
        .filter((b) => b.live)
        .sort((a, b) => b.hp - a.hp)[0];
    if (!target) {
      g.specUltCd = 0;
      return false;
    }
    const dmg = safeNum(g.damage * 6 * elemMult);
    const before = target.hp + target.armor;
    g.hit(target, dmg, true, true);
    value = Math.max(0, before - (target.hp + target.armor));
    recordOutgoingDamage(g.analytics, g.clock, value, "spec", "executioner");
    if (!target.live) g.specUltCd *= 0.5;
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: target.x,
      y: target.y,
      value: safeInt(value),
    });
    return true;
  }

  if (g.spec === "stormcaller") {
    const live = g.mobs.active.filter((b) => b.live);
    if (!live.length) {
      g.specUltCd = 0;
      return false;
    }
    const maxHits = Math.min(8, live.length);
    for (let i = 0; i < maxHits; i++) {
      const t = live[i % live.length];
      if (!t.live) continue;
      for (const o of g.grid.query(t.x, t.y, 120)) {
        if (!o.live) continue;
        const dmg = safeNum(g.damage * 1.8 * elemMult);
        const before = o.hp + o.armor;
        g.applyFreeze(o, 0.4);
        g.hit(o, dmg, false, true);
        value += Math.max(0, before - (o.hp + o.armor));
      }
    }
    recordOutgoingDamage(g.analytics, g.clock, value, "spec", "stormcaller");
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: 0,
      y: 0,
      value: safeInt(value),
    });
    return true;
  }

  if (g.spec === "guardian") {
    g.specUltActive = 4.0;
    const shieldGain = Math.ceil(g.maxBarrier * 0.5);
    g.barrier = Math.min(g.maxBarrier, g.barrier + shieldGain);
    value = shieldGain;
    for (let i = 0, len = g.mobs.active.length; i < len; i++) {
      const o = g.mobs.active[i];
      if (!o.live || o.kind === "boss") continue;
      const d = Math.hypot(o.x, o.y) || 1;
      if (d < 190) {
        o.x += (o.x / d) * 65;
        o.y += (o.y / d) * 65;
      }
    }
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: 0,
      y: 0,
      value: safeInt(value),
    });
    return true;
  }

  if (g.spec === "chronomancer") {
    g.specUltActive = 3.2;
    for (let i = 0, len = g.mobs.active.length; i < len; i++) {
      const o = g.mobs.active[i];
      if (o.live) o.dilation = Math.max(o.dilation, 3.2);
    }
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: 0,
      y: 0,
      value: 3,
    });
    return true;
  }

  if (g.spec === "alchemist") {
    g.specUltActive = 5.0;
    for (let i = 0, len = g.mobs.active.length; i < len; i++) {
      const o = g.mobs.active[i];
      if (!o.live) continue;
      o.marked = Math.max(o.marked, 5.0);
      if (o.dot <= 0) o.dotTick = 0.5;
      o.dot = Math.max(o.dot, 5.0);
    }
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: 0,
      y: 0,
      value: 5,
    });
    return true;
  }

  if (g.spec === "soulbinder") {
    const stacks = Math.max(1, g.soulStacks);
    g.soulStacks = 0;
    const live = g.mobs.active.filter((b) => b.live);
    for (let i = 0; i < stacks && live.length > 0; i++) {
      const t = live[Math.floor(g.rand() * live.length)];
      if (!t || !t.live) continue;
      const dmg = safeNum(g.damage * 0.95 * elemMult);
      const before = t.hp + t.armor;
      g.hit(t, dmg, false, true);
      value += Math.max(0, before - (t.hp + t.armor));
    }
    g.barrier = Math.min(g.maxBarrier, g.barrier + stacks * 2);
    recordOutgoingDamage(g.analytics, g.clock, value, "spec", "soulbinder");
    g.emit({
      type: "specUltimate",
      spec: g.spec,
      x: 0,
      y: 0,
      value: safeInt(value),
    });
    return true;
  }

  return false;
}

export function tickSpecEffects(g: Game, dt: number) {
  if (!g.features.specializations || !g.spec) return;
  const cdRate = g.spec === "chronomancer" ? 1.15 : 1;
  g.specUltCd = Math.max(0, g.specUltCd - dt * cdRate);
  g.specUltActive = Math.max(0, g.specUltActive - dt);

  if (g.spec === "soulbinder" && g.specPath === "a" && g.soulStacks >= 10) {
    g.soulShotTimer -= dt;
    if (g.soulShotTimer <= 0) {
      g.soulShotTimer = 3.0;
      const target =
        g.boss ??
        g.mobs.active
          .filter((b) => b.live)
          .sort((a, b) => b.hp - a.hp)[0];
      if (target) {
        const dmg = safeNum(g.damage * 1.8 * specElementMult(g));
        const before = target.hp + target.armor;
        g.hit(target, dmg, false, true);
        recordOutgoingDamage(
          g.analytics,
          g.clock,
          Math.max(0, before - (target.hp + target.armor)),
          "spec",
          "soulbinder",
        );
      }
    }
  }
}

export function onSpecKill(g: Game, b: Body, overkill: number, dot: boolean) {
  if (!g.features.specializations || !g.spec || b.kind === "treasure") return;

  if (g.spec === "executioner") {
    if (overkill > 1) {
      const splash = safeNum(overkill * 0.15 * specElementMult(g));
      let near: Body | undefined,
        bestD = 120 * 120;
      g.grid.forEach(b.x, b.y, 120, (o) => {
        if (o === b || !o.live) return;
        const d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2;
        if (d < bestD) {
          bestD = d;
          near = o;
        }
      });
      if (near) {
        const before = near.hp + near.armor;
        g.hit(near, splash, false, true);
        recordOutgoingDamage(
          g.analytics,
          g.clock,
          Math.max(0, before - (near.hp + near.armor)),
          "spec",
          "executioner",
        );
      }
    }
    if (g.specPath === "b" && b.id === g.lastTargetId) {
      g.nextSalvoCritBoost = 0.25;
      g.lastTargetId = 0;
      g.sameTargetHits = 0;
    }
  }

  if (g.spec === "alchemist" && g.specPath === "a" && (b.dot > 0 || b.embers > 0)) {
    const spreadDmg = safeNum(g.damage * 1.2 * specElementMult(g));
    let total = 0;
    for (const o of g.grid.query(b.x, b.y, 85)) {
      if (o === b || !o.live) continue;
      if (o.dot <= 0) o.dotTick = 0.5;
      o.dot = Math.max(o.dot, 2.5);
      const before = o.hp + o.armor;
      g.hit(o, spreadDmg, false, true);
      total += Math.max(0, before - (o.hp + o.armor));
    }
    if (total > 0)
      recordOutgoingDamage(g.analytics, g.clock, total, "spec", "alchemist");
  }

  if (g.spec === "soulbinder") {
    const cap = 20 + (g.chosenPower === 4 ? 5 : 0);
    g.soulStacks = Math.min(cap, g.soulStacks + (b.kind === "boss" ? 10 : 1));
    if (
      g.specPath === "b" &&
      g.link.remaining > 0 &&
      g.soulLinkExtended < 2.0
    ) {
      const add = Math.min(0.12, 2.0 - g.soulLinkExtended);
      g.soulLinkExtended += add;
      g.link.remaining += add;
    }
  }

  if (g.spec === "chronomancer" && g.chosenPower === 4 && !dot) {
    g.link.cooldown = Math.max(0, g.link.cooldown - 0.25);
  }
}

export function applyEliteAffixes(g: Game, b: Body, affixes: EliteAffixId[]) {
  if (!affixes.length) return;
  b.elite = true;
  b.affixes = [...affixes];
  const two = affixes.length >= 2;
  b.hp = b.max = safeInt(b.max * (two ? 1.75 : 1.45), 1);
  b.attack = safeInt(b.attack * 1.2, 1);
  b.gold = safeInt(b.gold * (two ? 1.8 : 1.45), 1);
  b.r = Math.round(b.r * 1.12);
  if (b.affixes.includes("arcane_ward")) {
    b.armor += Math.ceil(b.max * 0.35);
    b.freezeResist = 999; // blocks first freeze cleanly
  }
  if (b.affixes.includes("spectral")) {
    b.spectralTimer = 2.0;
    b.spectralActive = false;
  }
  g.emit({
    type: "eliteSpawn",
    id: b.id,
    kind: b.kind,
    affixes: b.affixes as EliteAffixId[],
    x: b.x,
    y: b.y,
  });
}

export function tickEliteAffixes(g: Game, b: Body, dt: number) {
  if (!b.elite || !b.affixes.length) return;
  if (b.commanderBuff > 0) b.commanderBuff = Math.max(0, b.commanderBuff - dt);

  if (b.affixes.includes("regenerating") && b.hit < -1.8 && b.hp < b.max) {
    b.regenTimer += dt;
    if (b.regenTimer >= 0.5) {
      b.regenTimer = 0;
      const heal = Math.max(1, Math.ceil(b.max * 0.02));
      b.hp = Math.min(b.max, b.hp + heal);
      g.emit({
        type: "eliteAbility",
        id: b.id,
        affix: "regenerating",
        x: b.x,
        y: b.y,
        value: heal,
      });
    }
  }

  if (b.affixes.includes("commander")) {
    g.grid.forEach(b.x, b.y, 110, (o) => {
      if (o === b || !o.live) return;
      if ((o.x - b.x) ** 2 + (o.y - b.y) ** 2 <= 110 * 110) {
        o.commanderBuff = Math.max(o.commanderBuff, 0.35);
      }
    });
  }

  if (b.affixes.includes("spectral")) {
    b.spectralTimer -= dt;
    if (b.spectralTimer <= 0) {
      b.spectralActive = !b.spectralActive;
      b.spectralTimer = b.spectralActive ? 1.2 : 2.5;
    }
  }
}

export function onEliteKill(g: Game, b: Body) {
  if (!b.elite) return;
  const two = b.affixes.length >= 2;
  const bonusCr = g.reward(two ? 2 : 1);
  if (b.affixes.includes("explosive")) {
    const dist = Math.hypot(b.x, b.y);
    g.emit({
      type: "eliteAbility",
      id: b.id,
      affix: "explosive",
      x: b.x,
      y: b.y,
    });
    if (dist <= 115) {
      g.hurt(Math.max(4, Math.round(b.attack * 1.4)), "elite_explosive");
    }
  }
  if (b.affixes.includes("splitting") && b.kind !== "splitter" && !b.splitChild) {
    const a0 = Math.atan2(b.y, b.x),
      r0 = Math.max(48, Math.hypot(b.x, b.y));
    for (const side of [-1, 1]) {
      const child = g.enemy("swarm", true, false);
      child.splitChild = true;
      child.summon = true;
      child.gold = Math.max(1, Math.round(child.gold * 0.4));
      child.hp = child.max = Math.max(1, Math.ceil(b.max * 0.35));
      const ca = a0 + side * 0.16;
      child.x = r0 * Math.cos(ca);
      child.y = r0 * Math.sin(ca);
      child.angle = ca - Math.PI / 2;
    }
    g.emit({
      type: "eliteAbility",
      id: b.id,
      affix: "splitting",
      x: b.x,
      y: b.y,
    });
  }
  g.emit({
    type: "eliteDefeated",
    id: b.id,
    affixes: b.affixes as EliteAffixId[],
    x: b.x,
    y: b.y,
    bonusGold: bonusCr,
  });
}

export function initBossAI(g: Game, b: Body) {
  const ai = getV9Boss(b.v9BossId) ?? getBossAI(g.bossIndex);
  b.bossPhase = 1;
  b.bossAliveTime = 0;
  b.enraged = false;
  b.telegraph = 0;
  b.telegraphMax = 0;
  b.telegraphSkill = "";
  g.analytics.bossSpawnClock[b.id] = g.clock;
  g.emit({
    type: "bossEnter",
    bossIndex: g.bossIndex,
    name: ai.name,
    hp: b.max,
    wave: g.wave,
  });
}

export function tickBossAI(g: Game, b: Body, dt: number) {
  if (!g.features.bossAI || b.kind !== "boss") return;
  const ai = getV9Boss(b.v9BossId) ?? getBossAI(g.bossIndex);
  b.bossAliveTime += dt;

  // Phase transitions (<70% -> 2, <35% -> 3)
  const ratio = b.max > 0 ? b.hp / b.max : 0;
  const nextPhase: 1 | 2 | 3 = ratio < ai.phases[2].hpThreshold ? 3 : ratio < ai.phases[1].hpThreshold ? 2 : 1;
  if (nextPhase > b.bossPhase) {
    b.bossPhase = nextPhase;
    const pDef = ai.phases[nextPhase - 1];
    g.emit({
      type: "bossPhaseChange",
      bossIndex: g.bossIndex,
      name: ai.name,
      phase: nextPhase as 2 | 3,
      hpRatio: ratio,
      skillName: pDef.skillName,
    });
  }

  // Enrage
  if (!b.enraged && b.bossAliveTime >= ai.enrageSec) {
    b.enraged = true;
    g.emit({
      type: "bossEnrage",
      bossIndex: g.bossIndex,
      name: ai.name,
      elapsed: b.bossAliveTime,
    });
  }

  // Telegraph window
  const pDef = ai.phases[b.bossPhase - 1];
  if (b.special > 0 && b.special <= pDef.telegraphSec) {
    const wasOff = b.telegraph <= 0;
    b.telegraph = b.special;
    b.telegraphMax = pDef.telegraphSec;
    b.telegraphSkill = pDef.skillName;
    if (wasOff) {
      g.emit({
        type: "bossTelegraph",
        bossIndex: g.bossIndex,
        name: ai.name,
        phase: b.bossPhase,
        skillName: pDef.skillName,
        duration: b.special,
        x: b.x,
        y: b.y,
      });
    }
  } else {
    b.telegraph = 0;
  }
}

export function buildRunSummary(g: Game, won: boolean): RunSummary {
  const r = g.report;
  const a = g.analytics;
  const last10s = last10sBreakdown(a, g.clock);
  const threats = Object.entries(r.damageBy).sort((x, y) => y[1] - x[1]);
  const topThreat = threats[0]?.[0] ?? "";
  const deathCause = won ? "" : a.lastHitSource || topThreat || "Düşman";

  const topCardEntry = Object.entries(a.cardDamage).sort(
    (x, y) => y[1] - x[1],
  )[0];
  const topCard = topCardEntry
    ? cards[Number(topCardEntry[0])]?.[0] ?? topCardEntry[0]
    : "";

  let topShrineIdx = -1,
    topShrineDmg = 0;
  for (let i = 0; i < 3; i++) {
    if (a.shrineDamageByIndex[i] > topShrineDmg) {
      topShrineDmg = a.shrineDamageByIndex[i];
      topShrineIdx = i;
    }
  }
  const topShrine = topShrineIdx >= 0 ? shrines[topShrineIdx].name : "";
  const critRate = r.shots > 0 ? r.crit / r.shots : 0;
  const avgDps = g.clock > 0 ? Math.round(r.damage / g.clock) : 0;
  const prev = g.save.runHistory?.[g.save.runHistory.length - 1];

  return {
    id: Date.now(),
    timestamp: Date.now(),
    mode: g.mode,
    heat: g.heat,
    element: g.element,
    spec: g.spec,
    specPath: g.specPath,
    won,
    wave: g.wave,
    duration: Math.round(g.clock),
    kills: g.kills,
    crystals: g.earned,
    goldEarned: r.gold,
    goldSpent: { ...a.goldSpent },
    totalDamage: Math.round(r.damage),
    elementDamage: Math.round(a.elementDamage),
    fusionDamage: Math.round(a.fusionDamage),
    specDamage: Math.round(a.specDamage),
    shrineDamage: Math.round(a.shrineDamage),
    critRate,
    peakDps: a.peakDps,
    avgDps,
    topThreat,
    deathCause,
    last10sDamageBy: last10s,
    topCard,
    topShrine,
    bossKillTimes: { ...a.bossKillTimes },
    missedTreasures: a.missedTreasures,
    jackpots: r.jackpots,
    fevers: r.fevers,
    maxStreak: r.maxStreak,
    fusionsUnlocked: [...g.activeFusions],
    routeHistory: g.routeHistory.map((rt) => ({ ...rt })),
    advice: generateRunAdvice({
      won,
      last10s,
      shrineUses: g.link.uses,
      wave: g.wave,
      missedTreasures: a.missedTreasures,
      critRate,
    }),
    deltaFromPrev: prev
      ? {
          waveDelta: g.wave - prev.wave,
          dpsDelta: avgDps - prev.avgDps,
          crystalsDelta: g.earned - prev.crystals,
        }
      : null,
  };
}

export function bossNameFor(index: number): string {
  return bosses[index] ?? "Boss";
}
