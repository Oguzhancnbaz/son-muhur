export type ShrinePathId = "a" | "b";

export interface ShrinePathDef {
  id: ShrinePathId;
  key: string;
  name: string;
  desc: string;
  vfxKey: string;
}

export interface ShrineUpgradeTrack {
  shrineIndex: 0 | 1 | 2;
  shrineName: string;
  xpThresholds: [number, number, number];
  paths: [ShrinePathDef, ShrinePathDef];
}

export const SHRINE_UPGRADES: readonly ShrineUpgradeTrack[] = [
  {
    shrineIndex: 0,
    shrineName: "Yıldırım",
    xpThresholds: [3, 8, 15],
    paths: [
      {
        id: "a",
        key: "chain",
        name: "Zincirleme Saldırı",
        desc: "Yıldırım ışını yakındaki düşmanlara sıçrayarak (+2 hedef / kademe başı +%20 güç) alan baskısı kurar.",
        vfxKey: "shrine_bolt_chain",
      },
      {
        id: "b",
        key: "stun",
        name: "Sersemletme",
        desc: "Yıldırım vuruşları hedefleri kısa süre sarsıp durdurur; bosslarda kesme ve ağır yavaşlatma sağlar.",
        vfxKey: "shrine_bolt_stun",
      },
    ],
  },
  {
    shrineIndex: 1,
    shrineName: "Güneş",
    xpThresholds: [3, 8, 15],
    paths: [
      {
        id: "a",
        key: "burn",
        name: "Sürekli Yanma",
        desc: "Güneş darbesi derin kor bırakarak kademe başı daha uzun ve güçlü süreli hasar verir.",
        vfxKey: "shrine_sun_burn",
      },
      {
        id: "b",
        key: "blast",
        name: "Patlayıcı Hasar",
        desc: "Güneş ışını temas noktasında geniş bir patlama açarak kümelenmiş düşmanları eritir.",
        vfxKey: "shrine_sun_blast",
      },
    ],
  },
  {
    shrineIndex: 2,
    shrineName: "Ay",
    xpThresholds: [3, 8, 15],
    paths: [
      {
        id: "a",
        key: "freeze",
        name: "Dondurma",
        desc: "Ay bağı ve yankısı düşmanları daha güçlü dondurur; elit ve bosslarda direnç dostu yüksek soğuk uygular.",
        vfxKey: "shrine_moon_freeze",
      },
      {
        id: "b",
        key: "dilation",
        name: "Zaman Yavaşlatma",
        desc: "Ay alanı içindeki düşmanlar ve düşman mermileri ciddi oranda yavaşlar, kule temposu hızlanır.",
        vfxKey: "shrine_moon_dilation",
      },
    ],
  },
];

export interface TripleSealTierDef {
  tier: 1 | 2 | 3;
  name: string;
  desc: string;
  damageMult: number;
  barrierPct: number;
  stunSec: number;
  cooldownTrimSec: number;
}

export const TRIPLE_SEAL_TIERS: readonly TripleSealTierDef[] = [
  {
    tier: 1,
    name: "Üçlü Mühür I",
    desc: "İlk rezonans: dengeli alan patlaması, bariyer yenilemesi ve kısa donma.",
    damageMult: 1.0,
    barrierPct: 0.25,
    stunSec: 0.6,
    cooldownTrimSec: 0,
  },
  {
    tier: 2,
    name: "Üçlü Mühür II",
    desc: "İkinci rezonans: +%35 hasar, daha güçlü bariyer ve Şok Dalgası beklemesinde -2 sn.",
    damageMult: 1.35,
    barrierPct: 0.35,
    stunSec: 0.9,
    cooldownTrimSec: 2,
  },
  {
    tier: 3,
    name: "Üçlü Mühür III+",
    desc: "Usta rezonans: +%75 hasar, geniş şok dalgası, +%45 bariyer ve Şok Dalgası beklemesinde -4 sn.",
    damageMult: 1.75,
    barrierPct: 0.45,
    stunSec: 1.2,
    cooldownTrimSec: 4,
  },
];
