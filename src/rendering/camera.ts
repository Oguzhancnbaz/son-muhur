import D from "../data/balance.json";

/** Kamera menzille birlikte uzaklaşır. Yalnızca görünümdür; konum, hız ve hasar değişmez. */
const BASE = D.tower.range;
const CLOSEST = 1;
const FARTHEST = 0.55;
/** Ekranın menzilden bağımsız ölçeği. */
const fit = (w: number, h: number) => Math.min(w / 795, h / (w / h < 0.91 ? 950 : 901));
/**
 * Menzile göre istenen yakınlık: başlangıç menzilinde 1, büyüdükçe azalır.
 * Tam oran düşmanları okunmaz yapar; küçük ekranda kamera daha az uzaklaşır.
 */
export const zoomFor = (range: number, w = 1280, h = 720) =>
  Math.min(CLOSEST, Math.max(FARTHEST, (BASE / Math.max(1, range)) ** (fit(w, h) < 0.6 ? 0.5 : 0.7)));
/** O anki yakınlık çarpanı. */
export const camera = { k: 1 };
/** Kamerayı hedefe yaklaştırır; `snap` tur açılırken ve hareket azaltmada beklemeden yerleştirir. */
export function follow(range: number, dt: number, w: number, h: number, snap = false) {
  const to = zoomFor(range, w, h),
    gap = to - camera.k;
  camera.k = snap || Math.abs(gap) < 0.0005 ? to : camera.k + gap * (1 - Math.exp(-dt * 3.2));
}
export const fieldZoom = (w: number, h: number) => fit(w, h) * camera.k;
