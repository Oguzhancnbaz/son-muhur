import { describe, expect, it } from "vitest";
import { Game, fresh } from "../src/core/game";
import { migrateSave, pack, resume } from "../src/core/checkpoint";
import { validateCheckpoint } from "../src/core/saveManager";
import {
  claimQuest, cleanLegend, CHEST_REWARD, freshLegend, QUESTS, questAt, setQuestTier, swapPrice, swapQuest, track,
} from "../src/core/legend";
import { chooseRoad, powerStats, towerRank, troopKill, troopPower, troopRank, waveMastery } from "../src/core/mastery";
import { nemesisReward, NEMESIS_HP } from "../src/core/nemesis";
import { ghostAt, RIFTS, RIFT_WAVES, riftOf, twistOf, weekOf } from "../src/core/rift";
import { MAX_LEVEL, TOWER_POWERS } from "../src/data/towerPowers";
import { SOLDIERS } from "../src/data/soldiers";

const seeded = (g: Game, seed = 5) => {
  let s = seed;
  g.drawRandom = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
};
const run = (mode = 0, tower = "", save = fresh()) => {
  const g = new Game(save);
  seeded(g);
  g.mode = mode;
  g.towerId = tower;
  g.start(false, mode === 7 ? undefined : 7);
  return g;
};
/** Seçimleri kendisi yapan basit oyuncu; kule ölümsüz tutulabilir. */
const play = (g: Game, waves: number, immortal = true) => {
  for (let i = 0; i < 60 * 1500 && g.wave <= waves && g.life > 0 && (g.phase === "battle" || g.phase === "break"); i++) {
    if (g.offers.length) g.pick(g.offers[0]);
    if (g.specOffers.length) g.pickSpecialization(g.specOffers[0]);
    if (i % 20 === 0) for (const k of [0, 1, 4, 5]) g.buy(k);
    if (immortal) g.life = g.max;
    g.tick(1 / 60);
  }
};

describe("kayıt", () => {
  it("eski kayıt boş ilerlemeyle açılır, bozuk değerler temizlenir", () => {
    const old = migrateSave({ crystals: 40, best: 9 });
    expect(old.crystals).toBe(40);
    expect(old.legend).toEqual(freshLegend());
    const dirty = cleanLegend({
      quests: { tier: 9, done: -3, slots: [{ n: "x", tier: 1, have: 4 }] },
      towers: { ember: 55, "<b>": 3, winter: NaN },
      paths: { ember: "c", moon: "b" },
      troops: { ember: [3, -1], grove: 7 },
      nemeses: [{ id: "classic_0", name: "Taş", losses: 0, wound: 9, wave: -1 }, { id: 4 }, null],
      rift: { scores: [1, 2, 3], times: [5] },
      read: ["r1_s01", "r1_s01", 5],
    });
    expect(dirty.quests.tier).toBe(2);
    expect(dirty.quests.done).toBe(0);
    expect(dirty.quests.slots).toHaveLength(3);
    expect(dirty.towers).toEqual({ ember: 55 });
    expect(dirty.paths).toEqual({ moon: "b" });
    expect(dirty.troops).toEqual({ ember: [3, 0] });
    expect(dirty.nemeses).toEqual([{ id: "classic_0", name: "Taş", losses: 1, wound: 0.3, wave: 1 }]);
    expect(dirty.rift.scores).toEqual([1]);
    expect(dirty.read).toEqual(["r1_s01"]);
    expect(cleanLegend(JSON.parse(JSON.stringify(dirty)))).toEqual(dirty);
  });
  it("tur kaydı kuleyi, yetenek sayaçlarını ve yarık puanını geri yükler", () => {
    const g = run(7, "winter");
    play(g, 3);
    const cp = JSON.parse(JSON.stringify(pack(g)));
    expect(validateCheckpoint(cp)).toBeTruthy();
    expect(cp.fields.powerCache).toBeUndefined();
    const h = new Game(fresh());
    h.towerId = "ember";
    expect(resume(h, cp)).toBe(true);
    expect([h.towerId, h.riftScore, h.riftWeek, h.riftScores]).toEqual([g.towerId, g.riftScore, g.riftWeek, g.riftScores]);
    delete cp.fields.towerId;
    h.towerId = "ember";
    resume(h, cp);
    expect(h.towerId).toBe("");
  });
});

