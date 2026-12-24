import { REALMS, type RealmDef } from "../data/realms";
import { getV9Archetype } from "../data/v9Enemies";
import type { Kind } from "../entities";

// Sonsuz mod: 21. dalgadan itibaren her on dalgada bir başka krallık saldırır.
// İlk 20 dalga bilerek değişmez; daha erken akın yeni oyuncuyu çok zorluyordu.
export const INCURSION_START = 21;
export const INCURSION_LENGTH = 10;
const SHARE = 4; // her dört düşmandan biri krallığa özgü
const ELITE_STEPS = [3, 7];

const rosters: Record<string, readonly string[]> = {
  r1: ["bulwark", "decoy"],
  r2: ["healer", "stalker", "spore_bearer"],
  r3: ["frost_warden", "bulwark", "interceptor"],
  r4: ["burrower", "phoenix_imp"],
  r5: ["interceptor", "haste_totem", "gear_drone"],
  r6: ["summoner", "shrine_leech", "void_blink"],
  r7: ["frost_warden", "phoenix_imp", "gear_drone", "void_blink", "healer"],
};

export type Incursion = { realm: RealmDef; step: number };

export function incursionAt(mode: number, wave: number): Incursion | null {
  if (mode !== 1 || wave < INCURSION_START) return null;
  const n = wave - INCURSION_START;
  return {
    realm: REALMS[Math.floor(n / INCURSION_LENGTH) % REALMS.length],
    step: (n % INCURSION_LENGTH) + 1,
  };
}

// Sırayı yerinde krallık düşmanlarıyla değiştirir; düşman sayısı aynı kalır.
export function applyIncursion(order: Kind[], { realm, step }: Incursion) {
  const roster = rosters[realm.id],
    archetypes = order.map(() => "");
  let picked = 0;
  order.forEach((kind, i) => {
    if (kind === "boss") {
      if (step === INCURSION_LENGTH) archetypes[i] = realm.bossId;
    } else if (i % SHARE === SHARE - 1)
      archetypes[i] = roster[picked++ % roster.length];
  });
  if (ELITE_STEPS.includes(step))
    archetypes[Math.floor(order.length / 2)] = realm.eliteGuardianId;
  archetypes.forEach((id, i) => {
    const def = order[i] === "boss" ? undefined : getV9Archetype(id);
    if (def) order[i] = def.baseKind;
  });
  return archetypes;
}
