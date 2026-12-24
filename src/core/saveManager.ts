import { validSeals } from "./seals";
import type { Save } from "./game";
import { getStage } from "../data/stages";
import { migrateSave, type Checkpoint } from "./checkpoint";

export const SAVE_STORAGE_KEY = "son-muhur:1";
export const BACKUP_STORAGE_KEY = "son-muhur:1:backup";
export const PRE_IMPORT_BACKUP_KEY = "son-muhur:1:pre_import_backup";
export const LEGACY_BACKUP_KEY = "son-muhur:1_backup";
export const CURRENT_SCHEMA_VERSION = 9;

export type CheckpointSlots = {
  standard: Checkpoint | null;
  campaign: Checkpoint | null;
};

export type StoredEnvelope = {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  save: Save;
  prefs: Record<string, unknown>;
  options: Record<string, unknown>;
  checkpoint: Checkpoint | null;
  checkpoints: CheckpointSlots;
};

export type StorageLike = Pick<Storage, "getItem" | "setItem"> &
  Partial<Pick<Storage, "removeItem">>;

const KNOWN_SAVE_KEYS = [
  "crystals",
  "best",
  "levels",
  "records",
  "campaign",
  "kills",
  "bag",
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function safeCloneObject(value: unknown): Record<string, unknown> {
  if (!isPlainObject(value)) return {};
  try {
    return typeof structuredClone === "function"
      ? structuredClone(value)
      : (JSON.parse(JSON.stringify(value)) as Record<string, unknown>);
  } catch {
    return { ...value };
  }
}

export function getCheckpointSlotForMode(mode: number): "campaign" | "standard" {
  return mode === 6 ? "campaign" : "standard";
}

function isFutureVersion(value: unknown): boolean {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > CURRENT_SCHEMA_VERSION
  );
}

export function validateCheckpoint(raw: unknown): Checkpoint | null {
  if (!isPlainObject(raw)) return null;

  const hasVersion = raw.version !== undefined;
  if (hasVersion) {
    if (
      typeof raw.version !== "number" ||
      !Number.isFinite(raw.version) ||
      raw.version < 0 ||
      raw.version > CURRENT_SCHEMA_VERSION
    ) {
      return null;
    }
  }

  const fields = raw.fields;
  if (!isPlainObject(fields)) return null;

  const { mode, wave, gold, life, max, phase } = fields;

  if (
    typeof mode !== "number" ||
    !Number.isInteger(mode) ||
    mode < 0 ||
    mode > 7
  ) {
    return null;
  }

  if (typeof wave !== "number" || !Number.isFinite(wave) || wave < 1) {
    return null;
  }

  if (typeof gold !== "number" || !Number.isFinite(gold) || gold < 0) {
    return null;
  }

  if (typeof life !== "number" || !Number.isFinite(life) || life <= 0) {
    return null;
  }

  if (typeof max !== "number" || !Number.isFinite(max) || max <= 0) {
    return null;
  }

  if (phase !== "battle" && phase !== "break") {
    return null;
  }

  if (mode === 6) {
    const campaignStageId =
      typeof fields.campaignStageId === "string" ? fields.campaignStageId : "";
    const activeStageId =
      typeof fields.activeStageId === "string" ? fields.activeStageId : "";
    if (
      campaignStageId &&
      activeStageId &&
      campaignStageId !== activeStageId
    ) {
      return null;
    }
    const stageId = campaignStageId || activeStageId;
    if (!stageId) return null;
    const stage = getStage(stageId);
    if (!stage) return null;
    if (wave > stage.waves) return null;
  }

  for (const key of ["cards", "mobs", "shots", "coins"] as const) {
    if (raw[key] !== undefined && !Array.isArray(raw[key])) {
      return null;
    }
    for (const row of (raw[key] ?? []) as unknown[]) {
      if (key === "cards") {
        if (typeof row !== "number" || !Number.isInteger(row) || row < 0 || row >= 40) return null;
      } else if (!isPlainObject(row) || !Number.isFinite(row.x) || !Number.isFinite(row.y)) {
        return null;
      }
    }
  }
  if (!Number.isInteger(wave) || life > max) return null;
  for (const k of ["offers","specOffers","routeOffers","shrineUpgradeOffers","order","levels"]) {
    if (fields[k] !== undefined && !Array.isArray(fields[k])) return null;
  }
  if (!validSeals(fields.seals, fields.sealOffers)) return null;
  if (fields.allies !== undefined) {
    const units=fields.allies;
    if (!Array.isArray(units) || units.length>2 || units.some(a=>
      !isPlainObject(a) || (a.kind!==0 && a.kind!==1) ||
      typeof a.level!=="number" || !Number.isInteger(a.level) || a.level<1 || a.level>5 ||
      ![a.x,a.y,a.angle,a.cooldown].every(Number.isFinite)) ||
      new Set(units.map(a=>a.kind)).size!==units.length) return null;
  }
  if (Array.isArray(fields.offers) && fields.offers.some(n=>!Number.isInteger(n)||n<0||n>=40)) return null;
  if (Array.isArray(fields.routeOffers) && fields.routeOffers.some(o=>!isPlainObject(o)||typeof o.id!=="string")) return null;

  return {
    ...raw,
    version: hasVersion ? (raw.version as number) : CURRENT_SCHEMA_VERSION,
    fields,
    cards: Array.isArray(raw.cards) ? raw.cards : [],
    mobs: Array.isArray(raw.mobs) ? raw.mobs : [],
    shots: Array.isArray(raw.shots) ? raw.shots : [],
    coins: Array.isArray(raw.coins) ? raw.coins : [],
  } as unknown as Checkpoint;
}

