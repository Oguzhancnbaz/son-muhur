import { existsSync, readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({
  base: "./",
  appType: "mpa",
  define: {
    __AMBIENCE__: JSON.stringify(Object.fromEntries(
      readdirSync("public/assets/audio").filter(name=>name.endsWith(".mp3") &&
        readdirSync("public/assets/themes").some(id =>
          Object.values(JSON.parse(readFileSync("public/assets/themes/"+id+"/theme.json","utf8")).audio).includes("../../audio/"+name)
        )).map(name=>[
        "../../audio/"+name,readFileSync("public/assets/audio/"+name).toString("base64")
      ])
    )),
    __FLOW__: JSON.stringify(
      Object.fromEntries(
        readdirSync("public/assets/themes").flatMap(id =>
        readdirSync("public/assets/themes/"+id).flatMap((key) => {
          const base = "assets/themes/"+id+"/" + key + "/";
          const path = "public/" + base;
          if (
            !existsSync(path + "atlas.json") ||
            !existsSync(path + "sheet.png")
          )
            return [];
          // Tek dosya küçük kalsın diye varsa webp gömülür (tools/make_webp.py).
          const webp = existsSync(path + "sheet.webp");
          return [
            [
              "./" + base + "atlas.json",
              {
                json: JSON.parse(readFileSync(path + "atlas.json", "utf8")),
                png:
                  "data:image/" + (webp ? "webp" : "png") + ";base64," +
                  readFileSync(path + (webp ? "sheet.webp" : "sheet.png")).toString("base64"),
              },
            ],
          ];
        })),
      ),
    ),
    __THEMES__: JSON.stringify(
      [
        "obsidian_arcane",
        "neon_core",
        "ancient_ink",
        "ember",
        "winter",
        "grove",
        "cosmos",
        "brass",
        "moon",
      ].map((k) =>
        JSON.parse(
          readFileSync("public/assets/themes/" + k + "/theme.json", "utf8"),
        ),
      ),
    ),
  },
  plugins: [{
    name: "embed-orchestral-score",
    transformIndexHtml() {
      return readdirSync("public/assets/score").filter(name=>name.endsWith(".mp3")).map(name=>({
        tag:"script", attrs:{type:"application/octet-stream",id:"score-"+name.slice(0,-4)},
        children:readFileSync("public/assets/score/"+name).toString("base64"),
        injectTo:"body" as const,
      }));
    },
  },viteSingleFile()],
  build: {
    target: "es2022",
    cssCodeSplit: false,
    copyPublicDir: true,
    reportCompressedSize: false,
  },
});
