import { Container, Sprite, Texture } from "pixi.js";
import { handheld, level, settings } from "../themes/options";

export type BiomeKey =
  | "obsidian"
  | "grove"
  | "glacier"
  | "ash"
  | "clockwork"
  | "void"
  | "final_seal";

export type ArenaFeatureKind =
  | "portal"
  | "power_zone"
  | "hazard"
  | "pylon"
  | "resource";

export interface ArenaFeature {
  id?: string | number;
  kind: ArenaFeatureKind;
  x: number;
  y: number;
  r: number;
  progress?: number;
  active?: boolean;
  color?: number;
  label?: string;
}

export interface BiomePalette {
  key: BiomeKey;
  base: string;
  primary: string;
  secondary: string;
  accent: string;
  hexPrimary: number;
  hexSecondary: number;
  hexAccent: number;
  fogTint: number;
}

export const BIOME_KEYS: readonly BiomeKey[] = [
  "obsidian",
  "grove",
  "glacier",
  "ash",
  "clockwork",
  "void",
  "final_seal",
];

export const BIOME_PALETTES: Record<BiomeKey, BiomePalette> = {
  obsidian: {
    key: "obsidian",
    base: "#171127",
    primary: "#8d58f5",
    secondary: "#4b2c82",
    accent: "#c8a2ff",
    hexPrimary: 0x8d58f5,
    hexSecondary: 0x4b2c82,
    hexAccent: 0xc8a2ff,
    fogTint: 0x5c36a8,
  },
  grove: {
    key: "grove",
    base: "#0f1c14",
    primary: "#4fd889",
    secondary: "#235437",
    accent: "#b5f27c",
    hexPrimary: 0x4fd889,
    hexSecondary: 0x235437,
    hexAccent: 0xb5f27c,
    fogTint: 0x3ea86b,
  },
  glacier: {
    key: "glacier",
    base: "#101c28",
    primary: "#6ad8ff",
    secondary: "#2c5b7c",
    accent: "#c8f2ff",
    hexPrimary: 0x6ad8ff,
    hexSecondary: 0x2c5b7c,
    hexAccent: 0xc8f2ff,
    fogTint: 0x7fd4f2,
  },
  ash: {
    key: "ash",
    base: "#1e1210",
    primary: "#ff6e30",
    secondary: "#6b2416",
    accent: "#ffb957",
    hexPrimary: 0xff6e30,
    hexSecondary: 0x6b2416,
    hexAccent: 0xffb957,
    fogTint: 0xd14c24,
  },
  clockwork: {
    key: "clockwork",
    base: "#1a1610",
    primary: "#dca84c",
    secondary: "#6e5124",
    accent: "#f5d78c",
    hexPrimary: 0xdca84c,
    hexSecondary: 0x6e5124,
    hexAccent: 0xf5d78c,
    fogTint: 0xb58632,
  },
  void: {
    key: "void",
    base: "#110d1e",
    primary: "#b46bff",
    secondary: "#3a1e61",
    accent: "#59e0ff",
    hexPrimary: 0xb46bff,
    hexSecondary: 0x3a1e61,
    hexAccent: 0x59e0ff,
    fogTint: 0x7e42cc,
  },
  final_seal: {
    key: "final_seal",
    base: "#14101d",
    primary: "#ffd56b",
    secondary: "#5a327c",
    accent: "#86efff",
    hexPrimary: 0xffd56b,
    hexSecondary: 0x5a327c,
    hexAccent: 0x86efff,
    fogTint: 0xd8a85c,
  },
};

const SIX_REALM_HEX = [
  0x8d58f5, // obsidian
  0x4fd889, // grove
  0x6ad8ff, // glacier
  0xff6e30, // ash
  0xdca84c, // clockwork
  0xb46bff, // void
] as const;

const SIX_REALM_CSS = [
  "#8d58f5",
  "#4fd889",
  "#6ad8ff",
  "#ff6e30",
  "#dca84c",
  "#b46bff",
] as const;

const TAU = Math.PI * 2;
const groundCache = new Map<BiomeKey, Texture>();
const stampCache = new Map<string, Texture>();

