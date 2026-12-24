import type { Game } from "../core/game";

export type TipId = "upgrade" | "shrine" | "pulse" | "hire";
export interface Tip {
  id: TipId;
  text: string;
  /** Parlatılacak düğmenin data-act değeri. */
  act: string;
}
/** İpuçları yalnızca oyunu yeni açan oyuncuya gösterilir. */
export const isNewcomer = (best: number, metaLevels: readonly number[]) =>
  best < 5 && metaLevels.every((n) => !n);

/** Oyuncunun kendiliğinden yaptığı adımlar bir daha anlatılmaz. */
export function learned(g: Game): TipId[] {
  const out: TipId[] = [];
  if (g.levels.some((n) => n > 0)) out.push("upgrade");
  if (g.link.uses > 0) out.push("shrine");
  if (g.burst > 0) out.push("pulse");
  if (g.allies.length > 0) out.push("hire");
  return out;
}

/** Sıradaki tek ipucu: ancak oyuncu o işi o anda yapabiliyorsa görünür. */
export function nextTip(g: Game, seen: readonly string[]): Tip | null {
  if (g.phase !== "battle" || g.stress || g.practice) return null;
  const open = (id: TipId) => !seen.includes(id);
  if (open("upgrade")) {
    let pick = -1;
    g.levels.forEach((level, i) => {
      if (level < g.limitForUpgrade(i) && g.price(i) <= g.gold && (pick < 0 || g.price(i) < g.price(pick))) pick = i;
    });
    if (pick >= 0) return { id: "upgrade", text: "Altının yetti. Parlayan karta dokun, kulen güçlensin", act: "buy" + pick };
  }
  if (open("shrine") && g.link.cooldown <= 0 && g.silence <= 0 && g.mobs.active.length > 0)
    return { id: "shrine", text: "Parlayan sunağa dokun, düşmanları birkaç saniye vursun", act: "shrine0" };
  if (open("pulse") && g.burst <= 0 && g.silence <= 0 && g.mobs.active.filter((b) => Math.hypot(b.x, b.y) < 190).length >= 2)
    return { id: "pulse", text: "Düşman yaklaştı. Şok dalgası çevreni temizler", act: "pulse" };
  if (open("hire") && !g.allies.length && g.troopPrice(0) <= g.gold)
    return { id: "hire", text: "Altının bir askere yetiyor. Kuleni birlikte korur", act: "hire0" };
  return null;
}
