const UNITS: [number, string][] = [
  [1e12, "Tn"],
  [1e9, "Mr"],
  [1e6, "Mn"],
  [1e3, "B"],
];
/** Büyük sayıyı üç haneye indirir: 16849994 → "16,8Mn". `from` altındaki sayılar aynen kalır. */
export function shortNumber(n: number, from = 10000, gap = "") {
  if (!Number.isFinite(n) || Math.abs(n) < from) return String(n);
  const [unit, name] = UNITS.find(([u]) => Math.abs(n) >= u) ?? [1, ""];
  const v = Math.abs(n) / unit,
    ten = v < 10 ? 100 : v < 100 ? 10 : 1;
  // Aşağı yuvarlanır: 999999 "1000B" olmaz, bakiye olduğundan büyük görünmez.
  return (n < 0 ? "-" : "") + String(Math.floor(v * ten) / ten).replace(".", ",") + gap + name;
}