export function validateAndNormalizeEnvelope(
  rawInput: string | Record<string, unknown>,
):
  | { ok: true; envelope: StoredEnvelope; warnings: string[] }
  | { ok: false; error: string } {
  const warnings: string[] = [];
  let parsed: unknown;

  if (typeof rawInput === "string") {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { ok: false, error: "Kayıt metni boş." };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: "Kayıt metni geçerli bir JSON değil." };
    }
  } else {
    parsed = rawInput;
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: "Kayıt verisi geçerli bir nesne değil." };
  }

  if (parsed.schemaVersion !== undefined) {
    if (
      typeof parsed.schemaVersion !== "number" ||
      !Number.isFinite(parsed.schemaVersion) ||
      parsed.schemaVersion < 0
    ) {
      return { ok: false, error: "Geçersiz kayıt şema sürümü." };
    }
    if (parsed.schemaVersion > CURRENT_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Desteklenmeyen gelecek kayıt sürümü (schemaVersion: ${parsed.schemaVersion}).`,
      };
    }
  }

  if (parsed.saveVersion !== undefined) {
    if (
      typeof parsed.saveVersion !== "number" ||
      !Number.isFinite(parsed.saveVersion) ||
      parsed.saveVersion < 0
    ) {
      return { ok: false, error: "Geçersiz save sürümü." };
    }
    if (parsed.saveVersion > CURRENT_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Desteklenmeyen gelecek kayıt sürümü (saveVersion: ${parsed.saveVersion}).`,
      };
    }
  }

  if (isFutureVersion(parsed.version)) {
    return {
      ok: false,
      error: `Desteklenmeyen gelecek kayıt sürümü (version: ${String(parsed.version)}).`,
    };
  }

  const rawSave = parsed.save;
  if (!isPlainObject(rawSave)) {
    return { ok: false, error: "Kayıt paketinde geçerli bir save nesnesi yok." };
  }

  if (
    isFutureVersion(rawSave.schemaVersion) ||
    isFutureVersion(rawSave.saveVersion) ||
    isFutureVersion(rawSave.version)
  ) {
    return {
      ok: false,
      error: "Desteklenmeyen gelecek save sürümü.",
    };
  }

  const hasKnownSaveKey = KNOWN_SAVE_KEYS.some((k) =>
    Object.hasOwn(rawSave, k),
  );
  if (!hasKnownSaveKey) {
    return {
      ok: false,
      error: "Kayıt paketinde bilinen bir ilerleme alanı bulunamadı.",
    };
  }

  if (!Object.hasOwn(rawSave, "campaign")) {
    warnings.push(
      "Sefer ilerlemesi pakette bulunamadı; varsayılan kampanya durumu oluşturuldu.",
    );
  }

  const save = migrateSave(rawSave);

  let prefs: Record<string, unknown> = {};
  if (parsed.prefs !== undefined && parsed.prefs !== null) {
    if (isPlainObject(parsed.prefs)) {
      prefs = safeCloneObject(parsed.prefs);
    } else {
      warnings.push("Geçersiz prefs alanı varsayılan olarak sıfırlandı.");
    }
  }

  let options: Record<string, unknown> = {};
  if (parsed.options !== undefined && parsed.options !== null) {
    if (isPlainObject(parsed.options)) {
      options = safeCloneObject(parsed.options);
    } else {
      warnings.push("Geçersiz options alanı varsayılan olarak sıfırlandı.");
    }
  }

  let slots: CheckpointSlots = { standard: null, campaign: null };
  let activeCheckpoint: Checkpoint | null = null;

  const hasExplicitSlots =
    parsed.checkpoints !== undefined && parsed.checkpoints !== null;
  const hasExplicitSingle =
    parsed.checkpoint !== undefined && parsed.checkpoint !== null;

  if (hasExplicitSingle) {
    if (isPlainObject(parsed.checkpoint) && isFutureVersion(parsed.checkpoint.version)) {
      return {
        ok: false,
        error: `Desteklenmeyen gelecek savaş kaydı sürümü (version: ${String(parsed.checkpoint.version)}).`,
      };
    }
    const validatedSingle = validateCheckpoint(parsed.checkpoint);
    if (!validatedSingle) {
      return {
        ok: false,
        error: "Paketteki savaş kaydı (checkpoint) bozuk veya geçersiz.",
      };
    }
    activeCheckpoint = validatedSingle;
  }

  if (hasExplicitSlots) {
    if (!isPlainObject(parsed.checkpoints)) {
      return {
        ok: false,
        error: "Paketteki savaş yuvaları (checkpoints) geçersiz.",
      };
    }
    const rawSlots = parsed.checkpoints;
    for (const slotKey of ["standard", "campaign"] as const) {
      const candidate = rawSlots[slotKey];
      if (candidate === undefined || candidate === null) {
        slots[slotKey] = null;
        continue;
      }
      if (isPlainObject(candidate) && isFutureVersion(candidate.version)) {
        return {
          ok: false,
          error: `Desteklenmeyen gelecek savaş kaydı sürümü (${slotKey}: ${String(candidate.version)}).`,
        };
      }
      const validated = validateCheckpoint(candidate);
      if (!validated) {
        return {
          ok: false,
          error: `Paketteki ${slotKey} savaş kaydı bozuk veya geçersiz.`,
        };
      }
      const expectedSlot = getCheckpointSlotForMode(validated.fields.mode);
      if (expectedSlot !== slotKey) {
        warnings.push(
          `${slotKey} yuvasındaki savaş kaydı mod ${validated.fields.mode} olduğu için ${expectedSlot} yuvasına taşındı.`,
        );
        if (!slots[expectedSlot]) {
          slots[expectedSlot] = validated;
        }
      } else {
        slots[slotKey] = validated;
      }
    }

    if (activeCheckpoint) {
      const singleSlot = getCheckpointSlotForMode(activeCheckpoint.fields.mode);
      if (!slots[singleSlot]) {
        slots[singleSlot] = activeCheckpoint;
      }
    } else {
      const prefMode =
        typeof prefs.mode === "number" && Number.isInteger(prefs.mode)
          ? prefs.mode
          : -1;
      if (prefMode === 6 && slots.campaign) {
        activeCheckpoint = slots.campaign;
      } else if (slots.standard) {
        activeCheckpoint = slots.standard;
      } else if (slots.campaign) {
        activeCheckpoint = slots.campaign;
      }
    }
  } else if (activeCheckpoint) {
    const slotKey = getCheckpointSlotForMode(activeCheckpoint.fields.mode);
    slots[slotKey] = activeCheckpoint;
  } else {
    slots = { standard: null, campaign: null };
    activeCheckpoint = null;
  }

  return {
    ok: true,
    envelope: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      save,
      prefs,
      options,
      checkpoint: activeCheckpoint,
      checkpoints: slots,
    },
    warnings,
  };
}

