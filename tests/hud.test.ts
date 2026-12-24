import { describe, expect, it } from "vitest";
import { shortNumber } from "../src/core/numbers";
import { Game, fresh } from "../src/core/game";
import { isNewcomer, learned, nextTip } from "../src/ui/coach";
import { Effects } from "../src/vfx/fx";
import type { Body } from "../src/entities";

describe("büyük sayılar", () => {
  it("küçük sayıya dokunmaz, büyüğü üç haneye indirir", () => {
    expect(shortNumber(9999)).toBe("9999");
    expect(shortNumber(12345)).toBe("12,3B");
    expect(shortNumber(16849994)).toBe("16,8Mn");
    expect(shortNumber(1050000)).toBe("1,05Mn");
    expect(shortNumber(2_000_000_000, 10000, " ")).toBe("2 Mr");
    expect(shortNumber(99999, 100000)).toBe("99999");
  });
  it("sınırda birim atlamaz ve bozuk değerde çökmez", () => {
    expect(shortNumber(999999)).toBe("999B");
    expect(shortNumber(Infinity)).toBe("Infinity");
  });
});

describe("hasar sayıları", () => {
  const foe = (id: number, x = 0) => ({ id, x, y: 0, r: 10 }) as Body;
  const texts = (fx: Effects) => fx.pool.active.filter((f) => f.live && f.type === "text");
  it("aynı düşmana gelen hızlı vuruşlar toplanır, kritik ayrı kalır", () => {
    const fx = new Effects();
    fx.damage(foe(1), 40, false);
    fx.damage(foe(1), 60, false);
    fx.damage(foe(1), 500, true);
    expect(texts(fx).map((f) => f.value).sort()).toEqual(["100", "✦500"].sort());
  });
  it("kalabalıkta sıradan sayılar seyrelir, kritikler kalır", () => {
    const fx = new Effects();
    for (let i = 0; i < 20; i++) fx.damage(foe(i, i), 10, false);
    expect(texts(fx).length).toBe(2);
    fx.damage(foe(50), 900, true);
    expect(texts(fx).length).toBe(3);
  });
  it("yalnızca çizilebilen harfleri kullanır", () => {
    for (const n of [5, 12345, 7e6, 3e9, 8e12]) expect(shortNumber(n)).toMatch(/^[0-9,BMnrT]+$/);
  });
});

describe("yeni oyuncu ipuçları", () => {
  const battle = () => {
    const g = new Game(fresh());
    g.start(false, 5);
    g.phase = "battle";
    return g;
  };
  it("yalnızca yeni oyuncuya açılır", () => {
    expect(isNewcomer(0, [0, 0])).toBe(true);
    expect(isNewcomer(5, [0, 0])).toBe(false);
    expect(isNewcomer(0, [1, 0])).toBe(false);
  });
  it("altın yetince en ucuz yükseltmeyi gösterir, alınınca susar", () => {
    const g = battle();
    g.gold = 0;
    expect(nextTip(g, ["shrine", "pulse", "hire"])).toBeNull();
    g.gold = 19;
    const tip = nextTip(g, []);
    expect(tip?.id).toBe("upgrade");
    const i = Number(tip!.act.slice(3));
    expect(g.price(i)).toBe(Math.min(...g.levels.map((_, k) => g.price(k))));
    g.buy(i);
    expect(learned(g)).toContain("upgrade");
    g.gold = 0;
    expect(nextTip(g, learned(g))?.id).not.toBe("upgrade");
  });
  it("savaş dışında ve yük testinde görünmez", () => {
    const g = battle();
    g.gold = 999;
    g.phase = "break";
    expect(nextTip(g, [])).toBeNull();
    g.phase = "battle";
    g.stress = true;
    expect(nextTip(g, [])).toBeNull();
  });
});

describe("tuş simgeleri", () => {
  it("her ipucunun simgesi var ve dokunmatikte klavye tuşu görünmez", async () => {
    const { guideView, key, promptIcon } = await import("../src/ui/keys");
    for (const act of ["buy0", "shrine0", "shrine1", "shrine2", "pulse", "hire0", "hire1", "next"]) {
      expect(promptIcon(act, false)).toContain("<svg viewBox");
      expect(promptIcon(act, true)).toBe(key("tap"));
    }
    expect(promptIcon("shrine0", false)).toBe(key("q"));
    expect(guideView(false).match(/<svg/g)!.length).toBe(15);
    expect(guideView(true)).not.toContain("<svg");
  });
});
