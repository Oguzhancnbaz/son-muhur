import { level } from "../themes/options";

declare const __AMBIENCE__: Record<string, string>;

export const trackNames = {
  menu: "Son Mühür · Eşik",
  journey: "Peace of a Journey",
  town: "Streets of the Common",
  explore: "Off the Horizon",
  dungeon: "Unknown Echoes",
  battle: "Familiar Obstacles",
  boss: "Great Conquerors",
  loss: "Sentimental Wishes",
};
type Piece = keyof typeof trackNames | "victory" | "defeat";
export type BiomeKey =
  | "obsidian"
  | "grove"
  | "glacier"
  | "ash"
  | "clockwork"
  | "void"
  | "final_seal";
type AmbientStem = "depth" | "forge" | "veil";
type BiomeProfile = {
  stem: AmbientStem;
  filterType: BiquadFilterType;
  freq: number;
  q: number;
  gain: number;
  rate: number;
  lfoHz: number;
  lfoDepth: number;
};

const BIOME_PROFILES: Record<BiomeKey, BiomeProfile> = {
  obsidian: {
    stem: "depth",
    filterType: "lowpass",
    freq: 340,
    q: 1.1,
    gain: 0.14,
    rate: 0.88,
    lfoHz: 0.06,
    lfoDepth: 75,
  },
  grove: {
    stem: "veil",
    filterType: "bandpass",
    freq: 480,
    q: 0.75,
    gain: 0.12,
    rate: 0.94,
    lfoHz: 0.09,
    lfoDepth: 110,
  },
  glacier: {
    stem: "veil",
    filterType: "bandpass",
    freq: 920,
    q: 0.65,
    gain: 0.1,
    rate: 1.06,
    lfoHz: 0.11,
    lfoDepth: 220,
  },
  ash: {
    stem: "forge",
    filterType: "lowpass",
    freq: 420,
    q: 0.9,
    gain: 0.13,
    rate: 0.84,
    lfoHz: 0.07,
    lfoDepth: 95,
  },
  clockwork: {
    stem: "forge",
    filterType: "bandpass",
    freq: 680,
    q: 1.35,
    gain: 0.1,
    rate: 1.02,
    lfoHz: 0.16,
    lfoDepth: 90,
  },
  void: {
    stem: "depth",
    filterType: "bandpass",
    freq: 260,
    q: 1.5,
    gain: 0.14,
    rate: 0.72,
    lfoHz: 0.05,
    lfoDepth: 80,
  },
  final_seal: {
    stem: "depth",
    filterType: "lowpass",
    freq: 520,
    q: 1.25,
    gain: 0.15,
    rate: 0.8,
    lfoHz: 0.08,
    lfoDepth: 160,
  },
};

export function chooseMusic(
  mode: string,
  phase: string,
  wave: number,
  boss: boolean,
): Piece | "" {
  if (mode === "off") return "";
  if (Object.hasOwn(trackNames, mode)) return mode as Piece;
  if (phase === "menu") return "menu";
  if (phase === "map") return "town";
  if (phase === "won") return "victory";
  if (phase === "lost") return "defeat";
  if (boss || wave === 20) return "boss";
  if (wave >= 10) return "battle";
  if (wave >= 5) return "dungeon";
  return "explore";
}

function normalizeBiome(key: string): BiomeKey | "" {
  const clean = key.trim().toLowerCase();
  if (Object.hasOwn(BIOME_PROFILES, clean)) return clean as BiomeKey;
  return "";
}

