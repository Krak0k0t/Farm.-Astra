import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENT_CATEGORIES, NPC_IDS, WORLD_EVENT_IDS } from './types';
import { WORLD_REGISTRY } from './worldRegistry';
import { createInitialGlobalWorldState } from './globalWorldState';
import {
  NPC_REGISTRY,
  createAllInitialNpcStates,
  getAllNpcDefinitions,
  resolveNpcScheduleSlot,
  syncAllNpcSchedules,
} from './npcRegistry';
import {
  applyRelationshipChange,
  createAllInitialRelationships,
  evaluateRelationshipMilestones,
} from './relationshipEngine';
import {
  WORLD_EVENT_REGISTRY,
  completeWorldEvent,
  createAllInitialEventProgress,
  evaluateEventEligibility,
  refreshAvailableEvents,
  startWorldEvent,
} from './eventEngine';

test('NPC Registry defines all 27 World Bible characters aligned with World Registry home regions and real schedules', () => {
  const all = getAllNpcDefinitions();
  assert.equal(all.length, 27);
  for (const npcId of NPC_IDS) {
    const def = NPC_REGISTRY[npcId];
    assert.ok(def, `Missing NPC ${npcId}`);
    assert.ok(def.schedule.length > 0, `NPC ${npcId} must have at least 1 schedule slot`);
    assert.ok(
      WORLD_REGISTRY[def.homeRegion].npcs.includes(npcId),
      `NPC ${npcId} homeRegion ${def.homeRegion} must match WORLD_REGISTRY`
    );
  }

  // Mila visits Polina in Lake Country on Tuesday (dayOfWeek=1, day=2) at 13:00 (minute 780)
  const milaTue = resolveNpcScheduleSlot(
    'mila',
    { day: 2, dayOfSeason: 2, season: 'summer', year: 1, minuteOfDay: 780, phase: 'chores' },
    'clear'
  );
  assert.equal(milaTue.regionId, 'R04_LAKE_COUNTRY');
  assert.equal(milaTue.activity, 'pottery_visit');

  // Klavdia performs her 17:00 ritual at minute 1020 on Old Highway
  const klavdia1700 = resolveNpcScheduleSlot(
    'klavdia_streltsova',
    { day: 5, dayOfSeason: 5, season: 'autumn', year: 1, minuteOfDay: 1020, phase: 'event' },
    'morning_fog'
  );
  assert.equal(klavdia1700.activity, 'ritual_1700_watch');

  // Syncing schedules moves NPCs cleanly while preserving memoryFlags
  let world = createInitialGlobalWorldState({
    npcs: createAllInitialNpcStates(),
    relationships: createAllInitialRelationships(),
    storyEvents: createAllInitialEventProgress(),
  });
  world.npcs.mila.memoryFlags.push('shared_plum_tea');
  world.time = { day: 2, dayOfSeason: 2, season: 'summer', year: 1, minuteOfDay: 780, phase: 'chores' };
  world = syncAllNpcSchedules(world);
  assert.equal(world.npcs.mila.currentRegion, 'R04_LAKE_COUNTRY');
  assert.deepEqual(world.npcs.mila.memoryFlags, ['shared_plum_tea']);
});

test('Relationship Engine updates 5 independent axes, propagates peer reputation, and unlocks threshold consequences', () => {
  let world = createInitialGlobalWorldState({
    npcs: createAllInitialNpcStates(),
    relationships: createAllInitialRelationships(),
    storyEvents: createAllInitialEventProgress(),
  });

  const beforePolinaTrust = world.relationships.polina_zhemchugova.trust;
  const res = applyRelationshipChange(world, {
    npcId: 'mila',
    reason: 'helped_mend_teacups_and_discussed_2016',
    delta: { trust: 38, warmth: 25, secret: 45, caution: -10 },
    day: 9,
    propagateToPeers: true,
  });
  world = res.world;

  assert.equal(world.relationships.mila.trust, 70);
  assert.equal(world.relationships.mila.warmth, 73);
  assert.equal(world.relationships.mila.secret, 53);
  assert.ok(world.relationships.polina_zhemchugova.trust > beforePolinaTrust, 'Peer Polina gains trust via social graph');

  const milaMilestones = evaluateRelationshipMilestones(world.relationships.mila);
  assert.ok(milaMilestones.includes('workshop_access'));
  assert.ok(milaMilestones.includes('hearth_guest'));
  assert.ok(milaMilestones.includes('mila_ready_to_unmask'));
});

test('Event Engine covers all 5 categories, evaluates multi-axis eligibility, and executes atomic consequences', () => {
  const categories = new Set(WORLD_EVENT_IDS.map((id) => WORLD_EVENT_REGISTRY[id].category));
  for (const cat of EVENT_CATEGORIES) {
    assert.ok(categories.has(cat), `Event category ${cat} must have at least 1 canonical event`);
  }

  let world = createInitialGlobalWorldState({
    npcs: createAllInitialNpcStates(),
    relationships: createAllInitialRelationships(),
    storyEvents: createAllInitialEventProgress(),
  });

  // Hidden Conductor 11 event blocked in Act 1 morning, unlocked in Act 2 at 17:00 in fog with drift >= 0.38
  assert.equal(evaluateEventEligibility('evt_highway_conductor_11', world), false);
  world = {
    ...world,
    act: 2,
    weather: 'morning_fog',
    time: { ...world.time, minuteOfDay: 1020, phase: 'event' },
    rootMemory: { ...world.rootMemory, driftLevel: 0.44, phase: 'phase_1_listening' },
  };
  world = refreshAvailableEvents(world);
  assert.equal(world.storyEvents.evt_highway_conductor_11.status, 'available');

  world = startWorldEvent(world, 'evt_highway_conductor_11');
  assert.equal(world.storyEvents.evt_highway_conductor_11.status, 'active');

  world = completeWorldEvent(world, 'evt_highway_conductor_11');
  assert.equal(world.storyEvents.evt_highway_conductor_11.status, 'completed');
  assert.ok(world.consequences.includes('eleven_released'));
  assert.ok(world.storyFlags.includes('conductor_11_released'));
  assert.ok(world.rootMemory.driftLevel < 0.44, 'Releasing the Eleven measurably calms Root Memory drift');

  // Story event requiring aunt_ro_tape opens Shaft #4 and unlocks Root Gallery
  world = { ...world, act: 3 };
  assert.equal(evaluateEventEligibility('evt_north_tape_decode', world, []), false);
  assert.equal(evaluateEventEligibility('evt_north_tape_decode', world, ['aunt_ro_tape']), true);
  world = completeWorldEvent(world, 'evt_north_tape_decode');
  assert.ok(world.consequences.includes('shaft_4_opened'));
  assert.equal(world.regions.R08_ROOT_GALLERY.unlocked, true);
});