function makeRng(seedStart: number) {
  let seed = seedStart >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createCanvas(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const ctx = el.getContext("2d", { willReadFrequently: handheld })!;
  ctx.translate(size / 2, size / 2);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  draw(ctx);
  const tex = Texture.from(el, true);
  tex.source.autoGenerateMipmaps = true;
  return tex;
}

function getStamp(
  name:
    | "flare"
    | "ring"
    | "mist"
    | "gear"
    | "portal"
    | "flake"
    | "pylon"
    | "shard",
): Texture {
  const hit = stampCache.get(name);
  if (hit) return hit;
  let tex: Texture;
  if (name === "flare") {
    tex = createCanvas(128, (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 62);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.45, "rgba(255,255,255,0.28)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(-64, -64, 128, 128);
    });
  } else if (name === "ring") {
    tex = createCanvas(256, (c) => {
      c.strokeStyle = "rgba(255,255,255,0.95)";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 114, 0, TAU);
      c.stroke();
      c.strokeStyle = "rgba(255,255,255,0.38)";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 102, 0, TAU);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        c.beginPath();
        c.moveTo(Math.cos(a) * 107, Math.sin(a) * 107);
        c.lineTo(Math.cos(a) * 119, Math.sin(a) * 119);
        c.stroke();
      }
    });
  } else if (name === "mist") {
    tex = createCanvas(192, (c) => {
      const rnd = makeRng(441);
      for (let i = 0; i < 6; i++) {
        const ox = (rnd() - 0.5) * 56;
        const oy = (rnd() - 0.5) * 56;
        const r = 42 + rnd() * 28;
        const g = c.createRadialGradient(ox, oy, 0, ox, oy, r);
        g.addColorStop(0, "rgba(255,255,255,0.22)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(ox, oy, r, 0, TAU);
        c.fill();
      }
    });
  } else if (name === "gear") {
    tex = createCanvas(192, (c) => {
      const teeth = 12;
      c.fillStyle = "rgba(255,255,255,0.88)";
      c.strokeStyle = "rgba(255,255,255,0.45)";
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = (i * TAU) / teeth;
        const a1 = a0 + (TAU / teeth) * 0.22;
        const a2 = a0 + (TAU / teeth) * 0.5;
        const a3 = a0 + (TAU / teeth) * 0.72;
        const p = i === 0 ? c.moveTo.bind(c) : c.lineTo.bind(c);
        p(Math.cos(a0) * 68, Math.sin(a0) * 68);
        c.lineTo(Math.cos(a1) * 84, Math.sin(a1) * 84);
        c.lineTo(Math.cos(a2) * 84, Math.sin(a2) * 84);
        c.lineTo(Math.cos(a3) * 68, Math.sin(a3) * 68);
      }
      c.closePath();
      c.moveTo(46, 0);
      c.arc(0, 0, 46, 0, TAU, true);
      c.fill("evenodd");
      // spokes
      c.lineWidth = 8;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        c.lineTo(Math.cos(a) * 50, Math.sin(a) * 50);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, 0, 18, 0, TAU);
      c.stroke();
    });
  } else if (name === "portal") {
    tex = createCanvas(192, (c) => {
      for (let arm = 0; arm < 3; arm++) {
        c.save();
        c.rotate((arm * TAU) / 3);
        c.strokeStyle = "rgba(255,255,255,0.9)";
        c.lineWidth = 5;
        c.beginPath();
        for (let t = 0; t <= 24; t++) {
          const u = t / 24;
          const r = 16 + u * 66;
          const a = u * 2.8;
          if (t === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
        c.restore();
      }
      c.strokeStyle = "rgba(255,255,255,0.5)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 82, 0, TAU);
      c.stroke();
    });
  } else if (name === "flake") {
    tex = createCanvas(48, (c) => {
      c.strokeStyle = "rgba(255,255,255,0.92)";
      c.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        c.stroke();
      }
      c.fillStyle = "rgba(255,255,255,0.95)";
      c.beginPath();
      c.arc(0, 0, 4, 0, TAU);
      c.fill();
    });
  } else if (name === "pylon") {
    tex = createCanvas(128, (c) => {
      c.fillStyle = "rgba(255,255,255,0.85)";
      c.strokeStyle = "rgba(255,255,255,0.4)";
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 - Math.PI / 2;
        const r = 46;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.45)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 22, 0, TAU);
      c.stroke();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(0, -18);
      c.lineTo(14, 0);
      c.lineTo(0, 18);
      c.lineTo(-14, 0);
      c.closePath();
      c.fill();
    });
  } else {
    tex = createCanvas(64, (c) => {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(9, 0);
      c.lineTo(0, 24);
      c.lineTo(-9, 0);
      c.closePath();
      c.fill();
    });
  }
  stampCache.set(name, tex);
  return tex;
}

