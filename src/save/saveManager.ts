import {
  ACTIVE_RUN_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  createStateForChapter,
  getChapterForDay,
  getDefaultSaveProgress,
  loadActiveRunState,
  loadSaveProgress,
} from '../game/gameLogic';
import type { GameSimulationState, SaveProgress } from '../game/types';
import {
  createInitialGlobalWorldState,
  syncWorldStateFromLegacySim,
  type WorldStateInitProviders,
} from '../world/globalWorldState';
import type { GlobalWorldState } from '../world/types';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  MIN_SUPPORTED_SAVE_SCHEMA_VERSION,
  SAVE_SLOT_IDS,
  SAVE_V2_META_BACKUP_KEY,
  SAVE_V2_META_KEY,
  computePayloadChecksum,
  extractSlotSummary,
  getSaveSlotBackupKey,
  getSaveSlotKey,
  validateSaveSlotPayloadV2,
  type GlobalMetaEnvelopeV2,
  type GlobalMetaPayloadV2,
  type SaveSlotEnvelopeV2,
  type SaveSlotId,
  type SaveSlotPayloadV2,
  type SaveSlotSummary,
} from './saveSchema';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type LoadStatus =
  | 'ok'
  | 'empty'
  | 'recovered_from_backup'
  | 'migrated_from_v1'
  | 'corrupted'
  | 'version_unsupported';

export interface SlotLoadResult {
  status: LoadStatus;
  data: SaveSlotPayloadV2 | null;
  errors: string[];
}

export interface MetaLoadResult {
  status: LoadStatus;
  data: GlobalMetaPayloadV2;
  errors: string[];
}

export interface SaveWriteResult {
  ok: boolean;
  checksum?: string;
  error?: string;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function parseEnvelope<T extends { schemaVersion: number; checksum: string; payload: unknown }>(
  raw: string
): { ok: true; envelope: T } | { ok: false; status: 'corrupted' | 'version_unsupported'; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, status: 'corrupted', error: 'Invalid JSON syntax' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, status: 'corrupted', error: 'Envelope is not an object' };
  }
  const env = parsed as Partial<T>;
  if (typeof env.schemaVersion !== 'number' || !Number.isInteger(env.schemaVersion)) {
    return { ok: false, status: 'corrupted', error: 'Missing or invalid schemaVersion' };
  }
  if (env.schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      status: 'version_unsupported',
      error: `Save schemaVersion ${env.schemaVersion} is newer than supported v${CURRENT_SAVE_SCHEMA_VERSION}`,
    };
  }
  if (env.schemaVersion < MIN_SUPPORTED_SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      status: 'version_unsupported',
      error: `Save schemaVersion ${env.schemaVersion} is below minimum supported v${MIN_SUPPORTED_SAVE_SCHEMA_VERSION}`,
    };
  }
  if (typeof env.checksum !== 'string' || !env.payload || typeof env.payload !== 'object') {
    return { ok: false, status: 'corrupted', error: 'Missing checksum or payload' };
  }
  const recomputed = computePayloadChecksum(JSON.stringify(env.payload));
  if (recomputed !== env.checksum) {
    return { ok: false, status: 'corrupted', error: 'Checksum mismatch (data integrity check failed)' };
  }
  return { ok: true, envelope: env as T };
}

function safeWriteWithBackup(
  store: StorageLike,
  primaryKey: string,
  backupKey: string,
  serializedEnvelope: string
): boolean {
  try {
    // Rotate existing valid primary value into backup before replacing primary
    const existing = store.getItem(primaryKey);
    if (existing) {
      try {
        store.setItem(backupKey, existing);
      } catch {
        // Backup write failure should not prevent attempting primary write if space is tight
      }
    }
    store.setItem(primaryKey, serializedEnvelope);
    // Verify read-back matches written payload exactly
    const verify = store.getItem(primaryKey);
    return verify === serializedEnvelope;
  } catch {
    return false;
  }
}

export class SaveManager {
  private readonly store: StorageLike | null;
  private readonly initProviders?: WorldStateInitProviders;

  constructor(storage?: StorageLike, initProviders?: WorldStateInitProviders) {
    this.store = resolveStorage(storage);
    this.initProviders = initProviders;
  }

