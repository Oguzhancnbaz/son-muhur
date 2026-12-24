import type { Game, Save } from "../core/game";
import { cost, D } from "../core/game";
import { elements, modes, paths, themeUnlockInfo } from "../core/expansion";
import {
  CHEST_EVERY, CHEST_REWARD, legacyOn, questAt, readyQuests, swapPrice, TIER_NAMES,
} from "../core/legend";
import { powerScale, towerMight, towerRank, troopPower, troopRank } from "../core/mastery";
import { nemesisReward, nemesisTitle } from "../core/nemesis";
import { ghostAt, RIFT_GOALS, RIFT_MODE, riftOf, twistOf, weekOf } from "../core/rift";
import { CASTLE, castleOf, castleParts, castleReward } from "../core/castle";
import {
  MAX_LEVEL, ROAD_LEVEL, SWIFT_LEVEL, TOWER_POWERS, TROOP_SKILLS, TROOP_SKILL_LEVEL, VETERAN,
} from "../data/towerPowers";
import { soldiersOf } from "../data/soldiers";
import { BOSS_LINES, EPILOGUE, PAGE_COUNT, PROLOGUE, STORY } from "../data/story";
import { embedded } from "../rendering/atlas";
import { themes } from "../themes/theme";
import { icon as I } from "./icons";
import { safe } from "./journal";
import "./legend.css";

const num = new Intl.NumberFormat("tr-TR");
const button = (act: string, html: string, cls = "", off = false, label = "") =>
  `<button data-act="${act}" class="${cls}"${off ? " disabled" : ""}${label ? ` aria-label="${label}"` : ""}>${html}</button>`;
const bar = (have: number, goal: number, cls = "") =>
  `<div class="lg-bar ${cls}" role="progressbar" aria-valuenow="${have}" aria-valuemax="${goal}"><i style="width:${goal ? Math.min(100, (100 * have) / goal) : 100}%"></i></div>`;
/** Temanın atlasından ilk kare. */
export function thumb(theme: string, slot: string, cls = "") {
  const path = themes.find((t) => t.id === theme)?.assets[slot],
    asset = path ? embedded["./assets/themes/" + theme + "/" + path] : undefined;
  if (!asset) return `<b class="lg-thumb none ${cls}">${I(slot.startsWith("boss") ? "crown" : "shield")}</b>`;
  const { frames, meta } = asset.json as { frames: object; meta: { stages?: number } },
    n = Object.keys(frames).length;
  return `<b class="lg-thumb ${cls}" style="background-image:url('${asset.png}');background-size:${meta.stages ? (n > 4 ? "300% 200%" : "200% 200%") : n === 1 ? "100% 100%" : n <= 4 ? "400% 100%" : "400% 200%"}"></b>`;
}

/* ---------------------------------------------------------------- Görevler */
function questRow(save: Save, i: number, day: number, compact = false) {
  const q = questAt(save.legend, i),
    price = swapPrice(save.legend, day);
  return `<article class="lg-quest${q.done ? " done" : ""}">
<div class="lg-ico">${I(q.def.icon)}</div>
<div class="lg-body"><strong>${q.def.text(q.goal, elements[q.element][0])}</strong>
${bar(q.have, q.goal)}<small>${num.format(q.have)} / ${num.format(q.goal)}${compact ? "" : " · " + TIER_NAMES[q.tier]} · +${q.reward} kristal</small></div>
${q.done ? button("quest" + i, "Ödülü al", "primary lg-claim") : compact ? "" : button("swap" + i, price ? "Değiştir<small>" + price + " kristal</small>" : "Değiştir<small>bedava</small>", "lg-swap", save.crystals < price)}</article>`;
}
export function questView(save: Save, day: number) {
  const { tier, done } = save.legend.quests,
    step = done % CHEST_EVERY;
  return `<p>Görevler her modda ilerler. Biten görevin yerine yenisi gelir.</p>
<div class="lg-tabs">${TIER_NAMES.map((n, i) => button("tier" + i, n, tier === i ? "selected" : "")).join("")}</div>
${[0, 1, 2].map((i) => questRow(save, i, day)).join("")}
<div class="lg-chest"><span>${Array.from({ length: CHEST_EVERY }, (_, i) => `<i class="${i < step ? "on" : ""}"></i>`).join("")}</span>
<small>Sandık: ${CHEST_EVERY - step} görev daha · +${CHEST_REWARD} kristal ve bir ekipman<br>Toplam ${done} görev bitti</small></div>`;
}

