import type { ArtifactId } from '../game/types';
import { applyRelationshipChange } from './relationshipEngine';
import { evaluateRootMemoryState } from './rootMemoryEngine';
import {
  WORLD_EVENT_IDS,
  type GlobalWorldState,
  type WorldEventDefinition,
  type WorldEventId,
  type WorldEventProgress,
} from './types';

export const WORLD_EVENT_REGISTRY: Readonly<Record<WorldEventId, WorldEventDefinition>> = {
  evt_act1_arrival: {
    id: 'evt_act1_arrival',
    category: 'story',
    titleRu: 'Приезд на Тихую Поляну',
    titleEn: 'Arrival in Quiet Meadow',
    regionId: 'R01_QUIET_MEADOW',
    repeatable: false,
    activation: { minAct: 1 },
    completionConditionRu: 'Познакомиться с Милой, дедом Пухлей и осмотреть усадьбу Ро',
    consequences: {
      relationshipChanges: [
        { npcId: 'mila', delta: { trust: 5, warmth: 6 }, reason: 'warm_welcome' },
        { npcId: 'pukhlya', delta: { trust: 4 }, reason: 'met_at_apiary' },
      ],
      storyFlag: 'arrival_settled',
    },
  },
  evt_meadow_coop_choir: {
    id: 'evt_meadow_coop_choir',
    category: 'story',
    titleRu: 'Первый хор курятника',
    titleEn: 'The First Coop Choir',
    regionId: 'R01_QUIET_MEADOW',
    repeatable: false,
    activation: { minAct: 1, minDrift: 0.25 },
    completionConditionRu: 'Услышать шёпот семи кур и осмотреть курятник',
    consequences: {
      driftDelta: 0.03,
      relationshipChanges: [{ npcId: 'seventh_hen', delta: { secret: 12, memory: 8 }, reason: 'heard_choir' }],
      storyFlag: 'coop_choir_witnessed',
    },
  },
  evt_meadow_noon_eye: {
    id: 'evt_meadow_noon_eye',
    category: 'story',
    titleRu: 'Полуденный взгляд из борозды',
    titleEn: 'Noon Gaze from the Furrow',
    regionId: 'R01_QUIET_MEADOW',
    repeatable: false,
    activation: { minAct: 2, minMinute: 690, maxMinute: 780, minDrift: 0.45 },
    completionConditionRu: 'Встретить подъём Глаза борозды в полдень и выбрать реакцию',
    consequences: {
      storyFlag: 'meadow_noon_eye_resolved',
      relationshipChanges: [{ npcId: 'pukhlya', delta: { trust: 8, secret: 10 }, reason: 'faced_furrow_eye' }],
    },
  },
  evt_meadow_third_house: {
    id: 'evt_meadow_third_house',
    category: 'hidden',
    titleRu: 'Появление Третьего дома',
    titleEn: 'Manifestation of the Third House',
    regionId: 'R01_QUIET_MEADOW',
    repeatable: false,
    activation: { minAct: 2, minDrift: 0.5 },
    completionConditionRu: 'Войти в дом на месте бузинного куста и осмотреть две чашки чая',
    consequences: {
      storyFlag: 'third_house_entered',
      relationshipChanges: [{ npcId: 'tihon_beryozov', delta: { secret: 18, trust: 6 }, reason: 'recognized_1989_beams' }],
    },
  },
  evt_village_sunday_market: {
    id: 'evt_village_sunday_market',
    category: 'social',
    titleRu: 'Воскресный рынок Бережков',
    titleEn: 'Berezhki Sunday Market',
    regionId: 'R02_OLD_VILLAGE',
    repeatable: true,
    activation: { minAct: 1, minMinute: 540, maxMinute: 960 },
    completionConditionRu: 'Пообщаться с мастерами и обменять товары на рыночной площади',
    consequences: {
      relationshipChanges: [
        { npcId: 'vera_sinitsyna', delta: { warmth: 5, trust: 4 }, reason: 'market_visit' },
        { npcId: 'zoya_lapina', delta: { warmth: 4 }, reason: 'market_visit' },
      ],
    },
  },
  evt_village_belfry_casting: {
    id: 'evt_village_belfry_casting',
    category: 'social',
    titleRu: 'Отливка колокола звонницы',
    titleEn: 'Casting the Village Belfry Bell',
    regionId: 'R02_OLD_VILLAGE',
    repeatable: false,
    activation: {
      minAct: 2,
      minRelationship: { npcId: 'marfa_kovalchuk', axis: 'trust', value: 55 },
    },
    completionConditionRu: 'Помочь Марфе Ковальчук отлить и поднять колокол на звонницу Бережков',
    consequences: {
      addConsequences: ['belfry_rings_at_noon'],
      setDecisions: { village_belfry_restored: 'recast_bronze' },
      relationshipChanges: [{ npcId: 'marfa_kovalchuk', delta: { trust: 18, warmth: 15, secret: 15 }, reason: 'bell_cast' }],
      storyFlag: 'belfry_restored',
    },
  },
  evt_village_1994_letters: {
    id: 'evt_village_1994_letters',
    category: 'story',
    titleRu: 'Невыданные письма 1994 года',
    titleEn: 'Undelivered Letters of 1994',
    regionId: 'R02_OLD_VILLAGE',
    repeatable: false,
    activation: {
      minAct: 2,
      minRelationship: { npcId: 'ignat_gromov', axis: 'trust', value: 55 },
    },
    completionConditionRu: 'Разобрать сундук Игната Громова и решить судьбу 11 писем',
    consequences: {
      addConsequences: ['letters_delivered_to_families'],
      setDecisions: { letters_1994_fate: 'delivered' },
      relationshipChanges: [
        { npcId: 'ignat_gromov', delta: { trust: 16, secret: 22, caution: -15 }, reason: 'letters_resolved' },
        { npcId: 'vera_sinitsyna', delta: { warmth: 12 }, reason: 'closure_for_village' },
      ],
      storyFlag: 'letters_1994_resolved',
    },
  },
  evt_forest_glowing_spores: {
    id: 'evt_forest_glowing_spores',
    category: 'weather',
    titleRu: 'Ночная вспышка светящихся спор',
    titleEn: 'Night Bloom of Luminous Spores',
    regionId: 'R03_GREAT_FOREST',
    repeatable: true,
    activation: { minAct: 1, weathers: ['rain', 'morning_fog'], minMinute: 1050, maxMinute: 1400 },
    completionConditionRu: 'Собрать биолюминесцентные споры в моховой лощине вместе с Аглаей',
    consequences: {
      relationshipChanges: [{ npcId: 'aglaya_mokhovaya', delta: { trust: 10, warmth: 8, secret: 12 }, reason: 'spore_harvest' }],
      storyFlag: 'luminous_spores_logged',
    },
  },
  evt_forest_fox_trail: {
    id: 'evt_forest_fox_trail',
    category: 'hidden',
    titleRu: 'Тропа Рыжей с белым ухом',
    titleEn: 'Trail of the White-Eared Vixen',
    regionId: 'R03_GREAT_FOREST',
    repeatable: false,
    activation: {
      minAct: 1,
      minRelationship: { npcId: 'alpha_vixen', axis: 'trust', value: 45 },
    },
    completionConditionRu: 'Спокойно проследовать за Лиской-Вожаком к тайной кладовой у Верхних Ключей',
    consequences: {
      relationshipChanges: [
        { npcId: 'alpha_vixen', delta: { trust: 18, warmth: 15, caution: -20 }, reason: 'followed_gently' },
        { npcId: 'efim_voronov', delta: { trust: 10 }, reason: 'respected_foxes' },
      ],
      storyFlag: 'fox_stash_found',
    },
  },
  evt_lake_first_stream_day: {
    id: 'evt_lake_first_stream_day',
    category: 'seasonal',
    titleRu: 'День Первого Ручья',
    titleEn: 'First Stream Day',
    regionId: 'R04_LAKE_COUNTRY',
    repeatable: true,
    activation: { seasons: ['spring'], minMinute: 480, maxMinute: 1080 },
    completionConditionRu: 'Присутствовать при спуске первой лодки капитана Водова после ледохода',
    consequences: {
      relationshipChanges: [
        { npcId: 'arseny_vodov', delta: { trust: 10, warmth: 10 }, reason: 'first_stream_festival' },
        { npcId: 'oksana_beregovaya', delta: { warmth: 8 }, reason: 'first_stream_festival' },
      ],
    },
  },
  evt_lake_karst_low_water: {
    id: 'evt_lake_karst_low_water',
    category: 'seasonal',
    titleRu: 'Осенний спад воды у Карстового грота',
    titleEn: 'Autumn Low Water at Karst Grotto',
    regionId: 'R04_LAKE_COUNTRY',
    repeatable: false,
    activation: { minAct: 2, seasons: ['autumn'] },
    completionConditionRu: 'Исследовать обнажившийся свод Затонувшего мыса на лодке',
    consequences: {
      unlockRegions: ['R08_ROOT_GALLERY'],
      relationshipChanges: [{ npcId: 'arseny_vodov', delta: { secret: 18, trust: 12 }, reason: 'grotto_opened' }],
      storyFlag: 'lake_grotto_entry_discovered',
    },
  },
  evt_lake_frozen_crossing: {
    id: 'evt_lake_frozen_crossing',
    category: 'seasonal',
    titleRu: 'Переход по чёрному льду к Острову Ольховому',
    titleEn: 'Black Ice Crossing to Alder Island',
    regionId: 'R04_LAKE_COUNTRY',
    repeatable: true,
    activation: { seasons: ['winter'] },
    completionConditionRu: 'Пройти по прозрачному льду к затопленному эллингу Ольхового острова',
    consequences: {
      relationshipChanges: [{ npcId: 'danila_shchukin', delta: { secret: 10, warmth: 6 }, reason: 'ice_expedition' }],
      storyFlag: 'alder_island_winter_visited',
    },
  },
  evt_highway_1700_bus_echo: {
    id: 'evt_highway_1700_bus_echo',
    category: 'weather',
    titleRu: 'Застывший штиль 17:00 на Нижних Пасеках',
    titleEn: '17:00 Stillness at Lower Apiaries',
    regionId: 'R05_OLD_HIGHWAY',
    repeatable: true,
    activation: { minAct: 2, minMinute: 1005, maxMinute: 1040, minDrift: 0.35 },
    completionConditionRu: 'Разделить с Клавдией ожидание на платформе Нижних Пасек в 17:00',
    consequences: {
      relationshipChanges: [{ npcId: 'klavdia_streltsova', delta: { trust: 10, warmth: 10, secret: 12 }, reason: 'shared_1700_watch' }],
    },
  },
  evt_highway_conductor_11: {
    id: 'evt_highway_conductor_11',
    category: 'hidden',
    titleRu: 'Встреча с Кондуктором № 11',
    titleEn: 'Encounter with Conductor No. 11',
    regionId: 'R05_OLD_HIGHWAY',
    repeatable: false,
    activation: {
      minAct: 2,
      minMinute: 990,
      maxMinute: 1080,
      minDrift: 0.38,
      weathers: ['morning_fog', 'stillness_1700', 'pastel_overcast'],
    },
    completionConditionRu: 'Передать Николаю надорванный билет Клавдии и закрыть ведомость 1994 года',
    consequences: {
      addConsequences: ['eleven_released'],
      relationshipChanges: [
        { npcId: 'nikolay_conductor', delta: { trust: 30, warmth: 20, secret: 30 }, reason: 'waybill_closed' },
        { npcId: 'klavdia_streltsova', delta: { warmth: 18, secret: 20 }, reason: 'eleven_at_peace' },
      ],
      storyFlag: 'conductor_11_released',
    },
  },
  evt_park_lantern_festival: {
    id: 'evt_park_lantern_festival',
    category: 'seasonal',
    titleRu: 'Вечер Фонарей и Карусели',
    titleEn: 'Lantern & Carousel Evening',
    regionId: 'R06_ABANDONED_PARK',
    repeatable: true,
    activation: { seasons: ['summer'], minMinute: 1080, maxMinute: 1380 },
    completionConditionRu: 'Зажечь отреставрированные фонари Парка и сделать памятный снимок с Инной',
    consequences: {
      addConsequences: ['park_lights_restored'],
      setDecisions: { park_carousel_restored: 'lit' },
      relationshipChanges: [
        { npcId: 'boris_karuselny', delta: { warmth: 14, trust: 10 }, reason: 'lantern_night' },
        { npcId: 'inna_steklova', delta: { warmth: 12, secret: 10 }, reason: 'group_photo' },
      ],
    },
  },
  evt_park_waltz_retune: {
    id: 'evt_park_waltz_retune',
    category: 'story',
    titleRu: 'Снятая игла: настройка вальса',
    titleEn: 'Lifted Needle: Retuning the Waltz',
    regionId: 'R06_ABANDONED_PARK',
    repeatable: false,
    activation: {
      minAct: 2,
      minRelationship: { npcId: 'lev_solovyov', axis: 'trust', value: 50 },
    },
    completionConditionRu: 'Настроить барабан органа вместе с маэстро Соловьёвым и убрать зацикливание',
    consequences: {
      driftDelta: -0.06,
      relationshipChanges: [{ npcId: 'lev_solovyov', delta: { trust: 20, secret: 25 }, reason: 'waltz_unlooped' }],
      storyFlag: 'waltz_unloop_melody_learned',
    },
  },
  evt_north_summer_glacier_niche: {
    id: 'evt_north_summer_glacier_niche',
    category: 'seasonal',
    titleRu: 'Оттаявшая ниша Холодного Истока',
    titleEn: 'Thawed Niche of Cold Source Glacier',
    regionId: 'R07_NORTHERN_LANDS',
    repeatable: false,
    activation: { minAct: 2, seasons: ['summer'] },
    completionConditionRu: 'Добыть древний резонансный кристалл из летней проталины ледника',
    consequences: {
      relationshipChanges: [{ npcId: 'ksenia_lednyova', delta: { trust: 15, secret: 15 }, reason: 'glacier_crystal' }],
      storyFlag: 'cold_source_crystal_found',
    },
  },
  evt_north_tape_decode: {
    id: 'evt_north_tape_decode',
    category: 'story',
    titleRu: 'Расшифровка кассеты тётушки Ро',
    titleEn: 'Decoding Aunt Ro’s Tape',
    regionId: 'R07_NORTHERN_LANDS',
    repeatable: false,
    activation: { minAct: 3, requiredArtifacts: ['aunt_ro_tape'] },
    completionConditionRu: 'Расшифровать второй голос на кассете Ро на аппаратуре «Горизонта-4»',
    consequences: {
      addConsequences: ['shaft_4_opened'],
      unlockRegions: ['R08_ROOT_GALLERY'],
      relationshipChanges: [{ npcId: 'ksenia_lednyova', delta: { trust: 18, secret: 25 }, reason: 'tape_decoded' }],
      storyFlag: 'ro_tape_decoded_1969',
    },
  },
  evt_gallery_seven_feathers: {
    id: 'evt_gallery_seven_feathers',
    category: 'story',
    titleRu: 'Алтарь Семи Перьев',
    titleEn: 'Altar of the Seven Feathers',
    regionId: 'R08_ROOT_GALLERY',
    repeatable: false,
    activation: { minAct: 3, requiredArtifacts: ['seventh_feather'] },
    completionConditionRu: 'Раскрыть происхождение Седьмой курицы из зимнего шарфа Веры Весновой',
    consequences: {
      relationshipChanges: [
        { npcId: 'seventh_hen', delta: { trust: 25, memory: 15 }, reason: 'origin_honored' },
        { npcId: 'vera_vesnova', delta: { warmth: 20 }, reason: 'scarf_remembered' },
      ],
      storyFlag: 'seven_feathers_altar_awakened',
    },
  },
  evt_gallery_solstice_core: {
    id: 'evt_gallery_solstice_core',
    category: 'story',
    titleRu: 'Прощание сестёр и Сердцевина Солнцестояния',
    titleEn: 'Sisters’ Farewell & Solstice Seed Core',
    regionId: 'R08_ROOT_GALLERY',
    repeatable: false,
    activation: {
      minAct: 4,
      requiredCompletedEvents: ['evt_gallery_seven_feathers'],
    },
    completionConditionRu: 'Принести живое тепло в Сердцевину Семени и дать Ро и Вере попрощаться',
    consequences: {
      addConsequences: ['root_memory_healed'],
      relationshipChanges: [
        { npcId: 'aunt_ro', delta: { warmth: 25, trust: 25 }, reason: 'peaceful_farewell' },
        { npcId: 'vera_vesnova', delta: { warmth: 30, trust: 30 }, reason: 'peaceful_farewell' },
      ],
      storyFlag: 'solstice_core_healed',
    },
  },
};