  private defaultMeta(progress?: SaveProgress, migratedFromV1 = false): GlobalMetaPayloadV2 {
    return {
      updatedAtIso: new Date().toISOString(),
      activeSlotId: 'slot_1',
      progress: progress ?? getDefaultSaveProgress(),
      slotSummaries: {},
      migratedFromV1,
    };
  }

  /**
   * Loads global meta profile (schema v2). Automatically recovers from backup on corruption
   * and migrates legacy v1 (`silent_farm_progress_v1` / `silent_farm_active_run_v1`) transparently.
   */
  loadMeta(): MetaLoadResult {
    if (!this.store) {
      return { status: 'empty', data: this.defaultMeta(), errors: [] };
    }

    const rawPrimary = this.store.getItem(SAVE_V2_META_KEY);
    if (rawPrimary) {
      const parsed = parseEnvelope<GlobalMetaEnvelopeV2>(rawPrimary);
      if (parsed.ok) {
        return { status: 'ok', data: parsed.envelope.payload, errors: [] };
      }
      if (parsed.status === 'version_unsupported') {
        return { status: 'version_unsupported', data: this.defaultMeta(), errors: [parsed.error] };
      }
      // Try backup recovery
      const rawBackup = this.store.getItem(SAVE_V2_META_BACKUP_KEY);
      if (rawBackup) {
        const parsedBackup = parseEnvelope<GlobalMetaEnvelopeV2>(rawBackup);
        if (parsedBackup.ok) {
          this.saveMeta(parsedBackup.envelope.payload);
          return {
            status: 'recovered_from_backup',
            data: parsedBackup.envelope.payload,
            errors: [parsed.error],
          };
        }
      }
      return { status: 'corrupted', data: this.defaultMeta(), errors: [parsed.error] };
    }

    // No v2 meta found — check if legacy v1 saves exist and migrate transparently!
    const hasLegacyProgress = Boolean(this.store.getItem(SAVE_STORAGE_KEY));
    const hasLegacyRun = Boolean(this.store.getItem(ACTIVE_RUN_STORAGE_KEY));
    if (hasLegacyProgress || hasLegacyRun) {
      const migrated = this.migrateLegacyV1ToSlot('slot_1');
      return {
        status: 'migrated_from_v1',
        data: migrated.meta,
        errors: [],
      };
    }

    return { status: 'empty', data: this.defaultMeta(), errors: [] };
  }

  saveMeta(meta: GlobalMetaPayloadV2): SaveWriteResult {
    if (!this.store) return { ok: false, error: 'Storage unavailable' };
    const payload: GlobalMetaPayloadV2 = {
      ...meta,
      updatedAtIso: new Date().toISOString(),
    };
    const checksum = computePayloadChecksum(JSON.stringify(payload));
    const envelope: GlobalMetaEnvelopeV2 = {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      checksum,
      payload,
    };
    const ok = safeWriteWithBackup(
      this.store,
      SAVE_V2_META_KEY,
      SAVE_V2_META_BACKUP_KEY,
      JSON.stringify(envelope)
    );
    return ok ? { ok: true, checksum } : { ok: false, error: 'Failed to persist meta envelope' };
  }

