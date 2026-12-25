import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import {
  WorldRuntimeSession,
  WORLD_REGISTRY,
  brewHearthPreparation,
  getLakeDiscoveryState,
  inspectPhantomSkiff,
  noteVillageRevisit,
  recordTactileFishingCatch,
  resolveStoneOfSilence,
  resolveVillageSquareScene,
  setFolkloreInterpretation,
  setPorchDecor,
  strikeMarfaForgeBell,
  triggerCozyReturnContrast,
  tuneAcousticBuoy,
  type AcousticBuoyId,
  type FolkloreLensId,
  type GlobalWorldState,
  type HearthPrepId,
  type PorchDecorId,
  type RegionId,
  type StoneResolutionId,
  type TransitionPointId,
  type VillageResolutionPath,
} from './world';
import {
  HearthTableModal,
  StoneOfSilenceModal,
  TactileFishingHUD,
  VillageSquareModal,
} from './components/VerticalSlicePanels';
import { buildRegionNpcDialogue } from './world/regionDialogues';
import { resolveEvidenceForWorldAction } from './world/mysteryEngine';
import {
  applyFreeActivityWorldRipple,
  evaluateNextLivingMoment,
  resolveLivingMomentChoice,
  type LivingValleyMoment,
} from './world/livingMomentsEngine';
import type { RegionInteractable } from './scene/regions/regionRuntime';
import { WorldMapModal } from './components/WorldMapModal';
import {
  advanceToNextDay,
  clearActiveRunState,
  computeDread,
  createSecretClickTracker,
  createStateForChapter,
  discoverOuterLandmarkLore,
  fishInPond,
  getDailyQuotaSummary,
  OuterLandmarkInteractionId,
  getDefaultSaveProgress,
  harvestPlot,
  interactWithChickens,
  knitSweaterRow,
  loadActiveRunState,
  loadSaveProgress,
  mergeSaveProgress,
  openDiary,
  persistSaveProgress,
  plantPlot,
  resolveDay8SleepChoice,
  resolveDay12EyeChoice,
  resolveDay14PondBlink,
  resolveDay20EyeChoice,
  resolveEnding,
  saveActiveRunState,
  unlockAllChaptersProgress,
  visitMila,
  visitPukhlya,
  waterPlot,
} from './game/gameLogic';
import {
  buildApiaryInspectionDialogue,
  buildDialogueForSpeaker,
  getDayScript,
  isRussianFamily,
  NeighborHintPayload,
  selectNeighborHint,
} from './game/chapters';
import {
  buildMilaPrequelImpact,
  canTriggerAct2Finale,
  canUnravelAtOldWell,
  completeWinterSolstice,
  createCampaignState,
  deliverWarmthToTarget,
  getSideCampaignDayScript,
  performOldWellUnravel,
  resolveAct2FinalChoice,
  stepWinterWarmthDecay,
} from './game/expansions';
import {
  enterInteriorState,
  getBusStopDetails,
  getGreenhouseNightMessage,
  getInteriorSceneData,
  getMailboxDetails,
  inspectInteriorItem,
  InteriorSpecialActionId,
  isGreenhouseNightLocked,
  isInteriorExitOpen,
  sendLetterToRo,
} from './game/interiors';
import { LANGUAGES, getStrings, isRtlLanguage } from './game/localization';
import {
  ActiveDialogue,
  CampaignMode,
  ChapterId,
  DEFAULT_KEY_BINDINGS,
  Difficulty,
  EndingType,
  GameScreenState,
  GameSimulationState,
  GraphicsQuality,
  HudPatternId,
  InputMode,
  InteractionTargetKind,
  InteriorId,
  KeyBindings,
  LanguageCode,
  MinimapDot,
  SaveProgress,
  WorldPromptData,
} from './game/types';
import { audioEngine } from './audio/AudioEngine';
import { mountSilentFarmScene, SceneCallbacks, SceneExternalBridge } from './scene/SilentFarmScene';
import type { AssetLoadProgress } from './scene/texturePipeline';
import { useDeviceType } from './hooks/useDeviceType';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD, NeighborHintOverlay } from './components/GameHUD';
import { InteriorOverlay } from './components/InteriorOverlay';
import {
  ChapterSelectModal,
  DialogueModal,
  DiaryModal,
  EndingScreen,
  KnittingModal,
  PauseModal,
  SettingsModal,
} from './components/Modals';

const PREFS_KEY = 'silent_farm_prefs_v1';

const LOADING_PHASE_LABELS: Record<AssetLoadProgress['phase'], { ru: string; en: string }> = {
  cache: { ru: 'Подготовка фактур луга...', en: 'Preparing meadow textures...' },
  ktx2: { ru: 'Настройка графического кэша...', en: 'Warming shader cache...' },
  scene: { ru: 'Сборка долины и ориентиров...', en: 'Assembling valley & landmarks...' },
  shaders: { ru: 'Компиляция света и теней...', en: 'Compiling meadow shaders...' },
  ready: { ru: 'Долина готова', en: 'Meadow ready' },
};

interface SavedPrefs {
  language: LanguageCode;
  graphics: GraphicsQuality;
  difficulty: Difficulty;
  bindings: KeyBindings;
  reducedShake: boolean;
  uiScale: number;
  highContrast: boolean;
  preferredHintsEnabled: boolean;
}

