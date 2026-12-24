export const SPEEDS = [1, 1.5, 2] as const;
/** Eski kayıtlardaki 0,5 / 0,75 / 3 / 4 değerlerini kalan hızlara taşır. */
export function normalizeSpeed(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 1) return 1;
  return n >= 2 ? 2 : 1.5;
}
export const nextSpeed = (v: number): number =>
  SPEEDS[(SPEEDS.indexOf(normalizeSpeed(v) as 1) + 1) % SPEEDS.length];