describe("görevler", () => {
  it("yuvalar farklı ölçülere bakar ve her hedef giderek zorlaşır", () => {
    const seen = QUESTS.map((pool) => pool.map((q) => q.metric));
    expect(new Set(seen.flat()).size).toBe(seen.flat().length);
    for (const q of QUESTS.flat()) expect(q.goal[0] < q.goal[1] && q.goal[1] < q.goal[2]).toBe(true);
  });
  it("ilerler, bir kez haber verir, ödül bir kez alınır, beşincide sandık gelir", () => {
    const g = run();
    const l = g.save.legend;
    let done = 0;
    g.onEvent((e) => e.type === "questDone" && done++);
    track(g, "kills", 149);
    expect(claimQuest(l, 0)).toBeNull();
    track(g, "kills", 5);
    track(g, "kills", 5);
    expect(done).toBe(1);
    expect(claimQuest(l, 0)).toEqual({ crystals: 30, chest: false });
    expect(claimQuest(l, 0)).toBeNull();
    l.quests.done = 4;
    l.quests.slots[1].have = 999;
    expect(claimQuest(l, 1)).toEqual({ crystals: 30 + CHEST_REWARD, chest: true });
  });
  it("tek seferlik görev birikmez, element görevi yalnızca kendi elementini sayar", () => {
    const g = run();
    const l = g.save.legend;
    l.quests.slots[2] = { n: 0, tier: 0, have: 0 };
    track(g, "sefer", 5);
    track(g, "sefer", 5);
    expect(questAt(l, 2).have).toBe(5);
    l.quests.slots[2] = { n: 7, tier: 0, have: 0 };
    expect(questAt(l, 2).element).toBe(1);
    g.element = 0;
    track(g, "elementWaves");
    expect(questAt(l, 2).have).toBe(0);
    g.element = 1;
    track(g, "elementWaves");
    expect(questAt(l, 2).have).toBe(1);
  });
  it("zorluk başlanmış görevi bozmaz, günün ilk değişimi bedava", () => {
    const l = freshLegend();
    l.quests.slots[0].have = 10;
    setQuestTier(l, 2);
    expect(l.quests.slots.map((s) => s.tier)).toEqual([0, 2, 2]);
    expect(swapPrice(l, 20261223)).toBe(0);
    swapQuest(l, 0, 20261223);
    expect(l.quests.slots[0]).toEqual({ n: 1, tier: 2, have: 0 });
    expect(swapPrice(l, 20261223)).toBeGreaterThan(0);
    expect(swapPrice(l, 20261224)).toBe(0);
  });
  it("Serbest mod ve yük testi ilerleme vermez", () => {
    const g = run(5, "ember");
    play(g, 4);
    expect(g.save.legend).toEqual(freshLegend());
  });
});

