import type { Save } from "./game";
import { getTotalStars } from "./campaign";
import { towerRank, troopRank } from "./mastery";

/** Kale: bütün ilerlemenin tek yerde görünen karşılığı. Yalnızca görünüm ve bir kerelik kristal verir. */
export const CASTLE = [
  { name: "Harabe", need: 0, adds: "Yalnız bir kule ve yıkık surlar" },
  { name: "Kamp", need: 6, adds: "İlk sur parçaları ayağa kalkar" },
  { name: "Karakol", need: 18, adds: "Askerlerin surda nöbet tutar" },
  { name: "Hisar", need: 40, adds: "Surun yarısından çoğu onarılır" },
  { name: "Kale", need: 80, adds: "Dört köşeye burç dikilir" },
  { name: "Başkent", need: 140, adds: "Sur halkası tamamlanır" },
  { name: "Efsane", need: 220, adds: "Kalenin üstünde altın mühür döner" },
] as const;
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
export function castleParts(save: Save) {
  const l = save.legend;
  let towers = 0,
    troops = 0;
  for (const id of Object.keys(l.towers)) towers += towerRank(l, id).level - 1;
  for (const id of Object.keys(l.troops)) for (const k of [0, 1] as const) troops += troopRank(l, id, k).level - 1;
  return [
    { name: "Biten görev", points: l.quests.done },
    { name: "Kule ustalığı", points: towers * 2 },
    { name: "Asker ustalığı", points: troops },
    { name: "Ezeli düşman kupası", points: sum(l.trophies) * 4 },
    { name: "Yenilen boss türü", points: Object.keys(l.felled).length },
    { name: "Harita yıldızı", points: Math.floor(getTotalStars(save.campaign) / 4) },
  ];
}
export function castleOf(save: Save) {
  const points = castleParts(save).reduce((n, p) => n + p.points, 0);
  let rank = 0;
  while (rank + 1 < CASTLE.length && points >= CASTLE[rank + 1].need) rank++;
  return { rank, points, next: CASTLE[rank + 1] as (typeof CASTLE)[number] | undefined };
}
export const castleReward = (rank: number) => 50 * rank;
/** Ulaşılmış ama ödülü alınmamış kademeler. */
export function claimCastle(save: Save) {
  const { rank } = castleOf(save);
  if (save.legend.castle >= rank) return 0;
  const r = ++save.legend.castle,
    gain = castleReward(r);
  save.crystals += gain;
  return gain;
}