export function createAllInitialEventProgress(): Record<WorldEventId, WorldEventProgress> {
  const out = {} as Record<WorldEventId, WorldEventProgress>;
  for (const id of WORLD_EVENT_IDS) {
    out[id] = {
      eventId: id,
      status: id === 'evt_act1_arrival' ? 'available' : 'locked',
      progressStep: 0,
      timesCompleted: 0,
      lastTriggeredDay: null,
    };
  }
  return out;
}

export function evaluateEventEligibility(
  eventId: WorldEventId,
  world: GlobalWorldState,
  ownedArtifacts: readonly ArtifactId[] = []
): boolean {
  const def = WORLD_EVENT_REGISTRY[eventId];
  const prog = world.storyEvents[eventId];
  if (!def) return false;
  if (prog && prog.status === 'completed' && !def.repeatable) return false;

  const c = def.activation;
  if (c.minAct !== undefined && world.act < c.minAct) return false;
  if (c.maxAct !== undefined && world.act > c.maxAct) return false;
  if (c.seasons && !c.seasons.includes(world.time.season)) return false;
  if (c.weathers && !c.weathers.includes(world.weather)) return false;
  if (c.minMinute !== undefined && world.time.minuteOfDay < c.minMinute) return false;
  if (c.maxMinute !== undefined && world.time.minuteOfDay > c.maxMinute) return false;
  if (c.minDrift !== undefined && world.rootMemory.driftLevel < c.minDrift) return false;
  if (c.maxDrift !== undefined && world.rootMemory.driftLevel > c.maxDrift) return false;

  if (c.requiredConsequences) {
    for (const req of c.requiredConsequences) {
      if (!world.consequences.includes(req)) return false;
    }
  }
  if (c.forbiddenConsequences) {
    for (const forb of c.forbiddenConsequences) {
      if (world.consequences.includes(forb)) return false;
    }
  }
  if (c.requiredCompletedEvents) {
    for (const reqEvt of c.requiredCompletedEvents) {
      if (world.storyEvents[reqEvt]?.status !== 'completed') return false;
    }
  }
  if (c.requiredArtifacts) {
    for (const art of c.requiredArtifacts) {
      if (!ownedArtifacts.includes(art)) return false;
    }
  }
  if (c.minRelationship) {
    const val = world.relationships[c.minRelationship.npcId]?.[c.minRelationship.axis] ?? 0;
    if (val < c.minRelationship.value) return false;
  }

  return true;
}

