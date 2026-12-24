import { beforeEach, describe, expect, it } from "vitest";
import { camera, fieldZoom, follow, zoomFor } from "../src/rendering/camera";
import { Game, fresh } from "../src/core/game";

describe("kamera", () => {
  beforeEach(() => void (camera.k = 1));
  it("başlangıç menzilinde eski görüntüyü korur, menzil büyüdükçe uzaklaşır", () => {
    expect(zoomFor(242)).toBe(1);
    expect(zoomFor(200)).toBe(1);
    expect(zoomFor(344)).toBeLessThan(0.85);
    expect(zoomFor(439)).toBeLessThan(zoomFor(344));
    expect(zoomFor(5000)).toBe(0.55);
    expect(zoomFor(439, 390, 844)).toBeGreaterThan(zoomFor(439, 1280, 720));
  });
  it("en büyük menzilde de atış alanı ekrana sığar; doğan düşman 500 menzile kadar görünür", () => {
    for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [844, 390], [1280, 720], [1920, 1080]])
      for (const range of [242, 300, 344, 389, 439, 500, 569]) {
        follow(range, 0, w, h, true);
        expect((range + (range > 500 ? 0 : 45)) * fieldZoom(w, h), `${w}x${h} ${range}`).toBeLessThanOrEqual(Math.min(w, h) / 2);
      }
  });
  it("yumuşak kayar, kare hızından bağımsızdır, hedefte durur", () => {
    follow(439, 1 / 60, 1280, 720);
    expect(camera.k).toBeLessThan(1);
    expect(camera.k).toBeGreaterThan(0.95);
    camera.k = 1;
    for (let i = 0; i < 60; i++) follow(439, 1 / 60, 1280, 720);
    const slow = camera.k;
    camera.k = 1;
    for (let i = 0; i < 30; i++) follow(439, 1 / 30, 1280, 720);
    expect(camera.k).toBeCloseTo(slow, 6);
    for (let i = 0; i < 300; i++) follow(439, 1 / 60, 1280, 720);
    expect(camera.k).toBe(zoomFor(439));
  });
  it("uzaklaşınca dokunma alanı dünyada büyür", () => {
    const g = new Game(fresh());
    g.start(false, 5);
    g.mobs.clear();
    const b = Object.assign(g.enemy("swarm"), { x: 200, y: 0 });
    expect(g.focusTarget(245, 0)).toBe(false);
    expect(g.focusTarget(245, 0, 1 / 0.7)).toBe(true);
    expect(g.focusId).toBe(b.id);
  });
});
