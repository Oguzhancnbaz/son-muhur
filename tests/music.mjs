import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 840 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (msg) => {
    if (msg.text().includes("Müzik yüklenemedi")) errors.push(msg.text());
  });
  await p.addInitScript(() => {
    window.played = [];
    const gain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const bus = gain.call(this);
      const set = bus.gain.setTargetAtTime.bind(bus.gain);
      bus.gain.setTargetAtTime = (value, now, time) => {
        if (time === 0.025) window.master = bus.gain;
        return set(value, now, time);
      };
      return bus;
    };
    addEventListener("score-ready", (e) => window.played.push(e.detail));
  });
  await p.goto(pathToFileURL(process.argv[2] || "dist/index.html").href);
  const act = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click({ timeout: 15000 });
  const pick = (name) => p.locator("#musicPick").selectOption(name);
  const heard = async (name) =>
    p.waitForFunction((id) => window.played.at(-1)?.piece === id, name, {
      timeout: 15000,
    });
  await act("settings");
  await heard("menu");
  await p.waitForFunction(()=>window.master.value>0.1);
  await p.locator('#layer [data-act="sound"]').click();
  await p.waitForFunction(()=>window.master.value<0.0001);
  await p.locator('#layer [data-act="sound"]').click();
  await p.waitForFunction(()=>window.master.value>0.1);
  assert(Math.abs(await p.evaluate(()=>window.played.at(-1).seconds)-30)<.1);
  for(const channel of ["volume","ambience","interfaceVolume"]){
    const control=p.locator("[data-range="+channel+"]");
    await control.press("Home");
    await control.press("ArrowRight");
    assert.equal(await control.inputValue(),"1");
    await control.press("End");
  }
  const cues = await p.evaluate(async () => {
    const c = new OfflineAudioContext(2, 44100, 44100);
    return Promise.all(
      ["victory", "defeat"].map(async (id) => {
        const bytes = Uint8Array.from(
          atob(document.getElementById("score-" + id).textContent),
          (x) => x.charCodeAt(0),
        );
        const b = await c.decodeAudioData(bytes.buffer);
        return b.duration;
      }),
    );
  });
  assert(cues.every((d) => d > 0.1));
  console.log("Result cues", cues);
  const slider = p.locator("[data-range=music]");
  await slider.press("Home");
  await p.waitForFunction(() => window.master.value < 0.0001);
  await slider.press("End");
  await p.waitForFunction(() => window.master.value > 0.9);
  for (const name of ["journey", "town", "loss", "dungeon", "battle", "boss"]) {
    await pick(name);
    await heard(name);
  }
  await pick("off");
  await p.waitForFunction(() => window.master.value < 0.0001);
  await pick("auto");
  await heard("menu");
  await act("close");
  await act("start");
  await heard("explore");
  await act("settings");
  await pick("battle");
  await heard("battle");
  await p.waitForTimeout(300);
  await p.screenshot({ path: "../music-menu.png" });
  const results = await p.evaluate(() => window.played);
  assert(results.every((t) => t.seconds > 5));
  assert(
    results
      .filter((t) => ["boss", "battle"].includes(t.piece))
      .every((t) => t.layers === 2),
  );
  console.log(
    results.map(
      (t) => t.piece + " " + Math.round(t.seconds) + "s x" + t.layers,
    ),
  );
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("son-muhur:1")).prefs.track,
    ),
    "battle",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