/* -------------------------------------------------------------------- Kale */
export const castleTabs = ["Kale", "Kuleler", "Askerler", "Kupalar"] as const;
const head = (tab: number) =>
  `<div class="lg-tabs">${castleTabs.map((n, i) => button("castle" + i, n, tab === i ? "selected" : "")).join("")}</div>`;
const lvl = (level: number) => `<i class="lg-lv">${level >= MAX_LEVEL ? "Usta" : "Seviye " + level}</i>`;
const xp = (r: { into: number; need: number }) => bar(r.into, r.need) + `<small>${r.need ? `${r.into} / ${r.need} deneyim` : "En yüksek seviye"}</small>`;

function overview(save: Save) {
  const { rank, points, next } = castleOf(save),
    waiting = rank > save.legend.castle;
  return `<section class="lg-castle"><small>Kademe ${rank + 1} / ${CASTLE.length}</small><h3>${CASTLE[rank].name}</h3>
${next ? bar(points - CASTLE[rank].need, next.need - CASTLE[rank].need) + `<p>${next.name} için ${next.need - points} puan daha. ${next.adds}.</p>` : "<p>Kalen tamamlandı.</p>"}
${waiting ? button("castleGift", `Kademe ödülünü al · +${castleReward(save.legend.castle + 1)} kristal`, "primary") : ""}</section>
<div class="results">${castleParts(save).map((p) => `<div>${p.name}<b>${num.format(p.points)}</b></div>`).join("")}</div>
<p>Puan topladıkça ana ekrandaki kalen büyür.</p>`;
}
function towersView(save: Save, focus: string, active: string, owned: (id: string) => boolean) {
  const l = save.legend,
    id = TOWER_POWERS[focus] ? focus : active,
    def = TOWER_POWERS[id],
    r = towerRank(l, id),
    road = l.paths[id];
  return `<div class="lg-grid">${themes.map((t, i) => button("tw" + i, thumb(t.id, "tower") + `<span>${t.name}</span><small>${owned(t.id) ? "Sv " + towerRank(l, t.id).level : "Kilitli"}</small>`, t.id === id ? "selected" : "", false, t.name)).join("")}</div>
<section class="lg-focus" style="--hue:#${def.hue.toString(16).padStart(6, "0")}"><h3>${I(def.icon)} ${def.name} ${lvl(r.level)}</h3>
<p>${def.desc}</p>${xp(r)}
<small>Kule hasarı +%${Math.round(towerMight(r.level) * 100)} · Yetenek gücü +%${Math.round((powerScale(r.level) - 1) * 100)}<br> ${SWIFT_LEVEL}. seviyede yetenek %20 daha sık çalışır${r.level >= SWIFT_LEVEL ? " (açık)" : ""}</small>
<div class="lg-roads">${(["a", "b"] as const).map((k) => button("road" + k + id, `<strong>${def.roads[k].name}</strong><small>${def.roads[k].desc}</small>`, road === k ? "selected" : "", r.level < ROAD_LEVEL)).join("")}</div>
<small>${r.level < ROAD_LEVEL ? `Yol seçimi ${ROAD_LEVEL}. seviyede açılır.` : road ? "Yolu istediğin zaman değiştirebilirsin." : "Bir yol seç."}</small></section>
<p>Yetenek ve deneyim, tura başladığın kuleye aittir. Günlük, Çetin ve Yarık'ta kapalıdır.</p>`;
}
function troopsView(save: Save, focus: string, active: string) {
  const l = save.legend,
    id = TOWER_POWERS[focus] ? focus : active,
    i = themes.findIndex((t) => t.id === id);
  const card = (kind: 0 | 1) => {
    const s = soldiersOf(id)[kind],
      r = troopRank(l, id, kind),
      skill = TROOP_SKILLS[s.shape],
      row = (at: number, name: string, desc: string) => `<li class="${r.level >= at ? "on" : ""}"><b>${at}</b><span><strong>${name}</strong> ${desc}</span></li>`;
    return `<section class="lg-focus" style="--hue:#${s.hue.toString(16).padStart(6, "0")}"><h3>${thumb(id, "ally" + kind, r.level >= MAX_LEVEL ? "gold" : "")}<span>${s.name}${lvl(r.level)}</span></h3>
${xp(r)}<small>Hasar +%${Math.round((troopPower(r.level) - 1) * 100)}</small>
<ul>${row(TROOP_SKILL_LEVEL, skill.name, skill.desc)}${row(MAX_LEVEL, VETERAN.name, VETERAN.desc)}</ul></section>`;
  };
  return `<div class="lg-pick">${button("tw" + ((i + themes.length - 1) % themes.length), "‹", "", false, "Önceki kule")}<strong>${themes[i].name}</strong>${button("tw" + ((i + 1) % themes.length), "›", "", false, "Sonraki kule")}</div>
${card(0)}${card(1)}<p>Askerler savaştıkları her dalgada ve yendikleri her düşmanda deneyim kazanır.</p>`;
}
const bossSlot = (id: string) => {
  const order = ["rb_obsidian", "rb_grove", "rb_glacier", "rb_ash", "rb_clockwork", "rb_void", "rb_final_seal", "sb_eternal_architect"];
  return "boss" + (id.startsWith("classic_") ? id.slice(8) : Math.min(6, Math.max(0, order.indexOf(id))));
};
function trophiesView(save: Save, active: string) {
  const l = save.legend,
    ids = Object.keys(BOSS_LINES);
  return `${l.nemeses.length ? l.nemeses.map((n) => `<article class="lg-nemesis">${thumb(active, bossSlot(n.id))}<div><small>${nemesisTitle(n.losses)} düşman</small><strong>${safe(n.name)}</strong>
<span>Kuleni ${n.losses} kez yıktı, son kez ${n.wave}. dalgada.${n.wound >= 0.01 ? ` Yarası var: canı %${Math.round(n.wound * 100)} eksik gelir.` : ""}</span><small>Yenersen +${nemesisReward(n.losses)} kristal ve kupası</small></div></article>`).join("") : "<p>Şu an ezeli düşmanın yok. Kuleni yıkan boss buraya adını yazdırır ve geri döner.</p>"}
<div class="lg-grid trophies">${ids.map((id) => {
    const cups = l.trophies[id] ?? 0,
      n = l.felled[id] ?? 0;
    return `<div class="${cups ? "cup" : n ? "" : "off"}">${thumb(active, bossSlot(id))}<span>${n ? BOSS_LINES[id].name : "???"}</span><small>${cups ? cups + " kupa" : n ? n + " kez yendin" : "Yenilmedi"}</small></div>`;
  }).join("")}</div>`;
}
export function castleView(save: Save, tab: number, focus: string, active: string, owned: (id: string) => boolean) {
  return head(tab) + [() => overview(save), () => towersView(save, focus, active, owned), () => troopsView(save, focus, active), () => trophiesView(save, active)][tab]();
}