function rollbackKey(
  storage: StorageLike,
  key: string,
  previousRaw: string | null,
) {
  try {
    if (previousRaw !== null) {
      storage.setItem(key, previousRaw);
    } else {
      storage.removeItem?.(key);
    }
  } catch {
    // Best-effort rollback
  }
}

export function atomicWriteEnvelope(
  storage: StorageLike | null | undefined,
  key: string,
  envelope: StoredEnvelope,
  purpose: "import" | "autosave" = "autosave",
): { ok: boolean; error?: string } {
  if (!storage) {
    return { ok: false, error: "Depolama alanı kullanılamıyor." };
  }

  const check = validateAndNormalizeEnvelope(
    envelope as unknown as Record<string, unknown>,
  );
  if (!check.ok) {
    return { ok: false, error: check.error };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(check.envelope);
  } catch {
    return { ok: false, error: "Kayıt paketi JSON olarak serileştirilemedi." };
  }

  let previousRaw: string | null = null;
  try {
    previousRaw = storage.getItem(key);
  } catch {
    return { ok: false, error: "Mevcut kayıt okunamadı." };
  }

  if (previousRaw !== null) {
    const prevCheck = validateAndNormalizeEnvelope(previousRaw);
    if (prevCheck.ok) {
      try {
        storage.setItem(BACKUP_STORAGE_KEY, previousRaw);
      } catch {
        return {
          ok: false,
          error: "Yedek oluşturulamadı (depolama kotası dolu olabilir).",
        };
      }
    }
  }

  try {
    storage.setItem(key, serialized);
    const readBack = storage.getItem(key);
    if (readBack === null) {
      rollbackKey(storage, key, previousRaw);
      return { ok: false, error: "Yazılan kayıt doğrulanamadı (boş döndü)." };
    }
    const verify = validateAndNormalizeEnvelope(readBack);
    if (!verify.ok || readBack !== serialized) {
      rollbackKey(storage, key, previousRaw);
      return {
        ok: false,
        error: "Yazılan kayıt doğrulanamadı.",
      };
    }
    if (purpose === "import" && previousRaw && validateAndNormalizeEnvelope(previousRaw).ok) {
      storage.setItem(PRE_IMPORT_BACKUP_KEY, previousRaw);
    }
    return { ok: true };
  } catch {
    rollbackKey(storage, key, previousRaw);
    return {
      ok: false,
      error: "Kayıt yazılamadı (depolama kotası dolu veya erişim engellendi).",
    };
  }
}

