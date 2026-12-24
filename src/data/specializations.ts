export type SpecId =
  | "executioner"
  | "stormcaller"
  | "guardian"
  | "chronomancer"
  | "alchemist"
  | "soulbinder";

export type SpecPathId = "a" | "b";

export interface SpecPathDef {
  id: SpecPathId;
  name: string;
  desc: string;
  vfxKey: string;
}

export interface SpecUltimateDef {
  id: string;
  name: string;
  desc: string;
  cooldown: number;
  vfxKey: string;
}

export interface SpecializationDef {
  id: SpecId;
  name: string;
  enName: string;
  role: string;
  passiveName: string;
  passiveDesc: string;
  paths: [SpecPathDef, SpecPathDef];
  ultimate: SpecUltimateDef;
  strengths: string[];
  weaknesses: string[];
  elementSynergies: Record<
    number,
    { bonusName: string; desc: string; mult: number }
  >;
  vfxKey: string;
}

export const SPEC_THRESHOLDS = { unlock: 5, upgrade: 10, ultimate: 15 } as const;

export const SPECIALIZATIONS: readonly SpecializationDef[] = [
  {
    id: "executioner",
    name: "İnfazcı",
    enName: "Executioner",
    role: "Tek hedef & Boss avcısı",
    passiveName: "Kesin Hüküm",
    passiveDesc:
      "Canı %35 altındaki hedeflere +%28 infaz hasarı verir ve öldürmelerde aşırı hasarın %15'ini yakındaki hedefe taşır.",
    paths: [
      {
        id: "a",
        name: "Giyotin Çizgisi",
        desc: "İnfaz eşiği %45'e çıkar ve kritik vuruşlar zırhı %30 delerek bosslara +%20 ek hasar vurur.",
        vfxKey: "spec_exec_guillotine",
      },
      {
        id: "b",
        name: "Avcının İzi",
        desc: "Aynı hedefe ardışık her vuruş hasarı %8 artırır (en fazla +%48); hedef öldüğünde sonraki salvonun kritik şansı +%25 olur.",
        vfxKey: "spec_exec_mark",
      },
    ],
    ultimate: {
      id: "final_verdict",
      name: "Son Hüküm",
      desc: "En güçlü düşmanı (öncelikle Boss) mühürler ve kule hasarının %600'ü kadar zırh delen darbe indirir; hedef ölürse bekleme süresi %50 kısalır.",
      cooldown: 18,
      vfxKey: "ult_final_verdict",
    },
    strengths: ["Boss eritme", "Süper kritik ölçeklenmesi", "Zırhlı elitler"],
    weaknesses: ["Yoğun sürü dalgaları", "Alan kontrolü"],
    elementSynergies: {
      0: {
        bonusName: "Korlu Bıçak",
        desc: "Yanan hedeflere +%18 infaz hasarı",
        mult: 1.18,
      },
      1: {
        bonusName: "Kırılgan Buz",
        desc: "Donmuş hedeflere garantili ağır kritik (+%22 çarpan)",
        mult: 1.22,
      },
      2: {
        bonusName: "Şok Kesisi",
        desc: "İnfaz sıçraması 1 ek hedefe daha atlar",
        mult: 1.14,
      },
      3: {
        bonusName: "Vebalı Darbe",
        desc: "Zehirli hedeflerde zırh yoksayma +%25 güçlenir",
        mult: 1.16,
      },
      4: {
        bonusName: "Boşluk Giydirmesi",
        desc: "Canı %35 altı hedeflerde +%25 karanlık infaz",
        mult: 1.25,
      },
      5: {
        bonusName: "Işık Hükümdarı",
        desc: "Süper kritik eşiği %100'de +%20 ek hasar kazanır",
        mult: 1.2,
      },
    },
    vfxKey: "spec_executioner",
  },
  {
    id: "stormcaller",
    name: "Fırtına Efendisi",
    enName: "Stormcaller",
    role: "Alan hasarı & Zincirleme tempo",
    passiveName: "İyon Yükü",
    passiveDesc:
      "Her 4. salvoda en yakın hedefe +2 zincirleme sekme açar ve sekme hasarı %12 güçlenir.",
    paths: [
      {
        id: "a",
        name: "Gök Gürültüsü Ağı",
        desc: "Sekmeler yakındaki 65 birimlik alana %28 elektrik sıçratır ve elitlerde kalkan yükünü aşındırır.",
        vfxKey: "spec_storm_web",
      },
      {
        id: "b",
        name: "Fırtına Gözü",
        desc: "Şok Dalgası bekleme süresi %20 kısalır ve her yıldırım sekmesi Taşkınlık barını ek +0,8 doldurur.",
        vfxKey: "spec_storm_eye",
      },
    ],
    ultimate: {
      id: "tempest_descent",
      name: "Kasırga İnişi",
      desc: "Arenadaki 8 düşmana arka arkaya gökyüzü yıldırımı düşürür; her çarpma 120 birimdeki rakiplere +%180 hasar vurur ve 0,4 sn sarsar.",
      cooldown: 16,
      vfxKey: "ult_tempest_descent",
    },
    strengths: ["Kalabalık sürü temizliği", "Bölücü çocukları", "Taşkınlık hızı"],
    weaknesses: ["Tek hedefli boss dayanıklılığı", "Erken düşük saldırı hızı"],
    elementSynergies: {
      0: {
        bonusName: "Plazma Dalgası",
        desc: "5. salvo alan hasarı +%20 genişler",
        mult: 1.2,
      },
      1: {
        bonusName: "Kutup Fırtınası",
        desc: "Yavaşlatılmış hedeflere yıldırım +%24 hasar verir",
        mult: 1.24,
      },
      2: {
        bonusName: "Sonsuz Ark",
        desc: "+1 ek sekme ve +%25 zincirleme güç",
        mult: 1.25,
      },
      3: {
        bonusName: "Asit Yağmuru",
        desc: "Zincirleme çarpmalar zehri 2 hedefe yayar",
        mult: 1.15,
      },
      4: {
        bonusName: "Kara Şimşek",
        desc: "Zincirleme öldürmeler +%15 can emme verir",
        mult: 1.15,
      },
      5: {
        bonusName: "Güneş Patlaması",
        desc: "Her sekme +%8 kritik şansı taşır",
        mult: 1.18,
      },
    },
    vfxKey: "spec_stormcaller",
  },
  {
    id: "guardian",
    name: "Muhafız",
    enName: "Guardian",
    role: "Savunma, bariyer & karşı saldırı",
    passiveName: "Mühür Siperi",
    passiveDesc:
      "Azami bariyer +%20 artar; her dalga başında azami canın %12'si kadar bariyer kazanılır ve alınan hasar %12 azalır.",
    paths: [
      {
        id: "a",
        name: "Yansıtıcı Kale",
        desc: "Bariyerin emdiği her darbenin %180'i saldırgana ve 110 birim çevresine şok hasarı olarak geri yansır.",
        vfxKey: "spec_guard_reflect",
      },
      {
        id: "b",
        name: "Sarsılmaz Aegis",
        desc: "Bariyer aktifken kule saldırı hızı +%18 ve hasarı +%15 artar; ölümcül darbeyi dalgada 1 kez 1 canda durdurur.",
        vfxKey: "spec_guard_aegis",
      },
    ],
    ultimate: {
      id: "citadel_dome",
      name: "Hisar Kubbesi",
      desc: "4 sn boyunca hasarı %65 azaltan kubbe açar, azami bariyerin %50'sini doldurur ve yakındaki düşmanları geri iter.",
      cooldown: 20,
      vfxKey: "ult_citadel_dome",
    },
    strengths: ["Yüksek Heat hayatta kalma", "Patlayıcı/Atılgan elitlere direnç", "Bariyer sinerjisi"],
    weaknesses: ["Düşük saf hız rekoru", "Hazine goblini kovalamaca"],
    elementSynergies: {
      0: {
        bonusName: "Lav Hendek",
        desc: "Yakın temas düşmanları 2 sn yanar",
        mult: 1.16,
      },
      1: {
        bonusName: "Buz Duvarı",
        desc: "Bariyere vuran düşmanlar %35 yavaşlar",
        mult: 1.18,
      },
      2: {
        bonusName: "Bobin Kalkanı",
        desc: "Bariyer hasar emdiğinde yakındaki 2 düşmana şimşek sıçrar",
        mult: 1.15,
      },
      3: {
        bonusName: "Dikenli Zırh",
        desc: "Yansıtılan hasar zehir uygular",
        mult: 1.17,
      },
      4: {
        bonusName: "Gölge Sığınağı",
        desc: "Öldürmelerden gelen can taşması bariyere +%30 verimli geçer",
        mult: 1.2,
      },
      5: {
        bonusName: "Kutsal Siper",
        desc: "Dalga başı bariyer ve yenileme +%25 güçlenir",
        mult: 1.25,
      },
    },
    vfxKey: "spec_guardian",
  },
  {
    id: "chronomancer",
    name: "Zaman Bükücü",
    enName: "Chronomancer",
    role: "Kontrol, bekleme kısaltma & tempo",
    passiveName: "Kum Saati",
    passiveDesc:
      "Düşman hareket hızı %14 yavaşlar ve kule/sunak aktif bekleme süreleri %15 daha hızlı akar.",
    paths: [
      {
        id: "a",
        name: "Geri Sarım",
        desc: "Her Şok Dalgası düşmanları 1,1 sn geriye/yavaş akışa çeker ve son 4 sn içinde alınan hasarın %25'ini iyileştirir.",
        vfxKey: "spec_chrono_rewind",
      },
      {
        id: "b",
        name: "Hızlandırılmış Çağ",
        desc: "Taşkınlık sırasında atış hızı ek +%20 artar ve Sunak bağları 1,5 sn uzun sürer.",
        vfxKey: "spec_chrono_haste",
      },
    ],
    ultimate: {
      id: "time_dilation",
      name: "Zaman Durması",
      desc: "3,2 sn boyunca tüm düşmanları ve düşman mermilerini %80 yavaşlatır (bosslarda %45), kule atış hızını %60 artırır.",
      cooldown: 19,
      vfxKey: "ult_time_dilation",
    },
    strengths: ["Atılgan ve Hızlı dalga kontrolü", "Sunak & Şok döngüsü", "Boss yetenek pencereleri"],
    weaknesses: ["Ani yüksek HP duvarları", "Bağımsız düşük taban hasar"],
    elementSynergies: {
      0: {
        bonusName: "Hızlı Yanma",
        desc: "Yanma hasarı %25 daha sık tetiklenir",
        mult: 1.18,
      },
      1: {
        bonusName: "Mutlak Durgunluk",
        desc: "Yavaşlatma ve donma süresi +%25 uzar",
        mult: 1.25,
      },
      2: {
        bonusName: "Ark İvmesi",
        desc: "Zincirleme vuruşlar Şok beklemesini 0,08 sn kısaltır",
        mult: 1.16,
      },
      3: {
        bonusName: "Çürüme Saati",
        desc: "Zehir tikleri %20 hızlanır",
        mult: 1.18,
      },
      4: {
        bonusName: "Tutulma Döngüsü",
        desc: "İnfaz öldürmeleri Sunak beklemesini 0,25 sn kısaltır",
        mult: 1.15,
      },
      5: {
        bonusName: "Şafak Kronosu",
        desc: "Kritik vuruşlar Nihai yeteneği 0,15 sn hızlandırır",
        mult: 1.2,
      },
    },
    vfxKey: "spec_chronomancer",
  },
  {
    id: "alchemist",
    name: "Simyacı",
    enName: "Alchemist",
    role: "Ekonomi, DoT & faiz kartopu",
    passiveName: "Felsefe Taşı",
    passiveDesc:
      "Düşman altını +%18 artar, Kasa Faizi tavanı +%35 büyür ve tüm süreli hasar (DoT) etkileri +%22 güçlenir.",
    paths: [
      {
        id: "a",
        name: "Veba Kazanı",
        desc: "Zehir ve yanma taşıyan düşman ölürken 85 birimdeki rakiplere aynı etkiyi yayar ve patlayıcı +%120 hasar bırakır.",
        vfxKey: "spec_alch_cauldron",
      },
      {
        id: "b",
        name: "Altın Dönüşümü",
        desc: "Her dalga +1 ücretsiz kart yenileme veya ek +%15 altın kazancı verir; Hazine Goblini ortaya çıkma ihtimali +%40 artar.",
        vfxKey: "spec_alch_gold",
      },
    ],
    ultimate: {
      id: "transmutation",
      name: "Büyük Dönüşüm",
      desc: "Tüm arenayı 5 sn simya sisiyle kaplar; düşmanlar %25 fazla hasar alır, saniyede azami canın %2,5'ini kaybeder (boss %1) ve +%50 altın bırakır.",
      cooldown: 21,
      vfxKey: "ult_transmutation",
    },
    strengths: ["Ekonomik kartopu", "Erken Overcharge", "Zırhlı/Tank dalgaları"],
    weaknesses: ["Erken 5 dalga kırılganlığı", "Düşük anlık kurtarma"],
    elementSynergies: {
      0: {
        bonusName: "Tepkime Isısı",
        desc: "Yanma + Zehir tepkimeleri +%24 ek hasar verir",
        mult: 1.24,
      },
      1: {
        bonusName: "Sıvı Azot",
        desc: "Yavaşlatılmış düşmanlara DoT +%20 güçlenir",
        mult: 1.18,
      },
      2: {
        bonusName: "İletken Asit",
        desc: "Elektrik sıçraması iksir etkisini yeniler",
        mult: 1.15,
      },
      3: {
        bonusName: "Saf Veba",
        desc: "Zehir hasarı +%26 ve zırh eritme +%20 artar",
        mult: 1.26,
      },
      4: {
        bonusName: "Karanlık İksir",
        desc: "DoT öldürmeleri +2 altın ve +1 can verir",
        mult: 1.16,
      },
      5: {
        bonusName: "Altın Işın",
        desc: "Kritik öldürmeler %20 ihtimalle +3 altın düşürür",
        mult: 1.17,
      },
    },
    vfxKey: "spec_alchemist",
  },
  {
    id: "soulbinder",
    name: "Ruh Çağıran",
    enName: "Soulbinder",
    role: "Mühür yankıları, ruh yükü & çoklu baskı",
    passiveName: "Ruh Bağı",
    passiveDesc:
      "Ölen her düşman bir ruh yükü biriktirir (en fazla 20). Her yük kule hasarını +%1,2 artırır; boss ölümü doğrudan 10 yük verir.",
    paths: [
      {
        id: "a",
        name: "Ruh Lejyonu",
        desc: "10+ yükte her 3 sn bir hayalet mızrak fırlayarak en güçlü düşmana kule hasarının %180'ini vurur.",
        vfxKey: "spec_soul_legion",
      },
      {
        id: "b",
        name: "Yankı Rezonansı",
        desc: "Sunak bağı sırasında her öldürme bağ süresini 0,12 sn uzatır (en fazla +2 sn) ve yankı hasarı +%25 artar.",
        vfxKey: "spec_soul_echo",
      },
    ],
    ultimate: {
      id: "soul_harvest",
      name: "Ruh Hasadı",
      desc: "Tüm ruh yüklerini tüketip her yük için rastgele bir düşmana %95 zırh delen ruh küresi yollar ve yük başına +2 bariyer kazandırır.",
      cooldown: 17,
      vfxKey: "ult_soul_harvest",
    },
    strengths: ["Sürdürülebilir dalga ölçeklenmesi", "Sunak & Taşkınlık uyumu", "Esnek hasar profili"],
    weaknesses: ["Yük birikmeden zayıf açılış", "Boss Akını başlangıç temposu"],
    elementSynergies: {
      0: {
        bonusName: "Alevli Ruh",
        desc: "Ruh mızrakları hedefi 2 sn yakar",
        mult: 1.16,
      },
      1: {
        bonusName: "Donuk Hayalet",
        desc: "Ruh darbeleri hedefi %30 yavaşlatır",
        mult: 1.16,
      },
      2: {
        bonusName: "Hayalet Arkı",
        desc: "Ruh küreleri 1 ek hedefe seker",
        mult: 1.18,
      },
      3: {
        bonusName: "Çürük Ruh",
        desc: "Ruh vuruşları zehir biriktirir",
        mult: 1.17,
      },
      4: {
        bonusName: "Ölüm Sözleşmesi",
        desc: "Ruh yükü tavanı +5 ve yük başı hasar +%26 güçlenir",
        mult: 1.26,
      },
      5: {
        bonusName: "Parlak Yankı",
        desc: "Yükler bariyer doldururken +%20 daha verimli olur",
        mult: 1.18,
      },
    },
    vfxKey: "spec_soulbinder",
  },
];

export function getSpec(id: SpecId | ""): SpecializationDef | undefined {
  if (!id) return undefined;
  return SPECIALIZATIONS.find((s) => s.id === id);
}
