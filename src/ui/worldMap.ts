import "./worldMap.css";
import { REALMS, getRealm, type RealmDef, type RealmId } from "../data/realms";
import { ALL_STAGES, getStage, type StageDef } from "../data/stages";
import { getModifier } from "../data/modifiers";
import { getV9Boss, getV9Elite, getV9Enemy } from "../data/v9Enemies";
import { getAncientRelic } from "../data/ancientRelics";
import { bosses as CLASSIC_BOSSES } from "../core/relics";
import { icon as I } from "./icons";

export const WORLD_W = 2200;
export const WORLD_H = 1200;

export interface WorldMapStageRecord {
  stars: [boolean, boolean, boolean];
  bestSec: number;
  bestHpPct: number;
  clears: number;
}

export interface WorldMapState {
  unlockedStages: readonly string[];
  completedStages: Readonly<Record<string, WorldMapStageRecord>>;
  claimedRewards: readonly string[];
  realmMastery: Readonly<Record<string, number>>;
  lastRealmId: string;
  lastStageId: string;
  totalStars: number;
  crystals: number;
  equippedRelicCount: number;
  relicSlotLimit: number;
}

export interface WorldMapCallbacks {
  onStartStage(stageId: string): void;
  onClose(): void;
  onOpenRelics(): void;
  onOpenMastery(realmId: RealmId): void;
  onClaimChest(realmId: RealmId): void;
}

const CLASSIC_ENEMY_NAMES: Record<string, string> = {
  swarm: "Sürü Goblini",
  tank: "Zırhlı Tank",
  ranged: "Kuşatmacı",
  splitter: "Bölücü",
  shielder: "Kalkanlı",
  dasher: "Atılgan",
};

const CLASSIC_ENEMY_COLORS: Record<string, string> = {
  swarm: "#9d7eff",
  tank: "#94a3b8",
  ranged: "#38bdf8",
  splitter: "#52e5c0",
  shielder: "#ffd86e",
  dasher: "#ff6d5a",
};