/* ------------------------------------------------------------------ Hikâye */
const pageOpen = (save: Save, id: string) => !!save.campaign.completedStages[id];
const ended = (save: Save) => pageOpen(save, "r7_s10");
export const storyOpen = (save: Save) => STORY.flatMap((c) => c.pages).filter((p) => pageOpen(save, p.id)).map((p) => p.id);
export const unreadPages = (save: Save) => storyOpen(save).filter((id) => !save.legend.read.includes(id));
export const STORY_TABS = STORY.length + 1;
export function storyView(save: Save, tab: number) {
  const l = save.legend,
    fresh = new Set(unreadPages(save)),
    nav = `<div class="lg-chapters">${STORY.map((c, i) => button("story" + i, `${i + 1}${c.pages.some((p) => fresh.has(p.id)) ? "<i></i>" : ""}`, tab === i ? "selected" : "", false, c.name)).join("")}${button("story" + STORY.length, I("crown"), tab === STORY.length ? "selected" : "", false, "Boss sözleri")}</div>`,
    count = `<small class="lg-count">${storyOpen(save).length} / ${PAGE_COUNT} sayfa</small>`;
  if (tab === STORY.length)
    return nav + `<h3>Boss sözleri</h3>` + Object.entries(BOSS_LINES).map(([id, b]) => `<article class="lg-page${l.felled[id] ? "" : " locked"}"><strong>${l.felled[id] ? b.name : "???"}</strong><p>${l.felled[id] ? `“${b.enter}”<br>“${b.fall}”` : "Yenince sözleri buraya yazılır."}</p></article>`).join("");
  const c = STORY[tab] ?? STORY[0],
    any = c.id === "r1" || c.pages.some((p) => pageOpen(save, p.id)) || save.campaign.unlockedStages.some((s) => s.startsWith(c.id));
  return `${nav}<section class="lg-story" style="--hue:${c.accent}">${count}<h3>${c.name}</h3>${tab === 0 ? `<p class="lg-quote">${PROLOGUE}</p>` : ""}<p>${any ? safe(c.intro) : "Bu krallığa henüz ulaşmadın."}</p>
${c.pages.map((p) => {
    const open = pageOpen(save, p.id);
    return `<article class="lg-page${open ? "" : " locked"}${fresh.has(p.id) ? " new" : ""}"><strong>${open ? safe(p.title) : "Mühürlü sayfa"}</strong><p>${safe(open ? p.text : p.hint)}</p></article>`;
  }).join("")}
${tab === STORY.length - 1 ? (ended(save) ? `<div class="lg-end"><h3>Son</h3>${EPILOGUE.map((t) => `<p>${t}</p>`).join("")}</div>` : '<article class="lg-page locked"><strong>Son</strong><p>Arkhon\'u yenince okunur.</p></article>') : ""}</section>`;
}
export function readChapter(save: Save, tab: number) {
  const pages = STORY[tab]?.pages.filter((p) => pageOpen(save, p.id) && !save.legend.read.includes(p.id)) ?? [];
  for (const p of pages) save.legend.read.push(p.id);
  return pages.length > 0;
}

