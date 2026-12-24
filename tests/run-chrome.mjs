// Bütün Chrome testlerini sırayla çalıştırır; biri kalsa da diğerleri denenir.
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
const only = process.argv.slice(2);
const all = readdirSync("tests").filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && f !== "run-chrome.mjs");
const failed = [];
for (const file of all.filter((f) => !only.length || only.includes(f.slice(0, -4)))) {
  const from = Date.now();
  const { status } = spawnSync(process.execPath, ["tests/" + file], { stdio: ["ignore", "ignore", "inherit"], timeout: 420000 });
  console.log((status === 0 ? "geçti " : "KALDI ") + file + " " + Math.round((Date.now() - from) / 1000) + " sn");
  if (status !== 0) failed.push(file);
}
if (failed.length) {
  console.error("Kalan testler: " + failed.join(", "));
  process.exit(1);
}