const KIND_LABELS: Record<StageDef["kind"], string> = {
  tutorial: "Eğitim",
  normal: "Normal",
  elite: "Elit",
  boss: "Boss",
  secret: "Gizli",
};

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let st = seed >>> 0 || 1;
  return () => {
    st = (Math.imul(st, 1664525) + 1013904223) >>> 0;
    return st / 4294967296;
  };
}

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}d ${r}s` : `${r}s`;
}

function buildIslandPath(
  ctx: CanvasRenderingContext2D,
  r: RealmDef,
  scale = 1,
) {
  const { cx, cy, rx, ry } = r.mapRegion;
  const pts = 32;
  const seed = (r.index + 1) * 3.17;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const wobble =
      1 +
      Math.sin(a * 3 + seed) * 0.08 +
      Math.cos(a * 5 - seed * 1.4) * 0.05 +
      Math.sin(a * 7 + seed * 0.7) * 0.03;
    const x = cx + Math.cos(a) * rx * scale * wobble;
    const y = cy + Math.sin(a) * ry * scale * wobble;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  fill: string,
  stroke: string,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawStageIllustration(
  canvas: HTMLCanvasElement,
  stage: StageDef,
  realm: RealmDef,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const rng = makeRng(hashStr(stage.illustrationKey + ":" + stage.id));
  const p = realm.palette;

  // Sky / backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, p.bg);
  grad.addColorStop(0.55, p.fog);
  grad.addColorStop(1, p.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle biome glow orb
  const orbX = w * (0.28 + rng() * 0.44);
  const orbY = h * (0.22 + rng() * 0.34);
  const rg = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, w * 0.48);
  rg.addColorStop(0, p.glow + "55");
  rg.addColorStop(0.45, p.accent + "28");
  rg.addColorStop(1, "transparent");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // Distant silhouettes based on biome
  ctx.save();
  ctx.fillStyle = p.bg + "cc";
  ctx.beginPath();
  ctx.moveTo(0, h);
  const peaks = 7 + Math.floor(rng() * 4);
  for (let i = 0; i <= peaks; i++) {
    const x = (i / peaks) * w;
    const base =
      realm.biomeKey === "clockwork"
        ? h * (0.58 + (i % 2 === 0 ? -0.1 : 0.04))
        : h * (0.48 + rng() * 0.28);
    ctx.lineTo(x, base);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Biome motif details
  ctx.save();
  if (realm.biomeKey === "obsidian" || realm.biomeKey === "glacier") {
    for (let i = 0; i < 6; i++) {
      const cx = w * (0.08 + rng() * 0.84);
      const bh = 28 + rng() * 42;
      const bw = 9 + rng() * 14;
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, h);
      ctx.lineTo(cx, h - bh);
      ctx.lineTo(cx + bw / 2, h);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? p.accent + "55" : p.glow + "44";
      ctx.fill();
      ctx.strokeStyle = p.glow + "88";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (realm.biomeKey === "grove") {
    for (let i = 0; i < 10; i++) {
      const x = rng() * w;
      const y = h * (0.45 + rng() * 0.5);
      const r = 16 + rng() * 24;
      ctx.fillStyle = i % 2 === 0 ? p.accent + "2a" : p.hazard + "33";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (realm.biomeKey === "ash") {
    ctx.strokeStyle = "#ff6a2b99";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      let x = rng() * w * 0.4;
      let y = h * (0.65 + rng() * 0.3);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += 30 + rng() * 40;
        y += (rng() - 0.5) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (realm.biomeKey === "clockwork") {
    ctx.strokeStyle = p.accent + "66";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = w * (0.2 + i * 0.3) + (rng() - 0.5) * 30;
      const gy = h * (0.4 + (rng() - 0.5) * 0.25);
      const gr = 18 + rng() * 20;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (realm.biomeKey === "void" || realm.biomeKey === "final_seal") {
    ctx.strokeStyle = p.glow + "77";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(
        w * 0.5,
        h * 0.46,
        36 + i * 28,
        14 + i * 10,
        (rng() - 0.5) * 0.5,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
  }

  // Boss/Secret emblem accent
  if (stage.kind === "boss" || stage.kind === "secret") {
    const cx = w * 0.72;
    const cy = h * 0.45;
    ctx.strokeStyle = stage.kind === "boss" ? "#ff7a70bb" : "#d8b4febb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 28);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.stroke();
  }

  // Sparkling motes
  for (let i = 0; i < 24; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rad = 0.8 + rng() * 2;
    ctx.fillStyle = p.glow + (rng() > 0.5 ? "aa" : "55");
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export class WorldMapView {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private realmsBar: HTMLElement;
  private starsEl: HTMLElement;
  private crystalsEl: HTMLElement;
  private relicsBtnEl: HTMLButtonElement;
  private realmInfoEl: HTMLElement;
  private masteryBtnEl: HTMLButtonElement;
  private chestBtnEl: HTMLButtonElement;
  private drawerEl: HTMLElement;

  private state: WorldMapState;
  private callbacks: WorldMapCallbacks;
  private raf = 0;
  private prevTime = performance.now();
  private time = 0;
  private resizeObs: ResizeObserver;
  private dpr = 1;
  private vw = 1280;
  private vh = 720;

  private cam = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.85 };
  private target = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.85 };
  private minZoom = 0.45;
  private maxZoom = 1.9;

  private activeRealmId: RealmId = "r1";
  private selectedStageId: string | null = null;
  private hoverStageId: string | null = null;
  private focusedStageId: string | null = null;
  private canvasFocused = false;
  private prevFocus: HTMLElement | null = null;
  private markerPos = { x: 240, y: 880 };

  private dragging = false;
  private dragMoved = false;
  private dragStart = { x: 0, y: 0, cx: 0, cy: 0 };
  private pointers = new Map<number, { x: number; y: number }>();
  private pinchDist = 0;
  private pinchZoom = 1;

  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  private coarse = matchMedia("(pointer: coarse)");
  private edgeList: { from: StageDef; to: StageDef; secret: boolean }[] = [];
  private realmStarsCache: Record<string, number> = {};
  private bgDots: { x: number; y: number; r: number; a: number }[] = [];

  constructor(
    mount: HTMLElement,
    initialState: WorldMapState,
    callbacks: WorldMapCallbacks,
  ) {
    this.state = initialState;
    this.callbacks = callbacks;
    this.activeRealmId = (getRealm(initialState.lastRealmId)?.id ??
      "r1") as RealmId;

    // Precompute graph edges once
    const seen = new Set<string>();
    for (const s of ALL_STAGES) {
      for (const cid of s.connections) {
        const to = getStage(cid);
        if (!to) continue;
        const key = s.id < to.id ? `${s.id}|${to.id}` : `${to.id}|${s.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        this.edgeList.push({
          from: s,
          to,
          secret: s.isSecret || to.isSecret,
        });
      }
    }

    // Seeded background stars
    const rng = makeRng(90125);
    for (let i = 0; i < 160; i++) {
      this.bgDots.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: 0.7 + rng() * 1.9,
        a: 0.12 + rng() * 0.42,
      });
    }

    // Build DOM shell
    this.root = document.createElement("section");
    this.root.className = "wmap";
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-label", "Kadim Krallıklar Dünya Haritası");
    this.root.innerHTML = `
      <canvas class="wmap-canvas" tabindex="0" role="application" aria-label="Kadim Krallıklar Dünya Haritası. Ok tuşlarıyla açık bölümler arasında gezinin, Enter veya Boşluk ile bölüm panelini açın, Escape ile kapatın."></canvas>
      <header class="wmap-top">
        <div class="wmap-brand">
          <div>
            <h2>Kadim Krallıklar</h2>
            <small>7 Krallık · 84 Bölüm · 210 Ana Yıldız</small>
          </div>
        </div>
        <div class="wmap-stats">
          <span class="wmap-pill stars" title="Toplam yıldız">★ <span data-wm="stars">0 / 210</span></span>
          <span class="wmap-pill crystals" title="Kristal">${I("crystal")}<span data-wm="crystals">0</span></span>
          <button class="wmap-btn" data-wm-act="relics">${I("crown")}<span class="lbl-hide-sm">Emanetler</span><span data-wm="relics">0/1</span></button>
          <button class="wmap-btn icon-only" data-wm-act="close" aria-label="Haritayı kapat" title="Kapat (Esc)">${I("close")}</button>
        </div>
      </header>
      <nav class="wmap-realms" aria-label="Krallık hızlı geçiş"></nav>
      <aside class="wmap-drawer" hidden aria-live="polite"></aside>
      <footer class="wmap-bottom">
        <div class="wmap-zoom" aria-label="Yakınlaştırma kontrolleri">
          <button class="wmap-btn" data-wm-act="zoomOut" aria-label="Uzaklaştır">−</button>
          <button class="wmap-btn fit" data-wm-act="zoomFit" aria-label="Tümünü gör">Sığdır</button>
          <button class="wmap-btn" data-wm-act="zoomIn" aria-label="Yakınlaştır">+</button>
        </div>
        <div class="wmap-realm-actions">
          <div class="wmap-realm-info">
            <strong data-wm="rname">Obsidyen Harabeleri</strong>
            <small data-wm="rsub">0 / 30 yıldız</small>
          </div>
          <button class="wmap-btn" data-wm-act="mastery">${I("tree")}<span class="lbl-hide-sm">Ustalık</span></button>
          <button class="wmap-btn accent" data-wm-act="chest" hidden>${I("coin")}<span>Sandık</span></button>
        </div>
      </footer>
    `;
    mount.appendChild(this.root);

    this.canvas = this.root.querySelector<HTMLCanvasElement>(".wmap-canvas")!;
    this.ctx = this.canvas.getContext("2d")!;
    this.realmsBar = this.root.querySelector<HTMLElement>(".wmap-realms")!;
    this.starsEl = this.root.querySelector<HTMLElement>('[data-wm="stars"]')!;
    this.crystalsEl =
      this.root.querySelector<HTMLElement>('[data-wm="crystals"]')!;
    this.relicsBtnEl = this.root.querySelector<HTMLButtonElement>(
      '[data-wm-act="relics"]',
    )!;
    this.realmInfoEl = this.root.querySelector<HTMLElement>(
      ".wmap-realm-info",
    )!;
    this.masteryBtnEl = this.root.querySelector<HTMLButtonElement>(
      '[data-wm-act="mastery"]',
    )!;
    this.chestBtnEl = this.root.querySelector<HTMLButtonElement>(
      '[data-wm-act="chest"]',
    )!;
    this.drawerEl = this.root.querySelector<HTMLElement>(".wmap-drawer")!;

    const startStage =
      getStage(initialState.lastStageId) ?? getStage("r1_s01")!;
    this.markerPos = { x: startStage.mapPos.x, y: startStage.mapPos.y };

    this.recomputeRealmStars();
    this.resize();
    this.focusRealm(this.activeRealmId, true);
    this.refreshChrome();
    this.bindEvents();

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(this.root);

    this.prevTime = performance.now();
    this.raf = requestAnimationFrame((now) => this.loop(now));
  }

  public updateState(next: WorldMapState) {
    this.state = next;
    this.recomputeRealmStars();
    this.refreshChrome();
    if (this.selectedStageId) {
      this.renderDrawer(this.selectedStageId);
    }
  }

  public focusRealm(realmId: RealmId, instant = false) {
    const r = getRealm(realmId);
    if (!r) return;
    this.activeRealmId = realmId;
    const fitZ = Math.min(
      this.vw / (r.mapRegion.rx * 2.55),
      this.vh / (r.mapRegion.ry * 2.85),
    );
    const z = this.clampZoom(Math.max(this.minZoom, Math.min(1.05, fitZ)));
    this.target.x = r.mapRegion.cx;
    this.target.y = r.mapRegion.cy;
    this.target.zoom = z;
    this.clampTarget();
    if (instant) {
      this.cam.x = this.target.x;
      this.cam.y = this.target.y;
      this.cam.zoom = this.target.zoom;
    }
    this.refreshChrome();
  }

  public selectStage(stageId: string | null) {
    const wasOpen = Boolean(this.selectedStageId);
    this.selectedStageId = stageId;
    if (!stageId) {
      this.drawerEl.hidden = true;
      if (wasOpen) {
        const restore = this.prevFocus && this.prevFocus.isConnected ? this.prevFocus : this.canvas;
        this.prevFocus = null;
        restore.focus();
      }
      return;
    }
    const stage = getStage(stageId);
    if (!stage) return;
    if (!wasOpen) {
      this.prevFocus = (document.activeElement as HTMLElement | null) ?? this.canvas;
    }
    this.focusedStageId = stage.id;
    this.root.dataset.focusedStage = stage.id;
    this.activeRealmId = stage.realmId;
    this.refreshChrome();
    this.renderDrawer(stageId);
    // Gently shift camera slightly left on wide screens so drawer never covers node
    const offsetWorldX = this.vw > 680 ? 150 / this.target.zoom : 0;
    this.target.x = stage.mapPos.x + offsetWorldX;
    this.target.y = stage.mapPos.y;
    this.clampTarget();
    const startBtn = this.drawerEl.querySelector<HTMLButtonElement>(".wmap-start-btn:not(:disabled)");
    const closeBtn = this.drawerEl.querySelector<HTMLButtonElement>(".wmap-drawer-close");
    (startBtn ?? closeBtn)?.focus();
  }

  public fitAll(instant = false) {
    const z = this.clampZoom(
      Math.min(this.vw / (WORLD_W * 0.98), this.vh / (WORLD_H * 0.98)),
    );
    this.target.x = WORLD_W / 2;
    this.target.y = WORLD_H / 2;
    this.target.zoom = z;
    this.clampTarget();
    if (instant) {
      this.cam.x = this.target.x;
      this.cam.y = this.target.y;
      this.cam.zoom = this.target.zoom;
    }
  }

  public destroy() {
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.root.removeEventListener("click", this.handleClick);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("focus", this.handleCanvasFocus);
    this.canvas.removeEventListener("blur", this.handleCanvasBlur);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("pointercancel", this.handlePointerUp);
    this.canvas.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("keydown", this.handleKeyDown);
    this.root.remove();
  }

  private recomputeRealmStars() {
    for (const r of REALMS) this.realmStarsCache[r.id] = 0;
    for (const s of ALL_STAGES) {
      if (s.isSecret) continue;
      const rec = this.state.completedStages[s.id];
      if (!rec) continue;
      let count = 0;
      for (const b of rec.stars) if (b) count++;
      this.realmStarsCache[s.realmId] =
        (this.realmStarsCache[s.realmId] || 0) + count;
    }
  }

  private isStageUnlocked(stageId: string): boolean {
    if (stageId === "r1_s01") return true;
    return this.state.unlockedStages.includes(stageId);
  }

  private isRealmDiscovered(realmId: RealmId): boolean {
    return ALL_STAGES.some(
      (s) => s.realmId === realmId && this.isStageUnlocked(s.id),
    );
  }

  private isChestClaimable(realmId: RealmId): boolean {
    const bossKey = `${realmId}_s10`;
    return (
      Boolean(this.state.completedStages[bossKey]) &&
      !this.state.claimedRewards.includes(`chest_${realmId}`)
    );
  }

  private refreshChrome() {
    this.starsEl.textContent = `${this.state.totalStars} / 210`;
    this.crystalsEl.textContent = String(this.state.crystals);
    const rSlot = this.relicsBtnEl.querySelector<HTMLElement>(
      '[data-wm="relics"]',
    );
    if (rSlot) {
      rSlot.textContent = `${this.state.equippedRelicCount}/${this.state.relicSlotLimit}`;
    }

    this.realmsBar.innerHTML = REALMS.map((r) => {
      const disc = this.isRealmDiscovered(r.id);
      const st = this.realmStarsCache[r.id] || 0;
      const chest = this.isChestClaimable(r.id);
      return (
        `<button class="wmap-realm-btn ${r.id === this.activeRealmId ? "active" : ""} ${disc ? "" : "locked"}" ` +
        `data-wm-realm="${r.id}" style="--rc:${r.palette.accent}">` +
        `<span class="dot"></span>` +
        `<span>${esc(r.name)}</span>` +
        `<span class="rs">${disc ? `${st}/30★` : "🔒"}</span>` +
        (chest ? `<span class="chest-dot" title="Ödül sandığı hazır"></span>` : "") +
        `</button>`
      );
    }).join("");

    const active = getRealm(this.activeRealmId) ?? REALMS[0];
    const rn = this.realmInfoEl.querySelector<HTMLElement>('[data-wm="rname"]');
    const rs = this.realmInfoEl.querySelector<HTMLElement>('[data-wm="rsub"]');
    const mast = this.state.realmMastery[active.id] || 0;
    if (rn) rn.textContent = active.name;
    if (rs) {
      rs.textContent = `${this.realmStarsCache[active.id] || 0}/30 yıldız · Ustalık ${mast}/5`;
    }
    const claimable = this.isChestClaimable(active.id);
    this.chestBtnEl.hidden = !claimable;
    this.masteryBtnEl.disabled = !this.isRealmDiscovered(active.id);
  }

  private renderDrawer(stageId: string) {
    const stage = getStage(stageId);
    const realm = stage ? getRealm(stage.realmId) : undefined;
    if (!stage || !realm) {
      this.drawerEl.hidden = true;
      return;
    }
    const unlocked = this.isStageUnlocked(stage.id);
    const rec = this.state.completedStages[stage.id];
    const bossV9 =
      stage.bossId && !stage.bossId.startsWith("boss")
        ? getV9Boss(stage.bossId)
        : undefined;
    const classicBossIdx =
      stage.bossId && stage.bossId.startsWith("boss")
        ? Number(stage.bossId.slice(4))
        : -1;
    const eliteDef = stage.eliteKind ? getV9Elite(stage.eliteKind) : undefined;

    const enemyChips = stage.enemyRoster
      .map((k) => {
        const v9 = getV9Enemy(k);
        const name = v9 ? v9.name : (CLASSIC_ENEMY_NAMES[k] ?? k);
        const color = v9 ? v9.colorHex : (CLASSIC_ENEMY_COLORS[k] ?? "#94a3b8");
        const title = v9 ? v9.role : name;
        return `<span class="wmap-chip" title="${esc(title)}"><span class="cdot" style="background:${color}"></span>${esc(name)}</span>`;
      })
      .join("");

    const modChips = stage.modifiers
      .map((mid) => {
        const m = getModifier(mid);
        if (!m) return "";
        return `<span class="wmap-chip" title="${esc(m.desc)}"><span class="cdot" style="background:${m.color}"></span>${esc(m.name)}</span>`;
      })
      .join("");

    const relicReward = stage.firstClear.relicId
      ? getAncientRelic(stage.firstClear.relicId)
      : undefined;

    const starsHtml = stage.stars
      .map((obj, idx) => {
        const done = Boolean(rec?.stars[idx]);
        return `<div class="wmap-star-row ${done ? "done" : ""}"><span class="st">${done ? "★" : "☆"}</span><span>${esc(obj.label)}</span></div>`;
      })
      .join("");

    const unlockHint = (() => {
      if (unlocked) return "";
      if (stage.unlock.secretHint) return stage.unlock.secretHint;
      const parts: string[] = [];
      if (stage.unlock.prevStageId) {
        const prev = getStage(stage.unlock.prevStageId);
        parts.push(`${prev ? prev.name : stage.unlock.prevStageId} tamamlanmalı`);
      }
      if (stage.unlock.minStars) {
        parts.push(`En az ${stage.unlock.minStars} yıldız gerekli`);
      }
      return parts.join(" · ") || "Önceki bölümleri tamamla";
    })();

    this.drawerEl.style.setProperty("--dc", realm.palette.accent);
    this.drawerEl.hidden = false;
    this.drawerEl.innerHTML = `
      <div class="wmap-illust-wrap">
        <canvas class="wmap-illust" width="380" height="128"></canvas>
        <div class="wmap-illust-overlay">
          <div class="wmap-illust-top">
            <div class="wmap-badges">
              <span class="wmap-badge">${esc(realm.name)}</span>
              <span class="wmap-badge ${stage.kind}">${KIND_LABELS[stage.kind]}</span>
            </div>
            <button class="wmap-btn wmap-drawer-close" data-wm-act="closeDrawer" aria-label="Bölüm panelini kapat">${I("close")}</button>
          </div>
          <div class="wmap-drawer-title">
            <h3>${esc(stage.name)}</h3>
          </div>
        </div>
      </div>
      <div class="wmap-drawer-scroll">
        <p class="wmap-story">${esc(stage.story)}</p>
        <div class="wmap-meta-grid">
          <div class="wmap-meta-cell"><small>Dalga</small><strong>${stage.waves}</strong></div>
          <div class="wmap-meta-cell"><small>Önerilen Güç</small><strong>${stage.recommendedPower}</strong></div>
          <div class="wmap-meta-cell"><small>En İyi</small><strong>${rec ? `${formatTime(rec.bestSec)} · %${Math.round(rec.bestHpPct)}` : "—"}</strong></div>
        </div>
        ${
          bossV9
            ? `<div class="wmap-card boss">
                <strong>⚔ ${esc(bossV9.name)} — ${esc(bossV9.title)}</strong>
                <small>${esc(bossV9.lore)}</small>
                <small style="color:#ffd89b;margin-top:4px">Karşı oyun: ${esc(bossV9.phases[0].counterplay)}</small>
              </div>`
            : classicBossIdx >= 0 && CLASSIC_BOSSES[classicBossIdx]
              ? `<div class="wmap-card boss"><strong>⚔ ${esc(CLASSIC_BOSSES[classicBossIdx])}</strong><small>Bölüm sonu boss savaşı</small></div>`
              : ""
        }
        ${
          eliteDef
            ? `<div class="wmap-card"><strong>◆ Elit: ${esc(eliteDef.name)}</strong><small>${esc(eliteDef.role)}</small></div>`
            : ""
        }
        ${
          stage.arenaFeature.kind !== "none"
            ? `<div class="wmap-card feature"><strong>✦ ${esc(stage.arenaFeature.label)}</strong><small>${esc(stage.arenaFeature.desc)}</small></div>`
            : ""
        }
        <div>
          <div class="wmap-sec-title">Düşman Türleri</div>
          <div class="wmap-chips">${enemyChips}</div>
        </div>
        ${
          modChips
            ? `<div><div class="wmap-sec-title">Bölüm Modifiyerleri</div><div class="wmap-chips">${modChips}</div></div>`
            : ""
        }
        <div>
          <div class="wmap-sec-title">Yıldız Görevleri</div>
          <div class="wmap-stars">${starsHtml}</div>
        </div>
        <div>
          <div class="wmap-sec-title">${rec ? "Tamamlama Ödülleri (İlk alındı)" : "İlk Tamamlama Ödülleri"}</div>
          <div class="wmap-rewards">
            <span class="wmap-reward">${I("crystal")}+${stage.firstClear.crystals} kristal</span>
            ${relicReward ? `<span class="wmap-reward relic">✦ ${esc(relicReward.name)}</span>` : ""}
            ${stage.firstClear.loreTitle ? `<span class="wmap-reward">📜 ${esc(stage.firstClear.loreTitle)}</span>` : ""}
            ${stage.firstClear.cosmeticId ? `<span class="wmap-reward">◆ Kozmetik</span>` : ""}
          </div>
        </div>
      </div>
      <div class="wmap-drawer-foot">
        ${
          unlocked
            ? `<button class="wmap-btn accent wmap-start-btn" data-wm-act="start" data-wm-stage="${stage.id}">${I("play")}<span>Savaşa Başla</span></button>`
            : `<div class="wmap-lock-note">🔒 ${esc(unlockHint)}</div><button class="wmap-btn wmap-start-btn" disabled>Kilitli</button>`
        }
      </div>
    `;

    const illCanvas =
      this.drawerEl.querySelector<HTMLCanvasElement>(".wmap-illust");
    if (illCanvas) drawStageIllustration(illCanvas, stage, realm);
  }

  private resize() {
    const rect = this.root.getBoundingClientRect();
    this.vw = Math.max(320, rect.width || innerWidth);
    this.vh = Math.max(320, rect.height || innerHeight);
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
    this.minZoom = Math.min(
      this.vw / (WORLD_W * 1.08),
      this.vh / (WORLD_H * 1.08),
    );
    this.minZoom = Math.max(0.24, Math.min(0.65, this.minZoom));
    this.target.zoom = this.clampZoom(this.target.zoom);
    this.cam.zoom = this.clampZoom(this.cam.zoom);
    this.clampTarget();
  }

  private clampZoom(z: number): number {
    return Math.max(this.minZoom, Math.min(this.maxZoom, z));
  }

  private clampTarget() {
    const padX = Math.max(120, this.vw * 0.25 / this.target.zoom);
    const padY = Math.max(120, this.vh * 0.25 / this.target.zoom);
    this.target.x = Math.max(-padX + 200, Math.min(WORLD_W + padX - 200, this.target.x));
    this.target.y = Math.max(-padY + 140, Math.min(WORLD_H + padY - 140, this.target.y));
  }

  private screenToWorld(sx: number, sy: number) {
    return {
      x: this.cam.x + (sx - this.vw / 2) / this.cam.zoom,
      y: this.cam.y + (sy - this.vh / 2) / this.cam.zoom,
    };
  }

  private pickStageAt(sx: number, sy: number, isTouch = false): StageDef | null {
    const w = this.screenToWorld(sx, sy);
    const touchPad = isTouch || this.coarse.matches ? 12 : 0;
    const hitR = Math.max(26, 28 / Math.sqrt(this.cam.zoom)) + touchPad;
    let best: StageDef | null = null;
    let bestD = hitR * hitR;
    for (const s of ALL_STAGES) {
      const dx = s.mapPos.x - w.x;
      const dy = s.mapPos.y - w.y;
      const d = dx * dx + dy * dy;
      if (d <= bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private getNavigableStages(): StageDef[] {
    return ALL_STAGES.filter((s) => this.isStageUnlocked(s.id)).sort((a, b) => {
      const ra = getRealm(a.realmId)?.index ?? 0;
      const rb = getRealm(b.realmId)?.index ?? 0;
      if (ra !== rb) return ra - rb;
      if (a.isSecret !== b.isSecret) return a.isSecret ? 1 : -1;
      return a.stageNumber - b.stageNumber;
    });
  }

  private focusNavStage(stage: StageDef) {
    this.focusedStageId = stage.id;
    this.root.dataset.focusedStage = stage.id;
    this.activeRealmId = stage.realmId;
    this.target.x = stage.mapPos.x;
    this.target.y = stage.mapPos.y;
    this.clampTarget();
    const rec = this.state.completedStages[stage.id];
    const stars = rec ? rec.stars.filter(Boolean).length : 0;
    const realmName = getRealm(stage.realmId)?.name ?? "";
    this.canvas.setAttribute(
      "aria-label",
      `${realmName}, ${stage.name}, ${stars}/3 yıldız. Açmak için Enter veya Boşluk.`,
    );
    this.refreshChrome();
  }

  private handleCanvasFocus = () => {
    this.canvasFocused = true;
    if (!this.focusedStageId) {
      const initial =
        getStage(this.state.lastStageId) ?? this.getNavigableStages()[0];
      if (initial && this.isStageUnlocked(initial.id)) {
        this.focusedStageId = initial.id;
        this.root.dataset.focusedStage = initial.id;
      }
    }
  };

  private handleCanvasBlur = () => {
    this.canvasFocused = false;
  };

  private bindEvents() {
    this.root.addEventListener("click", this.handleClick);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("focus", this.handleCanvasFocus);
    this.canvas.addEventListener("blur", this.handleCanvasBlur);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("pointercancel", this.handlePointerUp);
    this.canvas.addEventListener("wheel", this.handleWheel, { passive: false });
    window.addEventListener("keydown", this.handleKeyDown);
  }

  private handleClick = (e: MouseEvent) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-wm-act], [data-wm-realm]",
    );
    if (!btn) return;
    const realmId = btn.dataset.wmRealm as RealmId | undefined;
    if (realmId) {
      this.focusRealm(realmId);
      return;
    }
    const act = btn.dataset.wmAct;
    if (act === "close") this.callbacks.onClose();
    else if (act === "closeDrawer") this.selectStage(null);
    else if (act === "relics") this.callbacks.onOpenRelics();
    else if (act === "mastery")
      this.callbacks.onOpenMastery(this.activeRealmId);
    else if (act === "chest") this.callbacks.onClaimChest(this.activeRealmId);
    else if (act === "zoomIn") {
      this.target.zoom = this.clampZoom(this.target.zoom * 1.25);
      this.clampTarget();
    } else if (act === "zoomOut") {
      this.target.zoom = this.clampZoom(this.target.zoom / 1.25);
      this.clampTarget();
    } else if (act === "zoomFit") {
      this.fitAll();
    } else if (act === "start" && btn.dataset.wmStage) {
      this.callbacks.onStartStage(btn.dataset.wmStage);
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.dragMoved = false;
      this.dragStart = {
        x: e.clientX,
        y: e.clientY,
        cx: this.target.x,
        cy: this.target.y,
      };
      this.canvas.classList.add("dragging");
    } else if (this.pointers.size === 2) {
      const [a, b] = Array.from(this.pointers.values());
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      this.pinchZoom = this.target.zoom;
      this.dragMoved = true;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.pointers.has(e.pointerId)) {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = Array.from(this.pointers.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.target.zoom = this.clampZoom(this.pinchZoom * (d / this.pinchDist));
        this.clampTarget();
        return;
      }
      if (this.dragging) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        if (Math.hypot(dx, dy) > 8) this.dragMoved = true;
        this.target.x = this.dragStart.cx - dx / this.target.zoom;
        this.target.y = this.dragStart.cy - dy / this.target.zoom;
        this.clampTarget();
      }
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const hit = this.pickStageAt(e.clientX - rect.left, e.clientY - rect.top);
    this.hoverStageId = hit?.id ?? null;
    this.canvas.style.cursor = hit ? "pointer" : "grab";
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      const wasClick = this.dragging && !this.dragMoved;
      this.dragging = false;
      this.canvas.classList.remove("dragging");
      if (wasClick) {
        const rect = this.canvas.getBoundingClientRect();
        const hit = this.pickStageAt(
          e.clientX - rect.left,
          e.clientY - rect.top,
          e.pointerType === "touch",
        );
        if (hit) this.selectStage(hit.id);
        else if (this.selectedStageId) this.selectStage(null);
      }
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const before = this.screenToWorld(sx, sy);
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    const nextZoom = this.clampZoom(this.target.zoom * factor);
    this.target.zoom = nextZoom;
    this.target.x = before.x - (sx - this.vw / 2) / nextZoom;
    this.target.y = before.y - (sy - this.vh / 2) / nextZoom;
    this.clampTarget();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      e.preventDefault();
      if (this.selectedStageId) this.selectStage(null);
      else this.callbacks.onClose();
      return;
    }
    if (this.selectedStageId) return;
    if (
      e.key === "ArrowRight" ||
      e.key === "ArrowDown" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowUp"
    ) {
      const list = this.getNavigableStages();
      if (!list.length) return;
      e.preventDefault();
      const idx = Math.max(
        0,
        list.findIndex((s) => s.id === (this.focusedStageId ?? this.state.lastStageId)),
      );
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      const next = list[(idx + step + list.length) % list.length];
      this.canvasFocused = true;
      this.canvas.focus();
      this.focusNavStage(next);
      return;
    }
    if (
      (e.key === "Enter" || e.key === " ") &&
      document.activeElement === this.canvas
    ) {
      e.preventDefault();
      const targetId =
        this.focusedStageId ??
        this.getNavigableStages()[0]?.id ??
        "r1_s01";
      this.selectStage(targetId);
    }
  };

  private loop(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - this.prevTime) / 1000));
    this.prevTime = now;
    this.time += this.reduced.matches ? 0 : dt;

    // Smooth camera lerp
    const k = 1 - Math.exp(-dt * 11);
    this.cam.x += (this.target.x - this.cam.x) * k;
    this.cam.y += (this.target.y - this.cam.y) * k;
    this.cam.zoom += (this.target.zoom - this.cam.zoom) * k;

    // Smooth player marker glide
    const markerStage =
      getStage(this.state.lastStageId) ?? getStage("r1_s01")!;
    const mk = 1 - Math.exp(-dt * 6);
    this.markerPos.x += (markerStage.mapPos.x - this.markerPos.x) * mk;
    this.markerPos.y += (markerStage.mapPos.y - this.markerPos.y) * mk;

    this.render();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  private render() {
    const ctx = this.ctx;
    const t = this.time;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Abyssal backdrop
    const bg = ctx.createRadialGradient(
      this.vw * 0.5,
      this.vh * 0.45,
      40,
      this.vw * 0.5,
      this.vh * 0.5,
      Math.max(this.vw, this.vh) * 0.85,
    );
    bg.addColorStop(0, "#140f25");
    bg.addColorStop(1, "#07050f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.vw, this.vh);

    // Enter world transform
    ctx.save();
    ctx.translate(this.vw / 2, this.vh / 2);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);

    // Subtle sea/cartographic lines
    ctx.strokeStyle = "rgba(180, 155, 225, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    for (let y = 0; y <= WORLD_H; y += 140) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }

    // Background stardust
    for (const d of this.bgDots) {
      ctx.fillStyle = `rgba(235, 220, 255, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. Realm organic islands
    for (const r of REALMS) {
      this.drawRealmTerrain(ctx, r, t);
    }

    // 2. Stage connection roads + flowing light motes
    this.drawConnections(ctx, t);

    // 3. Realm landmarks (animated)
    for (const r of REALMS) {
      const disc = this.isRealmDiscovered(r.id);
      for (const lm of r.landmarks) {
        this.drawLandmark(ctx, lm.kind, lm.x, lm.y, lm.scale, r, t, disc);
      }
    }

    // 4. Stage nodes
    for (const s of ALL_STAGES) {
      this.drawStageNode(ctx, s, t);
    }

    // 5. Player marker
    this.drawPlayerMarker(ctx, t);

    // 6. Soft Fog of War on undiscovered realms + crisp realm nameplates
    for (const r of REALMS) {
      const disc = this.isRealmDiscovered(r.id);
      if (!disc) this.drawRealmFog(ctx, r, t);
      this.drawRealmLabel(ctx, r, disc);
    }

    ctx.restore();
  }

  private drawRealmTerrain(
    ctx: CanvasRenderingContext2D,
    r: RealmDef,
    t: number,
  ) {
    const p = r.palette;
    const { cx, cy, rx, ry } = r.mapRegion;

    // Outer ambient aura
    ctx.save();
    const aura = ctx.createRadialGradient(
      cx,
      cy,
      rx * 0.2,
      cx,
      cy,
      Math.max(rx, ry) * 1.32,
    );
    aura.addColorStop(0, p.accent + "24");
    aura.addColorStop(0.65, p.fog + "28");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.35, ry * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Elevated cliff shadow
    ctx.save();
    ctx.translate(0, 14);
    buildIslandPath(ctx, r, 1.03);
    ctx.fillStyle = "rgba(4, 2, 10, 0.72)";
    ctx.fill();
    ctx.restore();

    // Main organic landmass
    buildIslandPath(ctx, r, 1);
    const fill = ctx.createRadialGradient(
      cx - rx * 0.2,
      cy - ry * 0.25,
      10,
      cx,
      cy,
      Math.max(rx, ry) * 1.15,
    );
    fill.addColorStop(0, p.fog);
    fill.addColorStop(0.7, p.ground);
    fill.addColorStop(1, p.bg);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = r.id === this.activeRealmId ? 2.6 : 1.6;
    ctx.strokeStyle =
      r.id === this.activeRealmId ? p.glow + "aa" : p.accent + "55";
    ctx.stroke();

    // Final Seal converging energy ring
    if (r.biomeKey === "final_seal") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.14);
      const colors = [
        "#a86bff",
        "#4ee89a",
        "#7ee8ff",
        "#ff6e3a",
        "#eab308",
        "#c084fc",
      ];
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = colors[i] + "44";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(rx, ry) * 0.78, i * 1.047, i * 1.047 + 0.78);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawConnections(ctx: CanvasRenderingContext2D, t: number) {
    for (const edge of this.edgeList) {
      const a = edge.from.mapPos;
      const b = edge.to.mapPos;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const cpx = mx - dy * 0.08;
      const cpy = my + dx * 0.08;

      const uFrom = this.isStageUnlocked(edge.from.id);
      const uTo = this.isStageUnlocked(edge.to.id);
      const cFrom = Boolean(this.state.completedStages[edge.from.id]);
      const active = uFrom && uTo;

      const realm = getRealm(edge.from.realmId);
      const accent = realm?.palette.glow ?? "#f7cc81";

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
      if (edge.secret) {
        ctx.setLineDash([6, 7]);
        ctx.lineWidth = active ? 2.4 : 1.5;
        ctx.strokeStyle = active
          ? "rgba(216, 180, 254, 0.85)"
          : "rgba(180, 145, 225, 0.28)";
        ctx.stroke();
      } else {
        ctx.lineWidth = active ? 3.2 : 1.8;
        ctx.strokeStyle = active
          ? cFrom
            ? accent + "aa"
            : "rgba(247, 204, 129, 0.45)"
          : "rgba(145, 130, 175, 0.2)";
        ctx.stroke();
      }
      ctx.restore();

      // Animated light mote along unlocked road
      if (active && !this.reduced.matches) {
        const u = (t * (edge.secret ? 0.45 : 0.32) + hashStr(edge.from.id) % 10 * 0.1) % 1;
        const iu = 1 - u;
        const px = iu * iu * a.x + 2 * iu * u * cpx + u * u * b.x;
        const py = iu * iu * a.y + 2 * iu * u * cpy + u * u * b.y;
        ctx.fillStyle = edge.secret ? "#e9d5ff" : "#ffe7a3";
        ctx.beginPath();
        ctx.arc(px, py, edge.secret ? 2.4 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawLandmark(
    ctx: CanvasRenderingContext2D,
    kind: RealmDef["landmarks"][number]["kind"],
    x: number,
    y: number,
    scale: number,
    r: RealmDef,
    t: number,
    discovered: boolean,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = discovered ? 0.92 : 0.42;
    const p = r.palette;

    if (kind === "volcano") {
      ctx.fillStyle = "#2b1616";
      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.lineTo(-6, -12);
      ctx.lineTo(6, -12);
      ctx.lineTo(20, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff682b";
      ctx.beginPath();
      ctx.ellipse(0, -11, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.6 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(95, 70, 72, ${(1 - ph) * 0.45})`;
        ctx.beginPath();
        ctx.arc(Math.sin(t + i) * 6, -14 - ph * 26, 4 + ph * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "torch") {
      const flick = 0.8 + Math.sin(t * 11 + x) * 0.2;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * flick);
      g.addColorStop(0, "#ffd26a99");
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff1b8";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 * flick, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "cloud") {
      const ox = Math.sin(t * 0.35 + y) * 14;
      ctx.fillStyle = "rgba(225, 235, 255, 0.16)";
      ctx.beginPath();
      ctx.ellipse(ox, 0, 26, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(ox + 14, -5, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "river") {
      ctx.strokeStyle = "#5eead466";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-24, Math.sin(t + x) * 3);
      ctx.quadraticCurveTo(0, -10 + Math.cos(t * 1.4) * 3, 24, 4);
      ctx.stroke();
    } else if (kind === "crystal") {
      const glow = 0.72 + Math.sin(t * 2.5 + x) * 0.28;
      ctx.fillStyle = p.accent + "99";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(8, 2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.glow;
      ctx.globalAlpha *= glow;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (kind === "gear") {
      ctx.rotate(t * 0.45 * (x % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = p.accent + "cc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.stroke();
      }
    } else if (kind === "portal") {
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = p.glow + "bb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-t * 2.2);
      ctx.strokeStyle = p.accent + "99";
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === "tree") {
      const sway = Math.sin(t * 1.2 + x) * 1.6;
      ctx.fillStyle = "#183d2c";
      ctx.beginPath();
      ctx.arc(sway, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.accent + "55";
      ctx.beginPath();
      ctx.arc(sway - 3, -3, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "spire") {
      ctx.fillStyle = p.ground;
      ctx.strokeStyle = p.glow + "88";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(7, 8);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // ruin
      ctx.fillStyle = "rgba(155, 145, 175, 0.38)";
      ctx.fillRect(-10, -8, 5, 16);
      ctx.fillRect(5, -5, 5, 13);
      ctx.fillRect(-11, -10, 22, 4);
    }

    ctx.restore();
  }

  private drawStageNode(ctx: CanvasRenderingContext2D, s: StageDef, t: number) {
    const { x, y } = s.mapPos;
    const realm = getRealm(s.realmId)!;
    const unlocked = this.isStageUnlocked(s.id);
    const rec = this.state.completedStages[s.id];
    const isSel = s.id === this.selectedStageId;
    const isHov = s.id === this.hoverStageId;
    const isKbdFocus = s.id === this.focusedStageId && this.canvasFocused;
    const isFresh = unlocked && !rec;

    const baseR =
      s.kind === "boss"
        ? 21
        : s.kind === "elite"
          ? 16
          : s.isSecret
            ? 14
            : 13.5;
    const r = baseR * (isSel ? 1.18 : isHov || isKbdFocus ? 1.1 : 1);

    ctx.save();
    ctx.translate(x, y);

    // Visible keyboard focus ring
    if (isKbdFocus && !isSel) {
      ctx.strokeStyle = "#ffe89e";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Pulsing halo for newly unlocked or selected stage
    if (isFresh || isSel) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + s.stageNumber);
      ctx.strokeStyle = isSel
        ? "#fff3c4"
        : s.kind === "boss"
          ? `rgba(255, 108, 99, ${0.45 + pulse * 0.45})`
          : realm.palette.glow + (pulse > 0.5 ? "cc" : "66");
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Node silhouette
    ctx.beginPath();
    if (s.kind === "boss" || s.isSecret) {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.96, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.96, 0);
      ctx.closePath();
    } else if (s.kind === "elite") {
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }

    if (!unlocked) {
      ctx.fillStyle = "rgba(18, 14, 30, 0.84)";
      ctx.fill();
      ctx.setLineDash(s.isSecret ? [4, 4] : []);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(155, 145, 178, 0.42)";
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = rec
        ? realm.palette.accent
        : s.kind === "boss"
          ? "#5a1b26"
          : "#1d1633";
      ctx.fill();
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.strokeStyle = isSel
        ? "#fff6d1"
        : s.kind === "boss"
          ? "#ff7a70"
          : s.isSecret
            ? "#d8b4fe"
            : realm.palette.glow;
      ctx.stroke();
    }

    // Center glyph
    ctx.fillStyle = unlocked
      ? rec
        ? "#140d21"
        : "#fff7e4"
      : "rgba(190, 180, 210, 0.55)";
    ctx.font = `700 ${s.kind === "boss" ? 13 : 11}px "Barlow Condensed", Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = !unlocked
      ? s.isSecret
        ? "?"
        : "·"
      : s.kind === "boss"
        ? "♛"
        : s.isSecret
          ? "✦"
          : String(s.stageNumber);
    ctx.fillText(label, 0, 0.5);

    // 3 Stars beneath completed/unlocked main nodes
    if (!s.isSecret && rec) {
      for (let i = 0; i < 3; i++) {
        const sx = (i - 1) * 10;
        const sy = r + 9;
        drawStarShape(
          ctx,
          sx,
          sy,
          4.5,
          2,
          rec.stars[i] ? "#ffd85f" : "rgba(35, 28, 52, 0.85)",
          rec.stars[i] ? "#fff3b0" : "rgba(160, 148, 184, 0.45)",
        );
      }
    }

    ctx.restore();
  }

  private drawPlayerMarker(ctx: CanvasRenderingContext2D, t: number) {
    const bob = Math.sin(t * 3.8) * 3.5;
    const x = this.markerPos.x;
    const y = this.markerPos.y - 28 + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(255, 216, 110, 0.24)";
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe58f";
    ctx.strokeStyle = "#2b1c0e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawRealmFog(ctx: CanvasRenderingContext2D, r: RealmDef, t: number) {
    const { cx, cy, rx, ry } = r.mapRegion;
    ctx.save();
    buildIslandPath(ctx, r, 1.06);
    const fog = ctx.createRadialGradient(
      cx + Math.sin(t * 0.25 + r.index) * 18,
      cy + Math.cos(t * 0.2 + r.index) * 12,
      10,
      cx,
      cy,
      Math.max(rx, ry) * 1.15,
    );
    fog.addColorStop(0, "rgba(15, 11, 28, 0.72)");
    fog.addColorStop(0.75, "rgba(12, 9, 24, 0.56)");
    fog.addColorStop(1, "rgba(10, 7, 20, 0.12)");
    ctx.fillStyle = fog;
    ctx.fill();
    ctx.restore();
  }

  private drawRealmLabel(
    ctx: CanvasRenderingContext2D,
    r: RealmDef,
    discovered: boolean,
  ) {
    const { cx, cy, ry } = r.mapRegion;
    const ly = cy + ry * 0.96;
    const st = this.realmStarsCache[r.id] || 0;
    ctx.save();
    ctx.font = '700 16px Cinzel, Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const text = discovered ? r.name : `🔒 ${r.name}`;
    const w = ctx.measureText(text).width + 30;
    ctx.fillStyle = "rgba(10, 7, 20, 0.84)";
    ctx.strokeStyle = discovered
      ? r.palette.accent + "88"
      : "rgba(150, 140, 175, 0.3)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, ly - 15, w, 30, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = discovered ? "#fff6e2" : "#aca2c2";
    ctx.fillText(text, cx, ly - 1);

    if (discovered) {
      ctx.font = '600 11px "Barlow Condensed", Inter, sans-serif';
      ctx.fillStyle = "#ffd86e";
      ctx.fillText(`${st} / 30 ★`, cx, ly + 22);
    }
    ctx.restore();
  }
}
