import { describe, it, expect } from "vitest";
import { chooseMusic, trackNames } from "../src/audio/score";
describe("Son Mühür music director", () => {
  it("keeps music going between waves and ramps to the finale", () => {
    for (let wave = 1; wave <= 20; wave++) {
      const expected =
        wave === 20
          ? "boss"
          : wave >= 10
            ? "battle"
            : wave >= 5
              ? "dungeon"
              : "explore";
      for (const phase of ["battle", "break"])
        expect(chooseMusic("auto", phase, wave, false)).toBe(expected);
      expect(chooseMusic("auto", "battle", wave, true)).toBe("boss");
    }
  });
  it("honours manual music and silent mode across scenes", () => {
    for (const name of Object.keys(trackNames))
      for (const phase of ["menu", "battle", "break", "won", "lost"])
        expect(chooseMusic(name, phase, 20, true)).toBe(name);
    expect(chooseMusic("off", "battle", 20, true)).toBe("");
  });
  it("selects the correct end cue even during a boss encounter", () => {
    expect(chooseMusic("auto", "won", 20, true)).toBe("victory");
    expect(chooseMusic("auto", "lost", 20, true)).toBe("defeat");
    expect(chooseMusic("auto", "menu", 0, false)).toBe("menu");
  });
});
