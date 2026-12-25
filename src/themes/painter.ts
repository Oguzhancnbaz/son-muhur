import type { Theme } from "./theme";
import { handheld } from "./options";
import { Texture } from "pixi.js";
const pi = Math.PI,
  tau = 2 * pi;
type Paint = string | CanvasGradient;
const cache = new Map<string, Record<string, Texture>>();
export function paint(t: Theme) {
  const cached = cache.get(t.id);
  if (cached) return cached;
  const { primary: p, accent: a, pattern, bg } = t.vfx,
    ink = pattern === "paper",
    cy = pattern === "grid",
    N = t.geometry.sides;
  const metal = ink ? "#839198" : cy ? p : "#d8b073",
    hi = ink ? "#d0cacf" : cy ? "#c1fdff" : "#fff1bc",
    shade = ink ? "#424856" : cy ? "#103960" : "#494065",
    dark = ink ? "#16161f" : "#0a0915",
    light = ink ? a : p;
  let c: CanvasRenderingContext2D,
    seed = 389;
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const out: Record<string, Texture> = {};
  function art(name: string, size: number, units: number, fn: () => void) {
    const el = document.createElement("canvas");
    el.width = el.height = size;
    // Telefonda çizim ana bellekte kalır; yoksa her dokunun ikinci kopyası grafik belleğini doldurur.
    c = el.getContext("2d", { willReadFrequently: handheld })!;
    c.translate(size / 2, size / 2);
    c.scale(size / units, size / units);
    c.lineJoin = "round";
    c.lineCap = "round";
    fn();
    out[name] = Texture.from(el, true);
    out[name].source.autoGenerateMipmaps = true;
  }
  function path(v: number[], fill?: Paint, stroke?: Paint, w = 1) {
    c.beginPath();
    for (let i = 0; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w * (0.8 + 0.2 * t.geometry.stroke);
      c.stroke();
    }
  }
  function ring(
    r: number,
    s: Paint,
    w = 1,
    x = 0,
    y = 0,
    fill?: Paint,
    start = 0,
    end = tau,
  ) {
    c.beginPath();
    c.arc(x, y, r, start, end);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke();
    }
  }
  function poly(n: number, r: number, f?: Paint, s?: Paint, w = 1, off = 0) {
    const v: number[] = [];
    for (let i = 0; i <= n; i++)
      v.push(
        Math.sin((i * tau) / n + off) * r,
        -Math.cos((i * tau) / n + off) * r,
      );
    path(v, f, s, w);
  }
  function around(n: number, fn: (i: number) => void) {
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate((tau * i) / n);
      fn(i);
      c.restore();
    }
  }
  function glow(x: number, y: number, r: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function gem(x: number, y: number, w: number, h: number, col: string) {
    path([x, y - h, x + w, y, x, y + h, x - w, y], col, hi, 0.48);
    path([x, y - h, x + w, y, x, y + h, x + w * 0.27, y], dark + "77");
    path([x, y - h, x - w, y, x - w * 0.2, y - h * 0.25], "#ffffffaa");
  }
  function rune(r: number, i: number, color: string, z = 1) {
    c.save();
    c.translate(0, -r);
    c.scale(z, z);
    if (cy) {
      path([-4, 3, -4, -3, 1, -3], undefined, color, 1.4);
      path([4, -3, 4, 3, -1, 3], undefined, color, 1.4);
      c.fillStyle = color;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
      return;
    }
    path([0, -5, 0, 5], undefined, color, 1.3);
    if (i % 3 === 0)
      path([-3, 1, 0, -4, 3, 1, 0, 3, -3, 1], undefined, color, 1);
    else
      path(
        [-3, i % 2 ? -4 : 3, 0, i % 2 ? -1 : 0, 3, -4],
        undefined,
        color,
        1.3,
      );
    if (i % 4 === 1) path([-3, 4, 3, 1], undefined, color, 1);
    c.restore();
  }
  art("ground", handheld ? 896 : 1792, 1792, () => {
    c.fillStyle = bg;
    c.fillRect(-896, -896, 1792, 1792);
    if (cy) {
      for (let i = -24; i <= 24; i++) {
        const d = i * 40;
        path([d, -896, d, 896], undefined, p + "21");
        path([-896, d, 896, d], undefined, p + "21");
        for (let j = -24; j <= 24; j++) {
          c.fillStyle = p + "66";
          c.fillRect(d - 1, j * 40 - 1, 2, 2);
        }
      }
      around(12, () => {
        for (let i = 0; i < 8; i++) {
          const x = rnd() * 120 - 60,
            y = 320 + rnd() * 210;
          path(
            [x, y, x, y + 55, x + 24, y + 79, x + 24, y + 165],
            undefined,
            p + "55",
            1.3,
          );
          ring(3, p, 1, x, y);
        }
      });
    } else if (!ink) {
      for (let j = -12; j <= 12; j++)
        for (let i = -10; i <= 10; i++) {
          const x = 105 * i + (j % 2) * 52,
            y = j * 80,
            r = 24 + Math.floor(rnd() * 10);
          c.fillStyle = "rgb(" + r + "," + (r - 1) + "," + (r + 17) + ")";
          c.beginPath();
          c.roundRect(x + 1, y + 1, 103, 78, 4);
          c.fill();
          c.strokeStyle = "#625d782f";
          c.lineWidth = 2;
          c.stroke();
          if (rnd() < 0.6)
            path(
              [x + 8, y + 1, x + 22, y + 14, x + 21, y + 20, x + 39, y + 33],
              undefined,
              "#0e0e1b91",
              1.6,
            );
        }
      glow(0, 0, 500, p + "28");
    } else {
      for (let i = 0; i < 550; i++) {
        const x = rnd() * 1800 - 900,
          y = rnd() * 1800 - 900;
        path([x, y, x + rnd() * 50, y + 4], undefined, "#6f493012", rnd() * 2);
      }
      for (let i = 0; i < 38; i++)
        ring(
          297 + rnd() * 25,
          p + "24",
          rnd() * 2,
          0,
          0,
          undefined,
          i * 0.02,
          i * 0.02 + rnd() * 0.35,
        );
    }
    for (let i = 0; i < (ink ? 2000 : 18000); i++) {
      c.fillStyle = i % 2 ? "#fff2d210" : "#0a041421";
      c.fillRect(rnd() * 1792 - 896, rnd() * 1792 - 896, rnd() * 3, 1);
    }
    if (ink) {
      // A broken brush circle, distant peaks and painted bamboo along the page margins.
      c.save();
      for (let layer = 0; layer < 4; layer++) {
        const edge: number[] = [];
        for (let x = -900; x <= 900; x += 8) {
          const k = Math.min(1, Math.max(0, (Math.abs(x) - 280) / 220));
          const y =
            420 -
            k *
              (390 -
                layer * 69 +
                110 * Math.sin(x * 0.013 + layer) +
                65 * Math.cos(x * 0.033 - layer) +
                rnd() * 21);
          edge.push(x, y);
        }
        const wash = c.createLinearGradient(0, -120 + layer * 65, 0, 430);
        wash.addColorStop(0, "#8395a554");
        wash.addColorStop(1, "#51647808");
        path([...edge, 900, 900, -900, 900], wash);
      }
      ring(52, "#ad2d22", 0, 557, -164, "#a24a5970");
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        for (let k = 0; k < 2; k++) {
          c.save();
          c.translate(545 + k * 76, -350 + k * 32);
          c.rotate(-0.24 + k * 0.23);
          for (let i = 0; i < 8; i++) {
            const y = i * 114;
            path(
              [-7, y + 2, 7, y, 5, y + 59, 8, y + 110, -7, y + 111, -4, y + 45],
              k === 1 ? "#090e17a8" : "#090e1770",
            );
            path([-10, y, 10, y - 2], undefined, "#090e17a8", 3);
            if (i % 2 === k % 2) {
              c.save();
              c.translate(0, y);
              c.rotate(rnd() * 0.8 - 0.36);
              path([0, 0, -73, -42, -118, -58], undefined, "#1f18169f", 2.7);
              for (let j = 0; j < 11; j++) {
                c.save();
                c.translate(-23 - j * 8, -15 - j * 4.1);
                c.rotate((j % 2 === 0 ? -1 : 1) * (0.2 + rnd() * 1.1));
                c.beginPath();
                c.moveTo(0, 0);
                c.quadraticCurveTo(-20, -15, -56, 3);
                c.quadraticCurveTo(-22, 3, 0, 0);
                c.fillStyle = "#090e1790";
                c.fill();
                c.restore();
              }
              c.restore();
            }
          }
          c.restore();
        }
        c.restore();
      }
      for (let j = 0; j < 14; j++) {
        const start = -2.4 + rnd() * 0.55;
        ring(
          313 + rnd() * 17,
          p + "45",
          rnd() * 1.9,
          rnd() * 4,
          rnd() * 4,
          undefined,
          start,
          start + 4.9 + rnd() * 0.83,
        );
      }
      c.restore();
    }
    if (cy) {
      around(6, () => {
        path(
          [-92, -230, -53, -269, 52, -269, 92, -230],
          undefined,
          p + "78",
          2,
        );
        path([-50, -276, 49, -276], undefined, a + "a3", 4);
        for (let i = 0; i < 18; i++)
          path(
            [-50 + i * 5.7, -287, -45 + i * 5.7, -282],
            undefined,
            p + "aa",
            1.8,
          );
        path([-38, -178, 0, -162, 38, -178], undefined, a + "70", 1.6);
      });
    }
    for (const r of ink
      ? [94, 269, 354]
      : cy
        ? [90, 166, 232, 306, 342, 413]
        : [88, 97, 113, 202, 270, 305, 311, 341, 348, 413, 422, 506])
      ring(r, metal + (r === 311 ? "99" : "41"), r === 305 ? 3 : 1);
    if (!ink)
      around(36, (i) => {
        rune(326, i, metal + "a0", 1.37);
        path([0, -346, 0, -353], undefined, metal + "88", 2);
      });
    if (!ink)
      around(144, (i) =>
        path([0, -269, 0, i % 6 ? -273 : -279], undefined, metal + "75", 1.1),
      );
    around(12, (i) => {
      if (!ink && !cy) {
        path(
          [-75, -261, 0, -306, 75, -261, 0, -217, -75, -261],
          undefined,
          metal + "42",
          1.3,
        );
        path([-40, -297, 0, -256, 40, -297], undefined, metal + "4a", 1);
        if (i % 3 === 0) path([0, -358, 0, -840], undefined, metal + "30", 8);
      }
      c.translate(0, -379);
      if (!ink) {
        glow(0, 0, 82, light + "56");
        poly(N, 25, dark, metal, 1.5);
        poly(N, 20, shade, metal, 1);
        poly(N, 14, dark);
        glow(0, 0, 26, light);
        gem(0, 0, 6, 12, light);
        glow(0, 0, 12, "#ffffffae");
      } else {
        ring(13, a, 1.6);
        rune(0, i, a, 1.8);
      }
    });
    if (!ink && !cy)
      around(8, () => {
        path(
          [-32, -113, 0, -161, 32, -113, 0, -98, -32, -113],
          undefined,
          metal + "59",
          1.2,
        );
        ring(173, metal + "65", 1, 0, 0, undefined, -1.84, -1.3);
      });
    if (!cy && !ink)
      around(24, () => {
        for (let i = 0; i < 14; i++) {
          let x = rnd() * 114 - 57,
            y = -443 - rnd() * 192,
            r = 3 + rnd() * 19;
          path(
            [
              x - r,
              y,
              x,
              y - r,
              x + r,
              y - r * 0.7,
              x + r * 0.6,
              y + 3,
              x - r * 0.7,
              y + r,
            ],
            "#13121e",
            "#363045",
            1.5,
          );
        }
      });
    if (!["paper", "stone", "grid"].includes(pattern)) {
      c.fillStyle = bg + "ba";
      c.fillRect(-896, -896, 1792, 1792);
      around(12, () => {
        ring(298, p + "60", 2, 0, 0, undefined, 0.045, 0.49);
        gem(0, -299, 3, 6, p);
      });
      if (pattern === "star" || pattern === "moon") {
        for (let j = 0; j < 1400; j++) {
          c.fillStyle = j % 4 ? p + "60" : a + "cd";
          c.fillRect(
            rnd() * 1700 - 850,
            rnd() * 1700 - 850,
            1 + (j % 2),
            1 + (j % 2),
          );
        }
        glow(518, -164, 220, p + "88");
        ring(93, a, 1, 518, -164, p + "b0");
        ring(84, bg, 0, 549, -185, bg);
        c.save();
        c.translate(518, -164);
        c.rotate(-0.35);
        c.scale(1, 0.19);
        ring(170, a + "99", 6);
        c.restore();
      }
      around(pattern === "gear" ? 8 : 19, () => {
        c.translate(0, -445 - rnd() * 84);
        if (pattern === "gear") {
          ring(86, p + "a0", 12);
          ring(60, a + "66", 4);
          around(20, () => {
            path([-9, -80, -9, -103, 9, -103, 9, -80], p + "99");
            path([0, 0, 0, -75], undefined, p + "34", 6);
          });
        }
        if (pattern === "ember") {
          glow(0, 0, 148, p + "66");
          let x = 0;
          for (let j = 0; j < 22; j++) {
            const v = x + rnd() * 44 - 22;
            path(
              [x, 90 - j * 16, v, 74 - j * 16],
              undefined,
              j % 2 ? p : a,
              1 + rnd() * 4,
            );
            x = v;
          }
        }
        if (pattern === "leaf") {
          for (let j = 0; j < 65; j++) {
            const x = rnd() * 240 - 120,
              y = rnd() * 300 - 228;
            path(
              [x, y, x + 19, y - 29, x + 35, y - 43, x + 26, y - 11],
              j % 3 ? p + "36" : a + "2e",
            );
          }
        }
        if (pattern === "snow") {
          around(6, () => {
            path([0, 0, 0, -86], undefined, p + "83", 3);
            for (let i = 0; i < 3; i++)
              path(
                [-18, -76 + i * 16, 0, -54 + i * 16, 18, -76 + i * 16],
                undefined,
                a + "77",
                2,
              );
          });
        }
      });
    }
    const vign = c.createRadialGradient(0, 0, 230, 0, 0, 650);
    vign.addColorStop(0, "#06041000");
    vign.addColorStop(1, "rgba(6,4,16," + t.vfx.vignette + ")");
    c.fillStyle = vign;
    c.fillRect(-896, -896, 1792, 1792);
  });
  art("halo", 512, 200, () => {
    ring(82, metal + "ba", 0.64);
    ring(77, p + "a1", 0.5);
    ring(63, metal + "99", 0.6);
    around(32, (i) => {
      rune(70, i, ink ? p : hi, 0.68);
      if (i % 4 === 0) gem(0, -82, 2.7, 5.5, light);
    });
    if (!ink && !cy)
      around(8, () => {
        path([-16, -57, 0, -88, 16, -57], undefined, metal, 0.65);
        path([0, -84, 0, -95], undefined, hi, 0.6);
      });
  });
  art("tower", 512, 150, () => {
    glow(0, 4, 73, "#05040cce");
    poly(N, 54, dark, metal, 1.5);
    poly(N, 49, shade, hi, 0.7);
    around(N, () => {
      const w = 120 / N;
      path(
        [-w, -43, -w * 0.67, -51, 0, -57, w * 0.67, -51, w, -43, 0, -32],
        dark,
        metal,
        1,
      );
      path([-w, -43, 0, -54, 0, -36], shade, metal, 0.5);
      path([-w * 0.87, -44, 0, -52, w * 0.87, -44], undefined, hi, 0.8);
      gem(0, -48, 2.1, 4, light);
    });
    ring(37, metal, 2, 0, 0, dark);
    ring(33, p, 1.4);
    ring(29, metal, 1);
    around(24, () => path([0, -30, 0, -33], undefined, hi, 0.7));
    if (ink) {
      around(4, () => path([-25, -21, 0, -44, 25, -21, 0, -31], dark, a, 1.5));
    }
    glow(0, 0, 41, light + "d5");
  });
  art("armor", 448, 160, () =>
    around(4, () => {
      path([-15, -43, 0, -68, 15, -43, 0, -51], dark, metal, 1.6);
      path([0, -68, 0, -51, 14, -43], metal);
      gem(0, -55, 3, 6, light);
    }),
  );
  art("turret", 512, 150, () => {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path([9, -14, 15, -30, 11, -45, 6, -57, 8, -37, 0, -23], shade, metal, 1);
      path([11, -45, 6, -57, 8, -37], hi);
      c.restore();
    }
    path([0, -16, 0, -50], undefined, light, 4);
    path([0, -16, 0, -54], undefined, hi, 1.5);
    gem(0, -44, 4, 9, light);
  });
  art("heart", 512, 120, () => {
    glow(0, 0, 53, light + "bb");
    if (cy) {
      poly(6, 26, dark, p, 2);
      poly(6, 21, shade, a, 1);
      ring(13, p, 3);
      ring(7, hi, 1, 0, 0, p);
    } else if (ink) {
      ring(24, a, 2, 0, 0, "#242535");
      ring(19, a, 0, 0, 0, a);
      rune(0, 1, hi, 2.5);
    } else {
      path(
        [0, -32, 17, -9, 15, 10, 0, 32, -15, 10, -17, -9],
        "#6c34c4",
        hi,
        1.3,
      );
      path([0, -31, 5, -6, -17, -9], "#ddbdff");
      path([0, -31, 17, -9, 5, -6], "#9766fc");
      path([-17, -9, 5, -6, -4, 7, -15, 10], "#ab6fff");
      path([5, -6, 17, -9, 0, 31], "#612dc9");
      path([-4, 7, 5, -6, 0, 31], "#dda0ff");
      path([-15, 10, -4, 7, 0, 31], "#804ce6");
      path([0, -31, 5, -6, -4, 7, 0, 31], undefined, "#ffffffab", 0.8);
      glow(0, -5, 17, "#fff4ffb0");
      gem(0, 0, 3, 10, "#ffffff");
    }
  });
  for (const k of ["swarm", "tank", "ranged", "boss"]) {
    const boss = k === "boss",
      heavy = k === "tank" || boss,
      arch = k === "ranged",
      red = ink ? a : arch ? "#ffb743" : heavy ? "#ff474d" : "#ff556e";
    art(k, 160, 100, () => {
      glow(0, 3, 49, "#09040fd9");
      glow(0, 0, 44, red + "55");
      if (cy) {
        const rim = arch
          ? "#ffad32"
          : boss
            ? "#ff2f64"
            : heavy
              ? "#ff4e50"
              : "#ff5cc1";
        poly(heavy ? 6 : 4, heavy ? 37 : 30, dark, rim, 3);
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          path([9, -25, 27, -36, 35, 6, 17, 23, 21, 0], shade, rim, 2);
          path([22, -17, 28, 1, 24, 9], undefined, hi, 2);
          c.restore();
        }
        if (arch || boss) ring(42, rim, 2);
        if (boss) around(8, () => gem(0, -41, 4, 8, rim));
        poly(heavy ? 6 : 3, 14, rim, hi, 2);
        glow(0, 0, 22, rim + "9a");
        return;
      }
      if (boss)
        around(10, () => path([-6, -29, 0, -48, 6, -29], red, metal, 1.5));
      for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        if (!cy)
          for (let i = 0; i < 3; i++)
            path(
              [
                10,
                8 - i * 11,
                32 + i * 2,
                19 - i * 15,
                40,
                11 - i * 16,
                34,
                25 - i * 15,
                8,
                15 - i * 10,
              ],
              dark,
              red,
              1.3,
            );
        path(
          [8, -8, 21, -17, 33, -38, 34, -14, 24, 1],
          heavy ? metal : shade,
          red,
          1.6,
        );
        if (heavy)
          path(
            [12, -12, 25, -22, 40, -13, 38, 7, 23, 14, 8, 4],
            shade,
            metal,
            2,
          );
        if (arch) path([30, 20, 41, 1, 27, -28], undefined, red, 4);
        c.restore();
      }
      poly(cy ? 6 : 8, heavy ? 28 : 23, dark, red, 2);
      path(
        [-20, 0, -17, -18, 0, -27, 17, -18, 20, 0, 0, 20],
        shade,
        metal,
        1.3,
      );
      path([-17, -18, 0, -27, 0, 18], dark + "88");
      path([-18, -14, 0, -6, 18, -14, 12, -2, 0, 3, -12, -2], dark);
      for (const d of [-1, 1]) {
        path([d * 3, -5, d * 14, -10, d * 10, -5, d * 3, -3], red, red, 2);
        glow(d * 9, -6, 8, red + "c9");
      }
      gem(0, 7, 5, 11, red);
      if (boss || arch) ring(33, red, 1.4);
    });
  }
  for (let k = 1; k <= 2; k++) {
    art("body" + k, 320, 150, () => {
      poly(k === 1 ? 6 : 4, 55, dark, metal, 3);
      poly(k === 1 ? 6 : 4, 45, shade, p, 2);
      around(k === 1 ? 6 : 4, () => {
        path([-10, -39, 0, -62, 10, -39], dark, hi, 1);
        gem(0, -44, 4, 8, p);
      });
    });
    art("jewel" + k, 256, 120, () => {
      glow(0, 0, 44, p + "88");
      if (k === 1) {
        ring(23, metal, 2, 0, 0, dark);
        ring(17, hi, 1, 0, 0, p);
        glow(-5, -7, 12, hi);
      } else around(3, () => gem(0, -14, 8, 15, p));
    });
    art("gun" + k, 256, 150, () => {
      if (k === 1) path([-11, -14, -8, -54, 8, -54, 11, -14], shade, metal, 2);
      for (const d of [-1, 1]) {
        path([d * 6, -21, d * 6, -56], undefined, p, 3);
        gem(d * 6, -56, 3, k === 1 ? 4 : 11, hi);
      }
    });
  }
  art("chest", 128, 64, () => {
    path(
      [-24, 18, -24, -9, -16, -18, 16, -18, 24, -9, 24, 18],
      "#5b2d24",
      "#ffdc80",
      3,
    );
    path([-23, -5, 23, -5], undefined, "#ffdc80", 4);
    for (const d of [-1, 1])
      path([d * 15, 16, d * 15, -15], undefined, "#ffbe39", 4);
    gem(0, -4, 7, 10, p);
    glow(0, -5, 19, p + "85");
  });
  art("dragon", 256, 128, () => {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path(
        [0, 4, 24, -30, 60, -44, 49, -21, 59, 16, 38, 9, 31, 28, 10, 6],
        "#7f261a",
        "#ffb353",
        2,
      );
      path([39, -31, 48, 7, 21, -8, 31, 17], undefined, "#ef7446", 2);
      c.restore();
    }
    path([0, -47, 23, -9, 12, 47, 0, 18, -12, 47, -23, -9], dark, "#ff8d4a", 3);
    gem(0, -9, 10, 20, "#ff6029");
  });
  art("eye", 256, 120, () => {
    around(12, () => path([-6, 27, 0, 50, 6, 27], shade, p, 1.7));
    ring(33, p, 2, 0, 0, dark);
    path([-31, 0, 0, -18, 31, 0, 0, 18], "#ccb9ff");
    gem(0, 0, 9, 16, "#470977");
    glow(0, 0, 30, "#aa67ff90");
  });
  art("lord", 256, 120, () => {
    around(8, () => path([-15, -20, 0, -54, 15, -20], dark, "#da82ff", 2));
    poly(8, 31, shade, metal, 3);
    path([-23, 12, -33, 38, 0, 22, 33, 38, 23, 12], metal, hi, 2);
    gem(0, -5, 13, 23, "#b545f9");
    glow(0, -3, 35, "#d272ff88");
  });
  art("guard", 256, 120, () => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * pi) / 4);
      path(
        [-12, -30, -14, -42, 0, -52, 14, -42, 12, -30, 0, -24],
        shade,
        metal,
        2,
      );
      path([-12, -30, 0, -52, 0, -24], dark, metal, 1);
      gem(0, -38, 3, 7, "#ff633b");
      c.restore();
    }
    poly(8, 32, dark, hi, 2);
    path([-22, -19, 0, -30, 22, -19, 17, 13, 0, 28, -17, 13], shade, metal, 2);
    path(
      [-19, -12, 0, -4, 19, -12, 13, 0, 3, 3, 0, 19, -3, 3, -13, 0],
      "#ff592f",
      hi,
      1,
    );
  });
  art("queen", 256, 120, () => {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      for (let j = 0; j < 4; j++) {
        const y = j * 18 - 29;
        path(
          [9, y * 0.5, 34, y, 54, y * 1.5, 38, y - 9, 15, y * 0.4 - 6],
          dark,
          "#ff508d",
          2,
        );
        gem(34, y - 4, 3, 5, hi);
      }
      c.restore();
    }
    ring(26, "#ff4287", 3, 0, 15, dark);
    gem(0, 18, 13, 19, "#cb1352");
    ring(20, metal, 2, 0, -15, shade);
    for (const d of [-1, 1]) {
      gem(d * 8, -20, 5, 8, "#ff215b");
      path([d * 7, -30, d * 22, -45, d * 14, -24], hi);
    }
  });
  art("king", 256, 120, () => {
    around(12, () => path([-6, 23, 0, 50, 6, 23], dark, "#76ffc6", 1.2));
    ring(29, metal, 3, 0, 4, hi);
    path([-18, -7, 18, -7, 14, -32, 0, -41, -14, -32], hi, metal, 2);
    for (const d of [-1, 1]) {
      ring(9, dark, 1, d * 12, 4, dark);
      gem(d * 12, 4, 3, 6, "#00f9a1");
      glow(d * 12, 4, 15, "#33ffbfac");
    }
    for (let j = -2; j <= 2; j++)
      path([j * 5, -30, j * 5, -20], undefined, dark, 2);
    path(
      [-26, 17, -34, 47, -14, 29, 0, 52, 14, 29, 34, 47, 26, 17],
      metal,
      hi,
      2,
    );
    gem(0, 31, 6, 13, "#00ff98");
  });
  art("shard", 64, 48, () => path([0, -22, 6, 0, 0, 22, -6, 0], "#ffffff"));
  art("mote", 32, 32, () => {
    if (t.vfx.particle === "square")
      poly(4, 15, "#ffffff", undefined, 1, pi / 4);
    else if (ink) {
      ring(10, "#ffffff", 0, 0, 0, "#ffffff");
      ring(3, "#ffffff", 0, 10, 9, "#ffffff");
    } else {
      glow(0, 0, 16, "#ffffff");
      path([0, -14, 4, 0, 0, 14, -4, 0], "#ffffff");
    }
  });
  art("flare", 128, 128, () => glow(0, 0, 64, "#ffffff"));
  art("coin", 48, 24, () => {
    ring(9, "#633719", 2, 0, 0, "#ffb927");
    ring(7, "#fff19a", 1.6);
    gem(0, 0, 2.5, 5, "#fffcca");
  });
  art("projectile", 64, 32, () => {
    glow(0, 0, 16, "#ffffff");
    gem(0, 0, 4, 9, "#ffffff");
  });
  art("ring", 512, 512, () => {
    ring(241, "#ffffff", 3);
    ring(234, "#ffffff70", 2);
    around(36, (i) => rune(222, i, "#ffffff", 1.3));
  });
  art("decal", 96, 90, () => {
    for (let i = 0; i < 21; i++)
      ring(
        1 + rnd() * 7,
        "#ffffff",
        0,
        rnd() * 48 - 24,
        rnd() * 48 - 24,
        "#ffffff",
      );
  });
  for (const symbol of "0123456789−✦,BMnrT") {
    art("num" + symbol, 64, 32, () => {
      c.font = "bold 22px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = 4;
      c.strokeStyle = ink ? "#140f1a" : "#130a19";
      c.fillStyle = ink ? "#d2caca" : "#ffffff";
      c.strokeText(symbol, 0, 1);
      c.fillText(symbol, 0, 1);
    });
  }
  if (cache.size >= 4) cache.delete(cache.keys().next().value!);
  cache.set(t.id, out);
  return out;
}