function buildGroundTexture(key: BiomeKey): Texture {
  const existing = groundCache.get(key);
  if (existing) return existing;
  const pal = BIOME_PALETTES[key];
  const seedMap: Record<BiomeKey, number> = {
    obsidian: 101,
    grove: 202,
    glacier: 303,
    ash: 404,
    clockwork: 505,
    void: 606,
    final_seal: 707,
  };
  const rnd = makeRng(seedMap[key]);
  const size = 1024;
  const tex = createCanvas(size, (c) => {
    const wash = c.createRadialGradient(0, 0, 90, 0, 0, 505);
    wash.addColorStop(0, pal.base + "00");
    wash.addColorStop(0.55, pal.base + "6e");
    wash.addColorStop(0.92, pal.base + "9a");
    wash.addColorStop(1, pal.base + "00");
    c.fillStyle = wash;
    c.fillRect(-512, -512, size, size);

    if (key === "obsidian") {
      // Ancient stone ring fragments & violet crystal veins
      c.strokeStyle = pal.secondary + "66";
      c.lineWidth = 10;
      for (let i = 0; i < 8; i++) {
        const a0 = (i * TAU) / 8 + 0.08;
        const r = 310 + (i % 2) * 58;
        c.beginPath();
        c.arc(0, 0, r, a0, a0 + 0.42);
        c.stroke();
      }
      // Ruin slab shadows
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + rnd() * 0.2;
        const r = 355 + rnd() * 90;
        c.save();
        c.translate(Math.cos(a) * r, Math.sin(a) * r);
        c.rotate(a + rnd() * 0.4);
        c.fillStyle = "#0e081988";
        c.strokeStyle = pal.primary + "44";
        c.lineWidth = 2;
        c.beginPath();
        c.rect(-24, -14, 48, 28);
        c.fill();
        c.stroke();
        c.restore();
      }
      // Radial glowing crystal veins
      for (let i = 0; i < 6; i++) {
        const baseA = (i * TAU) / 6 + 0.26;
        c.strokeStyle = pal.primary + "99";
        c.lineWidth = 3;
        c.beginPath();
        let x = Math.cos(baseA) * 145;
        let y = Math.sin(baseA) * 145;
        c.moveTo(x, y);
        for (let s = 1; s <= 5; s++) {
          const r = 145 + s * 62;
          const a = baseA + (rnd() - 0.5) * 0.18;
          x = Math.cos(a) * r;
          y = Math.sin(a) * r;
          c.lineTo(x, y);
        }
        c.stroke();
        // crystal cluster node
        c.fillStyle = pal.accent + "80";
        c.beginPath();
        c.arc(x, y, 7, 0, TAU);
        c.fill();
      }
    } else if (key === "grove") {
      // Winding roots creeping inward from the rim
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14 + rnd() * 0.2;
        c.strokeStyle = i % 2 ? "#1e3a25b8" : "#2c5034a8";
        c.lineWidth = 8 + rnd() * 7;
        c.beginPath();
        let x = Math.cos(a) * 490;
        let y = Math.sin(a) * 490;
        c.moveTo(x, y);
        for (let s = 1; s <= 6; s++) {
          const r = 490 - s * 48;
          const aa = a + Math.sin(s * 1.1 + i) * 0.14;
          x = Math.cos(aa) * r;
          y = Math.sin(aa) * r;
          c.lineTo(x, y);
        }
        c.stroke();
        c.strokeStyle = pal.primary + "40";
        c.lineWidth = 1.6;
        c.stroke();
      }
      // Mossy spore pockets
      for (let i = 0; i < 16; i++) {
        const a = rnd() * TAU;
        const r = 190 + rnd() * 260;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        const rad = 22 + rnd() * 34;
        const g = c.createRadialGradient(px, py, 2, px, py, rad);
        g.addColorStop(0, pal.accent + "55");
        g.addColorStop(0.55, pal.primary + "28");
        g.addColorStop(1, pal.primary + "00");
        c.fillStyle = g;
        c.beginPath();
        c.arc(px, py, rad, 0, TAU);
        c.fill();
      }
    } else if (key === "glacier") {
      // Translucent ice shelves
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10;
        const r = 340 + rnd() * 70;
        c.save();
        c.translate(Math.cos(a) * r, Math.sin(a) * r);
        c.rotate(a + rnd() * 0.8);
        c.fillStyle = "#1a3c5548";
        c.strokeStyle = pal.primary + "55";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-42, -18);
        c.lineTo(12, -32);
        c.lineTo(48, 4);
        c.lineTo(8, 28);
        c.lineTo(-34, 16);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
      // Crisp radial ice fracture cracks
      for (let i = 0; i < 12; i++) {
        const a0 = (i * TAU) / 12 + rnd() * 0.15;
        c.strokeStyle = pal.accent + "7a";
        c.lineWidth = i % 3 === 0 ? 2.4 : 1.3;
        c.beginPath();
        let r = 130 + rnd() * 80;
        c.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
        for (let s = 0; s < 5; s++) {
          r += 48 + rnd() * 24;
          const a = a0 + (rnd() - 0.5) * 0.22;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
      // Hexagonal frost ring
      c.strokeStyle = pal.primary + "50";
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i * TAU) / 6;
        const r = 325;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.stroke();
    } else if (key === "ash") {
      // Jagged basalt cracks with faint magma glow
      for (let i = 0; i < 9; i++) {
        const a0 = (i * TAU) / 9 + rnd() * 0.25;
        const pts: [number, number][] = [];
        let r = 175 + rnd() * 60;
        pts.push([Math.cos(a0) * r, Math.sin(a0) * r]);
        for (let s = 0; s < 5; s++) {
          r += 54;
          const a = a0 + (rnd() - 0.5) * 0.26;
          pts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        c.strokeStyle = pal.primary + "46";
        c.lineWidth = 10;
        c.beginPath();
        pts.forEach(([x, y], idx) => (idx ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
        c.strokeStyle = pal.accent + "a8";
        c.lineWidth = 2.2;
        c.stroke();
      }
      // Charred ash crater arcs
      for (let i = 0; i < 7; i++) {
        const a = rnd() * TAU;
        const r = 240 + rnd() * 185;
        const cr = 18 + rnd() * 24;
        c.fillStyle = "#11090888";
        c.strokeStyle = pal.secondary + "88";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(Math.cos(a) * r, Math.sin(a) * r, cr, 0, TAU);
        c.fill();
        c.stroke();
      }
    } else if (key === "clockwork") {
      // Concentric brass tracks & radial circuit conduits
      for (const r of [185, 275, 355, 435]) {
        c.strokeStyle = pal.primary + "52";
        c.lineWidth = r === 355 ? 6 : 2.5;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i * TAU) / 16;
        c.strokeStyle = pal.primary + (i % 4 === 0 ? "70" : "3a");
        c.lineWidth = i % 4 === 0 ? 3.5 : 1.6;
        c.beginPath();
        c.moveTo(Math.cos(a) * 185, Math.sin(a) * 185);
        c.lineTo(Math.cos(a) * 435, Math.sin(a) * 435);
        c.stroke();
        // brass rivets
        c.fillStyle = pal.accent + "90";
        c.beginPath();
        c.arc(Math.cos(a) * 355, Math.sin(a) * 355, 4, 0, TAU);
        c.fill();
      }
      // Subtle inlaid quadrant rings
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        c.strokeStyle = pal.secondary + "88";
        c.lineWidth = 4;
        c.beginPath();
        c.arc(Math.cos(a) * 315, Math.sin(a) * 315, 42, 0, TAU);
        c.stroke();
      }
    } else if (key === "void") {
      // Cosmic rifts & geometric triangle inlays
      for (let i = 0; i < 2; i++) {
        c.strokeStyle = (i === 0 ? pal.primary : pal.accent) + "42";
        c.lineWidth = 2.5;
        c.beginPath();
        for (let k = 0; k <= 3; k++) {
          const a = (k * TAU) / 3 + (i * Math.PI) / 3;
          const r = 365;
          if (k === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
      // Dimensional rift slashes near the perimeter
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.12;
        const r = 370 + (i % 2) * 35;
        const cx = Math.cos(a) * r;
        const cy = Math.sin(a) * r;
        c.save();
        c.translate(cx, cy);
        c.rotate(a + Math.PI / 2);
        c.fillStyle = "#08040f99";
        c.strokeStyle = (i % 2 ? pal.accent : pal.primary) + "88";
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-48, 0);
        c.quadraticCurveTo(0, -16, 48, 0);
        c.quadraticCurveTo(0, 16, -48, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
      // Star dust specks
      for (let i = 0; i < 160; i++) {
        const a = rnd() * TAU;
        const r = 140 + rnd() * 350;
        c.fillStyle = i % 3 ? pal.primary + "75" : pal.accent + "90";
        const sz = 1 + rnd() * 2.2;
        c.fillRect(Math.cos(a) * r, Math.sin(a) * r, sz, sz);
      }
    } else {
      // final_seal: 6-realm convergence chamber + reality shatter cracks
      for (let i = 0; i < 6; i++) {
        const a0 = (i * TAU) / 6;
        const col = SIX_REALM_CSS[i];
        c.strokeStyle = col + "78";
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 345, a0 + 0.06, a0 + TAU / 6 - 0.06);
        c.stroke();
        // Radial seal fracture line connecting sector to center
        c.strokeStyle = col + "60";
        c.lineWidth = 3;
        c.beginPath();
        let r = 115;
        c.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
        for (let s = 0; s < 4; s++) {
          r += 78;
          const aa = a0 + (rnd() - 0.5) * 0.1;
          c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r);
        }
        c.stroke();
        // Anchor gem node at r=345
        const nx = Math.cos(a0 + TAU / 12) * 345;
        const ny = Math.sin(a0 + TAU / 12) * 345;
        c.fillStyle = col + "99";
        c.beginPath();
        c.arc(nx, ny, 8, 0, TAU);
        c.fill();
      }
      // Subtle golden outer seal ring
      c.strokeStyle = pal.primary + "62";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(0, 0, 415, 0, TAU);
      c.stroke();
    }

    // Soft outer fade so overlay never creates a hard square seam
    c.globalCompositeOperation = "destination-in";
    const mask = c.createRadialGradient(0, 0, 260, 0, 0, 505);
    mask.addColorStop(0, "rgba(255,255,255,1)");
    mask.addColorStop(0.75, "rgba(255,255,255,0.85)");
    mask.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = mask;
    c.fillRect(-512, -512, size, size);
    c.globalCompositeOperation = "source-over";
  });

  groundCache.set(key, tex);
  return tex;
}

