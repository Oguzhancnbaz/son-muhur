import type { Kind } from "../entities";
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - (1 - v) ** 3;
export const WINDUP = 0.42;
export const STRIKE = 0.26;
export type Pose = { reach: number; stretch: number };
const REST: Pose = { reach: 0, stretch: 0 };
/**
 * Saldırı öncesi geri gerilme, sonrası kuleye atılma. Yalnızca çizimi etkiler.
 * `timer` sonraki vuruşa kalan süre, `cool` vuruş aralığı; reach yarıçap cinsindendir.
 */
export function attackPose(timer: number, cool: number): Pose {
  if (timer < WINDUP) {
    const p = easeOut(clamp(1 - timer / WINDUP));
    return { reach: -0.42 * p, stretch: -0.13 * p };
  }
  const since = cool - timer;
  if (since >= 0 && since < STRIKE) {
    const p = since / STRIKE;
    // Gerilmiş konumdan başlar, öne fırlar, yerine döner.
    const reach = p < 0.3 ? -0.42 + 1.12 * easeOut(p / 0.3) : 0.7 * (1 - (p - 0.3) / 0.7) ** 2;
    return { reach, stretch: reach * 0.26 };
  }
  return REST;
}
export const DEATH: Record<Kind, { time: number; cut: number }> = {
  swarm: { time: 0.55, cut: 1 },
  dasher: { time: 0.5, cut: 1 },
  ranged: { time: 0.75, cut: 1 },
  splitter: { time: 0.55, cut: 2 },
  tank: { time: 0.85, cut: 2 },
  shielder: { time: 0.75, cut: 3 },
  treasure: { time: 0.45, cut: 1 },
  boss: { time: 1.7, cut: 4 },
};
export type Piece = {
  /** Parçanın gövde içindeki yeri (-0,5…0,5) ve ölçeği. */
  x: number;
  y: number;
  sx: number;
  sy: number;
  turn: number;
  alpha: number;
  /** 1 özgün renk, 0 simsiyah. */
  light: number;
};
const fade = (u: number, from: number) => 1 - clamp((u - from) / (1 - from));
/** Tek parça ölen türler: yerel eksende +y dışa, -y kuleye bakar. */
export function wholeDeath(kind: Kind, u: number, side: number, out: Piece): Piece {
  const e = easeOut(u);
  out.x = out.y = out.turn = 0;
  out.sx = out.sy = out.light = 1;
  out.alpha = fade(u, 0.45);
  if (kind === "dasher") {
    // Hızını alamayıp kuleye doğru sürüklenir.
    out.y = -0.55 * e;
    out.sx = 1 - 0.3 * u;
    out.sy = 1 + 0.22 * e;
    out.turn = side * 0.5 * u;
    out.light = 1 - 0.5 * u;
  } else if (kind === "ranged") {
    // Olduğu yerde erir.
    out.sx = 1 + 0.4 * e;
    out.sy = 1 - 0.72 * e;
    out.light = 1 - 0.65 * u;
  } else if (kind === "treasure") {
    out.sx = out.sy = 1 + 0.5 * e;
    out.alpha = fade(u, 0.2);
  } else {
    // Geriye savrulup devrilir.
    out.y = 0.3 * e;
    out.turn = side * 1.5 * e;
    out.sx = 1 - 0.28 * u;
    out.sy = 1 - 0.4 * u;
    out.light = 1 - 0.55 * u;
  }
  return out;
}
/** Parçalanarak ölen türler: i, `cut`×`cut` ızgaradaki parça sırası. */
export function pieceDeath(kind: Kind, u: number, i: number, cut: number, seed: number, out: Piece): Piece {
  const col = (i % cut) - (cut - 1) / 2,
    row = Math.floor(i / cut) - (cut - 1) / 2,
    wild = Math.sin(seed * 12.9 + i * 78.2);
  // Boss önce titreyip direnir, sonra dağılır.
  const hold = kind === "boss" ? 0.38 : 0,
    p = clamp((u - hold) / (1 - hold)),
    e = easeOut(p),
    far = kind === "tank" ? 0.42 : kind === "shielder" ? 0.85 : kind === "splitter" ? 0.55 : 0.7;
  out.x = col / cut + (col / cut) * far * 2 * e + wild * 0.12 * e;
  out.y = kind === "splitter" ? row / cut : row / cut + (row / cut) * far * 2 * e + 0.12 * p * p;
  if (p === 0) {
    out.x += Math.sin(u * 190 + seed) * 0.02;
    out.y += Math.cos(u * 170 + seed) * 0.02;
  }
  out.turn = wild * (kind === "tank" ? 0.7 : 1.9) * e;
  out.sx = out.sy = 1 - 0.35 * p;
  out.alpha = fade(p, kind === "tank" ? 0.6 : 0.4);
  out.light = 1 - 0.55 * p;
  return out;
}
export const newPiece = (): Piece => ({ x: 0, y: 0, sx: 1, sy: 1, turn: 0, alpha: 1, light: 1 });
/** Kule yıkılışı: süre ve sonuç ekranının bekleyeceği an (sn). */
export const FALL_TIME = 1.3;
export const FALL_PANEL = 1.5;
/** Boss dağılırken seçim ve zafer ekranlarının bekleyeceği süre (sn). */
export const BOSS_PANEL = 1.35;
