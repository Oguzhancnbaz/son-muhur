import type { RealmId } from "./realms";

export type CrestStyle =
  | "obsidian"
  | "thorn"
  | "glacier"
  | "ember"
  | "brass"
  | "void"
  | "seal";

export interface CosmeticDef {
  id: string;
  name: string;
  description: string;
  realmId: RealmId;
  towerAccent: string;
  ringColor: string;
  crestStyle: CrestStyle;
  unlockHint: string;
}

export const COSMETIC_CATALOG: readonly CosmeticDef[] = [
  {
    id: "obsidian_arcane",
    name: "Obsidyen Mühür Arması",
    description:
      "İlk Mühür'ün mor kristal damarlarından oyulmuş kadim gözcü kulesi süslemesi.",
    realmId: "r1",
    towerAccent: "#a86bff",
    ringColor: "#d59eff",
    crestStyle: "obsidian",
    unlockHint: "Obsidyen Harabeleri 10. bölümü (Obsidyen Tahtı) tamamla.",
  },
  {
    id: "grove",
    name: "Zümrüt Kök Taçlandırması",
    description:
      "Arınmış koruluğun parlayan zümrüt filizleriyle örülü canlı kule çemberi.",
    realmId: "r2",
    towerAccent: "#4ade80",
    ringColor: "#86efac",
    crestStyle: "thorn",
    unlockHint: "Zehirli Koruluk 10. bölümü (Kadim Ağacın Kalbi) tamamla.",
  },
  {
    id: "winter",
    name: "Buzul Burcu Nişanı",
    description:
      "Mutlak sıfır ayazından kesilmiş billur kule halkası ve kırağı vurgusu.",
    realmId: "r3",
    towerAccent: "#67e8f9",
    ringColor: "#a5f3fc",
    crestStyle: "glacier",
    unlockHint: "Buzul Kalesi 10. bölümü (Mutlak Sıfır Tahtı) tamamla.",
  },
  {
    id: "ember",
    name: "Kül İmparatoru Halesi",
    description:
      "Sönmeyen volkanik korların sıcak parıltısını taşıyan ateşli kule arması.",
    realmId: "r4",
    towerAccent: "#fb923c",
    ringColor: "#fdba74",
    crestStyle: "ember",
    unlockHint:
      "Kül İmparatorluğu 10. bölümü (Kül İmparatoru'nun Krateri) tamamla.",
  },
  {
    id: "brass",
    name: "Pirinç Çark Muhafazası",
    description:
      "Kayıp Mekanik Şehir'in kusursuz dönen altın dişlileriyle bezeli kule gövdesi.",
    realmId: "r5",
    towerAccent: "#facc15",
    ringColor: "#fde047",
    crestStyle: "brass",
    unlockHint: "Kayıp Mekanik Şehir 10. bölümü (Baş Çark Tapınağı) tamamla.",
  },
  {
    id: "cosmos",
    name: "Boşluk Yıldızı Çemberi",
    description:
      "Kozmik yarıkların eflatun ışığını kule etrafında toplayan astral mühür.",
    realmId: "r6",
    towerAccent: "#c084fc",
    ringColor: "#e879f9",
    crestStyle: "void",
    unlockHint: "Boşluk Tapınağı 10. bölümü (Boşluk Mabedi) tamamla.",
  },
  {
    id: "moon",
    name: "Son Mühür Halesi",
    description:
      "Altı krallığın ışığını tek bir altın çemberde birleştiren kraliyet nişanı.",
    realmId: "r7",
    towerAccent: "#f5c56b",
    ringColor: "#fef08a",
    crestStyle: "seal",
    unlockHint: "Son Mühür 10. bölümü (Son Mühür: Arkhon'un Tahtı) tamamla.",
  },
  {
    id: "ancient_ink",
    name: "Kadim Mimar Mürekkebi",
    description:
      "Yedi krallığın mimarına ait parşömen ve altın varaklı efsanevi kule arması.",
    realmId: "r7",
    towerAccent: "#e2d4b7",
    ringColor: "#c9a96e",
    crestStyle: "seal",
    unlockHint:
      "Gizli bölüm Kadim Mimar'ın Ebedi Salonu'nu (r7_x02) tamamla.",
  },
];

const COSMETIC_BY_ID: Record<string, CosmeticDef> = Object.fromEntries(
  COSMETIC_CATALOG.map((c) => [c.id, c]),
);

export function getCosmetic(id: string): CosmeticDef | undefined {
  return COSMETIC_BY_ID[id];
}

export function getAllCosmetics(): readonly CosmeticDef[] {
  return COSMETIC_CATALOG;
}