export class BiomeLayer {
  root = new Container();
  private overlay = new Sprite();
  private ambientRoot = new Container();
  private featureRoot = new Container();
  private ambientPool: Sprite[] = [];
  private featurePool: Sprite[] = [];
  private ambientUsed = 0;
  private featureUsed = 0;
  private key: BiomeKey = "obsidian";
  private ink = false;
  private stress = false;

  constructor(initialKey: BiomeKey = "obsidian") {
    this.overlay.anchor.set(0.5);
    this.overlay.setSize(1120, 1120);
    this.root.addChild(this.overlay, this.ambientRoot, this.featureRoot);
    this.setBiome(initialKey, false);
  }

  get biome(): BiomeKey {
    return this.key;
  }

  get palette(): BiomePalette {
    return BIOME_PALETTES[this.key];
  }

  setBiome(key: BiomeKey, ink = false) {
    this.key = BIOME_KEYS.includes(key) ? key : "obsidian";
    this.ink = ink;
    this.overlay.texture = buildGroundTexture(this.key);
    this.overlay.setSize(1120, 1120);
    this.overlay.alpha = ink ? 0.42 : 0.78;
  }

  private drawAmbient(
    tex: Texture,
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    tint: number,
    alpha: number,
    add = false,
  ) {
    let s = this.ambientPool[this.ambientUsed];
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5);
      this.ambientRoot.addChild(s);
      this.ambientPool.push(s);
    }
    this.ambientUsed++;
    s.visible = true;
    s.texture = tex;
    s.position.set(x, y);
    s.setSize(w, h);
    s.rotation = rot;
    s.tint = tint;
    s.alpha = Math.max(0, Math.min(1, alpha));
    s.blendMode = add && !this.ink && !settings.comfort ? "add" : "normal";
  }

  private drawFeatureSprite(
    tex: Texture,
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    tint: number,
    alpha: number,
    add = false,
  ) {
    let s = this.featurePool[this.featureUsed];
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5);
      this.featureRoot.addChild(s);
      this.featurePool.push(s);
    }
    this.featureUsed++;
    s.visible = true;
    s.texture = tex;
    s.position.set(x, y);
    s.setSize(w, h);
    s.rotation = rot;
    s.tint = tint;
    s.alpha = Math.max(0, Math.min(1, alpha));
    s.blendMode = add && !this.ink && !settings.comfort ? "add" : "normal";
  }

  update(
    time: number,
    _dt = 0,
    opts?: { ink?: boolean; stress?: boolean; fieldScale?: number },
  ) {
    if (opts?.ink !== undefined) this.ink = opts.ink;
    this.stress = !!opts?.stress;
    const bright = Math.max(0.4, Math.min(1.25, level("brightness") || 0.9));
    const comfortScale = settings.comfort ? 0.55 : 1;
    const flashScale = Math.max(0.25, level("flash") || 0.3);
    const density = this.stress
      ? 0.25
      : Math.max(0.25, Math.min(1, level("density") || 0.65));

    this.overlay.alpha =
      (this.ink ? 0.42 : 0.78) * Math.min(1, bright * 0.95) * (settings.comfort ? 0.85 : 1);

    this.ambientUsed = 0;
    this.featureUsed = 0;

    const pal = BIOME_PALETTES[this.key];
    const mistTex = getStamp("mist");
    const flareTex = getStamp("flare");
    const ringTex = getStamp("ring");
    const flakeTex = getStamp("flake");
    const gearTex = getStamp("gear");
    const portalTex = getStamp("portal");
    const shardTex = getStamp("shard");

    if (this.key === "obsidian") {
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.8);
      const nodes = Math.max(3, Math.round(6 * density));
      for (let i = 0; i < nodes; i++) {
        const a = (i * TAU) / nodes + 0.26;
        const r = 345 + (i % 2) * 32;
        this.drawAmbient(
          flareTex,
          Math.cos(a) * r,
          Math.sin(a) * r,
          120 + pulse * 18,
          120 + pulse * 18,
          0,
          pal.hexPrimary,
          (0.14 + 0.08 * pulse * flashScale) * comfortScale,
          true,
        );
      }
      if (!this.stress) {
        const motes = Math.round(10 * density);
        for (let i = 0; i < motes; i++) {
          const a = i * 2.1 + time * 0.06;
          const r = 190 + ((i * 97) % 270);
          this.drawAmbient(
            shardTex,
            Math.cos(a) * r,
            Math.sin(a) * r + Math.sin(time + i) * 8,
            8,
            18,
            a + time * 0.2,
            pal.hexAccent,
            0.22 * comfortScale,
            true,
          );
        }
      }
    } else if (this.key === "grove") {
      // Drifting green poison mist blobs
      const clouds = Math.max(3, Math.round(8 * density));
      for (let i = 0; i < clouds; i++) {
        const a = (i * TAU) / clouds + time * (i % 2 ? 0.032 : -0.025);
        const r = 240 + (i % 3) * 95;
        this.drawAmbient(
          mistTex,
          Math.cos(a) * r,
          Math.sin(a) * r,
          260 + (i % 2) * 80,
          260 + (i % 2) * 80,
          time * 0.08 + i,
          pal.fogTint,
          (0.24 + 0.08 * Math.sin(time * 0.9 + i)) * comfortScale,
          false,
        );
      }
      if (!this.stress) {
        const spores = Math.round(14 * density);
        for (let i = 0; i < spores; i++) {
          const a = i * 1.9 + time * 0.09;
          const r = 165 + ((i * 83) % 300);
          const alpha = 0.2 + 0.18 * Math.sin(time * 2.2 + i);
          this.drawAmbient(
            flareTex,
            Math.cos(a) * r,
            Math.sin(a) * r + Math.sin(time * 1.5 + i) * 10,
            18,
            18,
            0,
            pal.hexAccent,
            alpha * comfortScale,
            true,
          );
        }
      }
    } else if (this.key === "glacier") {
      // Crisp gently falling diagonal snow particles
      const flakes = Math.round(24 * density);
      for (let i = 0; i < flakes; i++) {
        const fx = (((i * 193 + time * (22 + (i % 4) * 8)) % 1040) + 1040) % 1040 - 520;
        const fy = (((i * 137 + time * (30 + (i % 3) * 11)) % 1040) + 1040) % 1040 - 520;
        const sz = 7 + (i % 4) * 4;
        this.drawAmbient(
          flakeTex,
          fx,
          fy,
          sz,
          sz,
          time * 0.5 + i,
          pal.hexAccent,
          (0.22 + (i % 3) * 0.08) * comfortScale,
          true,
        );
      }
      // Cool perimeter frost breath
      this.drawAmbient(
        ringTex,
        0,
        0,
        660 + Math.sin(time * 0.9) * 10,
        660 + Math.sin(time * 0.9) * 10,
        time * 0.03,
        pal.hexPrimary,
        0.16 * comfortScale,
        true,
      );
    } else if (this.key === "ash") {
      // Pulsing lava vents + drifting ember sparks
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
      const vents = Math.max(3, Math.round(5 * density));
      for (let i = 0; i < vents; i++) {
        const a = (i * TAU) / vents + 0.4;
        const r = 325 + (i % 2) * 55;
        this.drawAmbient(
          flareTex,
          Math.cos(a) * r,
          Math.sin(a) * r,
          145 + pulse * 24,
          145 + pulse * 24,
          0,
          pal.hexPrimary,
          (0.16 + 0.1 * pulse * flashScale) * comfortScale,
          true,
        );
      }
      const embers = Math.round(18 * density);
      for (let i = 0; i < embers; i++) {
        const ex = ((i * 179 + Math.sin(time * 1.3 + i) * 32) % 980) - 490;
        const ey = 490 - (((i * 113 + time * (42 + (i % 4) * 14)) % 980));
        this.drawAmbient(
          flareTex,
          ex,
          ey,
          10 + (i % 3) * 4,
          14 + (i % 3) * 4,
          0,
          i % 2 ? pal.hexAccent : pal.hexPrimary,
          0.32 * comfortScale,
          true,
        );
      }
    } else if (this.key === "clockwork") {
      // Slowly interlocking brass gears around the perimeter
      const gears = [
        { x: -340, y: -235, s: 170, spd: 0.18, c: pal.hexPrimary },
        { x: 350, y: -225, s: 155, spd: -0.22, c: pal.hexSecondary },
        { x: -355, y: 245, s: 145, spd: -0.2, c: pal.hexSecondary },
        { x: 340, y: 240, s: 185, spd: 0.16, c: pal.hexPrimary },
        { x: 0, y: -380, s: 120, spd: 0.3, c: pal.hexAccent },
        { x: 0, y: 380, s: 120, spd: -0.3, c: pal.hexAccent },
      ];
      const count = this.stress ? 2 : gears.length;
      for (let i = 0; i < count; i++) {
        const g = gears[i];
        this.drawAmbient(
          gearTex,
          g.x,
          g.y,
          g.s,
          g.s,
          time * g.spd,
          g.c,
          (this.ink ? 0.2 : 0.26) * comfortScale,
          false,
        );
      }
    } else if (this.key === "void") {
      // Rotating perimeter void portals
      const portals = this.stress ? 2 : 4;
      for (let i = 0; i < portals; i++) {
        const a = (i * TAU) / portals + Math.PI / 4 + Math.sin(time * 0.2 + i) * 0.06;
        const r = 385;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        this.drawAmbient(
          portalTex,
          px,
          py,
          128,
          128,
          time * (i % 2 ? 0.55 : -0.55),
          i % 2 ? pal.hexAccent : pal.hexPrimary,
          0.32 * comfortScale,
          true,
        );
        this.drawAmbient(
          flareTex,
          px,
          py,
          105,
          105,
          0,
          pal.hexSecondary,
          0.22 * comfortScale,
          true,
        );
      }
      this.drawAmbient(
        ringTex,
        0,
        0,
        740,
        740,
        -time * 0.06,
        pal.hexPrimary,
        0.18 * comfortScale,
        true,
      );
    } else {
      // final_seal: 6-realm convergence aura rotating slowly around the seal
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.6);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + time * 0.055;
        const r = 345;
        this.drawAmbient(
          flareTex,
          Math.cos(a) * r,
          Math.sin(a) * r,
          145 + pulse * 18,
          145 + pulse * 18,
          0,
          SIX_REALM_HEX[i],
          (0.18 + 0.07 * pulse * flashScale) * comfortScale,
          true,
        );
        if (!this.stress) {
          const u = (time * 0.22 + i / 6) % 1;
          const pr = r * (1 - u * 0.65);
          this.drawAmbient(
            shardTex,
            Math.cos(a) * pr,
            Math.sin(a) * pr,
            7,
            18,
            a - Math.PI / 2,
            SIX_REALM_HEX[i],
            (1 - u) * 0.42 * comfortScale,
            true,
          );
        }
      }
      this.drawAmbient(
        ringTex,
        0,
        0,
        695 + pulse * 14,
        695 + pulse * 14,
        time * 0.12,
        pal.hexPrimary,
        0.24 * comfortScale,
        true,
      );
    }

    // Hide unused pooled ambient sprites
    for (
      let i = this.ambientUsed;
      i < this.ambientPool.length && this.ambientPool[i].visible;
      i++
    ) {
      this.ambientPool[i].visible = false;
    }
  }

  beginFeatures() {
    this.featureUsed = 0;
  }

  renderArenaFeature(feature: ArenaFeature, time: number) {
    if (feature.active === false) return;
    const { x, y, r, kind } = feature;
    const size = Math.max(24, r * 2);
    const comfortScale = settings.comfort ? 0.65 : 1;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.8 + x * 0.03);
    const ringTex = getStamp("ring");
    const flareTex = getStamp("flare");
    const portalTex = getStamp("portal");
    const pylonTex = getStamp("pylon");
    const shardTex = getStamp("shard");
    const col = feature.color;

    if (kind === "portal") {
      const c = col ?? 0xa45eff;
      this.drawFeatureSprite(
        flareTex,
        x,
        y,
        size * 1.4,
        size * 1.4,
        0,
        c,
        0.34 * comfortScale,
        true,
      );
      this.drawFeatureSprite(
        portalTex,
        x,
        y,
        size * (0.95 + 0.1 * pulse),
        size * (0.95 + 0.1 * pulse),
        time * 1.2,
        c,
        0.78 * comfortScale,
        true,
      );
    } else if (kind === "power_zone") {
      const c = col ?? 0x52d6ff;
      this.drawFeatureSprite(
        flareTex,
        x,
        y,
        size * 1.15,
        size * 1.15,
        0,
        c,
        (0.2 + 0.1 * pulse) * comfortScale,
        true,
      );
      this.drawFeatureSprite(
        ringTex,
        x,
        y,
        size,
        size,
        time * 0.45,
        c,
        (0.55 + 0.2 * pulse) * comfortScale,
        true,
      );
    } else if (kind === "hazard") {
      const c = col ?? 0xff5a36;
      this.drawFeatureSprite(
        flareTex,
        x,
        y,
        size * 1.1,
        size * 1.1,
        0,
        c,
        (0.22 + 0.12 * pulse) * comfortScale,
        true,
      );
      this.drawFeatureSprite(
        ringTex,
        x,
        y,
        size * (0.92 + 0.08 * pulse),
        size * (0.92 + 0.08 * pulse),
        -time * 0.65,
        c,
        (0.58 + 0.2 * pulse) * comfortScale,
        true,
      );
    } else if (kind === "pylon") {
      const c = col ?? 0xe8c36c;
      this.drawFeatureSprite(
        flareTex,
        x,
        y,
        size * 1.35,
        size * 1.35,
        0,
        c,
        0.28 * comfortScale,
        true,
      );
      this.drawFeatureSprite(
        pylonTex,
        x,
        y,
        size * 0.78,
        size * 0.78,
        0,
        c,
        0.9,
        false,
      );
      this.drawFeatureSprite(
        ringTex,
        x,
        y,
        size * (1 + 0.08 * pulse),
        size * (1 + 0.08 * pulse),
        time * 0.35,
        c,
        0.5 * comfortScale,
        true,
      );
    } else {
      // resource node
      const c = col ?? 0xffd85a;
      this.drawFeatureSprite(
        flareTex,
        x,
        y,
        size * (1.2 + 0.18 * pulse),
        size * (1.2 + 0.18 * pulse),
        0,
        c,
        0.4 * comfortScale,
        true,
      );
      this.drawFeatureSprite(
        shardTex,
        x,
        y,
        size * 0.42,
        size * 0.68,
        Math.sin(time * 2.5) * 0.18,
        c,
        0.92,
        true,
      );
      if (feature.progress !== undefined && feature.progress > 0) {
        const p = Math.min(1, Math.max(0, feature.progress));
        this.drawFeatureSprite(
          ringTex,
          x,
          y,
          size * (0.7 + 0.4 * p),
          size * (0.7 + 0.4 * p),
          time * 1.4,
          0xffffff,
          0.45 * comfortScale,
          true,
        );
      }
    }
  }

  renderModifierPulse(
    kind: "hazard" | "silence" | "portal" | "healing" | "reflect",
    x: number,
    y: number,
    r: number,
    progress: number,
  ) {
    const u = Math.max(0, Math.min(1, progress));
    const fade = (1 - u) * (settings.comfort ? 0.55 : 0.85);
    const sz = Math.max(32, r * 2 * (0.65 + 0.55 * u));
    const ringTex = getStamp("ring");
    const flareTex = getStamp("flare");
    const colorMap: Record<typeof kind, number> = {
      hazard: 0xff6e30,
      silence: 0x8f7aa8,
      portal: 0xa855f7,
      healing: 0x4ade80,
      reflect: 0xc084fc,
    };
    const col = colorMap[kind];
    this.drawFeatureSprite(flareTex, x, y, sz * 1.15, sz * 1.15, 0, col, fade * 0.42, kind !== "silence");
    this.drawFeatureSprite(ringTex, x, y, sz, sz, u * (kind === "portal" ? 3.2 : 1.4), col, fade * 0.82, kind !== "silence");
  }

  endFeatures() {
    for (
      let i = this.featureUsed;
      i < this.featurePool.length && this.featurePool[i].visible;
      i++
    ) {
      this.featurePool[i].visible = false;
    }
  }

  destroy() {
    this.root.destroy({ children: true });
    this.ambientPool.length = 0;
    this.featurePool.length = 0;
  }
}