export function loadEnvelopeWithRecovery(
  storage: StorageLike | null | undefined,
  key: string,
): {
  envelope: StoredEnvelope | null;
  recoveredFrom?: string;
  corrupted?: boolean;
} {
  if (!storage) return { envelope: null };

  let corrupted = false;
  try {
    const rawPrimary = storage.getItem(key);
    if (rawPrimary !== null) {
      const res = validateAndNormalizeEnvelope(rawPrimary);
      if (res.ok) {
        return { envelope: res.envelope };
      }
      corrupted = true;
    }
  } catch {
    corrupted = true;
  }

  const backupKeys = [
    BACKUP_STORAGE_KEY,
    PRE_IMPORT_BACKUP_KEY,
    LEGACY_BACKUP_KEY,
  ];
  for (const backupKey of backupKeys) {
    try {
      const rawBackup = storage.getItem(backupKey);
      if (rawBackup === null) continue;
      const res = validateAndNormalizeEnvelope(rawBackup);
      if (res.ok) {
        return {
          envelope: res.envelope,
          recoveredFrom: backupKey,
          corrupted: corrupted || undefined,
        };
      }
    } catch {
      // Continue trying remaining backups
    }
  }

  return corrupted ? { envelope: null, corrupted: true } : { envelope: null };
}

export function restorePreImportBackup(
  storage: StorageLike | null | undefined,
  key: string,
): { ok: boolean; envelope?: StoredEnvelope; error?: string } {
  if (!storage) {
    return { ok: false, error: "Depolama alanı kullanılamıyor." };
  }

  let validated: StoredEnvelope | null = null;
  for (const backupKey of [PRE_IMPORT_BACKUP_KEY, BACKUP_STORAGE_KEY]) {
    try {
      const raw = storage.getItem(backupKey);
      if (raw === null) continue;
      const res = validateAndNormalizeEnvelope(raw);
      if (res.ok) {
        validated = res.envelope;
        break;
      }
    } catch {
      // Try next backup key
    }
  }

  if (!validated) {
    return {
      ok: false,
      error: "Geri yüklenecek geçerli bir yedek bulunamadı.",
    };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(validated);
  } catch {
    return { ok: false, error: "Yedek verisi serileştirilemedi." };
  }

  let previousRaw: string | null = null;
  try {
    previousRaw = storage.getItem(key);
    storage.setItem(key, serialized);
    const readBack = storage.getItem(key);
    if (readBack === null || !validateAndNormalizeEnvelope(readBack).ok) {
      rollbackKey(storage, key, previousRaw);
      return {
        ok: false,
        error: "Geri yüklenen yedek doğrulanamadı.",
      };
    }
    return { ok: true, envelope: validated };
  } catch {
    rollbackKey(storage, key, previousRaw);
    return {
      ok: false,
      error: "Yedek geri yüklenemedi.",
    };
  }
}