describe("kule ustalığı", () => {
  it("dokuz kulenin yeteneği ve iki farklı yolu var", () => {
    expect(Object.keys(TOWER_POWERS).sort()).toEqual(Object.keys(SOLDIERS).sort());
    for (const id of Object.keys(TOWER_POWERS)) {
      const l = freshLegend();
      l.towers[id] = 1e6;
      const base = powerStats(l, id);
      l.paths[id] = "a";
      const a = powerStats(l, id);
      l.paths[id] = "b";
      const b = powerStats(l, id);
      expect(a).not.toEqual(base);
      expect(b).not.toEqual(base);
      expect(a).not.toEqual(b);
      expect(towerRank(l, id).level).toBe(MAX_LEVEL);
    }
  });
  it("her yetenek savaşta gerçekten çalışır", () => {
    for (const id of Object.keys(TOWER_POWERS)) {
      const g = run(0, id);
      let fired = 0;
      g.onEvent((e) => e.type === "towerPower" && fired++);
      if (id === "moon") {
        g.life = g.max;
        const calm = g.damage;
        g.life = Math.floor(g.max * 0.3);
        expect(g.damage).toBeGreaterThan(calm * 1.1);
      } else if (id === "neon_core") {
        const cold = g.rate;
        g.powerHeat = 1;
        expect(g.rate).toBeCloseTo(cold * 1.12, 5);
      } else {
        play(g, 5);
        expect(fired, id).toBeGreaterThan(0);
      }
    }
  });
  it("tek uzun tur ustalığı bitirmez: sınırdan sonra deneyim yavaşlar", () => {
    const g = run(1, "ember");
    g.wave = 60;
    waveMastery(g, false);
    const full = g.towerGain;
    g.towerGain = 120;
    waveMastery(g, false);
    expect(g.towerGain - 120).toBe(Math.ceil(full / 4));
    g.troopGain = [100, 0];
    troopKill(g, 0);
    expect(g.troopGain[0]).toBe(100);
    troopKill(g, 1);
    expect(g.troopGain[1]).toBe(1);
  });
  it("her seviye kuleye küçük, kalıcı hasar verir; usta kulede %18", () => {
    const calm = run(0, "winter").damage,
      save = fresh();
    save.legend.towers.winter = 1e6;
    expect(run(0, "winter", save).damage / calm).toBeCloseTo(1.18, 5);
    expect(run(4, "winter", save).damage).toBe(run(4, "winter").damage);
  });
  it("yol dördüncü seviyede açılır; Günlük, Çetin ve Yarık'ta yetenek kapalıdır", () => {
    const g = run(0, "moon");
    expect(chooseRoad(g, "moon", "a")).toBe(false);
    g.save.legend.towers.moon = 30 + 60 + 90;
    expect(chooseRoad(g, "moon", "a")).toBe(true);
    for (const mode of [3, 4, 7]) {
      const f = run(mode, "moon", g.save);
      f.life = f.max;
      const calm = f.damage;
      f.life = 1;
      expect(f.damage).toBe(calm);
      play(f, 2);
      expect(f.towerGain).toBe(0);
    }
  });
  it("dalgalar kuleye, savaşan asker de kendine deneyim yazar", () => {
    const g = run(0, "ember");
    g.gold = 500;
    g.hire(0);
    play(g, 5);
    const l = g.save.legend;
    expect(g.towerGain).toBeGreaterThan(10);
    expect(l.towers.ember).toBe(g.towerGain);
    expect(l.troops.ember[0]).toBeGreaterThanOrEqual(10);
    expect(l.troops.ember[1]).toBe(0);
    expect(l.troops.winter).toBeUndefined();
    expect(troopRank(l, "ember", 1).level).toBe(1);
    expect(troopPower(MAX_LEVEL)).toBeLessThan(1.3);
  });
});

