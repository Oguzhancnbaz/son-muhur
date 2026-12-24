import type { PowerPath } from "../core/legend";

/**
 * Her kulenin kendi yeteneği ve iki ustalık yolu. Yetenek tura başlanan kuleye aittir;
 * tur içinde tema değiştirmek yalnızca görünüşü değiştirir.
 */
export type PowerStats = {
  /** Ustalık seviyesinden gelen kalıcı kule hasarı payı. */
  might: number;
  /** Kaç atışta bir ya da kaç saniyede bir. */
  every: number;
  damage: number;
  radius: number;
  targets: number;
  slow: number;
  drag: number;
  freeze: number;
  burn: number;
  mark: number;
  heal: number;
  spill: number;
  /** En yakın n düşmanı yavaşlatır. */
  root: number;
  /** Isınma: tam ısıda atış hızı artışı ve dolma süresi. */
  ramp: number;
  keep: number;
  arc: number;
  collapse: number;
  reload: number;
  /** Can bu oranın altındayken ek hasar. */
  under: number;
  fury: number;
  feast: number;
};
export type PowerTrigger = "salvo" | "time" | "crit" | "ramp" | "blood";
export type PowerRoad = { name: string; desc: string; stats: Partial<PowerStats> };
export type TowerPower = {
  name: string;
  icon: string;
  hue: number;
  desc: string;
  trigger: PowerTrigger;
  /** Etkinin merkezi. */
  at: "target" | "tower" | "random" | "crowd";
  stats: Partial<PowerStats>;
  roads: Record<PowerPath, PowerRoad>;
};
export const TOWER_POWERS: Record<string, TowerPower> = {
  obsidian_arcane: {
    name: "Rün Patlaması", icon: "pulse", hue: 0xb679ff, trigger: "salvo", at: "target",
    desc: "Her 8 atışta bir hedefin altında rün patlar ve çevresindekileri de vurur.",
    stats: { every: 8, damage: 0.6, radius: 72 },
    roads: {
      a: { name: "Geniş Rün", desc: "Patlama yarıçapı yarı yarıya büyür.", stats: { radius: 108 } },
      b: { name: "Derin Rün", desc: "Vurulanlar 1,5 saniye boyunca %25 fazla hasar alır.", stats: { mark: 1.5 } },
    },
  },
  neon_core: {
    name: "Aşırı Akım", icon: "fast", hue: 0x4ff2ff, trigger: "ramp", at: "target",
    desc: "Durmadan ateş ettikçe ısınır; 6 saniyede atış hızı %12 artar, hedef kalmayınca söner.",
    stats: { every: 6, ramp: 0.12 },
    roads: {
      a: { name: "Süper İletken", desc: "Isı hedef kalmayınca sönmez, dalga boyunca korunur.", stats: { keep: 1 } },
      b: { name: "Boşalma", desc: "Tam ısıda her 10 atışta bir üç düşmana yıldırım düşer.", stats: { arc: 3, damage: 0.7 } },
    },
  },
  ancient_ink: {
    name: "Mürekkep Lekesi", icon: "crit", hue: 0xe59aa0, trigger: "crit", at: "target",
    desc: "Kritik vuruşlar mürekkep sıçratır: çevredekiler hasar alır ve 1,2 saniye yavaşlar.",
    stats: { every: 0.7, damage: 0.22, radius: 55, slow: 1.2 },
    roads: {
      a: { name: "Yayılan Leke", desc: "Leke yarı yarıya geniş bir alana sıçrar.", stats: { radius: 84 } },
      b: { name: "Kalın Mürekkep", desc: "Lekelenenler 1 saniye boyunca %25 fazla hasar alır.", stats: { mark: 1 } },
    },
  },
  ember: {
    name: "Kor Yağmuru", icon: "crit", hue: 0xff7a3d, trigger: "time", at: "random",
    desc: "Her 10 saniyede üç düşmanın üstüne kor düşer.",
    stats: { every: 10, targets: 3, damage: 0.9, radius: 42 },
    roads: {
      a: { name: "Kor Fırtınası", desc: "Üç yerine beş kor düşer.", stats: { targets: 5 } },
      b: { name: "Sönmeyen Kor", desc: "Kor değenler 3 saniye yanar.", stats: { burn: 3 } },
    },
  },
  winter: {
    name: "Buz Çemberi", icon: "range", hue: 0xa6dcff, trigger: "time", at: "tower",
    desc: "Her 12 saniyede kuleden buz halkası yayılır, değdiklerini 2 saniye yavaşlatır.",
    stats: { every: 12, damage: 0.4, radius: 170, slow: 2 },
    roads: {
      a: { name: "Tipi", desc: "Halka üçte bir daha uzağa ulaşır.", stats: { radius: 228 } },
      b: { name: "Derin Don", desc: "Halka değdiklerini kısa süre dondurur.", stats: { freeze: 0.45 } },
    },
  },
  grove: {
    name: "Kök Şifası", icon: "tree", hue: 0x9fd46a, trigger: "time", at: "tower",
    desc: "Savaşta her 5 saniyede azami canın %0,8'i kadar onarılır.",
    stats: { every: 5, heal: 0.008 },
    roads: {
      a: { name: "Saran Kökler", desc: "Aynı anda en yakın iki düşmanı 2 saniye yavaşlatır.", stats: { root: 2, slow: 2 } },
      b: { name: "Yaşam Özü", desc: "Can doluyken şifa bariyere dönüşür.", stats: { spill: 1 } },
    },
  },
  cosmos: {
    name: "Çekim Kuyusu", icon: "multi", hue: 0xb7a4ff, trigger: "time", at: "crowd",
    desc: "Her 12 saniyede en kalabalık yerde kuyu açılır; içindekiler 2,5 saniye ağırlaşır.",
    stats: { every: 12, damage: 0.5, radius: 95, drag: 2.5 },
    roads: {
      a: { name: "Olay Ufku", desc: "Kuyu %40 daha geniş açılır.", stats: { radius: 133 } },
      b: { name: "Çöküş", desc: "Kuyu kapanırken bir kez daha, iki kat güçle vurur.", stats: { collapse: 1 } },
    },
  },
  brass: {
    name: "Buhar Topu", icon: "blade", hue: 0xffb45e, trigger: "salvo", at: "target",
    desc: "Her 9 atışta bir en güçlü düşmana ağır gülle atar.",
    stats: { every: 9, damage: 1.7 },
    roads: {
      a: { name: "Şarapnel", desc: "Gülle düştüğü yerde 60 birimlik alana da vurur.", stats: { radius: 60 } },
      b: { name: "Seri Basınç", desc: "Top ateşlenince askerler de hemen ateş eder.", stats: { reload: 1 } },
    },
  },
  moon: {
    name: "Kan Ayı", icon: "crown", hue: 0xff5a70, trigger: "blood", at: "tower",
    desc: "Can %60'ın altındayken kule %12 fazla hasar verir.",
    stats: { every: 0, under: 0.6, fury: 0.12 },
    roads: {
      a: { name: "Dolunay", desc: "Öfke can %85'in altına inince başlar.", stats: { under: 0.85 } },
      b: { name: "Kan Ziyafeti", desc: "Öfkeliyken her öldürme azami canın %0,6'sını onarır.", stats: { feast: 0.006 } },
    },
  },
};
export const ROAD_LEVEL = 4;
export const SWIFT_LEVEL = 8;
export const MAX_LEVEL = 10;

/** Asker yetenekleri mermi türüne bağlıdır: 5. ve 10. seviye. */
export const TROOP_SKILLS: Record<string, { name: string; desc: string }> = {
  arrow: { name: "Delici ok", desc: "Ok bir düşmana daha seker." },
  beam: { name: "Zayıf nokta", desc: "Boss ve elitlere %30 fazla hasar verir." },
  ink: { name: "Yapışkan mürekkep", desc: "Vurduğu düşman 1,2 saniye yavaşlar." },
  orb: { name: "Taşan enerji", desc: "Patlama daha geniş alana yayılır." },
  rock: { name: "Sersemletme", desc: "Her dördüncü vuruşu düşmanı kısa süre durdurur." },
};
export const TROOP_SKILL_LEVEL = 5;
export const VETERAN = { name: "Kıdemli", desc: "Altın zırh kuşanır ve her beşinci atışı çifte yapar." };