/* ------------------------------------------------------------------- Yarık */
export function riftCard(save: Save, now = Date.now()) {
  const week = weekOf(now),
    tw = twistOf(week),
    r = riftOf(save.legend, week),
    left = Math.ceil(((week + 1) * 7 - 3) - now / 864e5);
  return `<section class="lg-rift"><small>Bu hafta · ${left} gün kaldı</small><h3>${tw.name}</h3><p>${tw.desc}</p>
<div class="lg-goals">${RIFT_GOALS.map((g, i) => `<span class="${r.paid & (1 << i) ? "on" : ""}">${g.wave}. dalga<b>+${g.crystals}</b></span>`).join("")}</div>
<small>${r.best ? `En iyi ${num.format(r.best)} puan · ${r.wave} dalga. Hayaletin seni bekliyor.` : "İlk turun hayaletin olur."}</small></section>`;
}
export function riftHud(g: Game) {
  const ghost = ghostAt(g);
  if (!ghost) return `<span class="stage-pill lg-ghost">${twistOf(g.riftWeek).name} · ${num.format(g.riftScore)} puan</span>`;
  const ahead = g.riftScores.length - ghost.wave,
    text = ghost.done ? `Hayalet düştü · hedef ${num.format(ghost.best)}` : ahead > 0 ? `Hayaletten ${ahead} dalga öndesin` : ahead < 0 ? `Hayalet ${-ahead} dalga önde` : `Hayaletle ${g.riftScore >= ghost.score ? "başa baş" : num.format(ghost.score - g.riftScore) + " puan geride"}`;
  return `<span class="stage-pill mod lg-ghost" style="--mc:${ahead >= 0 ? "#7dffc8" : "#ff9a8a"}"><span class="mdot"></span><span class="lg-pts">${num.format(g.riftScore)} puan ·&nbsp;</span>${text}</span>`;
}

