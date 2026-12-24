import { NPC_REGISTRY } from './npcRegistry';
import {
  NPC_IDS,
  RELATIONSHIP_AXES,
  type GlobalWorldState,
  type NpcId,
  type RelationshipAxis,
  type RelationshipChangeEvent,
  type RelationshipDelta,
  type RelationshipRecord,
} from './types';

function clampAxis(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

export function createInitialRelationshipRecord(npcId: NpcId): RelationshipRecord {
  const init = NPC_REGISTRY[npcId].initialRelationships;
  return {
    npcId,
    trust: clampAxis(init.trust),
    warmth: clampAxis(init.warmth),
    secret: clampAxis(init.secret),
    caution: clampAxis(init.caution),
    memory: clampAxis(init.memory),
    unlockedMilestones: [],
    lastInteractionDay: null,
  };
}

export function createAllInitialRelationships(): Record<NpcId, RelationshipRecord> {
  const out = {} as Record<NpcId, RelationshipRecord>;
  for (const id of NPC_IDS) {
    out[id] = createInitialRelationshipRecord(id);
  }
  return out;
}

export interface RelationshipConsequenceReport {
  npcId: NpcId;
  newlyUnlockedMilestones: string[];
  allMilestones: string[];
}

/**
 * Derives concrete gameplay milestones & social consequences from the 5 independent relationship axes.
 */
export function evaluateRelationshipMilestones(record: RelationshipRecord): string[] {
  const milestones: string[] = [];
  if (record.trust >= 60) milestones.push('workshop_access');
  if (record.trust >= 80) milestones.push('trusted_confidant');
  if (record.warmth >= 65) milestones.push('hearth_guest');
  if (record.warmth >= 85) milestones.push('family_bond');
  if (record.secret >= 55) milestones.push('secret_archive_access');
  if (record.secret >= 80) milestones.push('core_mystery_ally');
  if (record.caution >= 70 && record.trust < 40) milestones.push('shuttered_doors');
  if (record.memory >= 75) milestones.push('memory_resonance_drift');

  // Character-specific World Bible thresholds
  if (record.npcId === 'mila' && record.trust >= 65 && record.warmth >= 70 && record.secret >= 50) {
    milestones.push('mila_ready_to_unmask');
  }
  if (record.npcId === 'ignat_gromov' && record.trust >= 60 && record.secret >= 55) {
    milestones.push('ignat_opens_1994_chest');
  }
  if (record.npcId === 'ksenia_lednyova' && record.trust >= 60 && record.secret >= 60) {
    milestones.push('ksenia_shares_shaft4_key');
  }
  return milestones;
}

function applyDeltaToRecord(
  cur: RelationshipRecord,
  delta: RelationshipDelta,
  day: number
): { next: RelationshipRecord; report: RelationshipConsequenceReport } {
  const updated: RelationshipRecord = {
    ...cur,
    trust: clampAxis(cur.trust + (delta.trust ?? 0)),
    warmth: clampAxis(cur.warmth + (delta.warmth ?? 0)),
    secret: clampAxis(cur.secret + (delta.secret ?? 0)),
    caution: clampAxis(cur.caution + (delta.caution ?? 0)),
    memory: clampAxis(cur.memory + (delta.memory ?? 0)),
    lastInteractionDay: day,
  };
  const allMilestones = evaluateRelationshipMilestones(updated);
  const newlyUnlockedMilestones = allMilestones.filter((m) => !cur.unlockedMilestones.includes(m));
  const mergedMilestones = Array.from(new Set([...cur.unlockedMilestones, ...allMilestones]));
  updated.unlockedMilestones = mergedMilestones;

  return {
    next: updated,
    report: {
      npcId: cur.npcId,
      newlyUnlockedMilestones,
      allMilestones: mergedMilestones,
    },
  };
}

/**
 * Applies a 5-axis relationship change event to GlobalWorldState, optionally propagating
 * weighted reputation ripples to close peer NPCs along the World Bible social graph.
 */
export function applyRelationshipChange(
  world: GlobalWorldState,
  event: RelationshipChangeEvent
): { world: GlobalWorldState; reports: RelationshipConsequenceReport[] } {
  const relationships = { ...world.relationships };
  const reports: RelationshipConsequenceReport[] = [];

  const baseRec = relationships[event.npcId] ?? createInitialRelationshipRecord(event.npcId);
  const primary = applyDeltaToRecord(baseRec, event.delta, event.day);
  relationships[event.npcId] = primary.next;
  reports.push(primary.report);

  // Mark NPC as met & update last talk day
  const npcs = { ...world.npcs };
  if (npcs[event.npcId]) {
    npcs[event.npcId] = {
      ...npcs[event.npcId],
      metPlayer: true,
      lastTalkDay: event.day,
    };
  }

  // Optional social graph propagation to closely linked NPCs
  if (event.propagateToPeers !== false) {
    const def = NPC_REGISTRY[event.npcId];
    for (let i = 0; i < def.peerLinks.length; i++) {
      const link = def.peerLinks[i];
      const w = link.propagationWeight;
      if (Math.abs(w) < 0.05) continue;
      const peerDelta: RelationshipDelta = {};
      let hasChange = false;
      for (const axis of RELATIONSHIP_AXES) {
        const val = event.delta[axis];
        if (val && (axis === 'trust' || axis === 'warmth' || axis === 'caution')) {
          const scaled = Math.round(val * w * 10) / 10;
          if (Math.abs(scaled) >= 0.5) {
            peerDelta[axis] = scaled;
            hasChange = true;
          }
        }
      }
      if (hasChange) {
        const peerRec = relationships[link.peerId] ?? createInitialRelationshipRecord(link.peerId);
        const peerRes = applyDeltaToRecord(peerRec, peerDelta, event.day);
        relationships[link.peerId] = peerRes.next;
        reports.push(peerRes.report);
      }
    }
  }

  return {
    world: {
      ...world,
      relationships,
      npcs,
    },
    reports,
  };
}

export function getAxisValue(world: GlobalWorldState, npcId: NpcId, axis: RelationshipAxis): number {
  return world.relationships[npcId]?.[axis] ?? 0;
}