export function refreshAvailableEvents(
  world: GlobalWorldState,
  ownedArtifacts: readonly ArtifactId[] = []
): GlobalWorldState {
  const nextEvents = { ...world.storyEvents };
  for (let i = 0; i < WORLD_EVENT_IDS.length; i++) {
    const id = WORLD_EVENT_IDS[i];
    const cur = nextEvents[id] ?? {
      eventId: id,
      status: 'locked' as const,
      progressStep: 0,
      timesCompleted: 0,
      lastTriggeredDay: null,
    };
    if (cur.status === 'active') continue;
    if (cur.status === 'completed' && !WORLD_EVENT_REGISTRY[id].repeatable) continue;

    const eligible = evaluateEventEligibility(id, world, ownedArtifacts);
    nextEvents[id] = {
      ...cur,
      status: eligible ? 'available' : cur.status === 'completed' ? 'completed' : 'locked',
    };
  }
  return { ...world, storyEvents: nextEvents };
}

export function startWorldEvent(world: GlobalWorldState, eventId: WorldEventId): GlobalWorldState {
  const cur = world.storyEvents[eventId];
  if (!cur) return world;
  return {
    ...world,
    storyEvents: {
      ...world.storyEvents,
      [eventId]: {
        ...cur,
        status: 'active',
        lastTriggeredDay: world.time.day,
      },
    },
  };
}

