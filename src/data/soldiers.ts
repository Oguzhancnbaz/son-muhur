/** Askerlerin temaya göre adı ve görünüşü. Güç, menzil ve fiyat `core/allies.ts` içinde, her temada aynıdır. */
export type ShotShape = "arrow" | "beam" | "orb" | "rock" | "ink";
export type Soldier = {
  name: string;
  /** Alt çubuktaki kısa ad (telefonda yer dar). */
  short: string;
  shape: ShotShape;
  hue: number;
};
const s = (name: string, short: string, shape: ShotShape, hue: number): Soldier => ({ name, short, shape, hue });
export const DEFAULT_SOLDIERS: [Soldier, Soldier] = [
  s("Muhafız", "Muhafız", "arrow", 0x7de8d4),
  s("Tank", "Tank", "rock", 0xffb45e),
];
export const SOLDIERS: Record<string, [Soldier, Soldier]> = {
  obsidian_arcane: [s("Rün okçusu", "Okçu", "arrow", 0xc79bff), s("Taş golem", "Golem", "rock", 0xb679ff)],
  neon_core: [s("Lazerli dron", "Dron", "beam", 0x4ff2ff), s("Plazma tankı", "Plazma", "orb", 0xff6ac8)],
  ancient_ink: [s("Fırça ustası", "Ressam", "ink", 0xc8d6dc), s("Mürekkep kaplanı", "Kaplan", "ink", 0xe59aa0)],
  ember: [s("Kor mızrakçısı", "Mızrakçı", "arrow", 0xff9a4d), s("Lav canavarı", "Lav", "rock", 0xff6a2b)],
  winter: [s("Buz avcısı", "Avcı", "arrow", 0xbfeaff), s("Mamut", "Mamut", "rock", 0xa6dcff)],
  grove: [s("Elf okçu", "Elf", "arrow", 0xaef29a), s("Yürüyen ağaç", "Ağaç", "rock", 0x9fd46a)],
  cosmos: [s("Yıldız gözcüsü", "Gözcü", "beam", 0xb7a4ff), s("Meteor taşıyıcı", "Meteor", "rock", 0xffa86b)],
  brass: DEFAULT_SOLDIERS,
  moon: [s("Yarasa avcısı", "Yarasa", "arrow", 0xff8a9c), s("Kurt adam", "Kurt", "orb", 0xe8455f)],
};
export const soldiersOf = (theme: string) => SOLDIERS[theme] ?? DEFAULT_SOLDIERS;