/* --------------------------------------------------------------- Tur sonu */
function headline(g: Game) {
  if (g.practice) return "";
  if (g.mode === RIFT_MODE) {
    const better = g.riftScore > g.riftPrev;
    return `<div class="lg-head${better ? " win" : ""}"><strong>${num.format(g.riftScore)} puan</strong><span>${better ? (g.riftPrev ? `Hayaletini ${num.format(g.riftScore - g.riftPrev)} puan geçtin` : "Haftanın ilk derecesi") : `Hayaletin ${num.format(g.riftPrev - g.riftScore)} puan önde`}</span></div>`;
  }
  if (g.mode === 6 || g.startRecord < 0) return "";
  const gap = g.startRecord - g.wave;
  if (gap < 0)
    return `<div class="lg-head win"><strong>${g.startRecord ? "Yeni rekor" : "İlk rekorun"}: dalga ${g.wave}</strong><span>${g.startRecord ? `${modes[g.mode]} modunda ${-gap} dalga ileri` : modes[g.mode]}</span></div>`;
  return g.phase === "won" ? "" : `<div class="lg-head"><strong>${gap ? `Rekoruna ${gap} dalga kaldı` : "Rekorunu yakaladın"}</strong><span>${modes[g.mode]} rekoru: dalga ${g.startRecord}</span></div>`;
}
function nemesisLine(g: Game) {
  const n = g.nemesisNote;
  if (!n) return "";
  return n.kind === "felled"
    ? `<div class="lg-note cup">${I("crown")}<span><strong>${safe(n.name)} yenildi</strong>Kupası kalene asıldı · +${n.crystals} kristal</span></div>`
    : `<div class="lg-note">${I("crit")}<span><strong>${safe(n.name)} ${n.losses > 1 ? `kuleni ${n.losses} kez yıktı` : "artık ezeli düşmanın"}</strong>Yaralı kaçtı. Geri dönecek; yenersen +${nemesisReward(n.losses)} kristal.</span></div>`;
}
function growth(g: Game) {
  if (!g.towerId || !legacyOn(g) || g.practice) return "";
  const l = g.save.legend,
    line = (pic: string, name: string, r: ReturnType<typeof towerRank>, gain: number) =>
      `<div class="lg-grow">${pic}<div><strong>${name} · ${r.level >= MAX_LEVEL ? "Usta" : "Sv " + r.level}</strong>${bar(r.into, r.need)}</div><b>+${gain}</b></div>`;
  return (
    line(thumb(g.towerId, "tower"), themes.find((t) => t.id === g.towerId)?.name ?? "Kule", towerRank(l, g.towerId), g.towerGain) +
    ([0, 1] as const).filter((k) => g.troopGain[k]).map((k) => line(thumb(g.towerId, "ally" + k), soldiersOf(g.towerId)[k].name, troopRank(l, g.towerId, k), g.troopGain[k])).join("")
  );
}
/** Oyuncuyu bekleyen en yakın iki açılım. */
export function nextGoals(save: Save) {
  const out: { text: string; have: number; goal: number }[] = [];
  let best: { name: string; level: number; price: number } | undefined;
  paths.forEach((path, b) =>
    path.forEach((i, j) => {
      const u = D.meta[i],
        level = save.levels[i] || 0;
      if (level >= u.max || (j && save.levels[b] < j)) return;
      const price = cost(u, level);
      if (!best || price < best.price) best = { name: u.name, level: level + 1, price };
    }),
  );
  if (best) out.push({ text: save.crystals >= best.price ? `${best.name} ${best.level} alınabilir` : `${best.name} ${best.level} için ${best.price - save.crystals} kristal daha`, have: save.crystals, goal: best.price });
  const locks: [string, number, number, string][] = [
    ["ancient_ink", save.best, 8, "dalga"], ["ember", save.best, 14, "dalga"], ["winter", save.best, 20, "dalga"],
    ["grove", save.records[2] || 0, 5, "boss"], ["brass", save.records[4] || 0, 15, "Çetin dalgası"], ["cosmos", save.records[1] || 0, 35, "Sonsuz dalgası"],
  ];
  const near = locks
    .filter(([id]) => !themeUnlockInfo(id, [], save).unlocked)
    .sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
  if (near) out.push({ text: `${themes.find((t) => t.id === near[0])?.name} kulesi için ${near[2] - near[1]} ${near[3]} daha`, have: near[1], goal: near[2] });
  return out;
}
export function endView(g: Game, day: number) {
  if (g.practice) return "";
  const quests = [0, 1, 2].map((i) => questRow(g.save, i, day, true)).join(""),
    grow = growth(g);
  return `${headline(g)}${nemesisLine(g)}<section class="lg-block"><h3>Görevler</h3>${quests}</section>
${grow ? `<section class="lg-block"><h3>Ustalık</h3>${grow}</section>` : ""}
<section class="lg-block"><h3>Sıradaki açılım</h3>${nextGoals(g.save).map((n) => `<div class="lg-next"><span>${n.text}</span>${bar(n.have, n.goal)}</div>`).join("")}</section>`;
}

/* ---------------------------------------------------------------- Ana ekran */
export function menuStrip(save: Save) {
  const ready = readyQuests(save.legend),
    { rank } = castleOf(save),
    pages = unreadPages(save).length,
    dot = (n: number) => (n ? `<i class="lg-dot">${n}</i>` : "");
  return `<div class="lg-strip">${button("quests", I("blade") + "<span>Görevler</span>" + dot(ready))}${button("castle", I("shield") + `<span>${CASTLE[rank].name}</span>` + dot(rank - save.legend.castle), "", false, "Kale: " + CASTLE[rank].name)}${button("story", I("theme") + "<span>Hikâye</span>" + dot(pages))}</div>`;
}