function loadPrefs(): SavedPrefs {
  const defaults: SavedPrefs = {
    language: 'ru', graphics: 'high', difficulty: 'classic', bindings: DEFAULT_KEY_BINDINGS,
    reducedShake: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    uiScale: 1, highContrast: false, preferredHintsEnabled: true,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<SavedPrefs>;
    const rawScale = typeof p.uiScale === 'number' && Number.isFinite(p.uiScale) ? p.uiScale : 1;
    return {
      language: LANGUAGES.find(l=>l.code===p.language)?.code ?? defaults.language,
      graphics: p.graphics && ['low','medium','high','ultra'].includes(p.graphics) ? p.graphics : defaults.graphics,
      difficulty: p.difficulty && ['classic','story','dread'].includes(p.difficulty) ? p.difficulty : defaults.difficulty,
      bindings: { ...DEFAULT_KEY_BINDINGS, ...(p.bindings ?? {}) },
      reducedShake: typeof p.reducedShake === 'boolean' ? p.reducedShake : defaults.reducedShake,
      uiScale: Math.max(0.8, Math.min(1.5, rawScale)),
      highContrast: Boolean(p.highContrast),
      preferredHintsEnabled:
        typeof p.preferredHintsEnabled === 'boolean' ? p.preferredHintsEnabled : true,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const { isMobile } = useDeviceType();
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [language, setLanguage] = useState<LanguageCode>(initialPrefs.language);
  const [graphics, setGraphics] = useState<GraphicsQuality>(initialPrefs.graphics);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialPrefs.difficulty);
  const [bindings, setBindings] = useState<KeyBindings>(initialPrefs.bindings);
  const [reducedShake, setReducedShake] = useState<boolean>(initialPrefs.reducedShake);
  const [uiScale, setUiScale] = useState<number>(initialPrefs.uiScale);
  const [highContrast, setHighContrast] = useState<boolean>(initialPrefs.highContrast);
  const [preferredHintsEnabled, setPreferredHintsEnabled] = useState<boolean>(
    initialPrefs.preferredHintsEnabled
  );
  const [inputMode, setInputMode] = useState<InputMode>(() =>
    isMobile ? 'touch' : 'keyboard'
  );

  const hasUrlOverride = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(
      params.get('day') || params.get('ending') || params.get('interior') || params.get('campaign')
    );
  }, []);

  const worldSessionRef = useRef<WorldRuntimeSession | null>(null);
  if (!worldSessionRef.current) {
    worldSessionRef.current = new WorldRuntimeSession();
  }
  const [worldState, setWorldState] = useState<GlobalWorldState>(() =>
    worldSessionRef.current!.getWorldState()
  );
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [secretToast, setSecretToast] = useState<string | null>(null);
  const titleSecretClickRef = useRef(createSecretClickTracker(5, 2600));
  const pauseSecretClickRef = useRef(createSecretClickTracker(5, 2600));

  const triggerSecretAllChaptersUnlock = useCallback(() => {
    setSaveProgress((prev) => {
      const unlocked = unlockAllChaptersProgress(prev);
      persistSaveProgress(unlocked);
      worldSessionRef.current?.saveMetaProgress(unlocked);
      return unlocked;
    });
    audioEngine.playPureWaveChord();
    setSecretToast(
      isRussianFamily(appStateRef.current.language)
        ? 'Секретный доступ открыт: доступны все 8 глав и 4 кампании'
        : 'Secret access unlocked: all 8 chapters & 4 campaigns are now open'
    );
    window.setTimeout(() => setSecretToast(null), 4200);
  }, []);

  const handleSecretTitleClick = useCallback(() => {
    if (titleSecretClickRef.current()) {
      triggerSecretAllChaptersUnlock();
    }
  }, [triggerSecretAllChaptersUnlock]);

  const handleSecretPauseClick = useCallback(() => {
    if (pauseSecretClickRef.current()) {
      triggerSecretAllChaptersUnlock();
    }
  }, [triggerSecretAllChaptersUnlock]);

  const [saveProgress, setSaveProgress] = useState<SaveProgress>(() => {
    const meta = worldSessionRef.current?.getSaveManager().loadMeta();
    if (meta && (meta.status === 'ok' || meta.status === 'migrated_from_v1' || meta.status === 'recovered_from_backup')) {
      return meta.data.progress;
    }
    return loadSaveProgress();
  });
  const [savedActiveRunDay, setSavedActiveRunDay] = useState<number | null>(() => {
    if (hasUrlOverride) return null;
    const saved = loadActiveRunState();
    return saved && !saved.ending ? saved.day : null;
  });
  const [screenState, setScreenState] = useState<GameScreenState>(() => {
    const params = new URLSearchParams(window.location.search);
    const reqEnding = params.get('ending');
    const reqInterior = params.get('interior');
    if (params.get('autostart') === '1') {
      if (
        (reqEnding === 'harvest' ||
          reqEnding === 'sweater' ||
          reqEnding === 'seventh' ||
          reqEnding === 'unraveled' ||
          reqEnding === 'lower_apiaries' ||
          reqEnding === 'solstice') &&
        !reqInterior
      ) {
        return 'gameover';
      }
      return 'playing';
    }
    return 'title';
  });
  const [sim, setSim] = useState<GameSimulationState>(() => {
    const params = new URLSearchParams(window.location.search);
    const reqDay = Number(params.get('day'));
    const reqEnding = params.get('ending') as EndingType | null;
    const reqCampaign = params.get('campaign') as CampaignMode | null;
    const curSave = loadSaveProgress();
    const validEndings: EndingType[] = [
      'harvest',
      'sweater',
      'seventh',
      'unraveled',
      'lower_apiaries',
      'solstice',
    ];
    const parsedEnding = reqEnding && validEndings.includes(reqEnding) ? reqEnding : null;

    if (
      reqCampaign &&
      (['mila_prequel', 'lower_apiaries', 'winter_frost'] as const).includes(
        reqCampaign as 'mila_prequel' | 'lower_apiaries' | 'winter_frost'
      )
    ) {
      const cState = createCampaignState(
        reqCampaign,
        initialPrefs.difficulty,
        curSave.artifacts,
        initialPrefs.preferredHintsEnabled,
        curSave.milaPrequelImpact
      );
      if (reqCampaign === 'winter_frost') {
        const wDay = reqDay >= 22 && reqDay <= 28 ? reqDay : 22;
        return {
          ...cState,
          day: wDay,
          campaignDay: wDay - 21,
          ending: parsedEnding,
        };
      }
      const cDay = reqDay >= 1 && reqDay <= 7 ? reqDay : 1;
      return {
        ...cState,
        day: cDay,
        campaignDay: cDay,
        ending: parsedEnding,
      };
    }

    if (parsedEnding === 'lower_apiaries') {
      return {
        ...createCampaignState(
          'lower_apiaries',
          initialPrefs.difficulty,
          curSave.artifacts,
          initialPrefs.preferredHintsEnabled
        ),
        campaignDay: 7,
        day: 7,
        ending: 'lower_apiaries',
      };
    }

    if (parsedEnding === 'solstice' || (reqDay >= 22 && reqDay <= 28)) {
      const wDay = reqDay >= 22 && reqDay <= 28 ? reqDay : 28;
      return {
        ...createCampaignState(
          'winter_frost',
          initialPrefs.difficulty,
          curSave.artifacts,
          initialPrefs.preferredHintsEnabled
        ),
        day: wDay,
        campaignDay: wDay - 21,
        ending: parsedEnding,
      };
    }

    if (reqDay === 12) {
      const s12 = createStateForChapter('ch_4', initialPrefs.difficulty, 'Garr', curSave.artifacts);
      return {
        ...s12,
        day: 12,
        sweaterRows: 10,
        day12ClockMinutes: 540,
        plots: s12.plots.map((_, i) => ({
          id: i,
          state: i < 4 ? 'planted' : 'empty',
          crop: i === 1 ? 'root_eye' : i < 4 ? 'pink_bloom' : null,
          growthDays: 0,
          wateredToday: false,
          eyePeekedToday: false,
        })),
      };
    }
    if (reqDay === 20 || reqDay === 21 || parsedEnding === 'unraveled') {
      const targetDay = reqDay >= 15 && reqDay <= 21 ? reqDay : 21;
      const s21 = createStateForChapter('ch_8', initialPrefs.difficulty, 'Garr', curSave.artifacts);
      return {
        ...s21,
        day: targetDay,
        sweaterRows: parsedEnding === 'unraveled' ? 0 : targetDay === 21 ? 20 : 19,
        sweaterUnraveled: parsedEnding === 'unraveled',
        blinkedPondDay14: true,
        scaredChickens: false,
        ending: parsedEnding,
        plots: s21.plots.map((_, i) => ({
          id: i,
          state: i < 4 ? 'ready' : 'planted',
          crop: i === 1 ? 'root_eye' : 'pink_bloom',
          growthDays: 1,
          wateredToday: false,
          eyePeekedToday: false,
        })),
      };
    }
    if (reqDay >= 1 && reqDay <= 21) {
      const sN = createStateForChapter('ch_1', initialPrefs.difficulty, 'Garr', curSave.artifacts);
      return { ...sN, day: reqDay };
    }
    if (!hasUrlOverride) {
      const savedRun = loadActiveRunState();
      if (savedRun && !savedRun.ending) {
        return savedRun;
      }
    }
    return createStateForChapter(
      'ch_1',
      initialPrefs.difficulty,
      'Garr',
      curSave.artifacts,
      initialPrefs.preferredHintsEnabled,
      curSave.milaPrequelImpact
    );
  });

  // Sub-modals & Transitions
  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(null);
  const [showDiary, setShowDiary] = useState(false);
  const [showEvening, setShowEvening] = useState(false);
  const [showHearthTable, setShowHearthTable] = useState(false);
  const [hearthFeedback, setHearthFeedback] = useState<string | null>(null);
  const [fishingPhase, setFishingPhase] = useState<'idle' | 'casting' | 'bite'>('idle');
  const fishingTimerRef = useRef<number | null>(null);
  const [showStoneModal, setShowStoneModal] = useState(false);
  const [showVillageSquareModal, setShowVillageSquareModal] = useState(false);
  const [activeLivingMoment, setActiveLivingMoment] = useState<LivingValleyMoment | null>(null);
  const [livingMomentNote, setLivingMomentNote] = useState<string | null>(null);
  const [showChapters, setShowChapters] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedPattern, setSelectedPattern] = useState<HudPatternId>('triangle');
  const [worldPrompt, setWorldPrompt] = useState<WorldPromptData>({
    visible: false,
    screenX: 0,
    screenY: 0,
    label: '',
  });
  const [minimapDots, setMinimapDots] = useState<MinimapDot[]>([]);
  const [dayBanner, setDayBanner] = useState<string | null>(null);
  const [dayBannerDrying, setDayBannerDrying] = useState(false);
  const [day12WaveReady, setDay12WaveReady] = useState(false);
  const [curtainDown, setCurtainDown] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dreadOverride, setDreadOverride] = useState<number | null>(null);
  const [currentInterior, setCurrentInterior] = useState<InteriorId | null>(null);
  const [interiorItemId, setInteriorItemId] = useState<string>('');
  const [interiorFeedback, setInteriorFeedback] = useState<string>('');
  const [day13MirrorPulse, setDay13MirrorPulse] = useState(false);
  const [neighborHint, setNeighborHint] = useState<NeighborHintOverlay | null>(null);
  const [launchFailed, setLaunchFailed] = useState(false);
  const [loadProgress, setLoadProgress] = useState<AssetLoadProgress>({
    loaded: 0,
    total: 5,
    percent: 0,
    phase: 'cache',
    stageLabel: 'Preparing meadow...',
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneBridgeRef = useRef<SceneExternalBridge | null>(null);
  const idleNoProgressMsRef = useRef(0);
  const hintTriggeredForSigRef = useRef(false);
  const pendingNeighborHintRef = useRef<NeighborHintPayload | null>(null);
  const lastHintPosRef = useRef({ visible: false, x: -999, y: -999 });
  const dayBannerTimersRef = useRef<number[]>([]);

  const strings = useMemo(() => getStrings(language), [language]);
  const rtl = isRtlLanguage(language);

  // Sync document.body.dataset.state, high-contrast class & RTL direction
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  useEffect(() => {
    document.body.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [rtl, language]);

  const pendingSaveSimRef = useRef<GameSimulationState | null>(null);

  const sessionRun = useRef<GameSimulationState | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const discardRun = useCallback(() => {
    pendingSaveSimRef.current = null;
    sessionRun.current = null;
    setSaveFailed(false);
    clearActiveRunState();
    setSavedActiveRunDay(null);
    const freshWorld = worldSessionRef.current?.resetForNewRun();
    if (freshWorld) setWorldState(freshWorld);
  }, []);
  const persistRun = useCallback((snapshot: GameSimulationState) => {
    const savedV1 = saveActiveRunState(snapshot);
    const pt = sceneBridgeRef.current?.getPlayerTransform();
    const sess = worldSessionRef.current;
    if (sess && pt) {
      const cur = sess.getWorldState();
      sess.replaceWorldState({
        ...cur,
        currentRegion: pt.regionId,
        playerPosition: { x: pt.x, y: pt.y, z: pt.z },
        playerYaw: pt.yaw,
      });
    }
    const savedV2 = sess?.saveCurrentSlot(snapshot) ?? true;
    const saved = savedV1 || savedV2;
    sessionRun.current = saved ? null : snapshot;
    setSaveFailed(!saved);
  }, []);

  // Persist active mid-run simulation automatically across reloads (debounced during play, flushed on pause/unload)
  useEffect(() => {
    if (hasUrlOverride) return;
    if (sim.ending) {
      discardRun();
      return;
    }
    if (screenState === 'playing') {
      pendingSaveSimRef.current = sim;
      setSavedActiveRunDay((prev) => (prev === sim.day ? prev : sim.day));
      const timer = window.setTimeout(() => {
        if (pendingSaveSimRef.current) {
          persistRun(pendingSaveSimRef.current);
          pendingSaveSimRef.current = null;
        }
      }, 180);
      return () => window.clearTimeout(timer);
    }
    if (screenState === 'paused') {
      pendingSaveSimRef.current = null;
      persistRun(sim);
      setSavedActiveRunDay((prev) => (prev === sim.day ? prev : sim.day));
    }
  }, [sim, screenState, hasUrlOverride]);

  useEffect(() => {
    const flushPendingSave = () => {
      if (pendingSaveSimRef.current && !hasUrlOverride) {
        persistRun(pendingSaveSimRef.current);
        pendingSaveSimRef.current = null;
      }
    };
    const onHidden = () => { if (document.hidden) flushPendingSave(); };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    return () => {
      flushPendingSave();
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', flushPendingSave);
      window.removeEventListener('beforeunload', flushPendingSave);
    };
  }, [hasUrlOverride]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          language,
          graphics,
          difficulty,
          bindings,
          reducedShake,
          uiScale,
          highContrast,
          preferredHintsEnabled,
        })
      );
    } catch {
      // Ignore storage error
    }
  }, [
    language,
    graphics,
    difficulty,
    bindings,
    reducedShake,
    uiScale,
    highContrast,
    preferredHintsEnabled,
  ]);

  const handleToggleHints = useCallback(
    (enabled: boolean) => {
      setPreferredHintsEnabled(enabled);
      if (screenState !== 'title') {
        setSim((s) => ({ ...s, hintsEnabled: enabled }));
      }
    },
    [screenState]
  );

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Show Day N banner (Day 12 holds 0.5s longer and dries into hollow outline for 12 frames!)
  const clearDayBannerTimers = useCallback(() => {
    for (let i = 0; i < dayBannerTimersRef.current.length; i++) {
      window.clearTimeout(dayBannerTimersRef.current[i]);
    }
    dayBannerTimersRef.current.length = 0;
  }, []);

  useEffect(() => clearDayBannerTimers, [clearDayBannerTimers]);

  const triggerDayBanner = useCallback(
    (dayNum: number, overrideSim?: GameSimulationState) => {
      clearDayBannerTimers();
      const targetSim = overrideSim ?? appStateRef.current.sim;
      const sideScript = getSideCampaignDayScript(targetSim);
      const ru = isRussianFamily(language);
      const script = getDayScript(dayNum);
      const subtitle = sideScript
        ? ru
          ? sideScript.titleRu
          : sideScript.titleEn
        : ru
          ? script.titleRu
          : script.titleEn;
      const displayNum =
        targetSim.campaignMode === 'mila_prequel' || targetSim.campaignMode === 'lower_apiaries'
          ? targetSim.campaignDay || dayNum
          : dayNum;
      setDayBanner(`${strings.dayLabel} ${displayNum} · ${subtitle}`);
      setDayBannerDrying(false);
      if (dayNum === 12 && targetSim.campaignMode === 'main') {
        audioEngine.playDay12TitleNote();
        dayBannerTimersRef.current.push(
          window.setTimeout(() => setDayBannerDrying(true), 2000),
          window.setTimeout(() => {
            setDayBanner(null);
            setDayBannerDrying(false);
          }, 3100)
        );
      } else {
        dayBannerTimersRef.current.push(window.setTimeout(() => setDayBanner(null), 2600));
      }
    },
    [clearDayBannerTimers, language, strings.dayLabel]
  );

  // Sync audio context with game phase, Day 18 uneven waltz & dread
  useEffect(() => {
    const dread = computeDread(sim);
    audioEngine.setDread(dread);
    audioEngine.setUnevenLoop(sim.day === 18);
    if (screenState === 'title') {
      audioEngine.setContext('menu');
    } else if (sim.phase === 'evening' || showEvening) {
      audioEngine.setContext('evening');
    } else if (dread > 0.65) {
      audioEngine.setContext('dread');
    } else {
      audioEngine.setContext('meadow');
    }
  }, [screenState, sim, showEvening]);

  const handleOpenDiary = useCallback(() => {
    setSim((s) => openDiary(s));
    setShowDiary(true);
  }, []);

  const appStateRef = useRef({
    sim,
    language,
    strings,
    screenState,
    showChapters,
    showSettings,
    showWorldMap,
    activeDialogue,
    showDiary,
    showEvening,
    currentInterior,
    bindings,
    saveProgress,
    difficulty,
    preferredHintsEnabled,
    hasUrlOverride,
  });

  const openInteriorRoom = useCallback(
    (id: InteriorId, overrideState?: GameSimulationState) => {
      const { sim: curSim, language: curLang } = appStateRef.current;
      const baseSim = overrideState ?? curSim;
      const entered = enterInteriorState(baseSim, id, curLang);
      setSim(entered);
      setActiveDialogue(null);
      setShowDiary(false);
      setShowEvening(false);
      const data = getInteriorSceneData(entered, id, curLang);
      const firstId = data.items[0]?.id ?? '';
      setInteriorItemId(firstId);
      setInteriorFeedback('');
      setCurrentInterior(id);
      audioEngine.playSoftDoorSfx(false);
      audioEngine.setInteriorAmbience(id, entered.ending);
      sceneBridgeRef.current?.enterInterior(id);
      if (firstId) sceneBridgeRef.current?.highlightInteriorItem(firstId);
      if (id === 'hero_house' && entered.day === 13) {
        setDay13MirrorPulse(true);
        window.setTimeout(() => setDay13MirrorPulse(false), 180);
      }
      if (id === 'cellar') {
        audioEngine.playNeedlesTickSfx(entered.ending === 'sweater');
      }
    },
    []
  );

  const closeInteriorRoom = useCallback(() => {
    const { currentInterior: room, sim: curSim } = appStateRef.current;
    if (!room) return;
    if (!isInteriorExitOpen(curSim, room)) return;
    audioEngine.playSoftDoorSfx(true);
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    setInteriorFeedback('');
  }, []);

  const handleInteriorSelect = useCallback(
    (itemId: string, actionOverride?: InteriorSpecialActionId) => {
      const { currentInterior: room, sim: curSim, language: curLang, saveProgress: curSave } =
        appStateRef.current;
      if (!room) return;
      const ru = isRussianFamily(curLang);

      if (actionOverride === 'act2_finale') {
        setActiveDialogue({
          speakerId: 'ro',
          speakerName: ru ? 'Почтовое отделение Нижних Пасек' : 'Lower Apiaries Post Office',
          lines: [
            ru
              ? 'Перед тобой лежит обратный билет 1994 года и угольная печка. Выбери судьбу Тихой Поляны.'
              : 'Before you rest the unstamped 1994 return ticket and the cast-iron post stove. Choose the meadow’s fate.',
          ],
          choice: {
            prompt: ru ? 'Последнее решение Акта II:' : 'Final Act II Decision:',
            optionA: {
              label: ru ? 'Вернуться за Милой и Пухлей' : 'Return for Mila & Pukhlya',
              action: 'act2_return',
            },
            optionB: {
              label: ru ? 'Сжечь расписание 1994 г.' : 'Burn the 1994 Timetable',
              action: 'act2_break_loop',
            },
          },
        });
        return;
      }

      if (actionOverride === 'solstice_ritual') {
        const finalWinter = completeWinterSolstice(curSim, ru);
        const updated = mergeSaveProgress(curSave, {
          ending: 'solstice',
          completedCampaign: 'winter_frost',
          artifacts: finalWinter.unlockedArtifacts,
        });
        setSaveProgress(updated);
        persistSaveProgress(updated);
        setSim(finalWinter);
        audioEngine.playPureWaveChord();
        audioEngine.setInteriorAmbience(null);
        sceneBridgeRef.current?.exitInterior();
        setCurrentInterior(null);
        setScreenState('gameover');
        return;
      }

      const res = inspectInteriorItem(curSim, room, itemId, curLang, actionOverride);
      setSim(res.next);
      setInteriorItemId(itemId);
      setInteriorFeedback(res.feedbackText);
      if (actionOverride) {
        sceneBridgeRef.current?.triggerInteriorAction(itemId, actionOverride);
      } else {
        sceneBridgeRef.current?.highlightInteriorItem(itemId);
      }
      if (res.fxTag === 'armchair_eject' || res.fxTag === 'pantry_glimpse') {
        setDay13MirrorPulse(true);
        window.setTimeout(() => setDay13MirrorPulse(false), 220);
      }
    },
    []
  );

  // Interaction Handler (wired to both 3D raycast clicks and HUD dock buttons; stable identity preserves React.memo)
  const handleWorldInteract = useCallback(
    (kind: InteractionTargetKind, targetId?: number) => {
      const { sim, language, saveProgress, strings } = appStateRef.current;
      const ru = isRussianFamily(language);

      // Automatically record canonical R01 observations in the Mystery Journal without interrupting core gameplay
      const r01EvMap: Partial<Record<InteractionTargetKind, string>> = {
        mila: 'ev_r01_mila_ribbon',
        pukhlya: 'ev_r01_ro_away_letter',
        coop: 'ev_r01_five_in_window',
        mailbox: 'ev_r01_ro_away_letter',
        greenhouse: 'ev_r01_greenhouse_zero_eyes',
        third_house: 'ev_r01_third_house_notch',
      };
      const r01EvId = r01EvMap[kind];
      if (r01EvId && worldSessionRef.current) {
        const res = worldSessionRef.current.discoverEvidence(r01EvId, `r01_${kind}`);
        if (res.newlyDiscovered) {
          setWorldState(res.world);
          sceneBridgeRef.current?.setWorldState(res.world);
        }
      }

      if (kind === 'plot' && typeof targetId === 'number') {
        // Day 20 Noon: ОНО emergence when approaching / clicking Plot #2
        if (sim.day === 20 && targetId === 1 && !sim.eventResolvedToday && !sim.day20EyeChoice) {
          audioEngine.speakWhisper(
            ru ? 'спасибо, что поливал' : 'thank you for watering',
            'aunt_ro',
            ru ? 'ru-RU' : 'en-US'
          );
          setActiveDialogue(buildDialogueForSpeaker('eye', 20, language, sim.playerName));
          return;
        }

        const plot = sim.plots.find((p) => p.id === targetId);
        if (!plot) return;

        if (plot.state === 'empty') {
          const res = plantPlot(sim, targetId);
          if (res.ok) {
            setSim(res.next);
            audioEngine.playActionSfx('plant');
          }
          return;
        }
        if (plot.state === 'ready') {
          const res = harvestPlot(sim, targetId);
          if (res.ok) {
            setSim(res.next);
            audioEngine.playActionSfx('harvest');
            sceneBridgeRef.current?.triggerScreenShake(0.22);
            if (res.next.day === 21 && res.next.totalHarvested >= 1) {
              const ending = resolveEnding(res.next);
              const updated = mergeSaveProgress(saveProgress, {
                completed: 'ch_8',
                artifacts: [...res.next.unlockedArtifacts, 'meadow_eye'],
                ending,
              });
              setSaveProgress(updated);
              persistSaveProgress(updated);
              setSim((s) => ({
                ...s,
                ending,
                diary:
                  ending === 'sweater' && s.day >= 15
                    ? [
                        ...s.diary,
                        {
                          day: s.day,
                          text: isRussianFamily(language)
                            ? 'куст вернулся. хороший куст'
                            : 'the bush returned. a good bush.',
                        },
                      ]
                    : s.diary,
              }));
              if (ending === 'sweater') {
                audioEngine.cutMusicHard();
              }
              setScreenState('gameover');
            }
          }
          return;
        }
        if (!plot.wateredToday) {
          const res = waterPlot(sim, targetId);
          if (res.blockedBeforeNoon) {
            setActiveDialogue({
              speakerId: 'pukhlya',
              speakerName: ru ? 'Большая грядка' : 'The Large Bed',
              lines: [
                ru
                  ? 'Утро ещё не перевалило за полдень. Полей малые грядки, покорми кур или сходи к пруду, прежде чем трогать большую грядку.'
                  : 'It is not yet noon. Water the smaller beds, feed the hens, or visit the pond before touching the large bed.',
              ],
            });
            return;
          }
          if (res.ok) {
            setSim(res.next);
            audioEngine.playActionSfx('water');
            if (res.soilEyeAppeared) {
              sceneBridgeRef.current?.triggerSoilEyePeek(targetId);
              const script = getDayScript(res.next.day);
              if (script.whisperWord && res.next.day !== 12) {
                audioEngine.speakWhisper(script.whisperWord, 'whisper', ru ? 'ru-RU' : 'en-US');
              }
            }
            if (res.startedDay12Eye) {
              setDay12WaveReady(false);
            }
          }
        }
        return;
      }

      if (kind === 'watering_can') {
        const isDay12PreNoon = sim.day === 12 && sim.day12ClockMinutes < 720;
        const waterCandidate =
          (isDay12PreNoon
            ? sim.plots.find((p) => p.id !== 1 && p.state !== 'empty' && !p.wateredToday)
            : undefined) ?? sim.plots.find((p) => p.state !== 'empty' && !p.wateredToday);
        if (waterCandidate) {
          const res = waterPlot(sim, waterCandidate.id);
          if (res.blockedBeforeNoon) {
            setActiveDialogue({
              speakerId: 'pukhlya',
              speakerName: ru ? 'Большая грядка' : 'The Large Bed',
              lines: [
                ru
                  ? 'Утро ещё не перевалило за полдень. Полей малые грядки, покорми кур или сходи к пруду, прежде чем трогать большую грядку.'
                  : 'It is not yet noon. Water the smaller beds, feed the hens, or visit the pond before touching the large bed.',
              ],
            });
            return;
          }
          if (res.ok) {
            setSim(res.next);
            audioEngine.playActionSfx('water');
            if (res.soilEyeAppeared) {
              sceneBridgeRef.current?.triggerSoilEyePeek(waterCandidate.id);
              const script = getDayScript(res.next.day);
              if (script.whisperWord && res.next.day !== 12) {
                audioEngine.speakWhisper(script.whisperWord, 'whisper', ru ? 'ru-RU' : 'en-US');
              }
            }
            if (res.startedDay12Eye) {
              setDay12WaveReady(false);
            }
          }
          return;
        }
        const emptyCandidate = sim.plots.find((p) => p.state === 'empty');
        if (emptyCandidate) {
          const res = plantPlot(sim, emptyCandidate.id);
          if (res.ok) {
            setSim(res.next);
            audioEngine.playActionSfx('plant');
          }
        }
        return;
      }

      if (kind === 'coop') {
        let next = interactWithChickens(sim, false);
        let emberNote: string | null = null;
        if ((sim.campaignMode === 'winter_frost' || sim.day >= 22) && sim.carryingEmber) {
          const warmed = deliverWarmthToTarget(next, 'coop', ru);
          next = warmed.next;
          emberNote = ru
            ? 'Уголёк согрел солому: шесть куриц жмутся ближе, а Седьмая кивает к замёрзшему пруду.'
            : 'The hearth ember warmed the coop straw; six hens huddle calmly while the Seventh nods toward the frozen pond.';
        }
        setSim(next);
        if (next.day >= 7) {
          audioEngine.speakChickenChoir(next.playerName, ru ? 'ru-RU' : 'en-US');
        } else {
          audioEngine.playUiClick();
        }
        if (next.day === 21 && !next.scaredChickens && next.blinkedPondDay14 && next.sweaterRows >= 20) {
          audioEngine.speakWhisper(
            ru
              ? `Это просто игра, ${next.playerName}. Уходи до заката`
              : `It's just a game, ${next.playerName}. Leave before sunset`,
            'seventh',
            ru ? 'ru-RU' : 'en-US'
          );
          setActiveDialogue({
            ...buildDialogueForSpeaker('seventh', 21, language, next.playerName),
            choice: {
              prompt: ru ? 'Заглянуть внутрь курятника?' : 'Step inside the coop?',
              optionA: { label: ru ? 'Войти в курятник' : 'Step Inside Coop', action: 'enter_coop' },
              optionB: { label: strings.close, action: 'close_dialogue' },
            },
          });
        } else {
          const coopDlg = buildDialogueForSpeaker('chickens', next.day, language, next.playerName, {
            campaignMode: next.campaignMode,
            carryingEmber: next.carryingEmber,
          });
          setActiveDialogue({
            ...coopDlg,
            lines: emberNote ? [emberNote, ...coopDlg.lines] : coopDlg.lines,
            choice: {
              prompt: ru ? 'Осмотреть гнёзда и насесты внутри?' : 'Inspect the nests and perches inside?',
              optionA: { label: ru ? 'Войти в курятник' : 'Step Inside Coop', action: 'enter_coop' },
              optionB: { label: strings.close, action: 'close_dialogue' },
            },
          });
        }
        return;
      }

      if (kind === 'pond') {
        if (sim.campaignMode === 'winter_frost' || sim.day >= 22) {
          if (sim.pondThawed) {
            setActiveDialogue({
              speakerId: 'narrator',
              speakerName: ru ? 'Проталина пруда' : 'Thawed Pond Opening',
              lines: [
                ru
                  ? 'Тёплый круг во льду ведёт по земляным ступеням вниз, к корням под фермой.'
                  : 'The thawed ring in the pond ice opens onto earthen stairs leading down beneath the farm.',
              ],
              choice: {
                prompt: ru ? 'Спуститься в Галерею корней?' : 'Descend into Root Gallery?',
                optionA: {
                  label: ru ? 'Спуститься под пруд' : 'Enter Root Gallery',
                  action: 'enter_root_gallery',
                },
                optionB: { label: strings.close, action: 'close_dialogue' },
              },
            });
            return;
          }
          if (sim.carryingEmber || (sim.livingWarmth ?? 0) >= 45) {
            const thawed = deliverWarmthToTarget(sim, 'pond', ru);
            setSim(thawed.next);
            audioEngine.playPureWaveChord();
            setActiveDialogue({
              speakerId: 'narrator',
              speakerName: ru ? 'Замёрзший пруд' : 'Frozen Pond',
              lines: [
                ru
                  ? 'Твой уголёк прожёг во льду мягкое круглое окно. Снизу пахнет мёдом, корнями и воском.'
                  : 'Your live ember melted a smooth circular hatch through the ice. Warm beeswax and root scent rises from below.',
              ],
              choice: {
                prompt: ru ? 'Спуститься в Галерею корней сейчас?' : 'Descend into Root Gallery now?',
                optionA: {
                  label: ru ? 'Спуститься под пруд' : 'Enter Root Gallery',
                  action: 'enter_root_gallery',
                },
                optionB: { label: strings.close, action: 'close_dialogue' },
              },
            });
            return;
          }
          setActiveDialogue({
            speakerId: 'narrator',
            speakerName: ru ? 'Замёрзший пруд' : 'Frozen Pond',
            lines: [
              ru
                ? 'Лёд слишком толстый, а живой огонёк погас. Возьми уголёк у очага в Доме Ро, в Теплице или у свечей деда Пухли.'
                : 'The ice is still sealed solid. Kindle a fresh live ember inside Aunt Ro’s Farmhouse, the Greenhouse, or Pukhlya’s cottage.',
            ],
          });
          return;
        }

        if (sim.fishedToday) {
          // Voluntary replayable tactile bobber fishing (Task 14D Slice A)
          if (fishingTimerRef.current !== null) window.clearTimeout(fishingTimerRef.current);
          setFishingPhase('casting');
          sceneBridgeRef.current?.setPondBobberState('casting');
          audioEngine.playFishingRippleSfx(false);
          fishingTimerRef.current = window.setTimeout(() => {
            setFishingPhase('bite');
            sceneBridgeRef.current?.setPondBobberState('bite');
            audioEngine.playFishingRippleSfx(true);
            fishingTimerRef.current = null;
          }, 1350);
          return;
        }
        // Start tactile bobber fishing (resolves canonical Day 10 tooth / Day 14 pond blink or varied catch on pull!)
        if (fishingTimerRef.current !== null) window.clearTimeout(fishingTimerRef.current);
        setFishingPhase('casting');
        sceneBridgeRef.current?.setPondBobberState('casting');
        audioEngine.playFishingRippleSfx(false);
        fishingTimerRef.current = window.setTimeout(() => {
          setFishingPhase('bite');
          sceneBridgeRef.current?.setPondBobberState('bite');
          audioEngine.playFishingRippleSfx(true);
          fishingTimerRef.current = null;
        }, 1350);
        return;
      }

      if (kind === 'mila') {
        const visitedLate = sim.day === 8 && (new Date().getHours() >= 21 || new Date().getHours() <= 5);
        const currentTalkCount = sim.milaTalkCountToday;
        const dread = computeDread(sim);
        let nextSim = visitMila(sim);
        let emberNote: string | null = null;
        if ((sim.campaignMode === 'winter_frost' || sim.day >= 22) && sim.carryingEmber) {
          const warmed = deliverWarmthToTarget(nextSim, 'mila', ru);
          nextSim = warmed.next;
          emberNote = ru
            ? 'Твой уголёк растопил иней на полке Милы: фарфоровые чашки мягко зазвенели.'
            : 'Your carrying ember thawed the frost on Mila’s window shelf; her porcelain teacups chimed softly.';
        }
        setSim(nextSim);
        audioEngine.playUiClick();
        const dlg = buildDialogueForSpeaker('mila', sim.day, language, sim.playerName, {
          visitedLate,
          toothCaught: sim.unlockedArtifacts.includes('giant_tooth'),
          day12Resolved: sim.eventResolvedToday,
          milaTalkCount: currentTalkCount,
          dread,
          campaignMode: sim.campaignMode,
          carryingEmber: sim.carryingEmber,
          milaPrequelKintsugi: saveProgress.milaPrequelImpact?.maskStyle === 'kintsugi',
          milaPrequel25Cups: (saveProgress.milaPrequelImpact?.cupsCount ?? 24) >= 25,
        });
        setActiveDialogue(emberNote ? { ...dlg, lines: [emberNote, ...dlg.lines] } : dlg);
        return;
      }

      if (kind === 'pukhlya') {
        const currentTalkCount = sim.pukhlyaTalkCountToday ?? 0;
        const pukhlyaStateStr = document.body.dataset.pukhlyaState ?? '';
        const beesBlendVal = Number.parseFloat(pukhlyaStateStr.split(':')[1] ?? '0');
        const beesCirclingPlayer = Number.isFinite(beesBlendVal) && beesBlendVal >= 0.45;
        let nextSim = visitPukhlya(sim);
        let emberNote: string | null = null;
        if ((sim.campaignMode === 'winter_frost' || sim.day >= 22) && sim.carryingEmber) {
          const warmed = deliverWarmthToTarget(nextSim, 'pukhlya', ru);
          nextSim = warmed.next;
          emberNote = ru
            ? 'Зимние ульи Пухли благодарно загудели от твоего живого уголька.'
            : 'Pukhlya’s winter hives hummed low and warm as you held out your hearth ember.';
        }
        setSim(nextSim);
        const dlg = buildDialogueForSpeaker('pukhlya', sim.day, language, sim.playerName, {
          day12Resolved: sim.eventResolvedToday,
          pukhlyaTalkCount: currentTalkCount,
          toothCaught: sim.unlockedArtifacts.includes('giant_tooth'),
          chickensFed: sim.fedChickensToday,
          isNight: sim.visitedLateAtNight || sim.phase === 'evening',
          beesCirclingPlayer,
          campaignMode: sim.campaignMode,
          carryingEmber: sim.carryingEmber,
        });
        const finalDlg = emberNote ? { ...dlg, lines: [emberNote, ...dlg.lines] } : dlg;
        audioEngine.speakWhisper(
          finalDlg.lines[0],
          'bee',
          ru ? 'ru-RU' : 'en-US',
          finalDlg.beeEchoText
        );
        setActiveDialogue(finalDlg);
        return;
      }

      if (kind === 'apiary_rack') {
        const frameSeed = sim.pukhlyaTalkCountToday ?? 0;
        setSim((s) => ({
          ...s,
          pukhlyaTalkCountToday: (s.pukhlyaTalkCountToday ?? 0) + 1,
        }));
        const dlg = buildApiaryInspectionDialogue(sim.day, language, frameSeed);
        audioEngine.speakWhisper(
          dlg.lines[0],
          'bee',
          ru ? 'ru-RU' : 'en-US',
          dlg.beeEchoText
        );
        setActiveDialogue(dlg);
        return;
      }

      if (kind === 'mailbox') {
        const dlg = buildDialogueForSpeaker('ro', sim.day, language, sim.playerName, {
          campaignMode: sim.campaignMode,
        });
        const mb = getMailboxDetails(sim, language);
        const extraLines = [mb.stampText];
        if (mb.roReplyToday) extraLines.unshift(mb.roReplyToday);
        if (mb.selfLetterDay20) extraLines.push(mb.selfLetterDay20);
        audioEngine.speakWhisper(
          mb.roReplyToday ?? dlg.lines[0],
          sim.day >= 15 ? 'aunt_ro' : 'whisper',
          ru ? 'ru-RU' : 'en-US'
        );
        setActiveDialogue({
          ...dlg,
          lines: [...dlg.lines, ...extraLines],
          choice: mb.canSendLetterToRo
            ? {
                prompt: ru ? 'Отправить ответ тётушке Ро?' : 'Drop a reply to Aunt Ro?',
                optionA: { label: ru ? 'Отправить письмо Ро' : 'Send Letter to Ro', action: 'send_ro_letter' },
                optionB: { label: strings.close, action: 'close_dialogue' },
              }
            : undefined,
        });
        return;
      }

      if (kind === 'porch_chair') {
        setShowEvening(true);
        return;
      }

      if (kind === 'hearth_table') {
        audioEngine.playLeafRustle();
        setHearthFeedback(null);
        setShowHearthTable(true);
        return;
      }

      if (
        kind === 'hero_house' ||
        kind === 'mila_house' ||
        kind === 'pukhlya_house' ||
        kind === 'barn' ||
        kind === 'third_house' ||
        kind === 'post_office'
      ) {
        openInteriorRoom(kind);
        return;
      }

      if (kind === 'cellar') {
        if (sim.day >= 15) {
          audioEngine.speakWhisper(
            ru ? 'Ужин скоро. Помой руки' : 'Dinner soon. Wash your hands',
            'aunt_ro',
            ru ? 'ru-RU' : 'en-US'
          );
        }
        openInteriorRoom('cellar');
        return;
      }

      if (kind === 'greenhouse') {
        setSim((s) => ({ ...s, greenhouseLookedAt: true }));
        if (isGreenhouseNightLocked(sim)) {
          audioEngine.playUiClick();
          setActiveDialogue({
            speakerId: 'ro',
            speakerName: ru ? 'Теплица' : 'Greenhouse',
            isVoiceLetter: true,
            lines: [getGreenhouseNightMessage(sim, language)],
          });
        } else {
          openInteriorRoom('greenhouse');
        }
        return;
      }

      if (kind === 'bus_stop') {
        if (sim.campaignMode === 'lower_apiaries') {
          if (canTriggerAct2Finale(sim)) {
            setActiveDialogue({
              speakerId: 'ro',
              speakerName: ru ? 'Полустанок Нижние Пасеки' : 'Lower Apiaries Stop',
              lines: [
                ru
                  ? 'В 17:00 у пустой остановки стоит автобус с зажжёнными фарами. Можно вернуться наверх за Милой и Пухлей или окончательно разорвать петлю.'
                  : 'At 17:00 an empty bus idles beside Platform Zero. Return up the ridge for Mila and Pukhlya, or break the 1994 loop forever.',
              ],
              choice: {
                prompt: ru ? 'Куда пойдёт последний рейс?' : 'Where should the final coach run?',
                optionA: {
                  label: ru ? 'Вернуться за Милой и Пухлей' : 'Return for Mila & Pukhlya',
                  action: 'act2_return',
                },
                optionB: {
                  label: ru ? 'Разорвать цикл 1994 г.' : 'Break the 1994 Loop',
                  action: 'act2_break_loop',
                },
              },
            });
          } else {
            setActiveDialogue({
              speakerId: 'narrator',
              speakerName: ru ? 'Полустанок Нижние Пасеки' : 'Lower Apiaries Stop',
              lines: [
                ru
                  ? 'Автобус стоит без водителя, а рядом занесена землёй дверь старого почтового отделения.'
                  : 'The empty bus idles silently beside the half-buried door of the rural Post Office.',
              ],
              choice: {
                prompt: ru ? 'Осмотреть почтовое отделение?' : 'Step into the buried Post Office?',
                optionA: {
                  label: ru ? 'Войти в почту' : 'Enter Post Office',
                  action: 'enter_post_office',
                },
                optionB: { label: strings.close, action: 'close_dialogue' },
              },
            });
          }
          return;
        }

        if (sim.day === 21 && !sim.scaredChickens && sim.blinkedPondDay14 && sim.sweaterRows >= 20) {
          const updated = mergeSaveProgress(saveProgress, {
            completed: 'ch_8',
            artifacts: [...sim.unlockedArtifacts, 'seventh_feather'],
            ending: 'seventh',
          });
          setSaveProgress(updated);
          persistSaveProgress(updated);
          setSim((s) => ({ ...s, ending: 'seventh' }));
          setScreenState('gameover');
        } else {
          const bs = getBusStopDetails(language);
          setActiveDialogue({
            speakerId: 'narrator',
            speakerName: ru ? 'Автовокзал' : 'Bus Stop',
            lines: [
              bs.returnBusNote,
              bs.lastBusNote,
              bs.benchNote,
              bs.windDirectionNote,
              ...(sim.day === 1 ? [bs.diaryDay1Note] : []),
            ],
          });
        }
        return;
      }

      if (
        kind === 'windmill' ||
        kind === 'old_well' ||
        kind === 'brook_bridge' ||
        kind === 'stone_cairn' ||
        kind === 'cedar_dock' ||
        kind === 'watch_ridge'
      ) {
        const landmarkId = kind as OuterLandmarkInteractionId;
        if (landmarkId === 'old_well' || landmarkId === 'watch_ridge') {
          audioEngine.playPureWaveChord();
        } else if (landmarkId === 'brook_bridge' || landmarkId === 'cedar_dock') {
          audioEngine.playActionSfx('water');
        } else {
          audioEngine.playLeafRustle();
        }
        const preview = discoverOuterLandmarkLore(appStateRef.current.sim, landmarkId, ru);
        if (preview.newlyRecorded) {
          setSim((s) => discoverOuterLandmarkLore(s, landmarkId, ru).next);
        }
        const canUnravel = landmarkId === 'old_well' && canUnravelAtOldWell(preview.next);
        setActiveDialogue({
          speakerId: 'narrator',
          speakerName: preview.title,
          lines: preview.lines,
          choice: canUnravel
            ? {
                prompt: ru
                  ? 'Нити распускания собраны. Опустить конец пряжи в колодец?'
                  : 'You hold the hidden reverse-wound threads. Lower the tail into the well?',
                optionA: {
                  label: ru ? 'Распустить свитер (Финал IV)' : 'Unravel the Sweater (Ending IV)',
                  action: 'unravel_well',
                },
                optionB: { label: strings.close, action: 'close_dialogue' },
              }
            : undefined,
        });
        return;
      }
    },
    [openInteriorRoom]
  );

  const handleLoadProgressBridge = useCallback((prog: AssetLoadProgress) => {
    setLoadProgress(prog);
    if (typeof document !== 'undefined') {
      document.body.dataset.loadProgress = `${prog.percent}:${prog.phase}`;
    }
  }, []);

  const handleNearChickensFast = useCallback(() => {
    setSim((s) => (s.scaredChickens ? s : interactWithChickens(s, true)));
  }, []);

  const handleDay12EyePhaseBridge = useCallback(
    (phase: 'rising' | 'ready_to_wave' | 'stepped_back' | 'timed_out') => {
    const ru = isRussianFamily(appStateRef.current.language);
    if (phase === 'ready_to_wave') {
      setDay12WaveReady(true);
      audioEngine.speakWhisper(
        ru ? '...этот... этот...' : '...this one... this one...',
        'choir',
        ru ? 'ru-RU' : 'en-US'
      );
    } else if (phase === 'stepped_back' || phase === 'timed_out') {
      setDay12WaveReady(false);
      sceneBridgeRef.current?.triggerDay12StepBackAnim();
      if (phase === 'stepped_back') {
        audioEngine.speakWhisper(
          ru ? 'ладно. потом. всё потом' : 'alright. later. everything later',
          'whisper',
          ru ? 'ru-RU' : 'en-US'
        );
      }
      setSim((s) => (s.day === 12 && s.day12EyeActive ? resolveDay12EyeChoice(s, false, phase === 'timed_out') : s));
    }
  }, []);

  const handleNeighborHintUpdateBridge = useCallback(
    (data: { visible: boolean; speaker: 'mila' | 'pukhlya'; screenX: number; screenY: number }) => {
      const last = lastHintPosRef.current;
      if (!data.visible) {
        if (last.visible) {
          lastHintPosRef.current = { visible: false, x: -999, y: -999 };
          setNeighborHint(null);
        }
        return;
      }
      const pending = pendingNeighborHintRef.current;
      if (!pending) return;
      if (!last.visible || Math.abs(last.x - data.screenX) > 6 || Math.abs(last.y - data.screenY) > 6) {
        lastHintPosRef.current = { visible: true, x: data.screenX, y: data.screenY };
        setNeighborHint({
          visible: true,
          speakerName: pending.speakerName,
          line: pending.line,
          screenX: data.screenX,
          screenY: data.screenY,
        });
      }
    },
    []
  );

  const handleRegionTransitioned = useCallback(
    (info: {
      regionId: RegionId;
      world: GlobalWorldState;
      x: number;
      y: number;
      z: number;
      yaw: number;
    }) => {
      const sess = worldSessionRef.current;
      const curSim = appStateRef.current.sim;
      const ru = isRussianFamily(appStateRef.current.language);
      // Clear any stale living-moment popup or fishing line from the previous region!
      setActiveLivingMoment(null);
      setActiveDialogue(null);
      if (fishingTimerRef.current !== null) {
        window.clearTimeout(fishingTimerRef.current);
        fishingTimerRef.current = null;
      }
      setFishingPhase('idle');
      sceneBridgeRef.current?.setPondBobberState('idle');

      let updated: GlobalWorldState = {
        ...info.world,
        currentRegion: info.regionId,
        playerPosition: { x: info.x, y: info.y, z: info.z },
        playerYaw: info.yaw,
      };
      if (info.regionId === 'R02_OLD_VILLAGE') {
        updated = noteVillageRevisit(updated);
      }
      if (info.regionId === 'R01_QUIET_MEADOW') {
        const cozyRes = triggerCozyReturnContrast(updated);
        if (cozyRes.triggered) {
          updated = cozyRes.world;
          audioEngine.playCozyHearthReturnChord();
          setLivingMomentNote(ru ? cozyRes.textRu : cozyRes.textEn);
          window.setTimeout(() => setLivingMomentNote(null), 7500);
        }
      }
      if (sess) {
        sess.replaceWorldState(updated);
        sess.saveCurrentSlot(curSim);
      }
      setWorldState(updated);
      sceneBridgeRef.current?.setWorldState(updated);
      const isStillness =
        info.regionId === 'R04_LAKE_COUNTRY' &&
        getLakeDiscoveryState(updated).stillness1700Active;
      audioEngine.setRegionSoundscape(info.regionId, isStillness);
      const regDef = WORLD_REGISTRY[info.regionId];
      setDayBanner(ru ? regDef.nameRu : regDef.nameEn);
      window.setTimeout(() => setDayBanner(null), 3200);
    },
    []
  );

  const handleRegionInteract = useCallback((item: RegionInteractable) => {
    const sess = worldSessionRef.current;
    const { language: curLang, sim: curSim } = appStateRef.current;
    const ru = isRussianFamily(curLang);
    if (!sess) return;

    // Vertical Slice B (R04): Shoreline Acoustic Buoys, Phantom 17:00 Skiff, and Stone of Silence Basin
    if (
      item.id === 'poi_buoy_vodov' ||
      item.id === 'poi_buoy_danila' ||
      item.id === 'poi_buoy_oksana'
    ) {
      const buoyId: AcousticBuoyId =
        item.id === 'poi_buoy_vodov'
          ? 'buoy_vodov'
          : item.id === 'poi_buoy_danila'
            ? 'buoy_danila'
            : 'buoy_oksana';
      const tuned = tuneAcousticBuoy(sess.getWorldState(), buoyId);
      sess.replaceWorldState(tuned.world);
      sess.saveCurrentSlot(curSim);
      setWorldState(tuned.world);
      sceneBridgeRef.current?.setWorldState(tuned.world);
      audioEngine.playAcousticBuoyTone(tuned.freqHz, tuned.alignedNow);
      if (tuned.stillnessTriggeredNow) {
        audioEngine.setRegionSoundscape('R04_LAKE_COUNTRY', true);
      }
      setLivingMomentNote(ru ? tuned.messageRu : tuned.messageEn);
      window.setTimeout(() => setLivingMomentNote(null), 6500);
      return;
    }

    if (item.id === 'poi_phantom_skiff_1700') {
      const res = inspectPhantomSkiff(sess.getWorldState());
      sess.replaceWorldState(res.world);
      sess.saveCurrentSlot(curSim);
      setWorldState(res.world);
      sceneBridgeRef.current?.setWorldState(res.world);
      audioEngine.playActionSfx('water');
      setActiveDialogue({
        speakerId: 'narrator',
        speakerName: ru ? 'Пустая клинкерная лодка (17:00)' : 'Empty Clinker Skiff (17:00)',
        lines: ru ? res.linesRu : res.linesEn,
      });
      return;
    }

    if (item.id === 'obj_silence_stone') {
      audioEngine.playLeafRustle();
      setShowStoneModal(true);
      return;
    }

    // Vertical Slice C (R02): Market Well Gathering Scene & Marfa's Bronze Bell Anvil Strike
    if (item.id === 'poi_village_square_scene') {
      audioEngine.playUiClick();
      setShowVillageSquareModal(true);
      return;
    }

    if (item.id === 'poi_forge_bell_strike') {
      const struck = strikeMarfaForgeBell(sess.getWorldState());
      sess.replaceWorldState(struck.world);
      sess.saveCurrentSlot(curSim);
      setWorldState(struck.world);
      sceneBridgeRef.current?.setWorldState(struck.world);
      audioEngine.playBronzeBelfryBell();
      setActiveDialogue({
        speakerId: 'narrator',
        speakerName: ru ? 'Наковальня Марфы · Отливка колокола' : 'Marfa’s Anvil · Bronze Bell Casting',
        lines: [ru ? struck.outcomeRu : struck.outcomeEn],
      });
      return;
    }

    if (item.kind === 'npc' && item.npcId) {
      const dlg = buildRegionNpcDialogue(item.npcId, sess.getWorldState(), ru);
      let nextWorld = sess.changeRelationship(
        {
          npcId: item.npcId,
          delta: dlg.relationshipDelta,
          reason: `talk_${item.npcId}`,
          day: curSim.day,
          propagateToPeers: true,
        },
        curSim.unlockedArtifacts
      );
      if (dlg.decisionHook) {
        nextWorld = sess.applyDecision(
          dlg.decisionHook.decisionId,
          dlg.decisionHook.value,
          [dlg.decisionHook.consequence],
          undefined,
          curSim
        );
      }
      if (dlg.unlockEventId) {
        nextWorld = sess.triggerAndCompleteEvent(dlg.unlockEventId, curSim.unlockedArtifacts);
      }
      if (dlg.unlockSecret && !nextWorld.discoveredSecrets.includes(dlg.unlockSecret)) {
        nextWorld = {
          ...nextWorld,
          discoveredSecrets: [...nextWorld.discoveredSecrets, dlg.unlockSecret],
        };
        sess.replaceWorldState(nextWorld);
      }
      if (dlg.grantBoat && !nextWorld.inventory.hasBoat) {
        nextWorld = {
          ...nextWorld,
          inventory: {
            ...nextWorld.inventory,
            hasBoat: true,
          },
        };
        sess.replaceWorldState(nextWorld);
      }
      for (const evId of resolveEvidenceForWorldAction({ npcId: item.npcId, eventId: dlg.unlockEventId })) {
        nextWorld = sess.discoverEvidence(evId, `npc_${item.npcId}`).world;
      }
      sess.saveCurrentSlot(curSim);
      setWorldState(nextWorld);
      sceneBridgeRef.current?.setWorldState(nextWorld);
      audioEngine.playUiClick();
      setActiveDialogue({
        speakerId: 'narrator',
        speakerName: dlg.speakerName,
        lines: dlg.lines,
      });
      return;
    }

    // Intra-region ferry / rowboat crossing (e.g., Vodov's Ferry -> Alder Island, Rowboat -> Stone of Silence / Karst Grotto)
    if (item.localTravelTarget) {
      const target = item.localTravelTarget;
      let nextWorld = sess.getWorldState();
      const canCross =
        !target.requiresBoat ||
        nextWorld.inventory.hasBoat ||
        nextWorld.time.season === 'winter';
      if (!canCross) {
        audioEngine.playUiClick();
        setActiveDialogue({
          speakerId: 'narrator',
          speakerName: ru ? item.labelRu : item.labelEn,
          lines: ru
            ? target.lockedRu ?? [
                'Для этого перехода нужна собственная вёсельная лодка. Поговори с капитаном Арсением Водовым на верфи.',
              ]
            : target.lockedEn ?? [
                'You need your own rowboat for this crossing. Talk to Captain Arseny Vodov at the boatyard.',
              ],
        });
        return;
      }

      const gy = sceneBridgeRef.current?.teleportTo(target.x, target.z, target.yaw) ?? 0.5;
      nextWorld = {
        ...nextWorld,
        playerPosition: { x: target.x, y: gy, z: target.z },
        playerYaw: target.yaw,
      };
      sess.replaceWorldState(nextWorld);
      if (item.eventId) {
        nextWorld = sess.triggerAndCompleteEvent(item.eventId, curSim.unlockedArtifacts);
      }
      sess.saveCurrentSlot(curSim);
      setWorldState(nextWorld);
      sceneBridgeRef.current?.setWorldState(nextWorld);
      audioEngine.playActionSfx('water');
      const banner = ru
        ? target.bannerRu ?? item.labelRu
        : target.bannerEn ?? item.labelEn;
      setDayBanner(banner);
      window.setTimeout(() => setDayBanner(null), 3000);
      return;
    }

    // Regional POI, Collectible, or Hidden Secret inspection!
    let nextWorld = sess.getWorldState();
    const regionId = nextWorld.currentRegion;
    const regState = nextWorld.regions[regionId];
    const discoveredObjects = regState.discoveredObjects.includes(item.id)
      ? regState.discoveredObjects
      : [...regState.discoveredObjects, item.id];

    const discoveredCollections = { ...regState.discoveredCollections };
    if (item.collectionId && item.collectionItemId) {
      const prevCol = discoveredCollections[item.collectionId] ?? [];
      if (!prevCol.includes(item.collectionItemId)) {
        discoveredCollections[item.collectionId] = [...prevCol, item.collectionItemId];
      }
    }

    const discoveredSecrets =
      item.secretId && !nextWorld.discoveredSecrets.includes(item.secretId)
        ? [...nextWorld.discoveredSecrets, item.secretId]
        : nextWorld.discoveredSecrets;

    nextWorld = {
      ...nextWorld,
      discoveredSecrets,
      regions: {
        ...nextWorld.regions,
        [regionId]: {
          ...regState,
          discoveredObjects,
          discoveredCollections,
        },
      },
    };
    sess.replaceWorldState(nextWorld);
    if (item.eventId) {
      nextWorld = sess.triggerAndCompleteEvent(item.eventId, curSim.unlockedArtifacts);
    }
    for (const evId of resolveEvidenceForWorldAction({
      interactableId: item.id,
      collectionItemId: item.collectionItemId,
      eventId: item.eventId,
    })) {
      nextWorld = sess.discoverEvidence(evId, `poi_${item.id}`).world;
    }
    sess.saveCurrentSlot(curSim);
    setWorldState(nextWorld);
    sceneBridgeRef.current?.setWorldState(nextWorld);
    audioEngine.playLeafRustle();

    const lines = ru
      ? item.inspectRu ?? [item.labelRu]
      : item.inspectEn ?? [item.labelEn];
    setActiveDialogue({
      speakerId: 'narrator',
      speakerName: ru ? item.labelRu : item.labelEn,
      lines,
    });
  }, []);

  // Scene callbacks ref (prevents tearing down WebGL on React re-render)
  const callbacksRef = useRef<SceneCallbacks>({
    onInteract: handleWorldInteract,
    onWorldPromptUpdate: setWorldPrompt,
    onMinimapUpdate: setMinimapDots,
    onInputModeChange: setInputMode,
    onLoadProgress: handleLoadProgressBridge,
    onInteriorItemClick: handleInteriorSelect,
    onPlayerNearChickensFast: handleNearChickensFast,
    onDay12EyePhase: handleDay12EyePhaseBridge,
    onNeighborHintUpdate: handleNeighborHintUpdateBridge,
    onRegionInteract: handleRegionInteract,
    onRegionTransitioned: handleRegionTransitioned,
  });

  const handleFishingCancel = useCallback(() => {
    if (fishingTimerRef.current !== null) {
      window.clearTimeout(fishingTimerRef.current);
      fishingTimerRef.current = null;
    }
    setFishingPhase('idle');
    sceneBridgeRef.current?.setPondBobberState('idle');
  }, []);

  const handleFishingPull = useCallback(() => {
    const { sim: curSim, language: curLang, saveProgress: curSave } = appStateRef.current;
    const ru = isRussianFamily(curLang);
    const wasBite = fishingPhase === 'bite';
    handleFishingCancel();

    if (!wasBite) {
      audioEngine.playFishingRippleSfx(false);
      setLivingMomentNote(
        ru
          ? 'Поплавок чуть дёрнулся — подожди до отчётливой поклёвки или забрось снова.'
          : 'The bobber rippled softly—wait for a clear dip or cast again whenever you like.'
      );
      window.setTimeout(() => setLivingMomentNote(null), 3500);
      return;
    }

    // Preserve 100% of canonical Day 10 tooth / Day 14 pond blink triggers on first daily catch
    if (!curSim.fishedToday && (curSim.day === 10 || curSim.day === 14)) {
      const { next, catchKind } = fishInPond(curSim);
      setSim(next);
      audioEngine.playActionSfx('water');
      if (catchKind === 'blinking_pond') {
        setActiveDialogue({
          speakerId: 'eye',
          speakerName: ru ? 'Пруд' : 'The Pond',
          lines: [
            ru
              ? 'Водная гладь на миг расступается: огромный взгляд из глубины моргает прямо на тебя.'
              : 'The pond surface parts for a heartbeat—a vast submerged eye blinks once at you.',
          ],
          choice: {
            prompt: ru ? 'Ответить пруду?' : 'Answer the pond?',
            optionA: { label: ru ? 'Моргнуть в ответ' : 'Blink Back', action: 'blink_yes' },
            optionB: { label: ru ? 'Отступить' : 'Step Back', action: 'blink_no' },
          },
        });
        return;
      }
      if (catchKind === 'giant_tooth') {
        const updated = mergeSaveProgress(curSave, { artifacts: ['giant_tooth'] });
        setSaveProgress(updated);
        persistSaveProgress(updated);
        setActiveDialogue({
          speakerId: 'narrator',
          speakerName: ru ? 'Улов' : 'Pond Catch',
          lines: [
            ru
              ? 'Леска натянулась до предела. На крючке — белый коренной зуб размером с сапог.'
              : 'The line bends nearly double. You reel up a human molar the size of a boot.',
          ],
        });
        return;
      }
    }

    // Tactile varied catch (Slice A Rural Life) + marks daily quota fishedToday smoothly
    if (!curSim.fishedToday) {
      const { next } = fishInPond(curSim);
      setSim(next);
    }
    const sess = worldSessionRef.current;
    if (sess) {
      const { world: nextWorld, catchDetails } = recordTactileFishingCatch(sess.getWorldState());
      sess.replaceWorldState(nextWorld);
      sess.saveCurrentSlot(curSim);
      setWorldState(nextWorld);
      sceneBridgeRef.current?.setWorldState(nextWorld);
      audioEngine.playActionSfx('harvest');
      setActiveDialogue({
        speakerId: 'narrator',
        speakerName: ru ? catchDetails.titleRu : catchDetails.titleEn,
        lines: [ru ? catchDetails.detailRu : catchDetails.detailEn],
      });
    }
  }, [fishingPhase, handleFishingCancel]);

  const handleBrewHearth = useCallback((prepId: HearthPrepId) => {
    const sess = worldSessionRef.current;
    if (!sess) return;
    const ru = isRussianFamily(appStateRef.current.language);
    const res = brewHearthPreparation(sess.getWorldState(), prepId);
    sess.replaceWorldState(res.world);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    if (prepId === 'currant_tea') audioEngine.playCocoaPourSfx(false);
    else if (prepId === 'amber_lantern') audioEngine.playPureWaveChord();
    else audioEngine.playLeafRustle();
    setHearthFeedback(ru ? res.messageRu : res.messageEn);
  }, []);

  const handleSelectPorchDecor = useCallback((decor: PorchDecorId) => {
    const sess = worldSessionRef.current;
    if (!sess) return;
    const ru = isRussianFamily(appStateRef.current.language);
    const res = setPorchDecor(sess.getWorldState(), decor);
    sess.replaceWorldState(res.world);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    audioEngine.playLeafRustle();
    setHearthFeedback(ru ? res.labelRu : res.labelEn);
  }, []);

  const handleResolveStone = useCallback((choice: Exclude<StoneResolutionId, 'unresolved'>) => {
    const sess = worldSessionRef.current;
    if (!sess) return;
    const ru = isRussianFamily(appStateRef.current.language);
    const res = resolveStoneOfSilence(sess.getWorldState(), choice);
    sess.replaceWorldState(res.world);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    audioEngine.setRegionSoundscape('R04_LAKE_COUNTRY', false);
    audioEngine.playPureWaveChord();
    setShowStoneModal(false);
    setActiveDialogue({
      speakerId: 'narrator',
      speakerName: ru ? 'Камень Тишины · Развязка' : 'Stone of Silence · Resolution',
      lines: [ru ? res.outcomeRu : res.outcomeEn],
    });
  }, []);

  const handleChooseFolkloreLens = useCallback((lens: Exclude<FolkloreLensId, 'undecided'>) => {
    const sess = worldSessionRef.current;
    if (!sess) return;
    const nextWorld = setFolkloreInterpretation(sess.getWorldState(), lens);
    sess.replaceWorldState(nextWorld);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(nextWorld);
    sceneBridgeRef.current?.setWorldState(nextWorld);
    audioEngine.playUiClick();
  }, []);

  const handleResolveVillageSquare = useCallback((path: Exclude<VillageResolutionPath, 'none'>) => {
    const sess = worldSessionRef.current;
    if (!sess) return;
    const ru = isRussianFamily(appStateRef.current.language);
    const res = resolveVillageSquareScene(sess.getWorldState(), path);
    sess.replaceWorldState(res.world);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    if (path === 'shared_tea') audioEngine.playCocoaPourSfx(false);
    else audioEngine.playPureWaveChord();
    setShowVillageSquareModal(false);
    setActiveDialogue({
      speakerId: 'narrator',
      speakerName: ru ? 'Рыночная площадь Бережков' : 'Berezhki Market Square',
      lines: [ru ? res.outcomeRu : res.outcomeEn],
    });
  }, []);

  const handleSelectPattern = useCallback((pattern: HudPatternId) => {
    setSelectedPattern(pattern);
    sceneBridgeRef.current?.setPattern(pattern);
  }, []);

  const handleTriggerPattern = useCallback(() => {
    sceneBridgeRef.current?.triggerPattern();
  }, []);

  const handleOpenEvening = useCallback(() => {
    setShowEvening(true);
  }, []);

  const handleOpenPause = useCallback(() => {
    setScreenState('paused');
  }, []);

  const handleOpenSettings = useCallback(() => {
    setShowSettings(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setShowSettings(false);
  }, []);

  const handleCloseDialogue = useCallback(() => {
    setActiveDialogue(null);
  }, []);

  const handleCloseDiary = useCallback(() => {
    setShowDiary(false);
  }, []);

  const handleCloseEvening = useCallback(() => {
    setShowEvening(false);
  }, []);

  const handleKnitRow = useCallback(() => {
    setSim((s) => knitSweaterRow(s));
    const sess = worldSessionRef.current;
    if (sess) {
      const ripple = applyFreeActivityWorldRipple(sess.getWorldState(), 'knit');
      if (ripple.noteRu) {
        sess.replaceWorldState(ripple.world);
        setWorldState(ripple.world);
        sceneBridgeRef.current?.setWorldState(ripple.world);
        const ru = isRussianFamily(appStateRef.current.language);
        setLivingMomentNote(ru ? ripple.noteRu : ripple.noteEn);
        window.setTimeout(() => setLivingMomentNote(null), 4500);
      }
    }
  }, []);

  const handleResumeGame = useCallback(() => {
    setScreenState('playing');
  }, []);

  const handleOpenChapters = useCallback(() => {
    setShowChapters(true);
  }, []);

  const handleCloseChapters = useCallback(() => {
    setShowChapters(false);
  }, []);

  const handleReturnTitle = useCallback(() => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    setActiveDialogue(null);
    setShowDiary(false);
    setShowEvening(false);
    setScreenState('title');
  }, []);

  const handlePlayAgain = useCallback(() => {
    audioEngine.setInteriorAmbience(null);
    discardRun();
    setScreenState('title');
  }, []);

  const handleSwitchExteriorEndingB = useCallback(() => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    setScreenState('gameover');
  }, []);

  const handleNearestInteract = useCallback(() => {
    sceneBridgeRef.current?.triggerNearestInteract();
  }, []);

  const handleVirtualMove = useCallback((x: number, z: number) => {
    sceneBridgeRef.current?.setVirtualMove(x, z);
  }, []);

  // Keep a single bridge after the first entry, without requiring WebGL in the launch menu.
  const [worldRequested, requestWorld] = useState(screenState !== 'title');
  useEffect(() => {
    if (screenState !== 'title') requestWorld(true);
  }, [screenState]);
  useEffect(() => {
    if (!worldRequested) return;
    const mount = canvasMountRef.current;
    if (!mount) return;
    let bridge: SceneExternalBridge;
    try {
      bridge = mountSilentFarmScene(mount, sim, screenState, graphics, bindings, callbacksRef);
    } catch (error) {
      console.error('Silent Farm: scene startup failed', error);
      setLaunchFailed(true);
      return;
    }
    sceneBridgeRef.current = bridge;

    // Restore saved player region & exact position from Save v2 slot cleanly on reload (R01, R02, R03)!
    const sess = worldSessionRef.current;
    const restoredWorld = sess?.getWorldState();
    if (
      sess?.hasLoadedSlot() &&
      restoredWorld &&
      !hasUrlOverride &&
      (restoredWorld.currentRegion === 'R01_QUIET_MEADOW' ||
        restoredWorld.currentRegion === 'R02_OLD_VILLAGE' ||
        restoredWorld.currentRegion === 'R03_GREAT_FOREST' ||
        restoredWorld.currentRegion === 'R04_LAKE_COUNTRY' ||
        restoredWorld.currentRegion === 'R05_OLD_HIGHWAY' ||
        restoredWorld.currentRegion === 'R06_ABANDONED_PARK' ||
        restoredWorld.currentRegion === 'R07_NORTHERN_LANDS' ||
        restoredWorld.currentRegion === 'R08_ROOT_GALLERY')
    ) {
      const pos = restoredWorld.playerPosition;
      bridge.setWorldState(restoredWorld);
      if (Number.isFinite(pos.x) && Number.isFinite(pos.z)) {
        void bridge.enterRegion(restoredWorld.currentRegion, {
          x: pos.x,
          y: Number.isFinite(pos.y) ? pos.y : 0,
          z: pos.z,
          yaw: Number.isFinite(restoredWorld.playerYaw) ? restoredWorld.playerYaw : 0,
        });
      }
    }

    const params = new URLSearchParams(window.location.search);
    const reqInterior = params.get('interior') as InteriorId | null;
    if (
      params.get('autostart') === '1' &&
      reqInterior &&
      [
        'hero_house',
        'mila_house',
        'pukhlya_house',
        'cellar',
        'greenhouse',
        'coop_interior',
        'barn',
        'third_house',
        'post_office',
        'root_gallery',
      ].includes(reqInterior)
    ) {
      const entered = enterInteriorState(sim, reqInterior, language);
      setSim(entered);
      const data = getInteriorSceneData(entered, reqInterior, language);
      const firstId = data.items[0]?.id ?? '';
      setInteriorItemId(firstId);
      setCurrentInterior(reqInterior);
      audioEngine.setInteriorAmbience(reqInterior, entered.ending);
      bridge.enterInterior(reqInterior);
      if (firstId) bridge.highlightInteriorItem(firstId);
    }

    return () => {
      audioEngine.setInteriorAmbience(null);
      bridge.dispose();
      sceneBridgeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldRequested]);

  // Push live React state & GlobalWorldState updates into Three.js bridge
  useEffect(() => {
    const nextWorld = worldSessionRef.current?.syncFromLegacySim(sim);
    sceneBridgeRef.current?.setGameState(sim, screenState);
    if (nextWorld) {
      setWorldState(nextWorld);
      sceneBridgeRef.current?.setWorldState(nextWorld);
    }
  }, [sim, screenState, worldRequested]);

  // Continuous live Valley clock driving real NPC schedules, lighting, and time-based events
  useEffect(() => {
    if (screenState !== 'playing' || showWorldMap) return;
    const id = window.setInterval(() => {
      const sess = worldSessionRef.current;
      if (!sess) return;
      const next = sess.advanceTime(1, appStateRef.current.sim);
      setWorldState(next);
      sceneBridgeRef.current?.setWorldState(next);
    }, 1500);
    return () => window.clearInterval(id);
  }, [screenState, showWorldMap]);

  const handleCombineEvidence = useCallback((clueA: string, clueB: string) => {
    const sess = worldSessionRef.current;
    if (!sess) {
      return { matched: false, messageRu: 'Сессия мира не готова.', messageEn: 'World session not ready.' };
    }
    const res = sess.combineEvidence(clueA, clueB);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    return { matched: res.matched, messageRu: res.messageRu, messageEn: res.messageEn };
  }, []);

  useEffect(() => {
    const win = window as unknown as {
      __SILENT_FARM_WORLD_CTL__?: {
        advanceMinutes: (minutes: number) => GlobalWorldState | null;
        getWorldState: () => GlobalWorldState | null;
        saveNow: () => boolean;
        discoverEvidence: (evidenceId: string, sourceTag?: string) => GlobalWorldState | null;
        combineEvidence: (
          clueA: string,
          clueB: string
        ) => { matched: boolean; messageRu: string; messageEn: string };
      };
    };
    win.__SILENT_FARM_WORLD_CTL__ = {
      advanceMinutes(minutes: number) {
        const sess = worldSessionRef.current;
        if (!sess) return null;
        const next = sess.advanceTime(minutes, appStateRef.current.sim);
        setWorldState(next);
        sceneBridgeRef.current?.setWorldState(next);
        return next;
      },
      getWorldState() {
        return worldSessionRef.current?.getWorldState() ?? null;
      },
      saveNow() {
        persistRun(appStateRef.current.sim);
        return true;
      },
      discoverEvidence(evidenceId: string, sourceTag = 'runtime') {
        const sess = worldSessionRef.current;
        if (!sess) return null;
        const res = sess.discoverEvidence(evidenceId, sourceTag);
        setWorldState(res.world);
        sceneBridgeRef.current?.setWorldState(res.world);
        return res.world;
      },
      combineEvidence(clueA: string, clueB: string) {
        return handleCombineEvidence(clueA, clueB);
      },
    };
    return () => {
      delete win.__SILENT_FARM_WORLD_CTL__;
    };
  }, [persistRun, handleCombineEvidence]);

  useEffect(() => {
    worldSessionRef.current?.saveMetaProgress(saveProgress);
  }, [saveProgress]);

  useEffect(() => {
    sceneBridgeRef.current?.setGraphicsQuality(graphics);
  }, [graphics]);

  useEffect(() => {
    sceneBridgeRef.current?.setKeyBindings(bindings);
  }, [bindings]);

  useEffect(() => {
    sceneBridgeRef.current?.syncExternalState({
      isMobile,
      inputMode: isMobile && inputMode !== 'gamepad' ? 'touch' : inputMode,
      reducedShake,
    });
  }, [isMobile, inputMode, reducedShake, worldRequested]);

  useEffect(() => {
    sceneBridgeRef.current?.setDreadOverride(dreadOverride);
  }, [dreadOverride, worldRequested]);

  useEffect(() => {
    sceneBridgeRef.current?.setSpeakingNpc(activeDialogue?.speakerId ?? null);
  }, [activeDialogue]);

  // Anti-Stuck (4b): 30s without progress -> neighbor walks by with one existing dialogue line as a hint
  const progressSignature = useMemo(
    () =>
      [
        sim.day,
        sim.bedsTendedToday ? 1 : 0,
        sim.plots.map((p) => `${p.state}:${p.wateredToday ? 1 : 0}`).join(','),
        sim.fedChickensToday ? 1 : 0,
        sim.fishedToday ? 1 : 0,
        sim.talkedMilaToday ? 1 : 0,
        sim.talkedPukhlyaToday ? 1 : 0,
        sim.knittedToday ? 1 : 0,
        sim.totalHarvested,
        sim.roLetterSentToday ? 1 : 0,
        sim.inspectedInteriorItems.length,
      ].join('|'),
    [sim]
  );

  useEffect(() => {
    idleNoProgressMsRef.current = 0;
    hintTriggeredForSigRef.current = false;
    pendingNeighborHintRef.current = null;
    lastHintPosRef.current = { visible: false, x: -999, y: -999 };
    setNeighborHint(null);
  }, [progressSignature]);

  const quotaMetNow = useMemo(() => getDailyQuotaSummary(sim).quotaMet, [sim]);

  const canCountIdle =
    screenState === 'playing' &&
    currentInterior === null &&
    !activeDialogue &&
    !showDiary &&
    !showEvening &&
    !showSettings &&
    !showChapters &&
    !sim.day12EyeActive &&
    !sim.ending &&
    !quotaMetNow;

  appStateRef.current = {
    sim,
    language,
    strings,
    screenState,
    showChapters,
    showSettings,
    showWorldMap,
    activeDialogue,
    showDiary,
    showEvening,
    currentInterior,
    bindings,
    saveProgress,
    difficulty,
    preferredHintsEnabled,
    hasUrlOverride,
  };
  const triggerBannerRef = useRef(triggerDayBanner);
  triggerBannerRef.current = triggerDayBanner;

  useEffect(() => {
    if (!canCountIdle) return;

    const timer = window.setInterval(() => {
      if (hintTriggeredForSigRef.current) return;
      idleNoProgressMsRef.current += 250;
      if (idleNoProgressMsRef.current >= 30_000) {
        const { sim: curSim, language: curLang } = appStateRef.current;
        const hint = selectNeighborHint(curSim, curLang);
        if (hint) {
          hintTriggeredForSigRef.current = true;
          pendingNeighborHintRef.current = hint;
          sceneBridgeRef.current?.triggerNeighborWalkByHint(hint.speaker);
        } else {
          hintTriggeredForSigRef.current = true;
        }
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [canCountIdle]);

  // Global Keyboard Shortcuts (Title Enter/Space Start, Esc Pause, J Diary)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const r = appStateRef.current;
      if (r.screenState === 'title' && !r.showChapters && !r.showSettings) {
        if (e.target instanceof Element && e.target.closest('button,select,input')) return;
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          audioEngine.playStartChime();
          const savedRun = !r.hasUrlOverride ? (sessionRun.current ?? loadActiveRunState()) : null;
          if (savedRun && !savedRun.ending) {
            setSim(savedRun);
            setScreenState('playing');
            triggerBannerRef.current(savedRun.day);
          } else {
            const latestCh =
              r.saveProgress.unlockedChapters[r.saveProgress.unlockedChapters.length - 1] ?? 'ch_1';
            const fresh = createStateForChapter(
              latestCh,
              r.difficulty,
              'Garr',
              r.saveProgress.artifacts,
              r.preferredHintsEnabled
            );
            setSim(fresh);
            setScreenState('playing');
            triggerBannerRef.current(fresh.day);
          }
        }
        return;
      }

      if (r.screenState === 'playing') {
        if (e.code === 'KeyM') {
          if (e.target instanceof Element && e.target.closest('input,textarea,select')) return;
          e.preventDefault();
          audioEngine.playUiClick();
          setShowWorldMap((prev) => !prev);
          return;
        }
        if (e.code === r.bindings.pause || e.code === 'KeyP') {
          if (
            r.showWorldMap ||
            r.activeDialogue ||
            r.showDiary ||
            r.showEvening ||
            r.showSettings ||
            r.showChapters ||
            showHearthTable ||
            showStoneModal ||
            showVillageSquareModal ||
            fishingPhase !== 'idle'
          ) {
            setShowWorldMap(false);
            setActiveDialogue(null);
            setShowDiary(false);
            setShowEvening(false);
            setShowSettings(false);
            setShowChapters(false);
            setShowHearthTable(false);
            setShowStoneModal(false);
            setShowVillageSquareModal(false);
            if (fishingPhase !== 'idle') handleFishingCancel();
          } else if (r.currentInterior && isInteriorExitOpen(r.sim, r.currentInterior)) {
            closeInteriorRoom();
          } else {
            setScreenState('paused');
          }
        } else if (fishingPhase !== 'idle' && (e.code === 'Space' || e.code === r.bindings.interact)) {
          e.preventDefault();
          handleFishingPull();
        } else if (e.code === r.bindings.journal) {
          if (r.showDiary) {
            setShowDiary(false);
          } else {
            handleOpenDiary();
          }
        }
      } else if (r.screenState === 'paused' && (e.code === r.bindings.pause || e.code === 'KeyP')) {
        setScreenState('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    closeInteriorRoom,
    handleOpenDiary,
    showHearthTable,
    showStoneModal,
    showVillageSquareModal,
    fishingPhase,
    handleFishingCancel,
    handleFishingPull,
  ]);

  const handleResolveLivingMoment = useCallback((optionId: 'intervene' | 'observe') => {
    const sess = worldSessionRef.current;
    if (!sess || !activeLivingMoment) {
      setActiveLivingMoment(null);
      return;
    }
    const ru = isRussianFamily(appStateRef.current.language);
    const res = resolveLivingMomentChoice(sess.getWorldState(), activeLivingMoment.id, optionId);
    sess.replaceWorldState(res.world);
    sess.saveCurrentSlot(appStateRef.current.sim);
    setWorldState(res.world);
    sceneBridgeRef.current?.setWorldState(res.world);
    setActiveLivingMoment(null);
    const msg = ru ? res.outcomeRu : res.outcomeEn;
    if (msg) {
      setLivingMomentNote(msg);
      window.setTimeout(() => setLivingMomentNote(null), 5000);
    }
  }, [activeLivingMoment]);

  // Evaluate rare autonomous Living Valley Moments discreetly on region entry or active play (zero per-frame work)
  useEffect(() => {
    if (
      screenState !== 'playing' ||
      currentInterior !== null ||
      activeDialogue ||
      showDiary ||
      showWorldMap ||
      showHearthTable ||
      showStoneModal ||
      showVillageSquareModal ||
      fishingPhase !== 'idle'
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      const sess = worldSessionRef.current;
      if (!sess) return;
      const candidate = evaluateNextLivingMoment(sess.getWorldState(), appStateRef.current.sim);
      if (candidate) {
        setActiveLivingMoment(candidate);
      }
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [
    screenState,
    currentInterior,
    worldState.currentRegion,
    worldState.storyFlags.length,
    activeDialogue,
    showDiary,
    showWorldMap,
    showHearthTable,
    showStoneModal,
    showVillageSquareModal,
    fishingPhase,
  ]);

  // Start / Continue / Chapter Handlers
  const startNewGame = () => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    setActiveDialogue(null);
    setShowDiary(false);
    setShowEvening(false);
    setShowWorldMap(false);
    setShowChapters(false);
    setShowSettings(false);
    setShowHearthTable(false);
    setShowStoneModal(false);
    setShowVillageSquareModal(false);
    handleFishingCancel();
    setActiveLivingMoment(null);
    setLivingMomentNote(null);

    // Stage 13G Critical Fix: wipe old v1 & v2 slot cleanly, reset 3D scene to R01 (0,0,2.0), and save fresh Day-1 state
    pendingSaveSimRef.current = null;
    sessionRun.current = null;
    setSaveFailed(false);
    clearActiveRunState();

    const freshSave = getDefaultSaveProgress();
    setSaveProgress(freshSave);
    persistSaveProgress(freshSave);
    worldSessionRef.current?.saveMetaProgress(freshSave);

    const freshSim = createStateForChapter(
      'ch_1',
      difficulty,
      'Garr',
      [],
      preferredHintsEnabled
    );
    saveActiveRunState(freshSim);
    setSavedActiveRunDay(freshSim.day);

    const freshWorld = worldSessionRef.current?.resetForNewRun(freshSim);
    if (freshWorld) {
      setWorldState(freshWorld);
      sceneBridgeRef.current?.setWorldState(freshWorld);
      void sceneBridgeRef.current?.enterRegion('R01_QUIET_MEADOW', {
        x: 0,
        y: 0,
        z: 2.0,
        yaw: Math.PI,
      });
    }

    setSim(freshSim);
    setScreenState('playing');
    triggerDayBanner(1);
  };

  const continueGame = () => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    const savedRun = !hasUrlOverride ? (sessionRun.current ?? loadActiveRunState()) : null;
    if (savedRun && !savedRun.ending) {
      setSim(savedRun);
      setScreenState('playing');
      triggerDayBanner(savedRun.day);
      return;
    }
    const latest = saveProgress.unlockedChapters[saveProgress.unlockedChapters.length - 1] ?? 'ch_1';
    const nextSim = createStateForChapter(
      latest,
      difficulty,
      'Garr',
      saveProgress.artifacts,
      preferredHintsEnabled
    );
    setSim(nextSim);
    setScreenState('playing');
    triggerDayBanner(nextSim.day);
  };

  const startSpecificChapter = (ch: ChapterId) => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    discardRun();
    const nextSim = createStateForChapter(
      ch,
      difficulty,
      'Garr',
      saveProgress.artifacts,
      preferredHintsEnabled,
      saveProgress.milaPrequelImpact
    );
    setSim(nextSim);
    setShowChapters(false);
    setScreenState('playing');
    triggerDayBanner(nextSim.day, nextSim);
  };

  const startCampaign = (campaignId: CampaignMode) => {
    audioEngine.setInteriorAmbience(null);
    sceneBridgeRef.current?.exitInterior();
    setCurrentInterior(null);
    setActiveDialogue(null);
    setShowDiary(false);
    setShowEvening(false);
    setShowChapters(false);
    discardRun();
    const nextSim = createCampaignState(
      campaignId,
      difficulty,
      saveProgress.artifacts,
      preferredHintsEnabled,
      saveProgress.milaPrequelImpact
    );
    setSim(nextSim);
    setScreenState('playing');
    triggerDayBanner(nextSim.day, nextSim);
  };

  const handleFinishEvening = () => {
    setShowEvening(false);
    const ru = isRussianFamily(language);

    if (sim.campaignMode === 'mila_prequel' && (sim.campaignDay || 1) >= 7) {
      const impact = buildMilaPrequelImpact(sim);
      const updated = mergeSaveProgress(saveProgress, {
        completedCampaign: 'mila_prequel',
        milaPrequelImpact: impact,
      });
      setSaveProgress(updated);
      persistSaveProgress(updated);
      audioEngine.playPureWaveChord();
      setActiveDialogue({
        speakerId: 'mila',
        speakerName: ru ? 'Мила · Канун приезда' : 'Mila · Eve of Arrival',
        lines: [
          ru
            ? `Чашки расставлены (${impact.cupsCount}/25), маска ${impact.maskStyle === 'kintsugi' ? 'укреплена золотом кинцуги' : 'подклеена белым фарфором'}. На южной дороге показались фары автобуса.`
            : `Teacups set (${impact.cupsCount}/25), mask ${impact.maskStyle === 'kintsugi' ? 'gilded in kintsugi gold' : 'sealed in pale porcelain'}. Along the southern ridge, bus headlights turn into Quiet Meadow.`,
        ],
        choice: {
          prompt: ru ? 'Перейти к приезду Гарра?' : "Step into Garr's arrival?",
          optionA: {
            label: ru ? 'Начать День 1 Гарра' : "Begin Garr's Day 1",
            action: 'start_main_after_prequel',
          },
          optionB: { label: strings.close, action: 'close_dialogue' },
        },
      });
      return;
    }

    if (sim.campaignMode === 'lower_apiaries' && (sim.campaignDay || 1) >= 7) {
      setActiveDialogue({
        speakerId: 'ro',
        speakerName: ru ? 'Финал Акта II' : 'Act II Finale',
        lines: [
          ru
            ? 'Седьмой вечер в Нижних Пасеках. В руках — расписание 1994 года и обратный билет без штемпеля.'
            : 'Seventh dusk at Lower Apiaries. In your palm lie the 1994 timetable and an unstamped return coach ticket.',
        ],
        choice: {
          prompt: ru ? 'Завершить Нижние Пасеки?' : 'Resolve Lower Apiaries?',
          optionA: {
            label: ru ? 'Вернуться за Милой и Пухлей' : 'Return for Mila & Pukhlya',
            action: 'act2_return',
          },
          optionB: {
            label: ru ? 'Разорвать цикл 1994 г.' : 'Break the 1994 Loop',
            action: 'act2_break_loop',
          },
        },
      });
      return;
    }

    if ((sim.campaignMode === 'winter_frost' || sim.day >= 22) && sim.day >= 28) {
      const finalWinter = completeWinterSolstice(sim, ru);
      const updated = mergeSaveProgress(saveProgress, {
        ending: 'solstice',
        completedCampaign: 'winter_frost',
        artifacts: finalWinter.unlockedArtifacts,
      });
      setSaveProgress(updated);
      persistSaveProgress(updated);
      setSim(finalWinter);
      audioEngine.playPureWaveChord();
      setScreenState('gameover');
      return;
    }

    if (sim.campaignMode === 'main' && sim.day >= 21) {
      const ending = resolveEnding(sim);
      const updated = mergeSaveProgress(saveProgress, {
        completed: 'ch_8',
        artifacts: [...sim.unlockedArtifacts, 'meadow_eye'],
        ending,
      });
      setSaveProgress(updated);
      persistSaveProgress(updated);
      const endingSim: GameSimulationState = {
        ...sim,
        ending,
        diary:
          ending === 'sweater' && sim.day >= 15
            ? [
                ...sim.diary,
                {
                  day: sim.day,
                  text: isRussianFamily(language)
                    ? 'куст вернулся. хороший куст'
                    : 'the bush returned. a good bush.',
                },
              ]
            : sim.diary,
      };
      setSim(endingSim);
      if (ending === 'sweater') {
        audioEngine.cutMusicHard();
        openInteriorRoom('cellar', endingSim);
        return;
      }
      setScreenState('gameover');
      return;
    }

    // 95% Curtain Drop transition (leaving 5% slit at bottom!)
    setCurtainDown(true);
    if (sim.day === 12) {
      audioEngine.playRoofCreakSfx();
      window.setTimeout(() => audioEngine.playCocoaPourSfx(true), 650);
    }
    window.setTimeout(() => {
      const adv = advanceToNextDay(sim);
      const nextState =
        adv.next.campaignMode === 'winter_frost'
          ? stepWinterWarmthDecay(adv.next, 8)
          : adv.next;
      setSim(nextState);
      if (adv.chapterCompleted || adv.nextChapterUnlocked) {
        const updated = mergeSaveProgress(saveProgress, {
          completed: adv.chapterCompleted,
          unlocked: adv.nextChapterUnlocked,
          artifacts: nextState.unlockedArtifacts,
        });
        setSaveProgress(updated);
        persistSaveProgress(updated);
      }
      setCurtainDown(false);
      triggerDayBanner(nextState.day, nextState);
    }, 1050);
  };

  const handleDay12Wave = useCallback(() => {
    const { language: curLang, sim: curSim } = appStateRef.current;
    const ru = isRussianFamily(curLang);
    setDay12WaveReady(false);
    sceneBridgeRef.current?.triggerDay12WaveAnim();
    audioEngine.playPureWaveChord();
    audioEngine.speakDay12Pleased(curSim.playerName, ru ? 'ru-RU' : 'en-US');
    setSim((s) => resolveDay12EyeChoice(s, true));
  }, []);

  const handleDay12StepBack = useCallback(() => {
    const ru = isRussianFamily(appStateRef.current.language);
    setDay12WaveReady(false);
    sceneBridgeRef.current?.triggerDay12StepBackAnim();
    audioEngine.speakWhisper(
      ru ? 'ладно. потом. всё потом' : 'alright. later. everything later',
      'whisper',
      ru ? 'ru-RU' : 'en-US'
    );
    setSim((s) => resolveDay12EyeChoice(s, false, false));
  }, []);

  const handleDialogueChoice = (action: string) => {
    const ru = isRussianFamily(language);
    if (action === 'wave_eye' || action === 'ignore_eye') {
      setSim((s) => resolveDay12EyeChoice(s, action === 'wave_eye'));
      setActiveDialogue(null);
    } else if (action === 'blink_yes' || action === 'blink_no') {
      setSim((s) => resolveDay14PondBlink(s, action === 'blink_yes'));
      setActiveDialogue(null);
    } else if (action === 'day8_nod' || action === 'day8_ignore') {
      setSim((s) => resolveDay8SleepChoice(s, action === 'day8_nod'));
      setActiveDialogue(null);
    } else if (action === 'day20_hug' || action === 'day20_back') {
      setSim((s) => resolveDay20EyeChoice(s, action === 'day20_hug'));
      setActiveDialogue(null);
    } else if (action === 'enter_coop') {
      openInteriorRoom('coop_interior');
    } else if (action === 'enter_post_office') {
      setActiveDialogue(null);
      openInteriorRoom('post_office');
    } else if (action === 'enter_root_gallery') {
      setActiveDialogue(null);
      openInteriorRoom('root_gallery');
    } else if (action === 'unravel_well') {
      const nextSim = performOldWellUnravel(sim, ru);
      const updated = mergeSaveProgress(saveProgress, {
        completed: 'ch_8',
        artifacts: [...nextSim.unlockedArtifacts, 'meadow_eye'],
        ending: 'unraveled',
      });
      setSaveProgress(updated);
      persistSaveProgress(updated);
      setSim(nextSim);
      setActiveDialogue(null);
      audioEngine.playPureWaveChord();
      setScreenState('gameover');
    } else if (action === 'act2_return' || action === 'act2_break_loop') {
      const choice = action === 'act2_return' ? 'return_for_mila' : 'break_loop';
      const nextSim = resolveAct2FinalChoice(sim, choice, ru);
      const updated = mergeSaveProgress(saveProgress, {
        ending: 'lower_apiaries',
        completedCampaign: 'lower_apiaries',
        artifacts: nextSim.unlockedArtifacts,
      });
      setSaveProgress(updated);
      persistSaveProgress(updated);
      setSim(nextSim);
      setActiveDialogue(null);
      audioEngine.setInteriorAmbience(null);
      sceneBridgeRef.current?.exitInterior();
      setCurrentInterior(null);
      audioEngine.playPureWaveChord();
      setScreenState('gameover');
    } else if (action === 'start_main_after_prequel') {
      startCampaign('main');
    } else if (action === 'send_ro_letter') {
      setSim((s) => sendLetterToRo(s, language));
      audioEngine.playLetterDropSfx();
      setActiveDialogue(null);
    } else if (action === 'close_dialogue') {
      setActiveDialogue(null);
    }
  };

  const interiorSceneData = useMemo(
    () => (currentInterior ? getInteriorSceneData(sim, currentInterior, language) : null),
    [currentInterior, sim, language]
  );

  return (
    <div
      className="relative w-full h-full overflow-hidden themed-cursor"
      style={{ '--ui-scale': uiScale } as React.CSSProperties}
    >
      {saveFailed && <p role="alert" className="fixed z-[110] bottom-2 left-1/2 -translate-x-1/2 bg-slate-950 text-amber-100 text-sm p-2 rounded pointer-events-none">
        {isRussianFamily(language) ? 'Запись недоступна. Прогресс хранится только до перезагрузки вкладки.' : 'Storage unavailable. Progress is kept only until reload.'}
      </p>}
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="three-viewport"
        className="fixed inset-0 w-full h-full"
      />

      {launchFailed && <div role="alert" className="fixed inset-0 z-[200] grid place-content-center text-center bg-slate-950 text-amber-100 p-6">
        <p>{isRussianFamily(language) ? 'Не удалось открыть долину. Проверьте поддержку WebGL 2 и аппаратное ускорение.' : 'The valley could not load. Check WebGL 2 and hardware acceleration.'}</p>
        <button className="mt-6 underline cursor-pointer" onClick={()=>window.location.reload()}>{isRussianFamily(language)?'Перезапустить':'Restart'}</button>
      </div>}
      {/* Real Asset Cache & Shader Compilation Loading Progress Bar */}
      {screenState !== 'title' && loadProgress.percent < 100 && (
        <div
          data-testid="loading-progress"
          role="progressbar" aria-valuenow={loadProgress.percent} aria-label={strings.gameTitle}
          className="fixed inset-0 z-[100] grid place-items-center bg-cover bg-center bg-slate-950"
          style={{ backgroundImage: 'linear-gradient(#050d10a8,#020607d6),url(/farm-dusk.jpg)' }}
        >
          <div className="w-[min(390px,86vw)] text-amber-100">
            <div className="flex items-center justify-between text-xs font-display font-bold mb-1.5">
              <span>
                {isRussianFamily(language)
                  ? LOADING_PHASE_LABELS[loadProgress.phase].ru
                  : LOADING_PHASE_LABELS[loadProgress.phase].en}
              </span>
              <span className="tabular-nums">{loadProgress.percent}%</span>
            </div>
            <div className="embroidery-track h-2.5 w-full rounded-full overflow-hidden">
              <div
                className="embroidery-fill h-full transition-all duration-150"
                style={{ width: `${loadProgress.percent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Minimalist Diegetic Title Screen */}
      {screenState === 'title' && (
        <TitleScreen
          strings={strings}
          language={language}
          isFullscreen={isFullscreen}
          activeRunDay={savedActiveRunDay}
          hasSavedWorld={Boolean(worldSessionRef.current?.hasLoadedSlot())}
          preferredHintsEnabled={preferredHintsEnabled}
          onChangePreferredHints={setPreferredHintsEnabled}
          onChangeLanguage={setLanguage}
          onStartNewGame={
            savedActiveRunDay !== null ||
            Boolean(worldSessionRef.current?.hasLoadedSlot()) ||
            saveProgress.unlockedChapters.length > 1 ||
            saveProgress.completedChapters.length > 0
              ? continueGame
              : startNewGame
          }
          onStartFreshGame={startNewGame}
          onOpenChapters={handleOpenChapters}
          onOpenSettings={() => setShowSettings(true)}
          onToggleFullscreen={toggleFullscreen}
          onSecretTitleClick={handleSecretTitleClick}
        />
      )}

      {screenState === 'playing' &&
        currentInterior === null &&
        activeLivingMoment &&
        !livingMomentNote &&
        !activeDialogue &&
        !showDiary &&
        !showEvening &&
        !showWorldMap &&
        !showSettings &&
        !showHearthTable &&
        !showStoneModal &&
        !showVillageSquareModal &&
        fishingPhase === 'idle' && (
        <div
          data-testid="living-moment-card"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,540px)] rounded-xl border border-amber-300/40 bg-[#141a18]/92 backdrop-blur-sm p-3.5 text-amber-100 shadow-2xl space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-amber-200">
              {isRussianFamily(language) ? activeLivingMoment.titleRu : activeLivingMoment.titleEn}
            </span>
            <button
              type="button"
              onClick={() => handleResolveLivingMoment('observe')}
              className="text-[11px] text-amber-200/65 hover:text-amber-100"
            >
              ✕
            </button>
          </div>
          <p className="text-xs text-amber-50/90 leading-relaxed">
            {isRussianFamily(language) ? activeLivingMoment.sceneRu : activeLivingMoment.sceneEn}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {activeLivingMoment.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`living-moment-opt-${opt.id}`}
                onClick={() => handleResolveLivingMoment(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  opt.id === 'intervene'
                    ? 'bg-amber-500/25 border-amber-300/55 text-amber-100 hover:bg-amber-500/40'
                    : 'bg-black/35 border-amber-200/25 text-amber-100/80 hover:bg-black/55'
                }`}
              >
                {isRussianFamily(language) ? opt.labelRu : opt.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {screenState === 'playing' && livingMomentNote && (
        <div
          data-testid="living-moment-outcome"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-md px-3.5 py-2 rounded-lg border border-emerald-400/35 bg-[#121c18]/92 text-xs text-emerald-100 shadow-lg text-center"
        >
          {livingMomentNote}
        </div>
      )}

      {/* Active Playing HUD */}
      {screenState === 'playing' && currentInterior === null && (
        <GameHUD
          sim={sim}
          strings={strings}
          language={language}
          isMobile={isMobile}
          interactBinding={bindings.interact}
          inputMode={isMobile && inputMode !== 'gamepad' ? 'touch' : inputMode}
          worldPrompt={worldPrompt}
          minimapDots={minimapDots}
          currentRegion={worldState.currentRegion}
          onOpenWorldMap={() => setShowWorldMap(true)}
          selectedPattern={selectedPattern}
          onSelectPattern={handleSelectPattern}
          onTriggerPattern={handleTriggerPattern}
          onAction={handleWorldInteract}
          onOpenDiary={handleOpenDiary}
          onOpenEvening={handleOpenEvening}
          onOpenPause={handleOpenPause}
          onOpenSettings={handleOpenSettings}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onNearestInteract={handleNearestInteract}
          onVirtualMove={handleVirtualMove}
          neighborHint={neighborHint}
          day12WaveReady={day12WaveReady}
          onDay12Wave={handleDay12Wave}
          onDay12StepBack={handleDay12StepBack}
        />
      )}

      {/* Warm Interior Overlay (3-stage evolution, 3rd-visit calm rule, soft <2s exit) */}
      {screenState === 'playing' && interiorSceneData && (
        <InteriorOverlay
          data={interiorSceneData}
          language={language}
          selectedItemId={interiorItemId}
          feedbackText={interiorFeedback}
          day13MirrorLag={day13MirrorPulse}
          isFullscreen={isFullscreen}
          fullscreenLabel={isFullscreen ? strings.exitFullscreen : strings.fullscreen}
          onToggleFullscreen={toggleFullscreen}
          onSelectItem={handleInteriorSelect}
          onSpecialAction={handleInteriorSelect}
          onSwitchToExteriorEndingB={
            sim.ending === 'sweater' && currentInterior === 'cellar'
              ? handleSwitchExteriorEndingB
              : undefined
          }
          onExit={closeInteriorRoom}
        />
      )}

      {/* Day N Title Banner (dries into hollow outline on Day 12!) */}
      {dayBanner && screenState === 'playing' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="cozy-parchment rounded-xl px-6 py-2 text-center shadow-md">
            <div
              className="font-hand text-xl sm:text-2xl font-bold tracking-wide transition-all duration-300"
              style={
                dayBannerDrying
                  ? {
                      color: 'transparent',
                      WebkitTextStroke: '1px rgba(90, 62, 40, 0.72)',
                    }
                  : { color: '#3d2b1f' }
              }
            >
              {dayBanner}
            </div>
          </div>
        </div>
      )}

      {/* Evening Curtain Transition (stops 5% above the floor) */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 bg-[#0b0914] transition-transform duration-700 ease-in-out pointer-events-none"
        style={{
          height: '95vh',
          transform: curtainDown ? 'translateY(0)' : 'translateY(-100%)',
        }}
      />

      {/* Modals */}
      {activeDialogue && (
        <DialogueModal
          dialogue={activeDialogue}
          strings={strings}
          isMobile={isMobile}
          onChoice={handleDialogueChoice}
          onClose={handleCloseDialogue}
        />
      )}

      {showDiary && (
        <DiaryModal
          sim={sim}
          worldState={worldState}
          onCombineEvidence={handleCombineEvidence}
          strings={strings}
          language={language}
          onClose={handleCloseDiary}
        />
      )}

      {showEvening && (
        <KnittingModal
          sim={sim}
          strings={strings}
          onKnitRow={handleKnitRow}
          onFinishEvening={handleFinishEvening}
          onClose={handleCloseEvening}
        />
      )}

      {screenState === 'playing' && fishingPhase !== 'idle' && (
        <TactileFishingHUD
          phase={fishingPhase}
          ru={isRussianFamily(language)}
          onPull={handleFishingPull}
          onCancel={handleFishingCancel}
        />
      )}

      {screenState === 'playing' && showHearthTable && (
        <HearthTableModal
          world={worldState}
          ru={isRussianFamily(language)}
          feedback={hearthFeedback}
          onBrew={handleBrewHearth}
          onSelectDecor={handleSelectPorchDecor}
          onClose={() => setShowHearthTable(false)}
        />
      )}

      {screenState === 'playing' && showStoneModal && (
        <StoneOfSilenceModal
          world={worldState}
          ru={isRussianFamily(language)}
          onResolve={handleResolveStone}
          onChooseLens={handleChooseFolkloreLens}
          onClose={() => setShowStoneModal(false)}
        />
      )}

      {screenState === 'playing' && showVillageSquareModal && (
        <VillageSquareModal
          world={worldState}
          ru={isRussianFamily(language)}
          onSelectPath={handleResolveVillageSquare}
          onClose={() => setShowVillageSquareModal(false)}
        />
      )}

      {showWorldMap && screenState === 'playing' && (
        <WorldMapModal
          world={worldState}
          ru={isRussianFamily(language)}
          onClose={() => setShowWorldMap(false)}
          onTravelTransition={(tpId: TransitionPointId) => {
            void sceneBridgeRef.current?.transitionThroughGate(tpId);
          }}
        />
      )}

      {secretToast && (
        <div
          data-testid="secret-unlock-toast"
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-xl border border-amber-300/60 bg-slate-950/92 text-amber-200 font-display text-sm shadow-2xl"
        >
          {secretToast}
        </div>
      )}

      {showChapters && (
        <ChapterSelectModal
          strings={strings}
          saveProgress={saveProgress}
          onSelectChapter={startSpecificChapter}
          onSelectCampaign={startCampaign}
          onClose={handleCloseChapters}
        />
      )}

      {((screenState === 'paused' && !showChapters) || showSettings) && (
        <SettingsModal
          strings={strings}
          language={language}
          difficulty={difficulty}
          graphics={graphics}
          bindings={bindings}
          reducedShake={reducedShake}
          uiScale={uiScale}
          highContrast={highContrast}
          hintsEnabled={screenState === 'title' ? preferredHintsEnabled : sim.hintsEnabled}
          dreadOverride={dreadOverride}
          pauseControls={
            screenState === 'paused'
              ? {
                  onResume: () => {
                    setShowSettings(false);
                    handleResumeGame();
                  },
                  onOpenChapters: () => {
                    setShowSettings(false);
                    handleOpenChapters();
                  },
                  onRestartChapter: () => {
                    setShowSettings(false);
                    if (sim.campaignMode !== 'main') {
                      startCampaign(sim.campaignMode);
                    } else {
                      startSpecificChapter(sim.chapter);
                    }
                  },
                  onReturnTitle: () => {
                    setShowSettings(false);
                    handleReturnTitle();
                  },
                  onSecretPauseClick: handleSecretPauseClick,
                }
              : undefined
          }
          onChangeLanguage={setLanguage}
          onChangeDifficulty={setDifficulty}
          onChangeGraphics={setGraphics}
          onChangeBindings={setBindings}
          onChangeReducedShake={setReducedShake}
          onChangeUiScale={setUiScale}
          onChangeHighContrast={setHighContrast}
          onToggleHints={handleToggleHints}
          onChangeDreadOverride={setDreadOverride}
          onClose={() => {
            handleCloseSettings();
            if (screenState === 'paused') handleResumeGame();
          }}
        />
      )}

      {screenState === 'gameover' && sim.ending && (
        <EndingScreen
          ending={sim.ending}
          sim={sim}
          worldState={worldState}
          strings={strings}
          onPlayAgain={handlePlayAgain}
          onOpenChapters={handleOpenChapters}
          onStartCampaign={startCampaign}
        />
      )}

      {/* Persistent Corner Fullscreen Toggle on Pause, Ending & Modal Overlays */}
      {(screenState === 'paused' ||
        screenState === 'gameover' ||
        showChapters ||
        showSettings ||
        showDiary ||
        showEvening ||
        Boolean(activeDialogue)) && (
        <button
          type="button"
          data-testid={
            showChapters || showSettings || showDiary || showEvening || Boolean(activeDialogue)
              ? 'fullscreen-modal-btn'
              : 'fullscreen-btn'
          }
          onClick={() => {
            audioEngine.playUiClick();
            toggleFullscreen();
          }}
          className="fixed top-3 right-3 sm:top-5 sm:right-5 z-[45] cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center shadow-lg"
          aria-label={isFullscreen ? strings.exitFullscreen : strings.fullscreen}
          title={isFullscreen ? strings.exitFullscreen : strings.fullscreen}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}
