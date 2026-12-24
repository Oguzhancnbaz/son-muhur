import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("INVALID_OPERATION"))
      errors.push(m.text());
  });
  await p.addInitScript(() => {
    const textures = new Set(),
      gl = WebGL2RenderingContext.prototype;
    const make = gl.createTexture,
      del = gl.deleteTexture;
    gl.createTexture = function () {
      const t = make.call(this);
      textures.add(t);
      return t;
    };
    gl.deleteTexture = function (t) {
      textures.delete(t);
      return del.call(this, t);
    };
    window.count = () => textures.size;
  });
  await p.goto(pathToFileURL("dist/index.html").href);
  const click = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click();
  await click("settings");
  await p.locator(".dev-tools > summary").click();
  await click("dev");
  await click("stress");
  await p.waitForTimeout(2000);
  const info = () =>
    p.evaluate(() => [
      document.getElementById("stats").textContent,
      window.count(),
      performance.memory?.usedJSHeapSize,
    ]);
  console.log("start", await info());
  const result = await p.evaluate(async () => {
    const samples = [];
    let last = performance.now(),
      start = last;
    while (last - start < 4800) {
      const now = await new Promise(requestAnimationFrame);
      samples.push(now - last);
      last = now;
    }
    const c = document.querySelector("canvas").getContext("webgl2");
    const r = c.getExtension("WEBGL_debug_renderer_info");
    return {
      gpu: r ? c.getParameter(r.UNMASKED_RENDERER_WEBGL) : "n/a",
      fps: (1000 * samples.length) / (last - start),
      p95: samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.95)],
    };
  });
  console.log(result);
  await p.screenshot({ path: "../stress.png" });
  const counts = [];
  for (let i = 1; i <= 20; i++) {
    await p.evaluate((i) => {
      const a = (k) => document.querySelector('[data-act="' + k + '"]').click();
      a("themes");
      a("theme" + (i % 3));
    }, i);
    await p.waitForTimeout(735);
    if (i % 4 === 0) {
      const v = await info();
      console.log(i, v);
      counts.push(v[1]);
    }
  }
  await p.waitForTimeout(1800);
  console.log("final", await info(), errors.slice(0, 3));
  assert.equal(errors.length, 0);
  assert.ok(Math.max(...counts) - Math.min(...counts) < 10);
  assert.ok((await info())[0].includes("340 düşman"));
} finally {
  await browser.close();
}