/**
 * Completes a world event and atomically applies all declared consequences
 * (world decisions, consequences, region unlocks, relationship changes, story flags, Root Memory drift).
 */
export function completeWorldEvent(world: GlobalWorldState, eventId: WorldEventId): GlobalWorldState {
  const def = WORLD_EVENT_REGISTRY[eventId];
  const cur = world.storyEvents[eventId];
  if (!def || !cur) return world;

  let nextWorld: GlobalWorldState = {
    ...world,
    storyEvents: {
      ...world.storyEvents,
      [eventId]: {
        ...cur,
        status: 'completed',
        progressStep: cur.progressStep + 1,
        timesCompleted: cur.timesCompleted + 1,
        lastTriggeredDay: world.time.day,
      },
    },
  };

  const cons = def.consequences;
  if (cons.addConsequences && cons.addConsequences.length > 0) {
    const merged = Array.from(new Set([...nextWorld.consequences, ...cons.addConsequences]));
    nextWorld = { ...nextWorld, consequences: merged };
  }
  if (cons.setDecisions) {
    nextWorld = { ...nextWorld, decisions: { ...nextWorld.decisions, ...cons.setDecisions } };
  }
  if (cons.unlockRegions && cons.unlockRegions.length > 0) {
    const regions = { ...nextWorld.regions };
    for (const rId of cons.unlockRegions) {
      if (regions[rId]) {
        regions[rId] = { ...regions[rId], unlocked: true };
      }
    }
    nextWorld = { ...nextWorld, regions };
  }
  if (cons.storyFlag && !nextWorld.storyFlags.includes(cons.storyFlag)) {
    nextWorld = { ...nextWorld, storyFlags: [...nextWorld.storyFlags, cons.storyFlag] };
  }
  if (cons.relationshipChanges) {
    for (const rc of cons.relationshipChanges) {
      const res = applyRelationshipChange(nextWorld, {
        npcId: rc.npcId,
        delta: rc.delta,
        reason: rc.reason,
        day: nextWorld.time.day,
      });
      nextWorld = res.world;
    }
  }
  if (cons.driftDelta !== undefined || (cons.addConsequences && cons.addConsequences.length > 0)) {
    nextWorld = {
      ...nextWorld,
      rootMemory: evaluateRootMemoryState(nextWorld.rootMemory, {
        consequences: nextWorld.consequences,
        manualDelta: cons.driftDelta,
        day: nextWorld.time.day,
      }),
    };
  }

  return nextWorld;
}
