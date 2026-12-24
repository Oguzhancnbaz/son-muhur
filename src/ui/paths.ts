import type { Game } from "../core/game";
import { safe } from "./journal";
const scenes = [
  0, 1, 2, 3, 4, 5, 6, 7, 1, 5, 0, 3, 8, 9, 10, 11, 3, 4, 3, 0, 1, 10, 5, 4, 1,
  12, 7, 8, 8, 10, 13, 7, 6, 3, 10, 0, 0, 4, 5, 13,
];
export function scene(n: number) {
  const row = Math.floor(n / 4);
  return (
    '<div class="etch" aria-hidden="true" style="--x:' +
    ((n % 4) * 100) / 3 +
    "%;--y:" +
    [1.1, 33.2, 63.7, 97.5][row] +
    '%"></div>'
  );
}
export function cardArt(id: number) {
  return scene(scenes[id] ?? 13);
}
export function preview(g: Game, id: number) {
  const k = (
    {
      0: "damage",
      1: "rate",
      2: "range",
      3: "chance",
      23: "rate",
      36: "damage",
    } as const
  )[id as 0 | 1 | 2 | 3 | 23 | 36];
  if (!k) return "";
  const candidate = Object.create(g, {
    cards: { value: new Set([...g.cards, id]) },
  }) as Game;
  candidate.has = (n: number) => candidate.cards.has(n);
  const format = (v: number) =>
    k === "chance"
      ? "%" + (v * 100).toFixed(1)
      : v.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  if (g[k] === candidate[k]) return "";
  return (
    '<div class="delta">' +
    format(g[k]) +
    " → " +
    format(candidate[k]) +
    (k === "rate" ? " / sn" : "") +
    "</div>"
  );
}
export function foresight(g: Game, id: number) {
  const hints = g
    .getFusionHints(id)
    .filter((h) => !h.active && h.candidateSatisfies.length)
    .sort(
      (a, b) =>
        Number(b.wouldUnlockNow) - Number(a.wouldUnlockNow) ||
        a.missingConditions.length - b.missingConditions.length,
    );
  const h = hints[0];
  if (!h) return "";
  const remaining = h.clauses.filter((c) => !c.met && !c.candidateSatisfies);
  return (
    '<div class="prophecy ' +
    (h.wouldUnlockNow ? "ready" : "") +
    '">' +
    (h.wouldUnlockNow ? "✦ Açılır · " : "◆ ") +
    safe(h.name) +
    '<div class="pips">' +
    h.clauses
      .map(
        (c) =>
          '<i class="' +
          (c.met ? "met" : c.candidateSatisfies ? "next" : "") +
          '"></i>',
      )
      .join("") +
    "</div>" +
    (remaining.length && !h.wouldUnlockNow
      ? "Eksik · " + remaining.map((c) => safe(c.label)).join(" · ")
      : "") +
    "</div>"
  );
}
export function routes(g: Game) {
  const first = g.routeOffers[0];
  return (
    '<div class="desc">DALGA ' +
    first.startWave +
    " – " +
    first.endWave +
    ' &nbsp; ◆ &nbsp; BİR YOL SEÇ</div><div class="choices pair">' +
    g.routeOffers
      .map(
        (o, i) =>
          '<button class="relic painted ' +
          (o.kind === "safe" ? "safe" : "risk") +
          '" data-act="evolve' +
          i +
          '">' +
          scene(o.kind === "safe" ? 14 : 15) +
          "<small>" +
          (o.kind === "safe" ? "GÜVENLİ YOL" : "RİSKLİ YOL") +
          "</small><strong>" +
          safe(o.name) +
          "</strong><span>" +
          safe(o.description) +
          "</span><aside>+" +
          Number(o.rewardGold) +
          " altın &nbsp; ◆ &nbsp; +" +
          Number(o.rewardCrystals) +
          " kristal</aside><b>" +
          (i + 1) +
          " · SEÇ</b></button>",
      )
      .join("") +
    "</div>"
  );
}
export function routeStatus(g: Game, node: HTMLElement) {
  const r = g.activeRoute;
  node.hidden = !r || r.resolved;
  if (!r || r.resolved) return;
  const label = r.name + " · " + r.progress + "/" + r.target;
  if (node.dataset.state === label) return;
  node.dataset.state = label;
  node.title = r.description;
  node.innerHTML =
    "<strong>" +
    safe(label) +
    "</strong><span>" +
    safe(r.description) +
    '</span><i style="width:' +
    Math.max(0, Math.min(100, (100 * r.progress) / Math.max(1, r.target))) +
    '%"></i>';
}
