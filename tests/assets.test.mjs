import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
const root = "public/assets/themes/";
const sources = JSON.parse(readFileSync("tools/webp-sources.json", "utf8"));
const slots = readdirSync(root).flatMap((t) =>
  readdirSync(root + t)
    .filter((k) => existsSync(`${root}${t}/${k}/sheet.png`))
    .map((k) => `${t}/${k}`),
);
it("embeds a webp made from the current png of every atlas", () => {
  expect(slots.length).toBeGreaterThan(200);
  for (const slot of slots) {
    expect(existsSync(`${root}${slot}/sheet.webp`), slot).toBe(true);
    const hash = createHash("sha256").update(readFileSync(`${root}${slot}/sheet.png`)).digest("hex");
    expect(sources[slot], slot).toBe(hash.slice(0, 16));
  }
});
it("walks every creature with eight frames in every theme", () => {
  const keys = ["swarm", "tank", "ranged", "dasher", "splitter", "shielder", "ally0", "ally1", ...Array.from({ length: 10 }, (_, i) => "boss" + i)];
  for (const theme of readdirSync(root))
    for (const key of keys) {
      const atlas = JSON.parse(readFileSync(`${root}${theme}/${key}/atlas.json`, "utf8"));
      expect(atlas.animations.default, theme + "/" + key).toHaveLength(8);
    }
});
it("gives every tower four stages, a glow, a ring and six barrel poses", () => {
  const want = { tower: 4, towerglow: 4, rotor: 4, turret: 6 };
  for (const theme of readdirSync(root)) {
    const { assets } = JSON.parse(readFileSync(`${root}${theme}/theme.json`, "utf8"));
    for (const [slot, n] of Object.entries(want)) {
      expect(assets[slot], theme).toBe(slot + "/atlas.json");
      const atlas = JSON.parse(readFileSync(`${root}${theme}/${slot}/atlas.json`, "utf8"));
      expect([atlas.animations.default.length, atlas.meta.stages, atlas.meta.fps], theme + "/" + slot).toEqual([n, n, 1]);
    }
  }
});
