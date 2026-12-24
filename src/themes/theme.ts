export interface Theme {
  id: string;
  name: string;
  previewColors: string[];
  unlockRule: string[];
  assets: Record<string, string>;
  anchor: [number, number];
  geometry: { shape: string; stroke: number; sides: number };
  vfx: {
    bg: string;
    pattern: string;
    primary: string;
    accent: string;
    particle: string;
    trail: string;
    bloom: number;
    vignette: number;
    shake: number;
  };
  ui: {
    font: string;
    panel: string;
    border: string;
    button: string;
    health: string;
    text: string;
  };
  audio: {
    wave: OscillatorType;
    hz: number;
    shot: string;
    impact: string;
    kill: string;
    music: string;
  };
}
declare const __THEMES__: Theme[];
export const themes = __THEMES__;
export const root = (t: Theme) => "./assets/themes/" + t.id + "/";
export async function manifests() {
  if (location.protocol === "file:") return;
  await Promise.all(
    themes.map(async (t, i) => {
      try {
        const r = await fetch(root(t) + "theme.json", { cache: "no-store" }),
          n = await r.json();
        if (
          n.id === t.id &&
          n.vfx?.primary &&
          n.geometry &&
          n.ui &&
          n.assets &&
          n.audio &&
          n.unlockRule
        )
          themes[i] = n;
      } catch {}
    }),
  );
}
export function apply(t: Theme) {
  const s = document.documentElement.style;
  for (const [k, v] of Object.entries({ ...t.ui, ...t.vfx }))
    s.setProperty("--" + k, String(v));
  document.documentElement.dataset.theme = t.id;
}