function decodeBase64(b64: string): ArrayBuffer {
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

type Voice = {
  sources: AudioBufferSourceNode[];
  fade: GainNode;
  layer?: GainNode;
};
type AmbientVoice = {
  source: AudioBufferSourceNode;
  lfo?: OscillatorNode;
  lfoGain?: GainNode;
  filter: BiquadFilterNode;
  fade: GainNode;
  biome: BiomeKey;
};
const transition = 2;
const ambientFade = 2.2;
const maxMusicGain = 0.92;
const maxAmbientGain = 0.2;

export class Score {
  private ctx?: AudioContext;
  private voice?: Voice;
  private ambientVoice?: AmbientVoice;
  private requested = "";
  private requestedBiome: BiomeKey | "" = "";
  private activeBiome: BiomeKey | "" = "";
  private revision = 0;
  private ambientRevision = 0;
  private master?: GainNode;
  private ambientBus?: GainNode;
  private limiter?: DynamicsCompressorNode | GainNode;
  private ceiling?: GainNode;
  private volume = -1;
  private ambientVolume = -1;
  private pressure = -1;
  private intense = false;
  private quietSince = -1;
  private loading = new Map<string, Promise<AudioBuffer>>();
  private cache = new Map<string, AudioBuffer>();
  private ambientLoading = new Map<string, Promise<AudioBuffer>>();
  private ambientCache = new Map<string, AudioBuffer>();

  private ensureBus(c: AudioContext) {
    this.ctx = c;
    if (!this.ceiling) {
      this.ceiling = c.createGain();
      this.ceiling.gain.value = 0.9;
      this.ceiling.connect(c.destination);
    }
    if (!this.limiter) {
      if (typeof c.createDynamicsCompressor === "function") {
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 18;
        comp.ratio.value = 8;
        comp.attack.value = 0.006;
        comp.release.value = 0.18;
        comp.connect(this.ceiling);
        this.limiter = comp;
      } else {
        const fallback = c.createGain();
        fallback.gain.value = 0.85;
        fallback.connect(this.ceiling);
        this.limiter = fallback;
      }
    }
    if (!this.master) {
      this.master = c.createGain();
      this.master.gain.value = 0;
      this.duck=c.createGain();
      this.master.connect(this.duck);
      this.duck.connect(this.limiter);
    }
    if (!this.ambientBus) {
      this.ambientBus = c.createGain();
      this.ambientBus.gain.value = 0;
      this.ambientBus.connect(this.limiter);
    }
  }

  private duck?: GainNode;
  duckForAlert(c:AudioContext){
    this.ensureBus(c);
    const p=this.duck!.gain,t=c.currentTime;
    const value=p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(value,t);
    p.linearRampToValueAtTime(.62,t+.045);
    p.setTargetAtTime(1,t+.32,.26);
  }
  getLimiter(c: AudioContext): AudioNode {
    this.ensureBus(c);
    return this.limiter!;
  }

  private load(c: AudioContext, name: string) {
    const hit = this.cache.get(name);
    if (hit) return Promise.resolve(hit);
    const pending = this.loading.get(name);
    if (pending) return pending;
    const job = (async () => {
      const file = name === "menu" ? "esik" : name === "journey" ? "menu" : name;
      const el = document.getElementById("score-" + file);
      if (!el?.textContent) throw new Error("Missing audio: " + name);
      const buffer = await c.decodeAudioData(decodeBase64(el.textContent));
      this.cache.set(name, buffer);
      while (this.cache.size > 3)
        this.cache.delete(this.cache.keys().next().value!);
      return buffer;
    })().finally(() => this.loading.delete(name));
    this.loading.set(name, job);
    return job;
  }

  private createTextureFallback(c: AudioContext, stem: AmbientStem): AudioBuffer {
    const sr = c.sampleRate || 44100;
    const dur = 4;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = c.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    // Deterministic seeded PRNG for subtle, loopable organic noise bed (no harsh melodies).
    let seed =
      stem === "depth" ? 0x1f3d5a : stem === "forge" ? 0x4a2915 : 0x2c4b47;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0;
    const raw = new Float32Array(len);
    const smooth = stem === "depth" ? 0.992 : stem === "forge" ? 0.985 : 0.97;
    for (let i = 0; i < len; i++) {
      const w = next();
      // Gentle pink/brown texture blend
      b0 = b0 * smooth + w * (1 - smooth);
      b1 = 0.99765 * b1 + w * 0.099046;
      b2 = 0.963 * b2 + w * 0.2965164;
      b3 = 0.57 * b3 + w * 1.0526913;
      const pink = (b1 + b2 + b3 + w * 0.1848) * 0.08;
      raw[i] = stem === "veil" ? pink * 0.72 + b0 * 0.55 : b0 * 1.15 + pink * 0.3;
    }
    // Seamless wraparound crossfade so looping is click-free.
    const fadeLen = Math.floor(sr * 0.45);
    for (let i = 0; i < len; i++) {
      data[i] = raw[i];
    }
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      const w = Math.sin(t * Math.PI * 0.5);
      const wPrev = Math.cos(t * Math.PI * 0.5);
      data[i] = raw[i] * w + raw[len - fadeLen + i] * wPrev;
    }
    // Remove DC offset and normalize softly.
    let mean = 0;
    for (let i = 0; i < len; i++) mean += data[i];
    mean /= len;
    let sq = 0;
    for (let i = 0; i < len; i++) {
      data[i] -= mean;
      sq += data[i] * data[i];
    }
    const rms = Math.sqrt(sq / len) || 1;
    const gain = 0.22 / rms;
    for (let i = 0; i < len; i++) data[i] *= gain;
    return buf;
  }

  private loadAmbient(c: AudioContext, stem: AmbientStem): Promise<AudioBuffer> {
    const hit = this.ambientCache.get(stem);
    if (hit) return Promise.resolve(hit);
    const pending = this.ambientLoading.get(stem);
    if (pending) return pending;
    const job = (async () => {
      const path = "../../audio/" + stem + ".mp3";
      const g = globalThis as { location?: { protocol?: string } };
      const embedded =
        typeof __AMBIENCE__ !== "undefined" ? __AMBIENCE__[path] : undefined;
      let buffer: AudioBuffer | undefined;
      if (embedded) {
        try {
          buffer = await c.decodeAudioData(decodeBase64(embedded));
        } catch {
          buffer = undefined;
        }
      }
      if (
        !buffer &&
        typeof fetch === "function" &&
        g.location?.protocol !== "file:"
      ) {
        try {
          const res = await fetch("./assets/audio/" + stem + ".mp3");
          if (res.ok) {
            const arr = await res.arrayBuffer();
            buffer = await c.decodeAudioData(arr);
          }
        } catch {
          buffer = undefined;
        }
      }
      if (!buffer) {
        buffer = this.createTextureFallback(c, stem);
      }
      this.ambientCache.set(stem, buffer);
      while (this.ambientCache.size > 3)
        this.ambientCache.delete(this.ambientCache.keys().next().value!);
      return buffer;
    })().finally(() => this.ambientLoading.delete(stem));
    this.ambientLoading.set(stem, job);
    return job;
  }

  private retireAmbient(c: AudioContext, seconds: number) {
    const prev = this.ambientVoice;
    if (!prev) return;
    this.ambientVoice = undefined;
    const t = c.currentTime;
    const current = prev.fade.gain.value;
    prev.fade.gain.cancelScheduledValues(t);
    prev.fade.gain.setValueAtTime(current, t);
    prev.fade.gain.linearRampToValueAtTime(0, t + seconds);
    try {
      prev.source.stop(t + seconds + 0.05);
    } catch {}
    if (prev.lfo) {
      try {
        prev.lfo.stop(t + seconds + 0.05);
      } catch {}
    }
  }

  private async startAmbient(
    c: AudioContext,
    biome: BiomeKey,
    revision: number,
  ) {
    const profile = BIOME_PROFILES[biome];
    const buffer = await this.loadAmbient(c, profile.stem);
    if (revision !== this.ambientRevision) return;
    this.ensureBus(c);
    const t = c.currentTime + 0.03;
    const hadVoice = !!this.ambientVoice;
    this.retireAmbient(c, ambientFade);

    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = profile.rate;

    const filter = c.createBiquadFilter();
    filter.type = profile.filterType;
    filter.frequency.setValueAtTime(profile.freq, t);
    filter.Q.setValueAtTime(profile.q, t);

    const fade = c.createGain();
    fade.gain.setValueAtTime(0, t);
    fade.gain.linearRampToValueAtTime(
      profile.gain,
      t + (hadVoice ? ambientFade : 1.4),
    );

    let lfo: OscillatorNode | undefined;
    let lfoGain: GainNode | undefined;
    if (typeof c.createOscillator === "function") {
      lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = profile.lfoHz;
      lfoGain = c.createGain();
      lfoGain.gain.value = profile.lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(t);
    }

    src.connect(filter);
    filter.connect(fade);
    fade.connect(this.ambientBus!);
    src.start(t);

    this.ambientVoice = { source: src, lfo, lfoGain, filter, fade, biome };
    this.activeBiome = biome;
  }

  setBiome(biomeKey: string, c?: AudioContext) {
    const normalized = normalizeBiome(biomeKey);
    if (normalized === this.requestedBiome) return;
    this.requestedBiome = normalized;
    const ctx = c ?? this.ctx;
    if (!ctx) return;
    this.ensureBus(ctx);
    const rev = ++this.ambientRevision;
    if (!normalized) {
      this.activeBiome = "";
      this.retireAmbient(ctx, 1.2);
      return;
    }
    void this.startAmbient(ctx, normalized, rev).catch(() => {
      if (rev === this.ambientRevision) {
        this.retireAmbient(ctx, 0.5);
      }
    });
  }

  private retire(c: AudioContext, seconds: number) {
    if (!this.voice) return;
    const { fade, sources } = this.voice,
      t = c.currentTime;
    const current = fade.gain.value;
    fade.gain.cancelScheduledValues(t);
    fade.gain.setValueAtTime(current, t);
    fade.gain.linearRampToValueAtTime(0, t + seconds);
    for (const source of sources) {
      try {
        source.stop(t + seconds + 0.01);
      } catch {}
    }
    this.voice = undefined;
  }

  private async start(
    c: AudioContext,
    piece: Piece,
    once: boolean,
    revision: number,
    fadeSeconds = transition,
  ) {
    const extra = piece + (piece === "battle" ? "-lead" : "-drums");
    const [main, layer] = await Promise.all([
      this.load(c, piece),
      document.getElementById("score-" + extra)
        ? this.load(c, extra)
        : undefined,
    ]);
    if (revision !== this.revision) return;
    this.ensureBus(c);
    const fade = c.createGain(),
      at = c.currentTime + 0.025;
    const hadVoice = !!this.voice;
    this.retire(c, once ? 0.35 : fadeSeconds);
    fade.connect(this.master!);
    fade.gain.setValueAtTime(0, at);
    fade.gain.linearRampToValueAtTime(
      piece==="battle" ? .86 : piece==="boss" ? .92 : piece==="defeat" ? .85 : 1,
      at + (once ? 0.015 : hadVoice ? fadeSeconds : 0.55),
    );
    const voice: Voice = { fade, sources: [] };
    for (const buffer of [main, layer]) {
      if (!buffer) continue;
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = !once;
      src.loopEnd = main.duration;
      if (buffer === layer) {
        const mix = c.createGain();
        mix.gain.value = Math.max(0, Math.min(1, this.pressure));
        voice.layer = mix;
        src.connect(mix);
        mix.connect(fade);
      } else src.connect(fade);
      voice.sources.push(src);
      src.start(at);
    }
    this.voice = voice;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("score-ready", {
          detail: {
            piece,
            once,
            seconds: main.duration,
            layers: voice.sources.length,
          },
        }),
      );
    }
  }

  sync(
    c: AudioContext,
    mode: string,
    phase: string,
    wave: number,
    boss: boolean,
    count: number,
    paused: boolean,
    bossStage = 0,
    fever = false,
    biomeKey?: string,
    isFinalBoss = false,
  ) {
    this.ensureBus(c);
    if (biomeKey !== undefined) {
      this.setBiome(biomeKey, c);
    } else if (this.requestedBiome && this.activeBiome !== this.requestedBiome && !this.ambientVoice) {
      const target = this.requestedBiome;
      this.requestedBiome = "";
      this.setBiome(target, c);
    }

    if (
      mode !== "auto" ||
      phase === "menu" ||
      phase === "map" ||
      phase === "won" ||
      phase === "lost" ||
      boss
    ) {
      this.intense = false;
      this.quietSince = -1;
    } else if (count >= 42 || fever) {
      this.intense = true;
      this.quietSince = -1;
    } else if (count < 12 && this.intense) {
      if (this.quietSince < 0) this.quietSince = c.currentTime;
      if (c.currentTime - this.quietSince > 8) this.intense = false;
    } else this.quietSince = -1;

    const effectiveBoss = boss || (isFinalBoss && phase !== "menu" && phase !== "map" && phase !== "won" && phase !== "lost");
    const piece =
      this.intense && wave < 10
        ? "battle"
        : chooseMusic(mode, phase, wave, effectiveBoss);
    const musicLvl = level("music");
    const finalBoost = isFinalBoss && effectiveBoss && mode === "auto" ? 1.06 : 1;
    const volume =
      paused || !piece ? 0 : Math.min(maxMusicGain, musicLvl * finalBoost);
    if (Math.abs(volume - this.volume) > 0.004) {
      this.volume = volume;
      this.master!.gain.setTargetAtTime(volume, c.currentTime, 0.025);
    }

    const ambMult =
      paused || mode === "off" || !this.requestedBiome
        ? 0
        : phase === "map"
          ? 1.15
          : phase === "won" || phase === "lost"
            ? 0.4
            : isFinalBoss && effectiveBoss
              ? 0.65
              : effectiveBoss
                ? 0.72
                : 0.95;
    const targetAmb =
      ambMult === 0 ? 0 : Math.min(maxAmbientGain, level("ambience") * 0.38 * ambMult);
    if (Math.abs(targetAmb - this.ambientVolume) > 0.0001) {
      this.ambientVolume = targetAmb;
      this.ambientBus!.gain.setTargetAtTime(targetAmb, c.currentTime, 0.12);
    }

    const pressure =
      mode !== "auto"
        ? 1
        : phase === "map" || phase === "menu"
          ? 0.2
          : Math.min(
              1,
              (isFinalBoss && effectiveBoss
                ? 0.78 + 0.11 * bossStage
                : wave === 20
                  ? 0.88
                  : effectiveBoss
                    ? 0.45 + 0.16 * bossStage
                    : fever
                      ? 0.76
                      : 0.28) +
                count / (effectiveBoss ? (isFinalBoss ? 110 : 105) : 55),
            );
    if (Math.abs(pressure - this.pressure) > 0.05) {
      this.pressure = pressure;
      this.voice?.layer?.gain.setTargetAtTime(pressure, c.currentTime, 0.65);
    }

    const once = mode === "auto" && (phase === "won" || phase === "lost");
    const key = piece + (once ? "-end" : "");
    if (key === this.requested) return;
    const prevReq = this.requested;
    this.requested = key;
    const rev = ++this.revision;
    if (!piece) {
      this.retire(c, 0.08);
      return;
    }
    const fadeSec =
      piece === "boss"
        ? isFinalBoss
          ? 1.25
          : 1.5
        : prevReq === "town" || piece === "town"
          ? 2.4
          : transition;
    void this.start(c, piece, once, rev, fadeSec).catch((err) => {
      if (rev === this.revision) {
        this.retire(c, 0.4);
        console.warn("Müzik yüklenemedi", err);
      }
    });
  }

  hide(c: AudioContext) {
    this.volume = 0;
    this.ambientVolume = 0;
    this.master?.gain.setTargetAtTime(0, c.currentTime, 0.025);
    this.ambientBus?.gain.setTargetAtTime(0, c.currentTime, 0.06);
  }
}
