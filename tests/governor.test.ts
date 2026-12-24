import { describe, expect, it } from "vitest";
import { Governor } from "../src/themes/options";

const run = (g: Governor, seconds: number, hz: (g: Governor) => number) => {
  for (let t = 0; t < seconds; ) {
    const dt = 1 / hz(g);
    g.tick(dt);
    t += dt;
  }
};

describe("otomatik grafik kalitesi", () => {
  it("60 Hz ekranda akıcıyken tam kalitede kalır", () => {
    const g = new Governor();
    run(g, 60, () => 60);
    expect([g.step, g.scale, g.effects]).toEqual([0, 1, 1]);
  });
  it("yavaşlayınca önce efektleri, sonra çözünürlüğü azaltır", () => {
    const g = new Governor();
    run(g, 1.3, () => 40);
    expect(g.effects).toBeLessThan(1);
    expect(g.scale).toBe(1);
    run(g, 2.6, () => 45);
    expect(g.scale).toBeLessThan(1);
  });
  it("yoğunluk bitince 60 Hz ekranda da tam kaliteye döner", () => {
    const g = new Governor();
    run(g, 5, (x) => 30 + x.step * 5);
    expect(g.step).toBeGreaterThan(2);
    run(g, 40, () => 60);
    expect(g.step).toBe(0);
  });
  it("taşıyamadığı kaliteyi sürekli deneyip gidip gelmez", () => {
    const g = new Governor();
    let changes = 0,
      last = 0;
    run(g, 300, (x) => {
      if (x.step !== last) changes++;
      last = x.step;
      return x.step >= 2 ? 60 : 45;
    });
    expect(changes).toBeLessThan(20);
  });
  it("çözünürlük kazandırmıyorsa görüntüyü bulandırmaz", () => {
    const g = new Governor();
    run(g, 20, () => 30);
    expect(g.scale).toBe(1);
  });
});