describe("ezeli düşman", () => {
  const lose = (g: Game) => {
    play(g, 4);
    for (let i = 0; i < 60 * 120 && !g.boss; i++) {
      if (g.offers.length) g.pick(g.offers[0]);
      g.life = g.max;
      g.tick(1 / 60);
    }
    g.boss!.hp = Math.floor(g.boss!.max / 2);
    g.life = 1;
    g.barrier = 0;
    g.hurt(9999, "test");
  };
  it("seni yenen boss geri döner, yaralı başlar, yenilince kupa ve ödül bırakır", () => {
    const g = run();
    lose(g);
    expect(g.phase).toBe("lost");
    const n = g.save.legend.nemeses[0];
    expect(n.losses).toBe(1);
    expect(n.wound).toBeCloseTo(0.175, 1);
    for (const seed of [1, 2, 3]) {
      const h = new Game(g.save);
      seeded(h, seed);
      h.start(false, seed);
      expect("classic_" + h.bossOrder[0]).toBe(n.id);
      for (let i = 0; i < 60 * 900 && !h.boss; i++) {
        if (h.offers.length) h.pick(h.offers[0]);
        h.life = h.max;
        h.tick(1 / 60);
      }
      const b = h.boss!;
      expect(b.nemesis).toBe(1);
      expect(b.hp / b.max).toBeLessThan(0.9);
      if (seed < 3) continue;
      const before = h.save.crystals;
      h.hit(b, 1e9);
      expect(h.save.legend.nemeses).toHaveLength(0);
      expect(h.save.legend.trophies[n.id]).toBe(1);
      expect(h.save.crystals - before).toBeGreaterThanOrEqual(nemesisReward(1));
    }
    expect(NEMESIS_HP).toBeLessThan(1.2);
  });
  it("aynı boss ikinci kez yenerse güçlenen unvanı artar; Günlük'te ezeli düşman çıkmaz", () => {
    const g = run();
    lose(g);
    const h = new Game(g.save);
    seeded(h);
    h.start(false, 9);
    lose(h);
    expect(g.save.legend.nemeses).toHaveLength(1);
    expect(g.save.legend.nemeses[0].losses).toBe(2);
    const d = run(3, "", g.save);
    lose(d);
    expect(g.save.legend.nemeses[0].losses).toBe(2);
  });
});

describe("haftalık yarık", () => {
  it("hafta pazartesi değişir ve kural sırayla döner", () => {
    const mon = Date.UTC(2026, 11, 21);
    expect(weekOf(mon - 1)).toBe(weekOf(mon) - 1);
    expect(weekOf(mon + 6 * 864e5)).toBe(weekOf(mon));
    const week = weekOf(mon);
    expect(new Set(RIFTS.map((_, i) => twistOf(week + i).name)).size).toBe(RIFTS.length);
  });
  it("aynı hafta aynı turu verir, kalıcı güç etkilemez", () => {
    const strong = fresh();
    strong.levels.fill(5);
    const a = run(7, "ember"),
      b = run(7, "winter", strong);
    expect(a.limit).toBe(RIFT_WAVES);
    expect([a.max, a.damage, a.order.length, a.bossOrder]).toEqual([b.max, b.damage, b.order.length, b.bossOrder]);
    play(a, 4);
    play(b, 4);
    expect(a.riftScores).toEqual(b.riftScores);
  });
  it("her haftanın kuralı oynanabilir bir tur kurar", () => {
    for (let i = 0; i < RIFTS.length; i++) {
      const g = run(7);
      g.riftWeek = i;
      g.wave = 0;
      g.phase = "break";
      g.next();
      expect(g.order.length, RIFTS[i].name).toBeGreaterThan(3);
      expect(g.damage > 0 && g.rate > 0).toBe(true);
    }
  });
  it("en iyi tur hayalet olur, haftalık ödül bir kez verilir, tema rekorunu etkilemez", () => {
    const save = fresh(),
      g = run(7, "", save);
    expect(ghostAt(g)).toBeNull();
    play(g, 6);
    g.finish(false);
    const r = riftOf(save.legend, g.riftWeek);
    expect(r.best).toBe(g.riftScore);
    expect(r.scores).toHaveLength(6);
    expect(r.paid).toBe(1);
    expect(save.best).toBe(0);
    const h = run(7, "", save);
    h.clock = r.times[2] + 0.5;
    expect(ghostAt(h)).toMatchObject({ wave: 3, score: r.scores[2] });
    h.finish(false);
    expect(riftOf(save.legend, h.riftWeek)).toMatchObject({ best: r.best, paid: 1 });
    expect(riftOf(save.legend, h.riftWeek + 1).best).toBe(0);
  });
});
