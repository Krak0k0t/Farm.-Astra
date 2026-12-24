import type { GameSimulationState, SaveProgress } from '../game/types';
import {
  NPC_IDS,
  REGION_IDS,
  SEASON_IDS,
  type GlobalWorldState,
  type RegionId,
  type SeasonId,
} from '../world/types';

export const CURRENT_SAVE_SCHEMA_VERSION = 2 as const;
export const MIN_SUPPORTED_SAVE_SCHEMA_VERSION = 1 as const;

export const SAVE_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

export const SAVE_V2_META_KEY = 'silent_farm_save_v2_meta';
export const SAVE_V2_META_BACKUP_KEY = 'silent_farm_save_v2_meta_backup';

export function getSaveSlotKey(slotId: SaveSlotId): string {
  return `silent_farm_save_v2_${slotId}`;
}

export function getSaveSlotBackupKey(slotId: SaveSlotId): string {
  return `silent_farm_save_v2_${slotId}_backup`;
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  label: string;
  updatedAtIso: string;
  currentRegion: RegionId;
  day: number;
  season: SeasonId;
  act: 1 | 2 | 3 | 4;
  playerName: string;
  ending: string | null;
}

export interface SaveSlotPayloadV2 {
  slotId: SaveSlotId;
  label: string;
  createdAtIso: string;
  updatedAtIso: string;
  world: GlobalWorldState;
  legacyRun: GameSimulationState;
}

export interface SaveSlotEnvelopeV2 {
  schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION;
  checksum: string;
  payload: SaveSlotPayloadV2;
}

export interface GlobalMetaPayloadV2 {
  updatedAtIso: string;
  activeSlotId: SaveSlotId;
  progress: SaveProgress;
  slotSummaries: Partial<Record<SaveSlotId, SaveSlotSummary>>;
  migratedFromV1: boolean;
}

export interface GlobalMetaEnvelopeV2 {
  schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION;
  checksum: string;
  payload: GlobalMetaPayloadV2;
}

/**
 * Deterministic dual-lane FNV-1a 64-bit hex checksum (fast, pure JS, zero browser/Node crypto dependency).
 */
export function computePayloadChecksum(serializedPayload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  for (let i = 0; i < serializedPayload.length; i++) {
    const c = serializedPayload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function isSaveSlotId(value: string): value is SaveSlotId {
  return (SAVE_SLOT_IDS as readonly string[]).includes(value);
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateSaveSlotPayloadV2(payload: unknown): ValidationResult {
  const errors: string[] = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Payload is not an object'] };
  }
  const p = payload as Partial<SaveSlotPayloadV2>;
  if (!p.slotId || !isSaveSlotId(p.slotId)) errors.push('Invalid slotId');
  if (!p.world || typeof p.world !== 'object') {
    errors.push('Missing world state');
  } else {
    const w = p.world;
    if (!REGION_IDS.includes(w.currentRegion)) errors.push('Invalid world.currentRegion');
    if (!w.time || !SEASON_IDS.includes(w.time.season)) errors.push('Invalid world.time.season');
    if (!w.rootMemory || typeof w.rootMemory.driftLevel !== 'number' || !Number.isFinite(w.rootMemory.driftLevel)) {
      errors.push('Invalid world.rootMemory');
    }
    if (!w.regions || typeof w.regions !== 'object') {
      errors.push('Missing world.regions');
    } else {
      for (const rId of REGION_IDS) {
        if (!w.regions[rId]) errors.push(`Missing region state: ${rId}`);
      }
    }
    if (!w.relationships || typeof w.relationships !== 'object') {
      errors.push('Missing world.relationships');
    } else {
      for (const npcId of NPC_IDS) {
        if (!w.relationships[npcId]) errors.push(`Missing relationship record: ${npcId}`);
      }
    }
    if (!w.npcs || typeof w.npcs !== 'object') {
      errors.push('Missing world.npcs');
    } else {
      for (const npcId of NPC_IDS) {
        if (!w.npcs[npcId]) errors.push(`Missing NPC persistent state: ${npcId}`);
      }
    }
    if (!w.inventory || typeof w.inventory.currency !== 'number') {
      errors.push('Invalid world.inventory');
    }
  }
  if (!p.legacyRun || typeof p.legacyRun !== 'object' || typeof p.legacyRun.day !== 'number') {
    errors.push('Invalid legacyRun state');
  }

  return { valid: errors.length === 0, errors };
}

export function extractSlotSummary(payload: SaveSlotPayloadV2): SaveSlotSummary {
  return {
    slotId: payload.slotId,
    label: payload.label,
    updatedAtIso: payload.updatedAtIso,
    currentRegion: payload.world.currentRegion,
    day: payload.world.time.day,
    season: payload.world.time.season,
    act: payload.world.act,
    playerName: payload.legacyRun.playerName,
    ending: payload.world.ending ?? payload.legacyRun.ending,
  };
}