  /**
   * Saves a complete independent save slot with checksum verification, backup rotation,
   * and meta summary update. Does not affect any other slot.
   */
  saveSlot(
    slotId: SaveSlotId,
    world: GlobalWorldState,
    legacyRun: GameSimulationState,
    label?: string
  ): SaveWriteResult {
    if (!this.store) return { ok: false, error: 'Storage unavailable' };

    const nowIso = new Date().toISOString();
    const existing = this.loadSlot(slotId);
    const createdAtIso = existing.data?.createdAtIso ?? nowIso;

    const syncedWorld = syncWorldStateFromLegacySim(world, legacyRun);
    const payload: SaveSlotPayloadV2 = {
      slotId,
      label: label ?? existing.data?.label ?? `Slot ${SAVE_SLOT_IDS.indexOf(slotId) + 1}`,
      createdAtIso,
      updatedAtIso: nowIso,
      world: syncedWorld,
      legacyRun,
    };

    const validation = validateSaveSlotPayloadV2(payload);
    if (!validation.valid) {
      return { ok: false, error: `Refusing to write invalid slot payload: ${validation.errors.join('; ')}` };
    }

    const checksum = computePayloadChecksum(JSON.stringify(payload));
    const envelope: SaveSlotEnvelopeV2 = {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      checksum,
      payload,
    };

    const primaryKey = getSaveSlotKey(slotId);
    const backupKey = getSaveSlotBackupKey(slotId);
    const ok = safeWriteWithBackup(this.store, primaryKey, backupKey, JSON.stringify(envelope));
    if (!ok) {
      return { ok: false, error: 'Storage write or read-back verification failed' };
    }

    // Update global meta slot summary without touching other slots
    const metaRes = this.loadMeta();
    const nextMeta: GlobalMetaPayloadV2 = {
      ...metaRes.data,
      activeSlotId: slotId,
      slotSummaries: {
        ...metaRes.data.slotSummaries,
        [slotId]: extractSlotSummary(payload),
      },
    };
    this.saveMeta(nextMeta);
    return { ok: true, checksum };
  }

  /**
   * Loads a single independent slot with checksum & structural integrity checks,
   * automatic fallback to per-slot backup if primary is corrupted, and version guarding.
   */
  loadSlot(slotId: SaveSlotId): SlotLoadResult {
    if (!this.store) return { status: 'empty', data: null, errors: [] };

    const primaryKey = getSaveSlotKey(slotId);
    const backupKey = getSaveSlotBackupKey(slotId);
    const rawPrimary = this.store.getItem(primaryKey);

    if (!rawPrimary) {
      // Check if legacy v1 run should auto-migrate into slot_1 on first read
      if (slotId === 'slot_1' && this.store.getItem(ACTIVE_RUN_STORAGE_KEY)) {
        const migrated = this.migrateLegacyV1ToSlot('slot_1');
        return {
          status: migrated.slot ? 'migrated_from_v1' : 'empty',
          data: migrated.slot,
          errors: [],
        };
      }
      return { status: 'empty', data: null, errors: [] };
    }

    const parsed = parseEnvelope<SaveSlotEnvelopeV2>(rawPrimary);
    if (parsed.ok) {
      const check = validateSaveSlotPayloadV2(parsed.envelope.payload);
      if (check.valid) {
        return { status: 'ok', data: parsed.envelope.payload, errors: [] };
      }
      // Structural corruption despite matching checksum — fall through to backup
      const backupRes = this.tryLoadBackupSlot(backupKey);
      if (backupRes) {
        safeWriteWithBackup(this.store, primaryKey, backupKey, JSON.stringify(backupRes.envelope));
        return { status: 'recovered_from_backup', data: backupRes.envelope.payload, errors: check.errors };
      }
      return { status: 'corrupted', data: null, errors: check.errors };
    }

    if (parsed.status === 'version_unsupported') {
      return { status: 'version_unsupported', data: null, errors: [parsed.error] };
    }

    // Primary corrupted -> attempt automatic recovery from backup
    const backupRes = this.tryLoadBackupSlot(backupKey);
    if (backupRes) {
      try {
        this.store.setItem(primaryKey, JSON.stringify(backupRes.envelope));
      } catch {
        // Ignore re-heal write errors
      }
      return {
        status: 'recovered_from_backup',
        data: backupRes.envelope.payload,
        errors: [parsed.error],
      };
    }

    return { status: 'corrupted', data: null, errors: [parsed.error] };
  }

  private tryLoadBackupSlot(backupKey: string): { envelope: SaveSlotEnvelopeV2 } | null {
    if (!this.store) return null;
    const rawBackup = this.store.getItem(backupKey);
    if (!rawBackup) return null;
    const parsed = parseEnvelope<SaveSlotEnvelopeV2>(rawBackup);
    if (!parsed.ok) return null;
    const valid = validateSaveSlotPayloadV2(parsed.envelope.payload);
    return valid.valid ? { envelope: parsed.envelope } : null;
  }

