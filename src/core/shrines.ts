import type { Game } from "./game";
import type { Body } from "../entities";
import data from "../data/balance.json";
import {
  SHRINE_UPGRADES,
  TRIPLE_SEAL_TIERS,
  type ShrinePathId,
} from "../data/shrineUpgrades";
import { recordOutgoingDamage } from "./analytics";
import { getBossAI } from "../data/bossAI";
import { triggerFusionEcho } from "./v7Systems";
import { advanceRouteProgress } from "./routes";
import { track } from "./legend";
import { getActiveBossMeta } from "./campaign";
const tuning = data.shrines,
  tower = data.tower;
export const shrines = [
  {
    x: -214,
    y: 96,
    key: "storm",
    name: "Yıldırım",
    shortcut: "Q",
    color: 0x52ceff,
    skill: "Zincir",
  },
  {
    x: 0,
    y: -222,
    key: "sun",
    name: "Güneş",
    shortcut: "W",
    color: 0xffac48,
    skill: "Yanma",
  },
  {
    x: 214,
    y: 96,
    key: "moon",
    name: "Ay",
    shortcut: "E",
    color: 0x63e8c8,
    skill: "Yavaşlatma",
  },
];
export const freshLink = () => ({
  index: -1,
  remaining: 0,
  cooldown: 0,
  next: 0,
  strength: 1,
  echoed: false,
  uses: 0,
  echoes: 0,
  marks: 0,
  sets: 0,
});
export function grantShrineXp(g: Game, i: number, amount: number) {
  if (!g.features.shrineUpgrades || i < 0 || i > 2) return;
  const track = SHRINE_UPGRADES[i];
  const idx = i as 0 | 1 | 2;
  g.shrineXp[idx] += amount;
  let newLevel = 0;
  for (let t = 0; t < track.xpThresholds.length; t++) {
    if (g.shrineXp[idx] >= track.xpThresholds[t]) newLevel = t + 1;
  }
  if (newLevel > g.shrineLevels[idx]) {
    g.shrineLevels[idx] = newLevel;
    const offerAvailable = !g.shrinePaths[idx];
    if (offerAvailable && !g.shrineUpgradeOffers.includes(idx)) {
      g.shrineUpgradeOffers.push(idx);
    }
    g.emit({
      type: "shrineLevelUp",
      shrineIndex: idx,
      level: newLevel,
      offerAvailable,
    });
  }
}
export function pickShrinePath(
  g: Game,
  i: 0 | 1 | 2,
  path: ShrinePathId,
): boolean {
  if (!g.features.shrineUpgrades || i < 0 || i > 2 || g.shrineLevels[i] < 1)
    return false;
  if (path !== "a" && path !== "b") return false;
  g.shrinePaths[i] = path;
  g.shrineUpgradeOffers = g.shrineUpgradeOffers.filter((idx) => idx !== i);
  g.emit({ type: "shrinePathChosen", shrineIndex: i, path });
  return true;
}
export function connect(g: Game, i: number) {
  const l = g.link;
  if (
    !shrines[i] ||
    g.phase !== "battle" ||
    g.offers.length ||
    g.silence > 0 ||
    g.shrineSilenceTimer > 0 ||
    l.cooldown > 0
  )
    return false;
  l.strength = l.index === i ? tuning.repeat : 1;
  l.index = i;
  const chronoCd = g.spec === "chronomancer" ? 0.85 : 1;
  l.cooldown = Math.max(
    1,
    (tuning.cooldown - (g.has(30) ? 3 : 0)) *
      chronoCd *
      (g.campaignShrineCdMult ?? 1),
  );
  if (g.waveMod === "storm") l.cooldown = Math.max(1, l.cooldown * 0.7);
  const chronoDur = g.spec === "chronomancer" && g.specPath === "b" ? 1.5 : 0;
  l.remaining = tuning.duration + (g.has(30) ? 2 : 0) + chronoDur;
  l.next = 0.05;
  l.echoed = false;
  l.uses++;
  l.marks |= 1 << i;
  g.soulLinkExtended = 0;
  grantShrineXp(g, i, 1);
  g.signal("link");
  if (l.marks === 7) {
    l.marks = 0;
    l.sets++;
    track(g, "sets");
    const tierDef =
      TRIPLE_SEAL_TIERS[Math.min(TRIPLE_SEAL_TIERS.length - 1, l.sets - 1)];
    // Preserve Set 1 exact 12% barrier (shrines.test.ts), scale Set 2 -> 18%, Set 3+ -> 24%
    const pct = l.sets === 1 ? 0.12 : l.sets === 2 ? 0.18 : 0.24;
    const gain = Math.min(
      Math.max(0, g.maxBarrier - g.barrier),
      Math.ceil(g.max * pct),
    );
    g.barrier += gain;
    if (l.sets === 2) g.burst = Math.max(0, g.burst - 1.5);
    else if (l.sets >= 3) {
      g.burst = Math.max(0, g.burst - 3.0);
      for (const b of g.mobs.active) {
        if (!b.live) continue;
        g.applyFreeze(b, tierDef.stunSec);
        g.hit(b, g.damage * 1.4 * tierDef.damageMult, false, true);
      }
    }
    if (g.has(32)) g.resonanceBuff = 6;
    if (g.has(30) && g.has(32)) {
      for (const b of g.mobs.active) if (b.live) g.applyFreeze(b, 1.2);
    }
    g.signal("resonance", undefined, gain);
  }
  return true;
}
function strike(g: Game, b: Body, mult: number, isEcho = false) {
  const l = g.link,
    idx = l.index as 0 | 1 | 2,
    lvl = g.shrineLevels[idx] ?? 0,
    path = g.shrinePaths[idx] ?? "",
    rateScale = 1 + Math.max(0, g.rate - tower.rate) * 0.14,
    bossMult =
      b.kind === "boss"
        ? 1 + g.bonus(8) + (g.has(19) ? 0.5 : 0) + g.campaignRelicBossDmgPct
        : b.elite
          ? 1 + g.campaignRelicBossDmgPct
          : 1,
    critBoost = isEcho
      ? 1 +
        Math.min(1, g.rawChance) *
          0.5 *
          (tower.critMult -
            1 +
            g.bonus(5) +
            Number(g.has(18)) +
            g.campaignRelicCritMult)
      : 1,
    soulEchoBoost =
      isEcho && g.spec === "soulbinder" && g.specPath === "b" ? 1.25 : 1,
    pathPower =
      idx === 0 && path === "a" ? 1 + 0.2 * Math.max(1, lvl) : 1,
    power =
      g.damage *
      l.strength *
      (g.hasGearPerk(0) ? 1.15 : 1) *
      rateScale *
      bossMult *
      critBoost *
      soulEchoBoost *
      pathPower;
  if (idx === 0 && path === "b") {
    g.applyFreeze(b, 0.65);
  }
  if (idx === 1) {
    const sunBurn = path === "a";
    b.scorch = Math.max(b.scorch, power * (sunBurn ? 0.22 : 0.16));
    b.embers = Math.max(b.embers, sunBurn ? 12 : 4);
    if (path === "b" && isEcho) {
      for (const o of g.grid.query(b.x, b.y, 110)) {
        if (o !== b && o.live) {
          g.hit(o, power * 0.75, false, true);
        }
      }
    }
  }
  if (idx === 2) {
    b.slow = Math.max(b.slow, 2 * l.strength);
    if (path === "a") b.brittle = Math.max(b.brittle, 3.0);
    if (path === "b") b.dilation = Math.max(b.dilation, 3.5);
  }
  const before = b.hp + b.armor;
  g.hit(b, power * mult, false, true);
  const dealt = Math.max(0, before - (b.hp + b.armor));
  if (dealt > 0) recordOutgoingDamage(g.analytics, g.clock, dealt, "shrine", idx);
}
export function advanceLink(g: Game, dt: number) {
  const l = g.link;
  if (l.remaining <= 0) return;
  const { x, y } = shrines[l.index];
  l.next -= dt;
  if (l.next <= 0.00001) {
    l.next += tuning.interval;
    const len2 = x * x + y * y;
    let first: Body | undefined;
    for (const b of g.grid.query(x / 2, y / 2, 185)) {
      const u = Math.max(0, Math.min(1, (b.x * x + b.y * y) / len2));
      if (
        (b.x - u * x) ** 2 + (b.y - u * y) ** 2 >
        (tuning.lineWidth + b.r) ** 2
      )
        continue;
      first ??= b;
      strike(g, b, l.index === 0 ? 0.52 : 0.35);
    }
    if (l.index === 0 && first) {
      const chainCount = g.shrinePaths[0] === "a" ? 3 : 1;
      const visited = [first.id];
      let origin = first;
      for (let hop = 0; hop < chainCount; hop++) {
        let near: Body | undefined,
          d = 135 ** 2;
        g.grid.forEach(origin.x, origin.y, 135, (b) => {
          const dist = (b.x - origin.x) ** 2 + (b.y - origin.y) ** 2;
          if (!visited.includes(b.id) && dist < d) {
            near = b;
            d = dist;
          }
        });
        if (!near) break;
        visited.push(near.id);
        g.signal("arc", near);
        strike(g, near, 0.7);
        origin = near;
      }
    }
  }
  l.remaining = Math.max(0, l.remaining - dt);
  if (l.remaining < 0.0001) l.remaining = 0;
}
export function echo(g: Game) {
  const l = g.link;
  if (l.remaining <= 0 || l.echoed) return;
  l.echoed = true;
  l.echoes++;
  track(g, "echoes");
  if (g.mode === 6) g.stageEchoes++;
  grantShrineXp(g, l.index, 2);
  if (g.has(30) && g.has(31)) g.burst = Math.max(0, g.burst - 3);
  const { x, y } = shrines[l.index],
    radius = tuning.echoRadius * (g.has(31) ? 1.35 : 1),
    dmgBoost = g.has(31) ? 1.45 : 1,
    stunBonus = l.index === 0 && g.shrinePaths[0] === "b" ? 0.4 : 0;
  g.signal("echo");
  g.grid.rebuild(g.mobs.active);
  let echoHits = 0;
  for (const b of g.grid.query(x, y, radius)) {
    if (!b.live || (b.x - x) ** 2 + (b.y - y) ** 2 > radius ** 2) continue;
    echoHits++;
    if (l.index === 2) {
      if (g.shrinePaths[2] === "a") b.brittle = Math.max(b.brittle, 3.0);
      if (g.shrinePaths[2] === "b") b.dilation = Math.max(b.dilation, 3.5);
      if (b.kind === "boss") {
        if (b.freezeResist <= 0) {
          b.freeze = Math.max(b.freeze, 0.6 * l.strength);
          b.freezeResist = 5.5;
        } else {
          b.slow = Math.max(b.slow, 2.5);
        }
      } else {
        b.freeze = Math.max(b.freeze, 1.5 * l.strength);
      }
    }
    let mult = (l.index === 0 ? 2.5 : 1.6) * dmgBoost;
    if (
      b.kind === "boss" &&
      b.interruptCd <= 0 &&
      (g.has(35) || b.telegraph > 0 || b.special < g.interruptWindow + stunBonus)
    ) {
      const meta = getActiveBossMeta(g, b);
      const skillName =
        b.telegraphSkill ||
        meta.phases[b.bossPhase - 1]?.skillName ||
        getBossAI(g.bossIndex).phases[b.bossPhase - 1].skillName;
      b.special += 2.6;
      b.telegraph = 0;
      b.interruptCd = g.mode === 6 ? 4.0 : 9.0;
      mult *= g.has(35) ? 1.35 : 1.25;
      g.signal("interrupt", b);
      g.signal("breakArmor", b);
      if (g.mode === 6) g.stageBossInterrupts++;
      g.emit({
        type: "bossInterrupt",
        bossIndex: g.bossIndex,
        name: meta.name,
        skillName,
        x: b.x,
        y: b.y,
        bonusDamage: Math.round(g.damage * mult),
      });
      advanceRouteProgress(g, "boss_interrupt", 1);
    }
    if (b.kind === "boss") g.addFeverCharge(12);
    strike(g, b, mult, true);
  }
  if (echoHits > 0) advanceRouteProgress(g, "shrine_echoes", 1);
  triggerFusionEcho(g, x, y, radius);
}