  deleteSlot(slotId: SaveSlotId): void {
    if (!this.store) return;
    try {
      this.store.removeItem(getSaveSlotKey(slotId));
      this.store.removeItem(getSaveSlotBackupKey(slotId));
      const metaRes = this.loadMeta();
      const nextSummaries = { ...metaRes.data.slotSummaries };
      delete nextSummaries[slotId];
      this.saveMeta({
        ...metaRes.data,
        slotSummaries: nextSummaries,
      });
    } catch {
      // Ignore storage errors
    }
  }

  listSlots(): Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null; status: LoadStatus }> {
    return SAVE_SLOT_IDS.map((slotId) => {
      const loaded = this.loadSlot(slotId);
      return {
        slotId,
        summary: loaded.data ? extractSlotSummary(loaded.data) : null,
        status: loaded.status,
      };
    });
  }

  /**
   * Migrates legacy v1 saves (`silent_farm_progress_v1` & `silent_farm_active_run_v1`)
   * into v2 meta + target slot without losing any chapter, artifact, ending, or run state.
   */
  migrateLegacyV1ToSlot(targetSlotId: SaveSlotId = 'slot_1'): {
    meta: GlobalMetaPayloadV2;
    slot: SaveSlotPayloadV2 | null;
  } {
    const progress = this.store ? loadSaveProgress(this.store) : getDefaultSaveProgress();
    const legacyRun = this.store ? loadActiveRunState(this.store) : null;

    let slotPayload: SaveSlotPayloadV2 | null = null;
    const slotSummaries: Partial<Record<SaveSlotId, SaveSlotSummary>> = {};

    if (legacyRun && this.store) {
      const baseWorld = createInitialGlobalWorldState(this.initProviders);
      const syncedWorld = syncWorldStateFromLegacySim(baseWorld, legacyRun);
      const nowIso = new Date().toISOString();
      slotPayload = {
        slotId: targetSlotId,
        label: `Migrated v1 · Day ${legacyRun.day}`,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        world: syncedWorld,
        legacyRun,
      };
      const checksum = computePayloadChecksum(JSON.stringify(slotPayload));
      const envelope: SaveSlotEnvelopeV2 = {
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        checksum,
        payload: slotPayload,
      };
      safeWriteWithBackup(
        this.store,
        getSaveSlotKey(targetSlotId),
        getSaveSlotBackupKey(targetSlotId),
        JSON.stringify(envelope)
      );
      slotSummaries[targetSlotId] = extractSlotSummary(slotPayload);
    } else if (progress.unlockedChapters.length > 1 || progress.artifacts.length > 0 || progress.bestEnding) {
      // Preserve meta progress even if no active run was mid-flight
      const latestChapter = progress.unlockedChapters[progress.unlockedChapters.length - 1] ?? getChapterForDay(1);
      const syntheticRun = createStateForChapter(latestChapter, 'classic', 'Garr', progress.artifacts);
      syntheticRun.ending = progress.bestEnding;
      const baseWorld = createInitialGlobalWorldState(this.initProviders);
      const syncedWorld = syncWorldStateFromLegacySim(baseWorld, syntheticRun);
      const nowIso = new Date().toISOString();
      slotPayload = {
        slotId: targetSlotId,
        label: `Migrated v1 · ${latestChapter}`,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        world: syncedWorld,
        legacyRun: syntheticRun,
      };
      if (this.store) {
        const checksum = computePayloadChecksum(JSON.stringify(slotPayload));
        const envelope: SaveSlotEnvelopeV2 = {
          schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
          checksum,
          payload: slotPayload,
        };
        safeWriteWithBackup(
          this.store,
          getSaveSlotKey(targetSlotId),
          getSaveSlotBackupKey(targetSlotId),
          JSON.stringify(envelope)
        );
        slotSummaries[targetSlotId] = extractSlotSummary(slotPayload);
      }
    }

    const meta: GlobalMetaPayloadV2 = {
      updatedAtIso: new Date().toISOString(),
      activeSlotId: targetSlotId,
      progress,
      slotSummaries,
      migratedFromV1: true,
    };
    this.saveMeta(meta);
    return { meta, slot: slotPayload };
  }
}
