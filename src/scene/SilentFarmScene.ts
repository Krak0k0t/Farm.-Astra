import { applyScans, livingValley, movingWater, simplifyLighting } from './livingValley';
import { BROW_BASE_Y } from './humanoid';
import { trailGarden } from './trailGarden';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  computeCursorMoveDirection,
  computeDread,
  computeMilestoneChoreography,
  computeShadowConfig,
  normalizeWorldToMinimap,
} from '../game/gameLogic';
import {
  NPC_IDS,
  REGION_IDS,
  WorldStreamingController,
  createInitialGlobalWorldState,
  getEffectiveDreadForRenderer,
  getLakeDiscoveryState,
  getRuralLifeState,
  getTransitionPoint,
  type GlobalWorldState,
  type RegionId,
  type StreamingDiagnostics,
  type TransitionPointId,
} from '../world';
import { createOldVillageRegion } from './regions/oldVillageRegion';
import { createGreatForestRegion } from './regions/greatForestRegion';
import { createLakeCountryRegion } from './regions/lakeCountryRegion';
import { createOldHighwayRegion } from './regions/oldHighwayRegion';
import { createAbandonedParkRegion } from './regions/abandonedParkRegion';
import { createNorthernLandsRegion } from './regions/northernLandsRegion';
import { createRootGalleryRegion } from './regions/rootGalleryRegion';
import {
  buildTransitionSignpost,
  type PlayableRegionHandle,
  type RegionInteractable,
} from './regions/regionRuntime';
import {
  getInteriorArithmetic,
  InteriorSpecialActionId,
  isThirdHouseOnMinimap,
  isThirdHouseVisible,
} from '../game/interiors';
import { computeGuidancePlan, GuidanceTargetSpec } from '../game/guidance';
import {
  ActiveDialogue,
  GameScreenState,
  GameSimulationState,
  GraphicsQuality,
  HudPatternId,
  InputMode,
  InteractionTargetKind,
  InteriorId,
  KeyBindings,
  MinimapDot,
  WorldPromptData,
} from '../game/types';
import { audioEngine } from '../audio/AudioEngine';
import {
  BusRig,
  ChickenRig,
  clearModelAssetCache,
  createApiaryRackGroup,
  createBarnGroup,
  createBellTargetPostGroup,
  createBioluminescentMarker,
  createBrookBridgeGroup,
  createBusStopGroup,
  createCedarDockGroup,
  createChickenModel,
  createEdgeSilhouetteGroup,
  createElderberryBush,
  createFarmhouseGroup,
  createFarmPlotGroup,
  createGarrModel,
  createGreenhouseGroup,
  createInteriorDioramaGroup,
  createMeadowBusGroup,
  createMilaModel,
  createPondGroup,
  createPostOfficeGroup,
  createPukhlyaHouseGroup,
  createPukhlyaModel,
  createSparringScarecrowGroup,
  createStoneCairnGroup,
  createStoneWellGroup,
  createThirdHouseGroup,
  createWatchRidgeGroup,
  createWindmillGroup,
  FarmhouseRig,
  GarrRig,
  GreenhouseRig,
  InteriorDioramaRig,
  MilaRig,
  PlotRig,
  PondRig,
  PukhlyaRig,
  SparringTargetRig,
  ThirdHouseRig,
} from './models';
import {
  applyBiomeAndProtagonistToPose,
  applySlopeToGaitPose,
  computeBeeSwarmBlend,
  computeBeeTargetCoords,
  computeBlinkEnvelope,
  computeFacialExpression,
  computeGaitProfile,
  computeNpcDialogueExpression,
  ExpressiveActionMode,
  NpcDialogueExpression,
  shouldSkipHighDetailLod,
} from './characterMotion';
import {
  BUS_STOP_POS,
  computeMeadowGroundTint,
  computeTerrainSlopeAngles,
  getEasternBrookCenterX,
  getMeadowTerrainHeight,
  isInMeadowWater,
  ORCHARD_POS,
  OUTER_LANDMARKS,
  POST_OFFICE_POS,
  WORLD_BOUNDS,
} from './worldLayout';
import {
  AssetLoadProgress,
  AssetProgressTracker,
  createKtx2Pipeline,
  sharedTextureCache,
} from './texturePipeline';
import { CameraShakeRig, evaluateParryWindow, HitStopController } from './combatJuice';
import {
  createCoopFeederProp,
  createGuidanceVisualRig,
  createYardWateringCanProp,
  GuidanceWorldTarget,
} from './guidanceVisuals';
import { createMergedLodProxy, mergeRigHierarchyByMaterial, mergeStaticGroupByMaterial } from './geometryUtils';
import { createProceduralHearthTable, getProceduralMaterialPack } from './procedural3d';

// Scratch objects outside render loop (Zero-GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _cursorTarget = new THREE.Vector3();

const BIOME_ATMOSPHERE = {
  main: {
    daySkyHex: 0xb8d4e3,
    sunHex: 0xffddb0,
    duskR: 0.14,
    duskG: 0.12,
    duskB: 0.25,
    zenithR: 0.46,
    zenithG: 0.66,
    zenithB: 0.82,
    warmBand: 0.24,
    baseFog: 0.0085,
  },
  mila_prequel: {
    daySkyHex: 0xd4c9d9,
    sunHex: 0xffe4c4,
    duskR: 0.14,
    duskG: 0.12,
    duskB: 0.25,
    zenithR: 0.46,
    zenithG: 0.66,
    zenithB: 0.82,
    warmBand: 0.31,
    baseFog: 0.0074,
  },
  lower_apiaries: {
    daySkyHex: 0xcfd4c4,
    sunHex: 0xffcf94,
    duskR: 0.17,
    duskG: 0.13,
    duskB: 0.22,
    zenithR: 0.52,
    zenithG: 0.64,
    zenithB: 0.74,
    warmBand: 0.28,
    baseFog: 0.0102,
  },
  winter_frost: {
    daySkyHex: 0xd9e9f5,
    sunHex: 0xe6f0ff,
    duskR: 0.13,
    duskG: 0.16,
    duskB: 0.28,
    zenithR: 0.56,
    zenithG: 0.73,
    zenithB: 0.88,
    warmBand: 0.18,
    baseFog: 0.0098,
  },
} as const;

interface InteriorRoomTheme {
  wallHex: number;
  floorHex: number;
  mainColorHex: number;
  mainIntensity: number;
  accentColorHex: number;
  accentIntensity: number;
}

const INTERIOR_ROOM_THEMES: Record<string, InteriorRoomTheme> = {
  mila_house: {
    wallHex: 0xf2d4d9,
    floorHex: 0xc29e74,
    mainColorHex: 0xffd7b0,
    mainIntensity: 3.8,
    accentColorHex: 0xffc88a,
    accentIntensity: 1.65,
  },
  pukhlya_house: {
    wallHex: 0xd4b686,
    floorHex: 0xc29e74,
    mainColorHex: 0xffae52,
    mainIntensity: 2.35,
    accentColorHex: 0xffa64a,
    accentIntensity: 1.2,
  },
  cellar: {
    wallHex: 0x6e5442,
    floorHex: 0x523b2c,
    mainColorHex: 0xffb869,
    mainIntensity: 1.7,
    accentColorHex: 0xffb45c,
    accentIntensity: 1.15,
  },
  greenhouse: {
    wallHex: 0xcbe3c5,
    floorHex: 0x6e5a44,
    mainColorHex: 0xf2e8c4,
    mainIntensity: 3.2,
    accentColorHex: 0xf6df9c,
    accentIntensity: 1.5,
  },
  post_office: {
    wallHex: 0xe6d4b2,
    floorHex: 0x9e754d,
    mainColorHex: 0xffca88,
    mainIntensity: 3.1,
    accentColorHex: 0xffba70,
    accentIntensity: 1.6,
  },
  root_gallery: {
    wallHex: 0x594131,
    floorHex: 0x422d20,
    mainColorHex: 0xffb35c,
    mainIntensity: 2.85,
    accentColorHex: 0xff9c45,
    accentIntensity: 1.9,
  },
  default: {
    wallHex: 0xe8d9be,
    floorHex: 0xc29e74,
    mainColorHex: 0xffcf8f,
    mainIntensity: 3.3,
    accentColorHex: 0xffb45c,
    accentIntensity: 1.72,
  },
};
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _gaitPoseOut = computeGaitProfile(0, 0, 0, 0, true);
const _facePoseOut = computeFacialExpression(0, false, false, 0, 0, 'none');
const _beeCoordsOut = { x: 0, y: 0, z: 0, yaw: 0 };
const _fingerWaves = [0, 0, 0, 0];
const _npcExprOut: NpcDialogueExpression = computeNpcDialogueExpression(0, false, 0);
const _spoutWorldPos = new THREE.Vector3();

const DreadPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDread: { value: 0 },
    uGlitch: { value: 0 },
    uDesaturate: { value: 0 },
    uWarmWave: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDread;
    uniform float uGlitch;
    uniform float uDesaturate;
    uniform float uWarmWave;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      if (uGlitch > 0.01) {
        float band = step(0.84, fract(sin(floor(uv.y * 42.0) * 91.7 + uTime * 37.0) * 43758.5));
        uv.x += band * sin(uTime * 110.0) * 0.018 * uGlitch;
      }
      vec4 col = texture2D(tDiffuse, uv);
      if (uDesaturate > 0.001) {
        float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));
        col.rgb = mix(col.rgb, vec3(lum), uDesaturate * 0.25);
      }
      if (uWarmWave > 0.001) {
        col.rgb = mix(col.rgb, vec3(0.96, 0.62, 0.28), uWarmWave * 0.10);
      }
      // Subtle twilight vignette at rising dread
      float dist = distance(vUv, vec2(0.5));
      float vig = smoothstep(0.42, 0.94, dist) * (0.18 + uDread * 0.36);
      col.rgb = mix(col.rgb, vec3(0.06, 0.04, 0.10), vig);
      gl_FragColor = col;
    }
  `,
};

export interface SceneCallbacks {
  onInteract: (kind: InteractionTargetKind, targetId?: number) => void;
  onHoverChange?: (label: string | null) => void;
  onWorldPromptUpdate?: (prompt: WorldPromptData) => void;
  onMinimapUpdate?: (dots: MinimapDot[]) => void;
  onPlayerNearChickensFast?: () => void;
  onDay12EyePhase?: (phase: 'rising' | 'ready_to_wave' | 'stepped_back' | 'timed_out') => void;
  onInteriorItemClick?: (itemId: string) => void;
  onLoadProgress?: (progress: AssetLoadProgress) => void;
  onNeighborHintUpdate?: (data: {
    visible: boolean;
    speaker: 'mila' | 'pukhlya';
    screenX: number;
    screenY: number;
  }) => void;
  onInputModeChange?: (mode: InputMode) => void;
  onRegionInteract?: (item: RegionInteractable) => void;
  onRegionTransitioned?: (info: {
    regionId: RegionId;
    world: GlobalWorldState;
    x: number;
    y: number;
    z: number;
    yaw: number;
  }) => void;
}

export interface ExternalSceneState {
  isMobile?: boolean;
  inputMode?: InputMode;
  reducedShake?: boolean;
}

export interface SceneExternalBridge {
  setGameState: (sim: GameSimulationState, screen: GameScreenState) => void;
  setWorldState: (world: GlobalWorldState) => void;
  getStreamingDiagnostics: () => StreamingDiagnostics;
  transitionThroughGate: (transitionId: TransitionPointId) => Promise<boolean>;
  enterRegion: (
    regionId: RegionId,
    arrival?: { x: number; y?: number; z: number; yaw?: number }
  ) => Promise<boolean>;
  getPlayerTransform: () => { regionId: RegionId; x: number; y: number; z: number; yaw: number };
  teleportTo: (x: number, z: number, yaw?: number) => number;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setKeyBindings: (bindings: KeyBindings) => void;
  setPattern: (pattern: HudPatternId) => void;
  setDreadOverride: (val: number | null) => void;
  enterInterior: (id: InteriorId) => void;
  exitInterior: () => void;
  highlightInteriorItem: (itemId: string) => void;
  triggerInteriorAction: (
    itemId: string,
    action: InteriorSpecialActionId
  ) => void;
  triggerPattern: () => void;
  syncExternalState: (patch: ExternalSceneState) => void;
  recenterCamera: () => void;
  triggerJump: () => void;
  triggerNearestInteract: () => void;
  triggerSoilEyePeek: (plotId: number) => void;
  triggerScreenShake: (amount: number) => void;
  triggerDay12WaveAnim: () => void;
  triggerDay12StepBackAnim: () => void;
  triggerNeighborWalkByHint: (speaker: 'mila' | 'pukhlya') => void;
  setVirtualMove: (x: number, z: number) => void;
  setSpeakingNpc: (speaker: ActiveDialogue['speakerId'] | null) => void;
  setPondBobberState: (mode: 'idle' | 'casting' | 'bite') => void;
  dispose: () => void;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function mountSilentFarmScene(
  container: HTMLElement,
  initialSim: GameSimulationState,
  initialScreen: GameScreenState,
  initialQuality: GraphicsQuality,
  initialBindings: KeyBindings,
  callbacksRef: { current: SceneCallbacks }
): SceneExternalBridge {
  const isSoftwareGl = detectSoftwareWebGL();
  let graphicsQuality: GraphicsQuality = initialQuality;
  let simState: GameSimulationState = initialSim;
  let screenState: GameScreenState = initialScreen;
  let keyBindings: KeyBindings = initialBindings;
  let isMobileViewport = typeof window !== 'undefined' ? window.innerWidth < 1024 : false;
  let reducedShake = false;
  let dreadOverride: number | null = null;
  let activePattern: HudPatternId = 'triangle';
  let cachedDreadBase = computeDread(simState);
  let cachedMilestone = computeMilestoneChoreography(simState);
  let cachedGuidancePlan = computeGuidancePlan(simState);
  let lastShadowDread = -1;
  let cachedShadowCfg = computeShadowConfig(cachedDreadBase);
  let lastDsDreadQ = -1;
  let lastDsShadowLenQ = -1;
  let lastDsTreeMulQ = -1;
  let lastDsDreadOvrQ = -99;
  let lastDsCombatHitStop = -1;
  let lastDsCombatTraumaQ = -1;
  let lastDsCombatHits = -1;
  let lastDsCombatParries = -1;
  let lastPondDarkened: boolean | null = null;
  let lastDsNeighborSig = '';
  let lastDsPukhlyaSig = -1;
  let lastDsChickenTimerQ = -1;
  let lastDsChickenDay = -1;
  let lastDsChickenFrozen = false;
  let lastDsChickenSteps = false;
  let lastDsDay12TimeQ = -1;
  let lastDsDay12Y_Q = -999;
  let lastDsDay12Active = false;
  let lastDsDay12Vis = false;
  let lastDsGreenhouseQ = -1;
  let lastDsPosXQ = -99999;
  let lastDsPosZQ = -99999;
  let lastDsChordActive = false;
  const datasetCache: Record<string, string> = {};
  const setDatasetIfChanged = (key: string, value: string) => {
    if (datasetCache[key] !== value) {
      datasetCache[key] = value;
      document.body.dataset[key] = value;
    }
  };
  const deleteDatasetIfPresent = (key: string) => {
    if (key in datasetCache || key in document.body.dataset) {
      delete datasetCache[key];
      delete document.body.dataset[key];
    }
  };
  const lastWorldPrompt: WorldPromptData = { visible: false, screenX: -999, screenY: -999, label: '' };
  let lastMinimapNx = 99;
  let lastMinimapNz = 99;
  let lastMinimapDay = -1;
  let lastMinimapEmitTime = -1;
  const minimapRadius = 38;
  const _minimapScratch = { nx: 0, nz: 0 };
  const _slopeScratch = { forwardSlopePitch: 0, lateralRoll: 0 };
  const playerMinimapDot: MinimapDot = { id: 'player', nx: 0, nz: 0, kind: 'player' };
  const milaMinimapDot: MinimapDot = { id: 'mila', nx: 0, nz: 0, kind: 'mila' };
  const pukhlyaMinimapDot: MinimapDot = { id: 'pukhlya', nx: 0, nz: 0, kind: 'pukhlya' };
  const cellarMinimapDot: MinimapDot = {
    id: 'cellar',
    ...normalizeWorldToMinimap(-3.85, -8.0, minimapRadius),
    kind: 'cellar',
  };
  const minimapBasePool: MinimapDot[] = [
    playerMinimapDot,
    { id: 'plot_center', ...normalizeWorldToMinimap(-3.4, 2.0, minimapRadius), kind: 'plot' },
    { id: 'pond', ...normalizeWorldToMinimap(7.6, 4.6, minimapRadius), kind: 'pond' },
    { id: 'coop', ...normalizeWorldToMinimap(7.8, -2.5, minimapRadius), kind: 'coop' },
    milaMinimapDot,
    pukhlyaMinimapDot,
    { id: 'mailbox', ...normalizeWorldToMinimap(2.3, -2.5, minimapRadius), kind: 'mailbox' },
    { id: 'orchard', ...normalizeWorldToMinimap(ORCHARD_POS.x, ORCHARD_POS.z, minimapRadius), kind: 'landmark' },
    ...OUTER_LANDMARKS.map((lm) => ({
      id: lm.id,
      ...normalizeWorldToMinimap(lm.x, lm.z, minimapRadius),
      kind: 'landmark' as const,
    })),
  ];
  const minimapCellarPool: MinimapDot[] = [...minimapBasePool, cellarMinimapDot];

  // Cached terrain heights & slopes (recomputed only when XZ moves > 0.002m or yaw turns > 0.004rad)
  interface CharacterTerrainCache {
    groundX: number;
    groundZ: number;
    groundY: number;
    slopeX: number;
    slopeZ: number;
    slopeYaw: number;
    pitch: number;
    roll: number;
  }
  const createTerrainCache = (): CharacterTerrainCache => ({
    groundX: 1e9,
    groundZ: 1e9,
    groundY: 0,
    slopeX: 1e9,
    slopeZ: 1e9,
    slopeYaw: 1e9,
    pitch: 0,
    roll: 0,
  });
  let activeStreamedRegion: PlayableRegionHandle | null = null;
  const _regionColScratch = { x: 0, z: 0 };
  const regionMinimapPool: MinimapDot[] = [];
  let lastRegionMinimapEmit = -10;

  const sampleCachedGroundY = (cache: CharacterTerrainCache, x: number, z: number): number => {
    if (Math.abs(x - cache.groundX) > 0.002 || Math.abs(z - cache.groundZ) > 0.002) {
      cache.groundX = x;
      cache.groundZ = z;
      cache.groundY = activeStreamedRegion
        ? activeStreamedRegion.getTerrainHeight(x, z)
        : getMeadowTerrainHeight(x, z);
    }
    return cache.groundY;
  };
  const sampleCachedSlope = (cache: CharacterTerrainCache, x: number, z: number, yaw: number): CharacterTerrainCache => {
    if (
      Math.abs(x - cache.slopeX) > 0.002 ||
      Math.abs(z - cache.slopeZ) > 0.002 ||
      Math.abs(yaw - cache.slopeYaw) > 0.004
    ) {
      cache.slopeX = x;
      cache.slopeZ = z;
      cache.slopeYaw = yaw;
      const s = computeTerrainSlopeAngles(x, z, yaw, 0.45, _slopeScratch);
      cache.pitch = s.forwardSlopePitch;
      cache.roll = s.lateralRoll;
    }
    return cache;
  };
  const garrTerrainCache = createTerrainCache();
  const milaTerrainCache = createTerrainCache();
  const pukhlyaTerrainCache = createTerrainCache();
  let lastGarrMotionMode = '';
  let lastGarrMoveTag = '';
  let lastGarrMotionYQ = -99999;

  let lastStyledInteriorKey = '';
  let interiorStyleKey = '';
  let styleSnapshot: GameSimulationState | null = null;
  let styleRoom: InteriorId | null = null;
  let arith = getInteriorArithmetic(initialSim);
  let lastRoomX = NaN, lastRoomZ = NaN;
  let neighborWalkBy: {
    speaker: 'mila' | 'pukhlya';
    phase: 'approaching' | 'pausing' | 'returning';
    timer: number;
  } | null = null;
  let neighborHintWasVisible = false;
  let speakingNpcId: ActiveDialogue['speakerId'] | null = null;
  const windTimeUniform = { value: 0 };

  const attachWindSway = (mat: THREE.MeshStandardMaterial, swayAmp: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWindTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             float windSeed = float(gl_InstanceID) * 0.7;
           #else
             float windSeed = (modelMatrix[3][0] + modelMatrix[3][2]) * 0.45;
           #endif
           float swayFactor = clamp(position.y * 0.35, 0.0, 1.0);
           transformed.x += sin(uWindTime * 1.9 + position.z * 2.5 + windSeed) * ${swayAmp.toFixed(3)} * swayFactor;
           transformed.z += cos(uWindTime * 1.5 + position.x * 2.1 + windSeed * 0.8) * ${(swayAmp * 0.65).toFixed(3)} * swayFactor;`
        );
    };
  };

  // Renderer setup
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.83;
  renderer.setPixelRatio(isSoftwareGl ? .7 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra');
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const outdoorRoot = new THREE.Group();
  scene.add(outdoorRoot);
  // Physical road signposts on Quiet Meadow leading to R02 Old Village, R03 Great Forest & R04 Lake Country
  outdoorRoot.add(
    buildTransitionSignpost(-58, getMeadowTerrainHeight(-58, 8), 8, -Math.PI / 2, 0xffe49e)
  );
  outdoorRoot.add(
    buildTransitionSignpost(-28, getMeadowTerrainHeight(-28, -56), -56, 0, 0x9ce3b4)
  );
  outdoorRoot.add(
    buildTransitionSignpost(58, getMeadowTerrainHeight(58, 12), 12, Math.PI / 2, 0x8cd4f5)
  );
  outdoorRoot.add(
    buildTransitionSignpost(0, getMeadowTerrainHeight(0, 56), 56, Math.PI, 0xf2c98a)
  );
  outdoorRoot.add(
    buildTransitionSignpost(46, getMeadowTerrainHeight(46, -48), -48, Math.PI * 0.75, 0xd8a8f0)
  );

  let activeWorldState: GlobalWorldState = createInitialGlobalWorldState();
  const worldStreaming = new WorldStreamingController(scene);
  const r01AdoptedInstance = {
    regionId: 'R01_QUIET_MEADOW' as const,
    rootGroup: outdoorRoot,
    activeNpcIds: ['mila', 'pukhlya', 'watcher', 'seventh_hen'] as const,
    captureRuntimeSnapshot: () => ({ day: simState.day, dread: cachedDreadBase }),
  };
  worldStreaming.registerRegionFactory('R02_OLD_VILLAGE', createOldVillageRegion);
  worldStreaming.registerRegionFactory('R03_GREAT_FOREST', createGreatForestRegion);
  worldStreaming.registerRegionFactory('R04_LAKE_COUNTRY', createLakeCountryRegion);
  worldStreaming.registerRegionFactory('R05_OLD_HIGHWAY', createOldHighwayRegion);
  worldStreaming.registerRegionFactory('R06_ABANDONED_PARK', createAbandonedParkRegion);
  worldStreaming.registerRegionFactory('R07_NORTHERN_LANDS', createNorthernLandsRegion);
  worldStreaming.registerRegionFactory('R08_ROOT_GALLERY', createRootGalleryRegion);
  worldStreaming.adoptMountedRegion(r01AdoptedInstance);

  const r01TransitionInteractables: readonly RegionInteractable[] = [
    {
      id: 'tp_meadow_to_village',
      kind: 'transition',
      transitionId: 'tp_meadow_to_village',
      labelRu: 'Старая деревня — Бережки (R02)',
      labelEn: 'Old Village — Berezhki (R02)',
      x: -58,
      y: getMeadowTerrainHeight(-58, 8),
      z: 8,
      radius: 4.5,
    },
    {
      id: 'tp_meadow_to_forest',
      kind: 'transition',
      transitionId: 'tp_meadow_to_forest',
      labelRu: 'Большой лес — Шумящий Бор (R03)',
      labelEn: 'Great Forest — Whispering Pinewood (R03)',
      x: -28,
      y: getMeadowTerrainHeight(-28, -56),
      z: -56,
      radius: 4.5,
    },
    {
      id: 'tp_meadow_to_lake',
      kind: 'transition',
      transitionId: 'tp_meadow_to_lake',
      labelRu: 'Озёрный край — Зеркальные Плёсы (R04)',
      labelEn: 'Lake Country — Mirror Shallows (R04)',
      x: 58,
      y: getMeadowTerrainHeight(58, 12),
      z: 12,
      radius: 4.5,
    },
    {
      id: 'tp_meadow_to_highway',
      kind: 'transition',
      transitionId: 'tp_meadow_to_highway',
      labelRu: 'Старый тракт и Нижние Пасеки (R05)',
      labelEn: 'Old Highway & Lower Apiaries (R05)',
      x: 0,
      y: getMeadowTerrainHeight(0, 56),
      z: 56,
      radius: 4.5,
    },
    {
      id: 'tp_meadow_to_park',
      kind: 'transition',
      transitionId: 'tp_meadow_to_park',
      labelRu: 'Заброшенный парк — «Тихий Сквер» (R06)',
      labelEn: 'Abandoned Park — Quiet Square (R06)',
      x: 46,
      y: getMeadowTerrainHeight(46, -48),
      z: -48,
      radius: 4.5,
    },
  ];

  let transitionBusy = false;
  const applyRegionEntryTransform = (x: number, z: number, yaw: number) => {
    garrTerrainCache.groundX = 1e9;
    garrTerrainCache.groundZ = 1e9;
    const gy = activeStreamedRegion
      ? activeStreamedRegion.getTerrainHeight(x, z)
      : getMeadowTerrainHeight(x, z);
    garr.group.position.set(x, gy, z);
    garr.group.rotation.y = yaw;
    playerVelY = 0;
    isGrounded = true;
    const backX = -Math.sin(yaw) * 8.5;
    const backZ = -Math.cos(yaw) * 8.5;
    camera.position.set(x + backX, gy + 4.8, z + backZ);
    controls.target.set(x, gy + 1.35, z);
    controls.update();
    lastRegionMinimapEmit = -10;
    return gy;
  };

  const enterRegionInternal = async (
    targetRegionId: RegionId,
    arrival?: { x: number; y?: number; z: number; yaw?: number }
  ): Promise<boolean> => {
    if (transitionBusy) return false;
    transitionBusy = true;
    try {
      if (targetRegionId === 'R01_QUIET_MEADOW') {
        // Unload active streamed R02/R03 cleanly (disposing its GPU geometries & saving snapshot!)
        if (activeStreamedRegion) {
          const prevSnap = activeStreamedRegion.captureRuntimeSnapshot?.() ?? {};
          const prevId = activeStreamedRegion.regionId;
          activeWorldState = {
            ...activeWorldState,
            regions: {
              ...activeWorldState.regions,
              [prevId]: {
                ...activeWorldState.regions[prevId],
                runtimeSnapshot: {
                  ...activeWorldState.regions[prevId].runtimeSnapshot,
                  ...prevSnap,
                },
              },
            },
          };
          worldStreaming.adoptMountedRegion(r01AdoptedInstance);
          activeStreamedRegion = null;
        }
        outdoorRoot.visible = true;
        const ax = arrival?.x ?? 0;
        const az = arrival?.z ?? 2;
        const ayaw = arrival?.yaw ?? 0;
        if (arrival) {
          lastArrivalKey = `${simState.day}:${simState.phase}:playing`;
        }
        const gy = applyRegionEntryTransform(ax, az, ayaw);
        activeWorldState = {
          ...activeWorldState,
          currentRegion: 'R01_QUIET_MEADOW',
          playerPosition: { x: ax, y: gy, z: az },
          playerYaw: ayaw,
        };
        callbacksRef.current.onRegionTransitioned?.({
          regionId: 'R01_QUIET_MEADOW',
          world: activeWorldState,
          x: ax,
          y: gy,
          z: az,
          yaw: ayaw,
        });
        return true;
      }

      if (!worldStreaming.hasRegionFactory(targetRegionId)) {
        return false;
      }

      // Preserve Quiet Meadow cleanly in memory while streaming R02 or R03
      if (!activeStreamedRegion) {
        outdoorRoot.visible = false;
        // Detach R01 adoption safely without disposing Quiet Meadow's outdoorRoot!
        (worldStreaming as unknown as { activeInstance: unknown }).activeInstance = null;
      }

      const targetYaw = arrival?.yaw ?? 0;
      const res = await worldStreaming.loadRegion(
        targetRegionId,
        activeWorldState,
        arrival ? { position: { x: arrival.x, y: arrival.y ?? 0, z: arrival.z }, yaw: targetYaw } : undefined
      );

      if (!res.ok) {
        if (!activeStreamedRegion) {
          outdoorRoot.visible = true;
          worldStreaming.adoptMountedRegion(r01AdoptedInstance);
        }
        return false;
      }

      activeStreamedRegion = worldStreaming.getActiveInstance() as PlayableRegionHandle | null;
      activeWorldState = res.world;
      const defX =
        targetRegionId === 'R02_OLD_VILLAGE'
          ? -68
          : targetRegionId === 'R04_LAKE_COUNTRY'
            ? 69
            : targetRegionId === 'R05_OLD_HIGHWAY'
              ? 0
              : targetRegionId === 'R06_ABANDONED_PARK'
                ? 72
                : targetRegionId === 'R07_NORTHERN_LANDS'
                  ? 45
                  : targetRegionId === 'R08_ROOT_GALLERY'
                    ? 0
                    : -28;
      const defZ =
        targetRegionId === 'R02_OLD_VILLAGE'
          ? 8
          : targetRegionId === 'R04_LAKE_COUNTRY'
            ? 12
            : targetRegionId === 'R05_OLD_HIGHWAY'
              ? 70
              : targetRegionId === 'R06_ABANDONED_PARK'
                ? -164
                : targetRegionId === 'R07_NORTHERN_LANDS'
                  ? -680
                  : targetRegionId === 'R08_ROOT_GALLERY'
                    ? -8
                    : -68;
      const ax = arrival?.x ?? defX;
      const az = arrival?.z ?? defZ;
      const gy = applyRegionEntryTransform(ax, az, targetYaw);
      activeWorldState = {
        ...activeWorldState,
        currentRegion: targetRegionId,
        playerPosition: { x: ax, y: gy, z: az },
        playerYaw: targetYaw,
      };
      callbacksRef.current.onRegionTransitioned?.({
        regionId: targetRegionId,
        world: activeWorldState,
        x: ax,
        y: gy,
        z: az,
        yaw: targetYaw,
      });
      return true;
    } finally {
      transitionBusy = false;
    }
  };

  const transitionThroughGateInternal = async (transitionId: TransitionPointId): Promise<boolean> => {
    const tp = getTransitionPoint(transitionId);
    if (!tp) return false;
    const dest = getTransitionPoint(tp.targetTransitionId);
    const offsetX = dest ? Math.sin(dest.arrivalYaw) * 4.5 : 0;
    const offsetZ = dest ? Math.cos(dest.arrivalYaw) * 4.5 : 0;
    return enterRegionInternal(
      tp.toRegion,
      dest
        ? {
            x: dest.position.x + offsetX,
            y: dest.position.y,
            z: dest.position.z + offsetZ,
            yaw: dest.arrivalYaw,
          }
        : undefined
    );
  };

  const globalWin = window as unknown as {
    __SILENT_FARM_WORLD__?: () => Record<string, unknown>;
    __SILENT_FARM_DEBUG__?: Record<string, unknown>;
  };
  globalWin.__SILENT_FARM_WORLD__ = () => ({
    activeRegion: activeStreamedRegion?.regionId ?? 'R01_QUIET_MEADOW',
    registeredRegions: REGION_IDS.length,
    registeredNpcs: NPC_IDS.length,
    season: activeWorldState.time.season,
    minuteOfDay: activeWorldState.time.minuteOfDay,
    weather: activeWorldState.weather,
    rootMemoryPhase: activeWorldState.rootMemory.phase,
    driftLevel: activeWorldState.rootMemory.driftLevel,
    playerPos: {
      x: Math.round(garr.group.position.x * 10) / 10,
      y: Math.round(garr.group.position.y * 10) / 10,
      z: Math.round(garr.group.position.z * 10) / 10,
    },
    activeRegionInteractables: activeStreamedRegion
      ? activeStreamedRegion.getInteractables(activeWorldState).map((it) => ({
          id: it.id,
          kind: it.kind,
          x: Math.round(it.x * 10) / 10,
          z: Math.round(it.z * 10) / 10,
          npcId: it.npcId ?? null,
        }))
      : r01TransitionInteractables.map((it) => ({ id: it.id, kind: it.kind, x: it.x, z: it.z })),
    streaming: worldStreaming.getDiagnostics(),
    rendererInfo: {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    },
  });
  globalWin.__SILENT_FARM_DEBUG__ = {
    transitionThroughGate: transitionThroughGateInternal,
    enterRegion: enterRegionInternal,
    getWorldState: () => activeWorldState,
    teleportTo: (x: number, z: number, yaw = 0) => applyRegionEntryTransform(x, z, yaw),
    setCameraLook: (cx: number, cy: number, cz: number, tx: number, ty: number, tz: number) => {
      camera.position.set(cx, cy, cz);
      controls.target.set(tx, ty, tz);
      controls.update();
    },
    interactCurrent: () => triggerNearestInteractInternal(),
    profileDrawCalls: () => {
      const byTop: Record<string, { meshes: number; shadowCasters: number; instanced: number; hidden: number }> = {};
      const byMatType: Record<string, number> = {};
      const walk = (rootObj: THREE.Object3D, label: string) => {
        const stat = (byTop[label] ??= { meshes: 0, shadowCasters: 0, instanced: 0, hidden: 0 });
        rootObj.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          let vis = true;
          for (let p: THREE.Object3D | null = m; p; p = p.parent) {
            if (!p.visible) {
              vis = false;
              break;
            }
          }
          if (!vis) {
            stat.hidden++;
            return;
          }
          stat.meshes++;
          if (m.castShadow) stat.shadowCasters++;
          if ((m as THREE.InstancedMesh).isInstancedMesh) stat.instanced++;
          const mat = Array.isArray(m.material) ? m.material[0] : m.material;
          if (mat) {
            const key =
              mat.type +
              ((mat as THREE.MeshPhysicalMaterial).transmission > 0 ? ':transmission' : '');
            byMatType[key] = (byMatType[key] ?? 0) + 1;
          }
        });
      };
      scene.children.forEach((child, idx) => {
        if (child === outdoorRoot) {
          outdoorRoot.children.forEach((oc, oidx) => {
            walk(oc, `outdoor[${oidx}]:${oc.name || oc.type}`);
          });
        } else {
          walk(child, `scene[${idx}]:${child.name || child.type}`);
        }
      });
      const top = Object.entries(byTop)
        .filter(([, s]) => s.meshes > 0)
        .sort((a, b) => b[1].meshes + b[1].shadowCasters - (a[1].meshes + a[1].shadowCasters))
        .slice(0, 25);
      return {
        rendererInfo: {
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
        },
        shadowMapEnabled: renderer.shadowMap.enabled,
        byMatType,
        topContributors: top,
      };
    },
  };
  const skyColor = new THREE.Color(0xb8d4e3);
  scene.background = skyColor.clone();
  scene.fog = new THREE.FogExp2(0xb8d4e3, 0.0085);

  // Atmospheric Gradient SkyDome (Zenith <-> Horizon <-> Pastel Sun Glow matched seamlessly to FogExp2)
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color(0x7aa9cc) },
    uHorizonColor: { value: skyColor.clone() },
    uSunDir: { value: new THREE.Vector3(0.56, 0.42, 0.48).normalize() },
    uWarmBand: { value: 0.24 },
  };
  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uWarmBand;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.54));
        float horizonGlow = exp(-abs(d.y) * 8.5) * uWarmBand;
        float sunScatter = pow(max(0.0, dot(d, uSunDir)), 7.0) * (0.18 + uWarmBand * 0.45);
        col += vec3(0.96, 0.76, 0.48) * (horizonGlow + sunScatter);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(WORLD_BOUNDS.skyRadius, 24, 16), skyDomeMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  const freezeStaticMatrices = (root: THREE.Object3D) => {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      obj.matrixAutoUpdate = false;
    });
  };
  const freezeStaticExcept = (root: THREE.Object3D, dynamicSet: Set<THREE.Object3D>) => {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (obj === root) return;
      let isDynamicBranch = dynamicSet.has(obj);
      if (!isDynamicBranch) {
        let cur: THREE.Object3D | null = obj.parent;
        while (cur && cur !== root) {
          if (dynamicSet.has(cur)) {
            isDynamicBranch = true;
            break;
          }
          cur = cur.parent;
        }
      }
      if (!isDynamicBranch) {
        obj.matrixAutoUpdate = false;
      }
    });
  };
  const writeInstUniformMatrix = (
    arr: THREE.TypedArray,
    index: number,
    x: number,
    y: number,
    z: number,
    scale: number
  ) => {
    const o = index * 16;
    arr[o] = scale;
    arr[o + 1] = 0;
    arr[o + 2] = 0;
    arr[o + 3] = 0;
    arr[o + 4] = 0;
    arr[o + 5] = scale;
    arr[o + 6] = 0;
    arr[o + 7] = 0;
    arr[o + 8] = 0;
    arr[o + 9] = 0;
    arr[o + 10] = scale;
    arr[o + 11] = 0;
    arr[o + 12] = x;
    arr[o + 13] = y;
    arr[o + 14] = z;
    arr[o + 15] = 1;
  };

  // Studio environment reflections (RoomEnvironment PMREM — restrained intensity for matte watercolor depth)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = 0.28;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    46,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.1,
    320
  );
  if (initialScreen === 'title') {
    camera.position.set(1.52, 2.05, 4.95);
  } else {
    camera.position.set(0, 2.68, 4.45);
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  if (initialScreen === 'title') {
    controls.target.set(-0.68, 0.96, 1.88);
    controls.update();
  }
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.2;
  controls.maxDistance = 36;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.PAN,
    RIGHT: null as unknown as THREE.MOUSE,
  };

  // Real Loading Progress Tracker across Texture Cache -> KTX2 Support -> World Build -> Shader Compile
  const progressTracker = new AssetProgressTracker(5, (p) => {
    callbacksRef.current.onLoadProgress?.(p);
  });

  // OffscreenCanvas / ImageBitmap cached procedural PBR maps + Basis Universal KTX2Loader setup
  const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scans=applyScans(sharedTextureCache.acquireProceduralSetSync(maxAniso).textures,maxAniso);
  const tex=scans.textures;
  tex.grassBump.repeat.set(42, 42);
  progressTracker.advance('cache', 'PBR texture cache ready');

  const ktx2Pipeline = createKtx2Pipeline(renderer);
  progressTracker.advance('ktx2', ktx2Pipeline.supported ? 'KTX2 Basis pipeline ready' : 'Procedural PBR active');

  // Warm/Cool Lighting Rig (<= 3 shadow-capable lights, max 1 shadow caster)
  const hemiLight = new THREE.HemisphereLight(0xaad0ee, 0x3b3024, isSoftwareGl ? .92 : .46);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffddb0, 1.08);
  keyLight.position.set(16, 22, 12);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 80;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.014;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0x86a6e6, 0.28);
  rimLight.position.set(-14, 12, -16);
  scene.add(rimLight);

  const playerLantern = new THREE.PointLight(0xffc675, 0.38, 10, 2);
  playerLantern.position.set(0, 2.2, 0);
  scene.add(playerLantern);

  const porchLight = new THREE.PointLight(0xf5a94c, 0.52, 11, 2);
  porchLight.position.set(0, 3.1, -3.2);
  scene.add(porchLight);

  // Subtle God Rays light cones (High/Ultra only, non-glowing)
  const godRaysGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xf7d8a3,
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.0, 18, 14, 1, true), rayMat);
    cone.position.set(-4 + i * 5, 9, -2 + i * 2);
    cone.rotation.z = -0.22;
    godRaysGroup.add(cone);
  }
  outdoorRoot.add(godRaysGroup);

  // Terrain & Gravel Path (Expanded rolling countryside + flat central homestead)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xdbe6d5,
    map: tex.grassColor,
    normalMap: scans.groundNormal,
    normalScale: new THREE.Vector2(.6,.6),
    bumpScale: 0.055,
    roughness: 0.96,
    vertexColors: true,
  });
  const groundGeo = new THREE.PlaneGeometry(
    WORLD_BOUNDS.groundRadius * 2,
    WORLD_BOUNDS.groundRadius * 2,
    112,
    112
  );
  groundGeo.rotateX(-Math.PI / 2);
  const groundPos = groundGeo.attributes.position as THREE.BufferAttribute;
  const groundColors = new Float32Array(groundPos.count * 3);
  const _groundTintScratch: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < groundPos.count; i++) {
    const vx = groundPos.getX(i);
    const vz = groundPos.getZ(i);
    groundPos.setY(i, getMeadowTerrainHeight(vx, vz));
    computeMeadowGroundTint(vx, vz, _groundTintScratch);
    groundColors[i * 3] = _groundTintScratch[0];
    groundColors[i * 3 + 1] = _groundTintScratch[1];
    groundColors[i * 3 + 2] = _groundTintScratch[2];
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  outdoorRoot.add(ground);

  const pathMat = new THREE.MeshStandardMaterial({
    color: 0xd4cdc5,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mainPathGeo = new THREE.PlaneGeometry(2.6, 36);
  const pathUv = mainPathGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pathUv.count; i++) {
    pathUv.setY(i, pathUv.getY(i) * 12);
  }
  const mainPath = new THREE.Mesh(mainPathGeo, pathMat);
  mainPath.rotation.x = -Math.PI / 2;
  mainPath.position.set(0, 0.02, 12.5);
  mainPath.receiveShadow = true;
  outdoorRoot.add(mainPath);

  // Eastern Serpentine Meadow Brook water ribbon (extended south z: -40..48 + Cedar Cove basin)
  const brookGeo = new THREE.PlaneGeometry(3.8, 88, 8, 56);
  brookGeo.rotateX(-Math.PI / 2);
  brookGeo.translate(0, 0, 4);
  const brookPos = brookGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < brookPos.count; i++) {
    const bx = brookPos.getX(i);
    const bz = brookPos.getZ(i);
    brookPos.setX(i, bx + getEasternBrookCenterX(bz));
  }
  brookGeo.computeVertexNormals();
  const brookWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x4893a0,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.9,
  });
  brookWaterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         varying vec2 vBrookPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vBrookPos = position.xz;
         transformed.y += sin(position.x * 2.4 + position.z * 1.45 - uWindTime * 2.35) * cos(position.z * 0.85 - uWindTime * 1.6) * 0.011;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         varying vec2 vBrookPos;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float flowWave = pow(max(0.0, sin(vBrookPos.x * 3.1 + sin(vBrookPos.y * 0.25) * 2.0 + vBrookPos.y * 1.9 - uWindTime * 2.8)), 5.0);
         float bankGlint = pow(max(0.0, cos(vBrookPos.x * 4.5 - uWindTime * 1.7) * sin(vBrookPos.y * 2.4 - uWindTime * 3.2)), 4.0);
         float sunRibbon = pow(max(0.0, sin(vBrookPos.x * 1.8 - vBrookPos.y * 2.6 + uWindTime * 1.4)), 7.0);
         totalEmissiveRadiance += vec3(0.11, 0.20, 0.23) * flowWave + vec3(0.13, 0.19, 0.21) * bankGlint * 0.55 + vec3(0.18, 0.21, 0.19) * sunRibbon * 0.35;`
      );
  };
  const brookMesh = new THREE.Mesh(brookGeo, brookWaterMat);
  brookMesh.position.y = -0.18;
  brookMesh.receiveShadow = true;
  outdoorRoot.add(brookMesh);

  const coveWaterGeo = new THREE.CircleGeometry(7.0, 24);
  coveWaterGeo.rotateX(-Math.PI / 2);
  const coveWaterMesh = new THREE.Mesh(coveWaterGeo, brookWaterMat);
  coveWaterMesh.position.set(40.2, -0.18, 36.5);
  coveWaterMesh.receiveShadow = true;
  outdoorRoot.add(coveWaterMesh);

  // Optimization: 3-Tier LOD Trees (Close / Mid / Distant) + Expanded Countryside Treeline & Orchard
  const treeCount = 96;
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.9,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x4b744d, roughness: 0.86 });
  const canopyCrownMat = new THREE.MeshStandardMaterial({ color: 0x588456, roughness: 0.84 });
  attachWindSway(canopyMat, 0.026);
  attachWindSway(canopyCrownMat, 0.032);

  const trunkGeoHi = new THREE.CylinderGeometry(0.19, 0.34, 2.45, 12);
  trunkGeoHi.translate(0, 1.22, 0);
  const rootGeoHi = new THREE.ConeGeometry(0.15, 0.55, 6);
  const branchGeoHi = new THREE.CylinderGeometry(0.055, 0.095, 1.15, 7);
  const tier1Geo = new THREE.ConeGeometry(1.65, 2.15, 12);
  tier1Geo.translate(0, 2.55, 0);
  const tier2Geo = new THREE.ConeGeometry(1.28, 1.95, 12);
  tier2Geo.translate(0, 3.55, 0);
  const tier3Geo = new THREE.ConeGeometry(0.84, 1.45, 10);
  tier3Geo.translate(0, 4.45, 0);

  const trunkGeoMid = new THREE.CylinderGeometry(0.21, 0.32, 2.35, 7);
  trunkGeoMid.translate(0, 1.17, 0);
  const canopyGeoMid1 = new THREE.ConeGeometry(1.55, 2.2, 7);
  canopyGeoMid1.translate(0, 2.65, 0);
  const canopyGeoMid2 = new THREE.ConeGeometry(1.1, 1.8, 7);
  canopyGeoMid2.translate(0, 3.85, 0);

  const trunkGeoLo = new THREE.CylinderGeometry(0.24, 0.32, 2.3, 4);
  trunkGeoLo.translate(0, 1.15, 0);
  const canopyGeoLo = new THREE.ConeGeometry(1.45, 3.4, 4);
  canopyGeoLo.translate(0, 3.3, 0);

  interface DirectionalShadowCaster {
    instanceIdx: number;
    sourceGroup: THREE.Object3D;
    baseWidth: number;
    baseLength: number;
    isTree: boolean;
    isPlayer: boolean;
    curDirX: number;
    curDirZ: number;
    groundY: number;
    lastOx: number;
    lastOz: number;
    lastLenMul: number;
    lastRotY: number;
  }
  const shadowCasters: DirectionalShadowCaster[] = [];
  const dirShadowGeo = new THREE.PlaneGeometry(1, 1);
  dirShadowGeo.rotateX(-Math.PI / 2);
  dirShadowGeo.translate(0, 0, 0.5);
  const dirShadowMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    color: 0x0f0d1c,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const MAX_DIR_SHADOWS = 160;
  const dirShadowInst = new THREE.InstancedMesh(dirShadowGeo, dirShadowMat, MAX_DIR_SHADOWS);
  dirShadowInst.count = 0;
  dirShadowInst.frustumCulled = false;
  outdoorRoot.add(dirShadowInst);
  const _dsPos = new THREE.Vector3();
  const _dsQuat = new THREE.Quaternion();
  const _dsScale = new THREE.Vector3();
  const _dsMat = new THREE.Matrix4();
  const _dsUp = new THREE.Vector3(0, 1, 0);
  const registerShadowCaster = (
    sourceGroup: THREE.Object3D,
    baseWidth: number,
    baseLength: number,
    isTree = false,
    isPlayer = false
  ) => {
    const instanceIdx = shadowCasters.length;
    if (instanceIdx >= MAX_DIR_SHADOWS) return;
    const ox = sourceGroup.position.x;
    const oz = sourceGroup.position.z;
    const baseGroundY = getMeadowTerrainHeight(ox, oz);
    const rotY = Math.atan2(-0.7, -0.7);
    _dsPos.set(ox, baseGroundY + 0.015, oz);
    _dsQuat.setFromAxisAngle(_dsUp, rotY);
    _dsScale.set(baseWidth, 1, baseLength);
    _dsMat.compose(_dsPos, _dsQuat, _dsScale);
    dirShadowInst.setMatrixAt(instanceIdx, _dsMat);
    dirShadowInst.count = instanceIdx + 1;
    dirShadowInst.instanceMatrix.needsUpdate = true;
    shadowCasters.push({
      instanceIdx,
      sourceGroup,
      baseWidth,
      baseLength,
      isTree,
      isPlayer,
      curDirX: -0.7,
      curDirZ: -0.7,
      groundY: baseGroundY,
      lastOx: ox,
      lastOz: oz,
      lastLenMul: -1,
      lastRotY: rotY,
    });
  };

  // Primitive low-poly ConeGeometry pine LODs removed — realistic `/valley/forest.webp` northern pine forest
  // and lush meadow foliage are provided cleanly by `livingValley()`.
  const treesGroup = new THREE.Group();
  outdoorRoot.add(treesGroup);

  // Northeastern Blossom Apple Orchard at ORCHARD_POS (28, -26)
  const orchardGroup = new THREE.Group();
  const orchardCanopyMat = new THREE.MeshStandardMaterial({ color: 0x5c854e, roughness: 0.84 });
  attachWindSway(orchardCanopyMat, 0.022);
  const appleMat = new THREE.MeshPhysicalMaterial({ color: 0xd95663, roughness: 0.35, clearcoat: 0.35 });
  const blossomMat = new THREE.MeshPhysicalMaterial({ color: 0xf6d5df, roughness: 0.45, sheen: 0.45 });
  const orchardCrownGeo = new THREE.DodecahedronGeometry(1.22, 1);
  const orchardForkGeo = new THREE.CylinderGeometry(0.055, 0.085, 0.85, 6);
  const appleGeo = new THREE.SphereGeometry(0.085, 7, 6);
  const blossomGeo = new THREE.DodecahedronGeometry(0.08, 0);
  const orchardOffsets: Array<[number, number]> = [
    [-3.6, -2.4],
    [0.2, -3.2],
    [3.8, -1.8],
    [-2.8, 1.8],
    [1.6, 2.2],
  ];
  orchardOffsets.forEach(([ox, oz], oi) => {
    const ax = ORCHARD_POS.x + ox;
    const az = ORCHARD_POS.z + oz;
    const ay = getMeadowTerrainHeight(ax, az);
    const tree = new THREE.Group();
    tree.position.set(ax, ay, az);
    tree.rotation.y = oi * 1.1;
    const tr = new THREE.Mesh(trunkGeoMid, trunkMat);
    tr.scale.set(0.85, 0.72, 0.85);
    tr.castShadow = true;
    const fork1 = new THREE.Mesh(orchardForkGeo, trunkMat);
    fork1.position.set(-0.28, 1.48, 0.1);
    fork1.rotation.z = 0.58;
    const fork2 = new THREE.Mesh(orchardForkGeo, trunkMat);
    fork2.position.set(0.26, 1.54, -0.12);
    fork2.rotation.z = -0.52;
    const cr = new THREE.Mesh(orchardCrownGeo, orchardCanopyMat);
    cr.position.y = 2.35;
    cr.scale.set(1.12, 0.86, 1.05);
    cr.castShadow = true;
    tree.add(tr, fork1, fork2, cr);
    for (let ai = 0; ai < 4; ai++) {
      const ang = (ai / 4) * Math.PI * 2 + oi * 0.5;
      const ap = new THREE.Mesh(appleGeo, appleMat);
      ap.position.set(Math.cos(ang) * 0.92, 2.1 + (ai % 2) * 0.35, Math.sin(ang) * 0.86);
      const bl = new THREE.Mesh(blossomGeo, blossomMat);
      bl.position.set(Math.cos(ang + 0.75) * 1.02, 2.48 + (ai % 2) * 0.28, Math.sin(ang + 0.75) * 0.94);
      tree.add(ap, bl);
    }
    orchardGroup.add(tree);
    registerShadowCaster(tree, 2.2, 2.8, true, false);
  });
  outdoorRoot.add(orchardGroup);

  // InstancedMesh Split-Rail Fence + Finial Caps along expanded outer pasture
  const fenceCount = 44;
  const fencePostGeo = new THREE.BoxGeometry(0.14, 1.05, 0.14);
  fencePostGeo.translate(0, 0.525, 0);
  const fenceRailGeo = new THREE.BoxGeometry(2.35, 0.11, 0.08);
  const fenceCapGeo = new THREE.ConeGeometry(0.13, 0.14, 4);
  fenceCapGeo.rotateY(Math.PI / 4);
  const fencePostInst = new THREE.InstancedMesh(fencePostGeo, trunkMat, fenceCount);
  const fenceRailInst = new THREE.InstancedMesh(fenceRailGeo, trunkMat, fenceCount);
  const fenceCapInst = new THREE.InstancedMesh(
    fenceCapGeo,
    new THREE.MeshStandardMaterial({ color: 0x5c4028, normalMap: tex.woodNormal, roughness: 0.78 }),
    fenceCount
  );
  fencePostInst.castShadow = true;
  fenceRailInst.castShadow = true;
  let fIdx = 0;
  for (let i = 0; i < fenceCount; i++) {
    const a = (i / fenceCount) * Math.PI * 2;
    const fx = Math.cos(a) * 27.5;
    const fz = Math.sin(a) * 26.5;
    const fy = getMeadowTerrainHeight(fx, fz);
    if ((Math.abs(fx) < 3.6 && fz > 18) || isInMeadowWater(fx, fz)) {
      _scale.set(0, 0, 0);
    } else {
      _scale.set(1, 1, 1);
    }
    _euler.set(0, -a + Math.PI / 2, 0);
    _quat.setFromEuler(_euler);
    _v1.set(fx, fy, fz);
    _mat4.compose(_v1, _quat, _scale);
    fencePostInst.setMatrixAt(fIdx, _mat4);
    _v1.set(fx, fy + 1.11, fz);
    _mat4.compose(_v1, _quat, _scale);
    fenceCapInst.setMatrixAt(fIdx, _mat4);
    _v1.set(fx, fy + 0.65, fz);
    _mat4.compose(_v1, _quat, _scale);
    fenceRailInst.setMatrixAt(fIdx, _mat4);
    fIdx++;
  }
  fencePostInst.instanceMatrix.needsUpdate = true;
  fenceRailInst.instanceMatrix.needsUpdate = true;
  fenceCapInst.instanceMatrix.needsUpdate = true;
  fencePostInst.computeBoundingSphere();
  fenceRailInst.computeBoundingSphere();
  fenceCapInst.computeBoundingSphere();
  outdoorRoot.add(fencePostInst, fenceRailInst, fenceCapInst);

  // Instanced Grass Tufts & Meadow Wildflowers across expanded pasture (zero-map batching)
  const grassCount = 460;
  const bladeGeo = new THREE.ConeGeometry(0.012, 0.28, 4);
  bladeGeo.translate(0, 0.14, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x557f45, roughness: 0.9 });
  attachWindSway(bladeMat, 0.045);
  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  for (let i = 0; i < grassCount; i++) {
    let gx = 0;
    let gz = 0;
    if (i < 332) {
      const r = 3.5 + ((i * 29) % 540) / 10;
      const a = i * 2.39996;
      gx = Math.cos(a) * r;
      gz = Math.sin(a) * r;
    } else {
      const outerIdx = i - 332;
      const spot = outerIdx % (OUTER_LANDMARKS.length + 2);
      const a = outerIdx * 2.13;
      if (spot < OUTER_LANDMARKS.length) {
        const lm = OUTER_LANDMARKS[spot];
        const rad = lm.padRadius * 0.55 + (outerIdx % 7) * 0.65;
        gx = lm.x + Math.cos(a) * rad;
        gz = lm.z + Math.sin(a) * rad;
      } else if (spot === OUTER_LANDMARKS.length) {
        const rad = 2.6 + (outerIdx % 6) * 0.72;
        gx = ORCHARD_POS.x + Math.cos(a) * rad;
        gz = ORCHARD_POS.z + Math.sin(a) * rad;
      } else {
        const bz = -24 + ((outerIdx * 3.1) % 60);
        const side = outerIdx % 2 === 0 ? -1 : 1;
        gx = getEasternBrookCenterX(bz) + side * (2.3 + (outerIdx % 4) * 0.45);
        gz = bz;
      }
    }
    const gy = getMeadowTerrainHeight(gx, gz);
    const onPath = Math.abs(gx) < 1.55 && gz > -5.5 && gz < 26;
    const inWater = isInMeadowWater(gx, gz);
    _v1.set(gx, gy, gz);
    _euler.set(((i % 3) - 1) * 0.12, i * 1.31, 0);
    _quat.setFromEuler(_euler);
    const sc = onPath || inWater ? 0 : 0.75 + (i % 5) * 0.12;
    _scale.set(sc, sc, sc);
    _mat4.compose(_v1, _quat, _scale);
    grassInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.28 + (i % 5) * 0.01, 0.34, 0.44 + (i % 3) * 0.04);
    grassInst.setColorAt(i, _color);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  outdoorRoot.add(grassInst);

  const flowerCount = 128;
  const flowerGeo = new THREE.DodecahedronGeometry(0.075, 0);
  flowerGeo.translate(0, 0.12, 0);
  const flowerMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.52, sheen: 0.45, clearcoat: 0.22 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  for (let i = 0; i < flowerCount; i++) {
    let fx = 0;
    let fz = 0;
    if (i < 90) {
      const r = 4.2 + ((i * 37) % 520) / 10;
      const a = i * 1.93;
      fx = Math.cos(a) * r;
      fz = Math.sin(a) * r;
    } else {
      const outerIdx = i - 90;
      const spot = outerIdx % (OUTER_LANDMARKS.length + 2);
      const a = outerIdx * 1.77;
      if (spot < OUTER_LANDMARKS.length) {
        const lm = OUTER_LANDMARKS[spot];
        const rad = lm.padRadius * 0.58 + (outerIdx % 5) * 0.55;
        fx = lm.x + Math.cos(a) * rad;
        fz = lm.z + Math.sin(a) * rad;
      } else if (spot === OUTER_LANDMARKS.length) {
        const rad = 2.8 + (outerIdx % 5) * 0.7;
        fx = ORCHARD_POS.x + Math.cos(a) * rad;
        fz = ORCHARD_POS.z + Math.sin(a) * rad;
      } else {
        const bz = -20 + ((outerIdx * 3.7) % 54);
        fx = getEasternBrookCenterX(bz) + (outerIdx % 2 === 0 ? -2.45 : 2.45);
        fz = bz;
      }
    }
    const fy = getMeadowTerrainHeight(fx, fz);
    _v1.set(fx, fy, fz);
    _euler.set(((i % 3) - 1) * 0.14, i * 1.15, ((i % 4) - 1.5) * 0.1);
    _quat.setFromEuler(_euler);
    const fsc = isInMeadowWater(fx, fz) ? 0 : 0.8 + (i % 4) * 0.15;
    _scale.setScalar(fsc);
    _mat4.compose(_v1, _quat, _scale);
    flowerInst.setMatrixAt(i, _mat4);
    _color.setHex(
      i % 4 === 0 ? 0xd98aa0 : i % 4 === 1 ? 0xe0c888 : i % 4 === 2 ? 0xb8a6d9 : 0x99bcd4
    );
    flowerInst.setColorAt(i, _color);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  outdoorRoot.add(flowerInst);
  const garden = trailGarden(tex, getMeadowTerrainHeight);
  outdoorRoot.add(garden.root);

  // Instanced Pond Reeds + Velvet Cattails & Lily Pads around Pond [7.6, 0, 4.6]
  const isNearPondPier = (x: number, z: number) => Math.abs(x - 7.6) < 1.28 && z > 5.42 && z < 9.15;
  const reedCount = 42;
  const reedGeo = new THREE.CylinderGeometry(0.018, 0.032, 0.95, 5);
  reedGeo.translate(0, 0.47, 0);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  attachWindSway(reedMat, 0.055);
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  const cattailCount = Math.ceil(reedCount / 2);
  const cattailGeo = new THREE.CylinderGeometry(0.034, 0.032, 0.19, 6);
  cattailGeo.translate(0, 0.84, 0);
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x523120, roughness: 0.92 });
  attachWindSway(cattailMat, 0.055);
  const cattailInst = new THREE.InstancedMesh(cattailGeo, cattailMat, cattailCount);
  let cattailIdx = 0;
  for (let i = 0; i < reedCount; i++) {
    let a = (i / reedCount) * Math.PI * 1.45 - 0.85;
    let rx = 7.6 + Math.cos(a) * (3.65 + (i % 3) * 0.25);
    let rz = 4.6 + Math.sin(a) * (2.85 + (i % 2) * 0.2);
    if (isNearPondPier(rx, rz)) {
      a = a < Math.PI / 2 ? 0.96 - (i % 4) * 0.09 : 2.18 + (i % 4) * 0.09;
      rx = 7.6 + Math.cos(a) * (3.72 + (i % 3) * 0.22);
      rz = 4.6 + Math.sin(a) * (2.9 + (i % 2) * 0.18);
    }
    _v1.set(rx, 0, rz);
    _euler.set(((i % 3) - 1) * 0.08, a, ((i % 2) - 0.5) * 0.1);
    _quat.setFromEuler(_euler);
    const rScale = 0.8 + (i % 4) * 0.14;
    _scale.setScalar(rScale);
    _mat4.compose(_v1, _quat, _scale);
    reedInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.28 + (i % 5) * 0.015, 0.34, 0.31 + (i % 4) * 0.04);
    reedInst.setColorAt(i, _color);
    if (i % 2 === 0 && cattailIdx < cattailCount) {
      cattailInst.setMatrixAt(cattailIdx++, _mat4);
    }
  }
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
  reedInst.computeBoundingSphere();
  cattailInst.instanceMatrix.needsUpdate = true;
  cattailInst.computeBoundingSphere();
  outdoorRoot.add(reedInst, cattailInst);

  // Instanced Path Border Cobbles, Outer Brook Rocks & Meadow Ferns (1 draw call each, per-instance HSL tint)
  const pebbleCount = 72;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.13, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.9,
  });
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  pebbleInst.receiveShadow = true;
  for (let i = 0; i < pebbleCount; i++) {
    let px = 0;
    let pz = 0;
    if (i < 42) {
      const side = i % 2 === 0 ? -1 : 1;
      px = side * (1.32 + ((i * 13) % 10) * 0.03);
      pz = -4.0 + (i / 42) * 22.8;
    } else if (i < 60) {
      let a = ((i - 42) / 18) * Math.PI * 2;
      px = 7.6 + Math.cos(a) * (3.85 + (i % 3) * 0.18);
      pz = 4.6 + Math.sin(a) * (3.05 + (i % 2) * 0.16);
      if (isNearPondPier(px, pz)) {
        a = a < Math.PI / 2 ? a - 0.44 : a + 0.44;
        px = 7.6 + Math.cos(a) * (3.92 + (i % 3) * 0.18);
        pz = 4.6 + Math.sin(a) * (3.1 + (i % 2) * 0.16);
      }
    } else {
      const outerIdx = i - 60;
      if (outerIdx < 6) {
        const bz = -8 + outerIdx * 6.5;
        px = getEasternBrookCenterX(bz) + (outerIdx % 2 === 0 ? -2.15 : 2.15);
        pz = bz;
      } else {
        const lm = OUTER_LANDMARKS[outerIdx % 2 === 0 ? 1 : 3];
        const a = outerIdx * 1.4;
        px = lm.x + Math.cos(a) * 2.4;
        pz = lm.z + Math.sin(a) * 2.4;
      }
    }
    const py = getMeadowTerrainHeight(px, pz) + 0.025;
    _v1.set(px, py, pz);
    _euler.set(((i % 5) - 2) * 0.14, i * 1.1, ((i % 3) - 1) * 0.1);
    _quat.setFromEuler(_euler);
    const sx = 0.7 + (i % 4) * 0.2;
    _scale.set(sx, 0.34 + (i % 3) * 0.07, sx * 0.85);
    _mat4.compose(_v1, _quat, _scale);
    pebbleInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.08 + (i % 4) * 0.015, 0.14, 0.27 + (i % 5) * 0.032);
    pebbleInst.setColorAt(i, _color);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.computeBoundingSphere();
  outdoorRoot.add(pebbleInst);

  const fernCount = 48;
  const fernGeo = new THREE.BoxGeometry(0.08, 0.36, 0.025);
  fernGeo.translate(0, 0.18, 0);
  const fernMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  attachWindSway(fernMat, 0.038);
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  for (let i = 0; i < fernCount; i++) {
    const cluster = i % 3;
    const base = cluster === 0 ? [-11.8, -6.2] : cluster === 1 ? [12.4, 1.5] : [-9.8, 2.2];
    const a = i * 1.73;
    const rad = 1.1 + (i % 5) * 0.45;
    const fx = base[0] + Math.cos(a) * rad;
    const fz = base[1] + Math.sin(a) * rad;
    const inPond = Math.hypot((fx - 7.6) / 4.2, (fz - 4.6) / 3.4) < 1.05;
    _v1.set(fx, 0, fz);
    _euler.set(0.45 + (i % 3) * 0.12, a, ((i % 4) - 1.5) * 0.15);
    _quat.setFromEuler(_euler);
    const fsc = inPond ? 0 : 0.75 + (i % 4) * 0.15;
    _scale.set(fsc * 1.25, fsc, fsc);
    _mat4.compose(_v1, _quat, _scale);
    fernInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.30 + (i % 4) * 0.012, 0.42, 0.18 + (i % 3) * 0.03);
    fernInst.setColorAt(i, _color);
  }
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  fernInst.computeBoundingSphere();
  outdoorRoot.add(fernInst);

  // Proposal #2: Batched InstancedMesh Meadow Clover Cushions (1 draw call, frozen static transforms)
  const cloverCount = 96;
  const cloverGeo = new THREE.DodecahedronGeometry(0.14, 0);
  cloverGeo.scale(1.35, 0.35, 1.2);
  cloverGeo.translate(0, 0.04, 0);
  const cloverMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.78, sheen: 0.35 });
  const cloverInst = new THREE.InstancedMesh(cloverGeo, cloverMat, cloverCount);
  cloverInst.receiveShadow = true;
  for (let i = 0; i < cloverCount; i++) {
    let cx = 0;
    let cz = 0;
    if (i < 62) {
      const rad = 3.2 + ((i * 23) % 135) / 10;
      const ang = i * 2.17;
      cx = Math.cos(ang) * rad;
      cz = Math.sin(ang) * rad;
    } else {
      const outerIdx = i - 62;
      const spot = outerIdx % 5;
      const ang = outerIdx * 1.95;
      if (spot < OUTER_LANDMARKS.length) {
        const lm = OUTER_LANDMARKS[spot];
        const rad = lm.padRadius * 0.48 + (outerIdx % 4) * 0.6;
        cx = lm.x + Math.cos(ang) * rad;
        cz = lm.z + Math.sin(ang) * rad;
      } else {
        const rad = 2.5 + (outerIdx % 5) * 0.65;
        cx = ORCHARD_POS.x + Math.cos(ang) * rad;
        cz = ORCHARD_POS.z + Math.sin(ang) * rad;
      }
    }
    const cy = getMeadowTerrainHeight(cx, cz);
    const onPath = Math.abs(cx) < 1.75 && cz > -5.5 && cz < 26;
    const inWater = isInMeadowWater(cx, cz);
    const inBed = cx > -6.8 && cx < -1.4 && cz > 0.2 && cz < 8.6;
    _v1.set(cx, cy, cz);
    _euler.set(0, i * 2.17, 0);
    _quat.setFromEuler(_euler);
    const csc = onPath || inWater || inBed ? 0 : 0.78 + (i % 4) * 0.16;
    _scale.set(csc, csc, csc);
    _mat4.compose(_v1, _quat, _scale);
    cloverInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.31 + (i % 3) * 0.018, 0.32, 0.34 + (i % 4) * 0.035);
    cloverInst.setColorAt(i, _color);
  }
  cloverInst.instanceMatrix.needsUpdate = true;
  if (cloverInst.instanceColor) cloverInst.instanceColor.needsUpdate = true;
  cloverInst.computeBoundingSphere();
  outdoorRoot.add(cloverInst);

  // Day 4+ Soft-Sky Long Ground Cloud Shadows
  const cloudShadowsGroup = new THREE.Group();
  const cloudShadowMat = new THREE.MeshBasicMaterial({
    color: 0x1e2030,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 22), cloudShadowMat);
    cs.rotation.x = -Math.PI / 2;
    cs.rotation.z = 0.25;
    cs.position.set(-10 + i * 10, 0.02, -2 + i * 3);
    cloudShadowsGroup.add(cs);
  }
  cloudShadowsGroup.visible = false;
  outdoorRoot.add(cloudShadowsGroup);

  // Pooled Dust / Spores (deep warm amber, never chalky)
  const sporeCount = 64;
  const sporeGeo = new THREE.SphereGeometry(0.042, 6, 6);
  const sporeMat = new THREE.MeshBasicMaterial({ color: 0xc78f3a, transparent: true, opacity: 0.5 });
  const sporeInst = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  const sporeData = Array.from({ length: sporeCount }, (_, i) => ({
    x: Math.sin(i * 12.3) * 14,
    y: 0.6 + (i % 9) * 0.45,
    z: Math.cos(i * 7.7) * 14,
    phase: i * 0.4,
  }));
  sporeInst.frustumCulled = false;
  outdoorRoot.add(sporeInst);

  // Proposal #2: Batched InstancedMesh Drifting Meadow Blossom Petals (1 draw call, zero-GC animation)
  const petalCount = 32;
  const petalGeo = new THREE.PlaneGeometry(0.11, 0.065);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalData = Array.from({ length: petalCount }, (_, i) => ({
    x: Math.sin(i * 5.7) * 14.5,
    y: 1.2 + (i % 7) * 0.48,
    z: Math.cos(i * 4.3) * 14.5,
    phase: i * 0.65,
    speed: 0.35 + (i % 4) * 0.12,
  }));
  for (let i = 0; i < petalCount; i++) {
    _color.setHex(i % 3 === 0 ? 0xf2b5c4 : i % 3 === 1 ? 0xefe3cb : 0xc2d4a5);
    petalInst.setColorAt(i, _color);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.frustumCulled = false;
  outdoorRoot.add(petalInst);

  // Expansion 4: Zero-GC Instanced Winter Frost Crystalline Snowfall
  const snowCount = 64;
  const snowGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.018, 6);
  const snowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
  });
  const snowInst = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
  const snowData = Array.from({ length: snowCount }, (_, i) => {
    _color.setHex(i % 3 === 0 ? 0xf6fbff : i % 3 === 1 ? 0xe0f0ff : 0xcce6ff);
    snowInst.setColorAt(i, _color);
    return {
      x: Math.sin(i * 6.9) * 16.5,
      y: 1.5 + (i % 9) * 0.62,
      z: Math.cos(i * 5.1) * 16.5,
      phase: i * 0.55,
      speed: 0.45 + (i % 5) * 0.14,
    };
  });
  if (snowInst.instanceColor) snowInst.instanceColor.needsUpdate = true;
  snowInst.frustumCulled = false;
  snowInst.visible = false;
  outdoorRoot.add(snowInst);

  // Proposal #1 (Visuals): Instanced Warm Chimney Smoke Plumes (Farmhouse & Pukhlya Chimneys)
  const smokeCount = 24;
  const smokeGeo = new THREE.SphereGeometry(0.18, 7, 6);
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0xeae1d3,
    roughness: 0.96,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
  const smokeData = Array.from({ length: smokeCount }, (_, i) => ({
    chimney: i < 16 ? 0 : 1,
    phase: (i / smokeCount) * 6.0,
    driftAngle: i * 1.37,
  }));
  smokeInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(8.5, 6.5, -8.5), 11.5);
  outdoorRoot.add(smokeInst);

  // Evening/Dread Sculpted Twin-Wing Lantern Moths (near Garr's lantern & porch)
  const mothCount = 14;
  const mothGeo = new THREE.BufferGeometry();
  mothGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0, -0.025, 0, 0, 0.028, 0.058, 0.024, -0.008,
        0, 0, 0.028, 0.044, 0.018, 0.032, 0.058, 0.024, -0.008,
        0, 0, -0.025, -0.058, 0.024, -0.008, 0, 0, 0.028,
        0, 0, 0.028, -0.058, 0.024, -0.008, -0.044, 0.018, 0.032,
      ]),
      3
    )
  );
  mothGeo.computeVertexNormals();
  const mothMat = new THREE.MeshBasicMaterial({
    color: 0xf7e3be,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
  });
  const mothInst = new THREE.InstancedMesh(mothGeo, mothMat, mothCount);
  const mothData = Array.from({ length: mothCount }, (_, i) => ({
    anchorPorch: i >= 8,
    radius: 0.42 + (i % 4) * 0.16,
    speed: 2.6 + (i % 5) * 0.45,
    phase: i * 0.92,
  }));
  mothInst.frustumCulled = false;
  outdoorRoot.add(mothInst);

  // Outer Brook, Cedar Cove & Watch Ridge Golden Fireflies (single InstancedMesh additive glow, zero extra lights)
  const fireflyCount = 22;
  const fireflyGeo = new THREE.SphereGeometry(0.052, 6, 5);
  const fireflyMat = new THREE.MeshBasicMaterial({
    color: 0xffdf85,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflyInst = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  const fireflyAnchors = Array.from({ length: fireflyCount }, (_, i) => {
    let x = 0;
    let relY = 0;
    let z = 0;
    let phase = 0;
    let speed = 1.3;
    if (i < 8) {
      const a = (i / 8) * Math.PI * 2;
      x = 38.5 + Math.cos(a) * 4.2;
      relY = 0.7 + (i % 3) * 0.35;
      z = 36.5 + Math.sin(a) * 4.2;
      phase = i * 0.85;
      speed = 1.4 + (i % 3) * 0.35;
    } else if (i < 15) {
      const bz = -18 + (i - 8) * 7.5;
      x = getEasternBrookCenterX(bz) + (i % 2 === 0 ? -1.4 : 1.4);
      relY = 0.55 + (i % 3) * 0.32;
      z = bz;
      phase = i * 1.12;
      speed = 1.3 + (i % 4) * 0.28;
    } else {
      const ang = (i - 15) * 0.92;
      x = (i % 2 === 0 ? -46.0 : ORCHARD_POS.x) + Math.cos(ang) * 3.8;
      relY = 1.15 + (i % 3) * 0.35;
      z = (i % 2 === 0 ? -16.0 : ORCHARD_POS.z) + Math.sin(ang) * 3.8;
      phase = i * 0.74;
      speed = 1.2 + (i % 3) * 0.3;
    }
    return {
      x,
      baseY: relY + getMeadowTerrainHeight(x, z),
      z,
      phase,
      speed,
    };
  });
  fireflyInst.frustumCulled = false;
  fireflyInst.visible = false;
  outdoorRoot.add(fireflyInst);

  // Farmhouse + Cellar + Porch
  const farmhouse: FarmhouseRig = createFarmhouseGroup(tex);
  farmhouse.group.position.set(0, 0, -8.5);
  outdoorRoot.add(farmhouse.group);

  // Vaulted Post-Office Mailbox near porch path (wooden post + barrel-vault box + mail slot + signal flag + brass plaque)
  const mailboxGroup = new THREE.Group();
  mailboxGroup.position.set(2.3, 0, -2.5);
  const mbWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4d32, normalMap: tex.woodNormal, roughness: 0.8 });
  const mbMetalMat = new THREE.MeshPhysicalMaterial({ color: 0xc25b6a, roughness: 0.42, clearcoat: 0.38 });
  const mbBrassMat = new THREE.MeshPhysicalMaterial({ color: 0xd9b15c, metalness: 0.85, roughness: 0.26 });
  const mbFlagMat = new THREE.MeshStandardMaterial({ color: 0xd65b4c, roughness: 0.48 });
  const mbBaseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x8f8a81, map: tex.stoneColor, roughness: 0.9 })
  );
  mbBaseCollar.position.y = 0.05;
  const mbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), mbWoodMat);
  mbPost.position.y = 0.5;
  mbPost.castShadow = true;
  const mbBrace = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.32), mbWoodMat);
  mbBrace.position.y = 0.95;
  const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.56), mbMetalMat);
  mbBox.position.y = 1.09;
  mbBox.castShadow = true;
  const mbRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.56, 12, 1, false, 0, Math.PI), mbMetalMat);
  mbRoof.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  mbRoof.position.y = 1.21;
  mbRoof.castShadow = true;
  const mbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.03), mbBrassMat);
  mbSlot.position.set(0, 1.13, 0.28);
  const mbKnob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mbBrassMat);
  mbKnob.position.set(0, 1.06, 0.295);
  const mbPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.18), mbBrassMat);
  mbPlaque.position.set(-0.215, 1.09, 0.06);
  const mbFlagStem = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), mbFlagMat);
  mbFlagStem.position.set(0.225, 1.23, -0.05);
  const mbFlagTip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.12), mbFlagMat);
  mbFlagTip.position.set(0.225, 1.32, 0.0);
  mailboxGroup.add(mbBaseCollar, mbPost, mbBrace, mbBox, mbRoof, mbSlot, mbKnob, mbPlaque, mbFlagStem, mbFlagTip);
  outdoorRoot.add(mailboxGroup);

  // Soft Ground Contact Shadows under structures (single shared unit plane geometry)
  const unitGroundPlaneGeo = new THREE.PlaneGeometry(1, 1);
  unitGroundPlaneGeo.rotateX(-Math.PI / 2);
  const structureShadowMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const addGroundShadow = (x: number, z: number, sx: number, sz: number, rotY = 0) => {
    const disc = new THREE.Mesh(unitGroundPlaneGeo, structureShadowMat);
    disc.rotation.y = rotY;
    disc.scale.set(sx, 1, sz);
    disc.position.set(x, 0.015, z);
    outdoorRoot.add(disc);
  };
  addGroundShadow(0, -8.0, 9.2, 8.4); // Farmhouse + porch
  addGroundShadow(-14.2, -4.4, 6.4, 5.6, 0.45); // Neighbor cottage
  addGroundShadow(7.8, -4.2, 4.4, 3.8); // Coop
  addGroundShadow(-13.5, -10.5, 5.2, 4.6); // Greenhouse
  addGroundShadow(13.8, -6.5, 5.4, 4.6); // Pukhlya House
  addGroundShadow(4.8, -10.5, 5.8, 5.0); // Barn
  addGroundShadow(2.4, 17.5, 4.6, 3.6); // Bus stop

  // Neighbor Cottage (dusty-rose plaster + awning + flower box + chimney flue + warm amber window)
  const milaCottage = new THREE.Group();
  milaCottage.position.set(-14.2, 0, -4.4);
  milaCottage.rotation.y = 0.45;
  const mcTimberMat = new THREE.MeshStandardMaterial({ color: 0x4b3220, roughness: 0.85 });
  const mcWalls = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.5, 3.6),
    new THREE.MeshStandardMaterial({
      color: 0xc9a8b2,
      normalMap: tex.stoneNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.92,
    })
  );
  mcWalls.position.y = 1.25;
  mcWalls.castShadow = true;
  mcWalls.receiveShadow = true;
  const mcPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(4.45, 0.32, 3.85),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.stoneColor, normalMap: tex.stoneNormal, roughness: 0.9 })
  );
  mcPlinth.position.y = 0.16;
  mcPlinth.receiveShadow = true;
  const mcDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.55, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.woodColor, normalMap: tex.woodNormal, roughness: 0.85 })
  );
  mcDoor.position.set(-0.65, 0.95, 1.81);
  const mcDoorLintel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.16), mcTimberMat);
  mcDoorLintel.position.set(-0.65, 1.77, 1.82);
  const mcDoorStep = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.14, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x8c877f, normalMap: tex.stoneNormal, roughness: 0.9 })
  );
  mcDoorStep.position.set(-0.65, 0.07, 2.08);
  const mcDoorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xd1a854, metalness: 0.72, roughness: 0.28 })
  );
  mcDoorKnob.position.set(-0.34, 0.92, 1.89);
  const mcAwning = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.07, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x7a4b5d, roughness: 0.78 })
  );
  mcAwning.position.set(-0.65, 1.98, 2.05);
  mcAwning.rotation.x = 0.28;
  mcAwning.castShadow = true;
  const mcBracketGeo = new THREE.BoxGeometry(0.07, 0.24, 0.42);
  const mcBracketL = new THREE.Mesh(mcBracketGeo, mcTimberMat);
  mcBracketL.position.set(-1.14, 1.84, 1.95);
  const mcBracketR = new THREE.Mesh(mcBracketGeo, mcTimberMat);
  mcBracketR.position.set(-0.16, 1.84, 1.95);
  const mcWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 0.1), mcTimberMat);
  mcWinFrame.position.set(0.85, 1.38, 1.81);
  const mcWinMat = new THREE.MeshStandardMaterial({
    color: 0xc99648,
    emissive: 0x8f4e16,
    emissiveIntensity: 0.08,
    roughness: 0.34,
  });
  const mcWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.66, 0.12), mcWinMat);
  mcWinGlass.position.set(0.85, 1.38, 1.82);
  const mcFlowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 0.26), mcTimberMat);
  mcFlowerBox.position.set(0.85, 0.89, 1.91);
  const mcFlowerBoxSoil = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.06, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.94 })
  );
  mcFlowerBoxSoil.position.set(0.85, 0.98, 1.91);
  const mcGeraniumGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const mcRoseMat = new THREE.MeshStandardMaterial({ color: 0xd98a9e, roughness: 0.62 });
  const mcCreamMat = new THREE.MeshStandardMaterial({ color: 0xf2dfd3, roughness: 0.65 });
  for (let gi = 0; gi < 5; gi++) {
    const gPos = 0.51 + gi * 0.17;
    const bloom = new THREE.Mesh(mcGeraniumGeo, gi % 2 === 0 ? mcRoseMat : mcCreamMat);
    bloom.position.set(gPos, 1.05 + (gi % 2) * 0.025, 1.92 + (gi % 2 === 0 ? 0.02 : -0.02));
    milaCottage.add(bloom);
  }
  const mcRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.4, 1.8, 4),
    new THREE.MeshStandardMaterial({ color: 0x855567, roughness: 0.78 })
  );
  mcRoof.rotation.y = Math.PI / 4;
  mcRoof.position.y = 3.35;
  mcRoof.castShadow = true;
  const mcChimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.05, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x7c766d, normalMap: tex.stoneNormal, roughness: 0.9 })
  );
  mcChimney.position.set(0.92, 3.65, -0.58);
  mcChimney.castShadow = true;
  const mcChimneyPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x9b5a42, roughness: 0.84 })
  );
  mcChimneyPot.position.set(0.92, 4.26, -0.58);
  milaCottage.add(
    mcPlinth,
    mcWalls,
    mcDoor,
    mcDoorLintel,
    mcDoorStep,
    mcDoorKnob,
    mcAwning,
    mcBracketL,
    mcBracketR,
    mcWinFrame,
    mcWinGlass,
    mcFlowerBox,
    mcFlowerBoxSoil,
    mcRoof,
    mcChimney,
    mcChimneyPot
  );
  outdoorRoot.add(milaCottage);

  // Warm Ambient Ground Light-Pools under Porch, Mila's Window & Apiary (Zero extra PointLight cost)
  const warmSpillMat = new THREE.MeshBasicMaterial({
    map: tex.warmSpillAlpha,
    color: 0xe6a149,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const addWarmLightSpill = (x: number, z: number, sx: number, sz: number) => {
    const spill = new THREE.Mesh(unitGroundPlaneGeo, warmSpillMat);
    spill.scale.set(sx, 1, sz);
    spill.position.set(x, 0.019, z);
    outdoorRoot.add(spill);
    return spill;
  };
  addWarmLightSpill(0, -4.1, 4.6, 3.8);
  addWarmLightSpill(-12.7, -2.5, 3.6, 3.2);
  addWarmLightSpill(12.2, -4.4, 3.8, 3.4);

  // Beehives near Pukhlya (coiled skeps + alighting boards + entrance slits + crown rings + honey crock stool)
  const hivesGroup = new THREE.Group();
  hivesGroup.position.set(11.5, 0, -4.5);
  const hiveMat = new THREE.MeshStandardMaterial({
    color: 0xd4ad5e,
    normalMap: tex.beehiveWickerNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.82,
  });
  const hiveStandMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.86,
  });
  const hiveSlitMat = new THREE.MeshStandardMaterial({ color: 0x261a11, roughness: 0.95 });
  const hiveStandGeo = new THREE.BoxGeometry(0.95, 0.12, 0.95);
  const hiveLegGeo = new THREE.BoxGeometry(0.09, 0.14, 0.09);
  const hiveBodyGeo = new THREE.CylinderGeometry(0.36, 0.44, 0.72, 14);
  const hiveCapGeo = new THREE.ConeGeometry(0.42, 0.24, 14);
  const hiveCrownGeo = new THREE.TorusGeometry(0.36, 0.045, 6, 14);
  const hiveAlightGeo = new THREE.BoxGeometry(0.46, 0.04, 0.24);
  const hiveSlitGeo = new THREE.BoxGeometry(0.18, 0.09, 0.08);
  for (let i = 0; i < 3; i++) {
    const hx = (i - 1) * 1.1;
    const hz = (i % 2) * 0.4;
    const stand = new THREE.Mesh(hiveStandGeo, hiveStandMat);
    stand.position.set(hx, 0.16, hz);
    stand.castShadow = true;
    for (let li = 0; li < 4; li++) {
      const leg = new THREE.Mesh(hiveLegGeo, hiveStandMat);
      leg.position.set(hx + (li % 2 === 0 ? -0.36 : 0.36), 0.07, hz + (li < 2 ? -0.36 : 0.36));
      hivesGroup.add(leg);
    }
    const hive = new THREE.Mesh(hiveBodyGeo, hiveMat);
    hive.position.set(hx, 0.56, hz);
    hive.castShadow = true;
    const cap = new THREE.Mesh(hiveCapGeo, hiveMat);
    cap.position.set(hx, 1.02, hz);
    cap.castShadow = true;
    const crown = new THREE.Mesh(hiveCrownGeo, hiveMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(hx, 0.9, hz);
    const alight = new THREE.Mesh(hiveAlightGeo, hiveStandMat);
    alight.position.set(hx, 0.22, hz + 0.48);
    alight.rotation.x = 0.22;
    const slit = new THREE.Mesh(hiveSlitGeo, hiveSlitMat);
    slit.position.set(hx, 0.29, hz + 0.41);
    hivesGroup.add(stand, hive, cap, crown, alight, slit);
  }
  const hiveStool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.32, 10), hiveStandMat);
  hiveStool.position.set(-2.05, 0.16, 0.26);
  hiveStool.castShadow = true;
  const honeyCrock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xb36f32, roughness: 0.38 })
  );
  honeyCrock.position.set(-2.05, 0.44, 0.26);
  honeyCrock.castShadow = true;
  const honeyCrockLid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 10), hiveMat);
  honeyCrockLid.position.set(-2.05, 0.57, 0.26);
  hivesGroup.add(hiveStool, honeyCrock, honeyCrockLid);
  outdoorRoot.add(hivesGroup);

  const beeCount = 28;
  const beeGeo = new THREE.SphereGeometry(0.038, 9, 6);
  beeGeo.scale(1.55, 0.92, 0.92);
  const beeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x5c3a06,
    emissiveIntensity: 0.24,
    roughness: 0.36,
  });
  const beeSwarmInst = new THREE.InstancedMesh(beeGeo, beeMat, beeCount);
  // Dual translucent fluttering wing-pair geometry (two angled diamond membranes)
  const beeWingGeo = new THREE.BufferGeometry();
  beeWingGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0.018, 0.008, -0.056, 0.054, 0.038, -0.02, 0.032, 0.054,
        0, 0.018, 0.008, -0.02, 0.032, 0.054, 0, 0.022, 0.028,
        0, 0.018, -0.008, -0.056, 0.054, -0.038, -0.02, 0.032, -0.054,
        0, 0.018, -0.008, -0.02, 0.032, -0.054, 0, 0.022, -0.028,
      ]),
      3
    )
  );
  beeWingGeo.computeVertexNormals();
  const beeWingMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8e8,
    roughness: 0.14,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beeWingsInst = new THREE.InstancedMesh(beeWingGeo, beeWingMat, beeCount);
  const beeData = Array.from({ length: beeCount }, (_, i) => ({
    hiveIdx: i % 3,
    radius: 0.54 + (i % 4) * 0.14,
    speed: 1.7 + (i % 5) * 0.35,
    yBase: 0.55 + (i % 6) * 0.12,
    phase: i * 1.15,
  }));
  for (let i = 0; i < beeCount; i++) {
    _color.setHex(i % 2 === 0 ? 0xf4c244 : 0xd99b2a);
    beeSwarmInst.setColorAt(i, _color);
  }
  if (beeSwarmInst.instanceColor) beeSwarmInst.instanceColor.needsUpdate = true;
  beeSwarmInst.frustumCulled = false;
  beeWingsInst.frustumCulled = false;
  outdoorRoot.add(beeSwarmInst, beeWingsInst);

  // Proposal #1 (Visuals): Pooled Warm Cedar Smoke Plumes emitted from Pukhlya's Brass Bee Smoker
  const smokerPuffCount = 12;
  const smokerPuffGeo = new THREE.SphereGeometry(0.055, 6, 5);
  const smokerPuffMat = new THREE.MeshStandardMaterial({
    color: 0xeee5d5,
    roughness: 0.94,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const smokerPuffInst = new THREE.InstancedMesh(smokerPuffGeo, smokerPuffMat, smokerPuffCount);
  smokerPuffInst.frustumCulled = false;
  outdoorRoot.add(smokerPuffInst);
  const smokerNozzleWorld = new THREE.Vector3(10.3, 0.9, -2.0);
  let beePlayerOrbitBlend = 0;
  let pukhlyaGreetTimer = 0;

  // Reserve #5: Apiary 3-Frame Honeycomb Inspection Stand next to Elder Pukhlya & hives
  const apiaryRackGroup = createApiaryRackGroup(tex);
  apiaryRackGroup.position.set(11.8, 0, -3.25);
  apiaryRackGroup.rotation.y = -0.35;
  outdoorRoot.add(apiaryRackGroup);

  // Reserve #4: Morning Meadow Dew Mist (soft radial-alpha mist wisps drifting low over outer meadow grass on Days 1–6)
  const dewMistCount = 16;
  const dewMistGeo = new THREE.PlaneGeometry(3.4, 2.5);
  dewMistGeo.rotateX(-Math.PI / 2);
  const dewMistMat = new THREE.MeshBasicMaterial({
    map: tex.warmSpillAlpha,
    color: 0xdcebf2,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const dewMistInst = new THREE.InstancedMesh(dewMistGeo, dewMistMat, dewMistCount);
  const dewMistData = Array.from({ length: dewMistCount }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.2 + ((i * 2.9) % 10.5));
    const z = -9.5 + ((i * 2.35) % 21.0);
    return {
      x,
      y: 0.12 + (i % 3) * 0.06,
      z,
      phase: i * 0.85,
      speed: 0.22 + (i % 4) * 0.06,
    };
  });
  dewMistInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.0, 1.0), 30.0);
  outdoorRoot.add(dewMistInst);

  // Pooled Pond Swim Ripple Ring + Botanical Slingshot Golden Seed Shot (Zero-GC in tick)
  const swimRippleGeo = new THREE.RingGeometry(0.45, 0.72, 24);
  swimRippleGeo.rotateX(-Math.PI / 2);
  const swimRippleMat = new THREE.MeshBasicMaterial({
    color: 0xdff6fa,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const swimRippleMesh = new THREE.Mesh(swimRippleGeo, swimRippleMat);
  swimRippleMesh.visible = false;
  outdoorRoot.add(swimRippleMesh);

  const seedShotGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const seedShotMat = new THREE.MeshStandardMaterial({
    color: 0xe3b852,
    emissive: 0x805614,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const seedShotMesh = new THREE.Mesh(seedShotGeo, seedShotMat);
  seedShotMesh.visible = false;
  outdoorRoot.add(seedShotMesh);

  // 6 Farm Plots (Plot #2 / index 1 is the Large Bed for Day 12!)
  const plotPositions: [number, number][] = [
    [-5.5, 1.5],
    [-2.75, 1.5],
    [-5.5, 4.4],
    [-2.75, 4.4],
    [-5.5, 7.3],
    [-2.75, 7.3],
  ];
  const plotRigs: PlotRig[] = plotPositions.map(([px, pz], idx) => {
    const rig = createFarmPlotGroup(tex, idx === 1);
    rig.group.position.set(px, 0, pz);
    outdoorRoot.add(rig.group);
    return rig;
  });
  const soilEyeTimers = new Float32Array(6);

  // Instanced Wrought-Iron & Cedar Plot Corner Stakes (24 corners across 6 beds = 1 draw call)
  const plotStakeCount = plotPositions.length * 4;
  const plotStakeGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.34, 6);
  plotStakeGeo.translate(0, 0.17, 0);
  const plotStakeMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    normalMap: tex.woodNormal,
    roughness: 0.64,
    metalness: 0.42,
  });
  const plotStakeInst = new THREE.InstancedMesh(plotStakeGeo, plotStakeMat, plotStakeCount);
  plotStakeInst.castShadow = true;
  let psIdx = 0;
  plotPositions.forEach(([px, pz], pIdx) => {
    const rx = pIdx === 1 ? 1.12 : 0.96;
    const rz = pIdx === 1 ? 1.12 : 0.96;
    const corners: [number, number][] = [
      [-rx, -rz],
      [rx, -rz],
      [-rx, rz],
      [rx, rz],
    ];
    corners.forEach(([cx, cz]) => {
      _v1.set(px + cx, 0, pz + cz);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      plotStakeInst.setMatrixAt(psIdx++, _mat4);
    });
  });
  plotStakeInst.instanceMatrix.needsUpdate = true;
  plotStakeInst.computeBoundingSphere();
  outdoorRoot.add(plotStakeInst);

  // Yard watering can resting on a cedar crate beside the path-side garden beds
  const yardWateringCan = createYardWateringCanProp(tex);
  yardWateringCan.position.set(-1.45, 0, 3.0);
  yardWateringCan.rotation.y = -0.65;
  outdoorRoot.add(yardWateringCan);

  // Pond & Pier + Live Ripple Water Shader + Instanced Lily Pads & Lotus Blossoms (1 draw call each)
  const pond: PondRig = createPondGroup(tex);
  pond.group.position.set(7.6, 0, 4.6);
  const pondWaterMat = pond.waterMesh.material as THREE.MeshPhysicalMaterial;
  pondWaterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         varying vec2 vPondPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vPondPos = position.xy;
         float pRad = length(position.xy);
         float ripple = sin(position.x * 3.8 + uWindTime * 2.1) * cos(position.y * 3.8 - uWindTime * 1.7) * 0.014;
         transformed.z += ripple * smoothstep(3.25, 0.4, pRad);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         varying vec2 vPondPos;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float crest = pow(max(0.0, sin(vPondPos.x * 5.2 + uWindTime * 2.2) * cos(vPondPos.y * 5.2 - uWindTime * 1.8)), 5.0);
         float rimFoam = smoothstep(2.75, 3.22, length(vPondPos));
         totalEmissiveRadiance += vec3(0.12, 0.21, 0.23) * crest + vec3(0.14, 0.18, 0.2) * rimFoam * (0.45 + 0.35 * sin(uWindTime * 1.6 + vPondPos.x * 4.0));`
      );
  };
  outdoorRoot.add(pond.group);

  // Expansion 4: Sculpted elliptical frosted ice shelf, freeze rim & crystalline ice shards over pond during Winter Frost
  const pondIceGeo = new THREE.CylinderGeometry(3.22, 3.28, 0.045, 32);
  const pondIceMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff0fc,
    roughness: 0.38,
    roughnessMap: tex.frostRoughness,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.84,
  });
  const pondIceMesh = new THREE.Mesh(pondIceGeo, pondIceMat);
  pondIceMesh.position.set(0, 0.062, 0);
  pondIceMesh.scale.set(1.12, 1, 0.82);
  pondIceMesh.matrixAutoUpdate = false;
  pondIceMesh.updateMatrix();
  pondIceMesh.visible = false;

  const pondIceRimGeo = new THREE.TorusGeometry(3.16, 0.13, 10, 32);
  const pondIceRimMesh = new THREE.Mesh(pondIceRimGeo, pondIceMat);
  pondIceRimMesh.rotation.x = Math.PI / 2;
  pondIceRimMesh.scale.set(1.12, 0.82, 0.52);
  pondIceRimMesh.position.set(0, 0.082, 0);
  pondIceRimMesh.matrixAutoUpdate = false;
  pondIceRimMesh.updateMatrix();
  pondIceRimMesh.visible = false;

  const pondIceShardCount = 28;
  const pondIceShardGeo = new THREE.OctahedronGeometry(0.14, 0);
  const pondIceShardMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7ff,
    roughness: 0.18,
    roughnessMap: tex.frostRoughness,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const pondIceShardsInst = new THREE.InstancedMesh(pondIceShardGeo, pondIceShardMat, pondIceShardCount);
  let iceShardIdx = 0;
  for (let si = 0; si < pondIceShardCount; si++) {
    const isOuter = si < 20;
    const angle = isOuter
      ? (si / 20) * Math.PI * 2 + 0.14
      : ((si - 20) / 8) * Math.PI * 2 + 0.3;
    const rad = isOuter ? 3.04 + (si % 3) * 0.11 : 1.08 + (si % 2) * 0.16;
    const sx = Math.cos(angle) * rad * 1.12;
    const sz = Math.sin(angle) * rad * 0.82;
    // Keep pier boardwalk and pilings crisp & clear of shards
    const nearPier = Math.abs(sx) < 0.88 && sz > 1.15;
    _v1.set(nearPier ? sx + Math.sign(sx || 1) * 1.05 : sx, 0.11, sz);
    _euler.set((si % 3 - 1) * 0.34, angle + 0.4, ((si + 1) % 3 - 1) * 0.28);
    _quat.setFromEuler(_euler);
    const sc = isOuter ? 0.85 + (si % 4) * 0.22 : 0.65 + (si % 3) * 0.18;
    _scale.set(sc * 0.72, sc * 1.65, sc * 0.58);
    _mat4.compose(_v1, _quat, _scale);
    pondIceShardsInst.setMatrixAt(iceShardIdx++, _mat4);
  }
  pondIceShardsInst.instanceMatrix.needsUpdate = true;
  pondIceShardsInst.matrixAutoUpdate = false;
  pondIceShardsInst.updateMatrix();
  pondIceShardsInst.visible = false;

  const pondIceGlowGeo = new THREE.RingGeometry(0.45, 1.15, 24);
  const pondIceGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffb35c,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.62,
  });
  const pondIceGlow = new THREE.Mesh(pondIceGlowGeo, pondIceGlowMat);
  pondIceGlow.rotation.x = -Math.PI / 2;
  pondIceGlow.position.set(0, 0.092, 0);
  pondIceGlow.visible = false;
  pond.group.add(pondIceMesh, pondIceRimMesh, pondIceShardsInst, pondIceGlow);

  // Task 14D (Slice A): 3D Tactile Fishing Bobber (LatheGeometry wood float) + 2 Concentric Ripple Rings on R01 Pond
  const pbrPack = getProceduralMaterialPack();
  const pondBobberGroup = new THREE.Group();
  pondBobberGroup.position.set(-0.65, 0.06, 0.35);
  pondBobberGroup.visible = false;
  const bobberPts = [
    new THREE.Vector2(0.0, -0.14),
    new THREE.Vector2(0.032, -0.05),
    new THREE.Vector2(0.062, 0.02),
    new THREE.Vector2(0.058, 0.08),
    new THREE.Vector2(0.016, 0.14),
    new THREE.Vector2(0.012, 0.24),
    new THREE.Vector2(0.0, 0.25),
  ];
  const bobberFloat = new THREE.Mesh(
    new THREE.LatheGeometry(bobberPts, 14),
    pbrPack.terracottaShingle
  );
  const bobberTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.09, 8),
    pbrPack.kaolinCeramic
  );
  bobberTip.position.y = 0.21;
  const bobberRippleMat1 = new THREE.MeshBasicMaterial({
    color: 0xd9f4ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bobberRippleMat2 = new THREE.MeshBasicMaterial({
    color: 0xffd78a,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bobberRipple1 = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.21, 24), bobberRippleMat1);
  bobberRipple1.rotation.x = -Math.PI / 2;
  bobberRipple1.position.y = 0.012;
  const bobberRipple2 = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 24), bobberRippleMat2);
  bobberRipple2.rotation.x = -Math.PI / 2;
  bobberRipple2.position.y = 0.015;
  pondBobberGroup.add(bobberFloat, bobberTip, bobberRipple1, bobberRipple2);
  pond.group.add(pondBobberGroup);
  let pondBobberMode: 'idle' | 'casting' | 'bite' = 'idle';

  // Task 14D (Slice A): Handcrafted 3-Tier Homestead Hearth & Herbal Kettle Table beside Aunt Ro's Porch
  const hearthTableRig = createProceduralHearthTable();
  hearthTableRig.group.position.set(-3.2, getMeadowTerrainHeight(-3.2, -3.5), -3.5);
  hearthTableRig.group.rotation.y = 0.26;
  outdoorRoot.add(hearthTableRig.group);

  const lilyPadCount = 14;
  const lilyPadGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 12, 1, false, 0, Math.PI * 1.82);
  const lilyPadMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.42,
    clearcoat: 0.28,
  });
  const lilyPadInst = new THREE.InstancedMesh(lilyPadGeo, lilyPadMat, lilyPadCount);
  const lotusGeo = new THREE.DodecahedronGeometry(0.068, 0);
  const lotusMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.38,
    sheen: 0.45,
  });
  const lotusBloomInst = new THREE.InstancedMesh(lotusGeo, lotusMat, lilyPadCount);
  for (let i = 0; i < lilyPadCount; i++) {
    let a = (i / lilyPadCount) * Math.PI * 2 + 0.35;
    const lr = 1.05 + (i % 3) * 0.58;
    let lx = 7.6 + Math.cos(a) * lr;
    let lz = 4.6 + Math.sin(a) * lr * 0.78;
    if (isNearPondPier(lx, lz)) {
      a = a < Math.PI / 2 ? a - 0.58 : a + 0.58;
      lx = 7.6 + Math.cos(a) * lr;
      lz = 4.6 + Math.sin(a) * lr * 0.78;
    }
    _v1.set(lx, 0.062, lz);
    _euler.set(0, a * 1.7, 0);
    _quat.setFromEuler(_euler);
    const lsc = 0.78 + (i % 4) * 0.16;
    _scale.set(lsc, 1, lsc);
    _mat4.compose(_v1, _quat, _scale);
    lilyPadInst.setMatrixAt(i, _mat4);
    _color.setHSL(0.31 + (i % 3) * 0.02, 0.38, 0.32 + (i % 4) * 0.035);
    lilyPadInst.setColorAt(i, _color);

    // Every alternate pad carries a pastel lotus blossom
    _v1.set(lx + 0.04, 0.115, lz - 0.02);
    _scale.setScalar(i % 2 === 0 ? 0.92 + (i % 3) * 0.14 : 0);
    _mat4.compose(_v1, _quat, _scale);
    lotusBloomInst.setMatrixAt(i, _mat4);
    _color.setHex(i % 4 === 0 ? 0xe89eb3 : 0xf4e6d8);
    lotusBloomInst.setColorAt(i, _color);
  }
  lilyPadInst.instanceMatrix.needsUpdate = true;
  if (lilyPadInst.instanceColor) lilyPadInst.instanceColor.needsUpdate = true;
  lilyPadInst.computeBoundingSphere();
  lotusBloomInst.instanceMatrix.needsUpdate = true;
  if (lotusBloomInst.instanceColor) lotusBloomInst.instanceColor.needsUpdate = true;
  lotusBloomInst.computeBoundingSphere();
  outdoorRoot.add(lilyPadInst, lotusBloomInst);

  // Coop & 7 Chickens
  const coopGroup = new THREE.Group();
  coopGroup.position.set(7.8, 0, -4.2);
  const coopBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.6, 2.2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodColor,
      normalMap: tex.woodNormal,
      roughness: 0.85,
    })
  );
  coopBox.position.y = 0.8;
  coopBox.castShadow = true;
  coopBox.receiveShadow = true;
  const coopRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.1, 1.1, 4),
    new THREE.MeshStandardMaterial({ color: 0xb05d4c, roughness: 0.74 })
  );
  coopRoof.rotation.y = Math.PI / 4;
  coopRoof.position.y = 2.15;
  coopRoof.castShadow = true;
  coopGroup.add(coopBox, coopRoof);
  outdoorRoot.add(coopGroup);

  // Cedar grain feed trough right outside the chicken coop
  const coopFeeder = createCoopFeederProp(tex);
  coopFeeder.position.set(7.8, 0, -2.25);
  outdoorRoot.add(coopFeeder);

  const chickens: ChickenRig[] = [];
  const chickenHomeAngles: number[] = [];
  for (let i = 0; i < 7; i++) {
    const c = createChickenModel(i, tex);
    const a = (i / 7) * Math.PI * 2;
    if (i === 5) {
      c.group.position.set(5.45, 0, -2.55);
      c.group.rotation.y = 0.65;
    } else {
      c.group.position.set(7.8 + Math.cos(a) * 1.9, 0, -2.0 + Math.sin(a) * 1.5);
    }
    outdoorRoot.add(c.group);
    chickens.push(c);
    chickenHomeAngles.push(a);
  }

  // Characters: Garr, Mila, Pukhlya
  const garr: GarrRig = createGarrModel(tex);
  const valley=livingValley(outdoorRoot,garr.group.position,tex,isSoftwareGl);
  movingWater(pond.waterMesh.material as THREE.MeshPhysicalMaterial,windTimeUniform);
  movingWater(brookWaterMat,windTimeUniform);
  garr.group.position.set(0, 0, 2.0);
  const clothFrame={dt:0,elapsed:0,forwardSpeed:0,verticalVel:0,yawDelta:0,isGrounded:true,isFlying:false,isSwimming:false,isFencing:false,windStrength:0,winterGust:0};
  let hairSpeed=0,laceSpeed=0;
  function stepGarments(dt:number,elapsed:number,speed:number,wind:number,vertical=0,turn=0,grounded=true,flying=false,swimming=false,fencing=false,gust=0){
    clothFrame.dt=dt;clothFrame.elapsed=elapsed;clothFrame.forwardSpeed=speed;clothFrame.windStrength=wind;
    clothFrame.verticalVel=vertical;clothFrame.yawDelta=turn;clothFrame.isGrounded=grounded;
    clothFrame.isFlying=flying;clothFrame.isSwimming=swimming;clothFrame.isFencing=fencing;clothFrame.winterGust=gust;
    garr.cloakSolver.step(clothFrame);
    const h=Math.min(dt,.04), windDrift=Math.sin(elapsed*2.7)*(wind+gust);
    const tilt=THREE.MathUtils.clamp(turn*1.4+windDrift*.024+garr.torsoPivot.rotation.x*.06,-.11,.11);
    hairSpeed+=(125*(tilt-garr.forelock.rotation.z)-17*hairSpeed)*h;
    garr.forelock.rotation.z+=hairSpeed*h;
    const swing=.29*(garr.leftAnklePivot.rotation.x-garr.rightAnklePivot.rotation.x)+windDrift*.03+vertical*.016;
    laceSpeed+=(148*(swing-garr.leftTie.rotation.z)-14*laceSpeed)*h;
    garr.leftTie.rotation.z+=laceSpeed*h;garr.rightTie.rotation.z=-garr.leftTie.rotation.z;
  }
  // Pre-settle cape drape so frame 1 on title/autostart starts in natural resting silhouette
  for (let ws = 0; ws < 6; ws++) {
    stepGarments(1/60,ws/60,0,.75);
  }
  garr.cloakSolver.syncGeometry(garr.cloakGeo);
  scene.add(garr.group);

  function animateSmile(smile:number){
    const amount=THREE.MathUtils.clamp(smile*6,0,1);
    garr.upperLip.morphTargetInfluences![0]=amount;
    garr.lowerLip.morphTargetInfluences![0]=amount;
    garr.lipSeam.morphTargetInfluences![0]=amount;
  }
  function updateLanternGrip() {
    const hung = garr.caneGripGroup.visible;
    const mount = hung ? garr.pelvisGroup : garr.rightHandPivot;
    if (garr.lanternPivot.parent !== mount) {
      mount.add(garr.lanternPivot);
      if (hung) garr.lanternPivot.position.set(0.185, 0.96, 0.03);
      else garr.lanternPivot.position.set(-0.016, -0.098, 0.006);
    }
    for (let i = 0; i < 4; i++) {
      garr.rightFingers[i].rotation.x = hung ? 0.56 + i * 0.05 : 0.72 + i * 0.04;
      garr.rightDistalFingers[i].rotation.x = hung ? 1.12 : 1.38;
      if (garr.slingshotGroup.visible) {
        garr.leftFingers[i].rotation.x = 0.58 + i * 0.04;
        garr.leftDistalFingers[i].rotation.x = 1.24;
      }
    }
  }
  const mila: MilaRig = createMilaModel(tex);
  mila.group.position.set(-7.8, 0, 0.5);
  outdoorRoot.add(mila.group);

  const pukhlya: PukhlyaRig = createPukhlyaModel(tex);
  pukhlya.group.position.set(10.0, 0, -2.2);
  outdoorRoot.add(pukhlya.group);

  // Day 9 Stealth-Growing Greenhouse behind Mila's cottage
  const greenhouse: GreenhouseRig = createGreenhouseGroup(tex);
  greenhouse.group.position.set(-13.5, 0, -10.5);
  outdoorRoot.add(greenhouse.group);
  let greenhouseStealthScale = 0.25;

  // Elder Pukhlya's House (near beehives) & Barn/Workshop ("Сарай")
  const pukhlyaHouse = createPukhlyaHouseGroup(tex);
  pukhlyaHouse.position.set(13.8, 0, -6.5);
  outdoorRoot.add(pukhlyaHouse);

  const barnGroup = createBarnGroup(tex);
  barnGroup.position.set(4.8, 0, -10.5);
  outdoorRoot.add(barnGroup);

  // Elderberry Bush (Days 1-14 & Ending B) <-> The Third House (Day 15+, hidden from map)
  const elderberryBush = createElderberryBush(tex);
  elderberryBush.position.set(-7.6, 0, -7.8);
  outdoorRoot.add(elderberryBush);

  const thirdHouse: ThirdHouseRig = createThirdHouseGroup(tex);
  thirdHouse.group.position.set(-7.6, 0, -8.2);
  thirdHouse.group.visible = isThirdHouseVisible(simState);
  elderberryBush.visible = !thirdHouse.group.visible;
  outdoorRoot.add(thirdHouse.group);

  // Live 3D Warm-Lit Interior Room Stage
  const interiorRig: InteriorDioramaRig = createInteriorDioramaGroup(tex);
  scene.add(interiorRig.group);
  let activeInteriorId: InteriorId | null = null;
  let highlightedInteriorItemId: string | null = null;
  let interiorNeedleTimer = 0;
  let interiorActionKind: 'none' | 'sit_eject' | 'sit_calm' | 'play_ribbon' | 'count_hens' | 'listen_jam' = 'none';
  let interiorActionTimer = 0;
  let interiorActionDuration = 0;
  let interiorActionOriginX = 0;
  let interiorActionOriginZ = 0;
  let interiorActionEjected = false;
  let lastInteriorActionDs = '';
  let hasOutdoorSnapshot = false;
  const savedOutdoorCamPos = new THREE.Vector3();
  const savedOutdoorTarget = new THREE.Vector3();
  const savedOutdoorPlayerPos = new THREE.Vector3();
  let savedOutdoorPlayerYaw = 0;
  let lastArrivalKey = '';

  const resolveInteriorPropKey = (itemId: string | null): string | null => {
    if (!itemId) return null;
    if (interiorRig.propMap[itemId]) return itemId;
    if (itemId === 'cellar_chair') return 'armchair';
    if (itemId === 'diary_desk' || itemId === 'tea_table' || itemId === 'album' || itemId === 'pantry_tea') return 'cellar_table';
    if (itemId === 'jam_shelves' || itemId === 'honey_shelves' || itemId === 'tea_cabinet') return 'cellar_shelves';
    if (itemId === 'door_crack') return 'pantry_door';
    if (itemId === 'tea_cups') return 'teacups';
    if (itemId === 'candles') return 'nails_shelf';
    if (itemId === 'hive_window') return 'kitchen_window';
    if (itemId === 'rain_barrel' || itemId === 'watering_can' || itemId === 'hearth_ember') return 'kettle';
    if (itemId === 'greenhouse_stove') return 'pink_seedlings';
    if (
      itemId === 'timetable_1994' ||
      itemId === 'ro_first_skein' ||
      itemId === 'third_house_deed' ||
      itemId === 'eye_origin' ||
      itemId === 'return_ticket'
    ) {
      return 'post_ledger';
    }
    if (
      itemId === 'root_comb' ||
      itemId === 'seven_feathers_nest' ||
      itemId === 'warm_seed_heart' ||
      itemId === 'solstice_lantern'
    ) {
      return 'root_arches';
    }
    return null;
  };

  // Overhauled Bus Stop & Day 21 Vintage Meadow Bus
  const busStop = createBusStopGroup(tex);
  busStop.position.set(BUS_STOP_POS.x, 0, BUS_STOP_POS.z);
  busStop.rotation.y = -Math.PI / 2;
  outdoorRoot.add(busStop);

  // Act II Lower Apiaries Post Office Booth facing the southern lane across from the bus stop
  const postOfficeGroup = createPostOfficeGroup(tex);
  postOfficeGroup.position.set(POST_OFFICE_POS.x, 0, POST_OFFICE_POS.z);
  postOfficeGroup.rotation.y = Math.PI / 2;
  postOfficeGroup.visible = false;
  outdoorRoot.add(postOfficeGroup);

  // Register dynamic directional shadow silhouettes for structures and characters
  registerShadowCaster(farmhouse.group, 5.4, 4.4, false, false);
  registerShadowCaster(milaCottage, 3.8, 3.4, false, false);
  registerShadowCaster(pukhlyaHouse, 3.8, 3.4, false, false);
  registerShadowCaster(barnGroup, 4.2, 3.6, false, false);
  registerShadowCaster(coopGroup, 2.5, 2.4, false, false);
  registerShadowCaster(greenhouse.group, 3.2, 2.8, false, false);
  registerShadowCaster(busStop, 2.8, 2.4, false, false);
  registerShadowCaster(postOfficeGroup, 2.6, 2.5, false, false);
  registerShadowCaster(garr.group, 0.95, 1.45, false, true);
  registerShadowCaster(mila.group, 0.95, 1.45, false, false);
  registerShadowCaster(pukhlya.group, 1.1, 1.5, false, false);

  const meadowBus: BusRig = createMeadowBusGroup(tex);
  meadowBus.group.position.set(12.5, 0, 19.8);
  meadowBus.group.visible = false;
  outdoorRoot.add(meadowBus.group);

  // Expanded Pasture Landmarks + Tactile Sparring Targets (KeyQ Slingshot / KeyR Fencing Lunge)
  const scarecrowRig: SparringTargetRig = createSparringScarecrowGroup(tex);
  scarecrowRig.group.position.set(-10.5, 0, 7.2);
  scarecrowRig.group.rotation.y = 0.72;
  outdoorRoot.add(scarecrowRig.group);
  registerShadowCaster(scarecrowRig.group, 1.35, 1.65, false, false);

  const bellPostRig: SparringTargetRig = createBellTargetPostGroup(tex);
  bellPostRig.group.position.set(12.8, 0, 8.2);
  bellPostRig.group.rotation.y = -0.65;
  outdoorRoot.add(bellPostRig.group);
  registerShadowCaster(bellPostRig.group, 1.15, 1.45, false, false);

  const stoneCairnGroup = createStoneCairnGroup(tex);
  stoneCairnGroup.position.set(-18.0, getMeadowTerrainHeight(-18.0, 30.0), 30.0);
  stoneCairnGroup.rotation.y = 0.4;
  outdoorRoot.add(stoneCairnGroup);
  registerShadowCaster(stoneCairnGroup, 2.2, 2.2, false, false);

  const windmillRig = createWindmillGroup(tex);
  windmillRig.group.position.set(-28.0, getMeadowTerrainHeight(-28.0, -30.0), -30.0);
  windmillRig.group.rotation.y = 0.56;
  outdoorRoot.add(windmillRig.group);
  registerShadowCaster(windmillRig.group, 5.2, 6.2, false, false);

  const stoneWellRig = createStoneWellGroup(tex);
  stoneWellRig.group.position.set(-36.0, getMeadowTerrainHeight(-36.0, 8.0), 8.0);
  stoneWellRig.group.rotation.y = 1.15;
  outdoorRoot.add(stoneWellRig.group);
  registerShadowCaster(stoneWellRig.group, 2.4, 2.6, false, false);

  const brookBridgeGroup = createBrookBridgeGroup(tex);
  brookBridgeGroup.position.set(33.0, 0, 12.0);
  outdoorRoot.add(brookBridgeGroup);

  const cedarDockRig = createCedarDockGroup(tex);
  cedarDockRig.group.position.set(35.5, 0, 36.5);
  outdoorRoot.add(cedarDockRig.group);

  const watchRidgeRig = createWatchRidgeGroup(tex);
  watchRidgeRig.group.position.set(-46.0, getMeadowTerrainHeight(-46.0, -16.0), -16.0);
  watchRidgeRig.group.rotation.y = 0.72;
  outdoorRoot.add(watchRidgeRig.group);
  registerShadowCaster(watchRidgeRig.group, 2.8, 3.2, false, false);

  const sparringTargets: Array<{
    rig: SparringTargetRig;
    wobble: number;
    wobbleVel: number;
    flashTimer: number;
  }> = [
    { rig: scarecrowRig, wobble: 0, wobbleVel: 0, flashTimer: 0 },
    { rig: bellPostRig, wobble: 0, wobbleVel: 0, flashTimer: 0 },
  ];

  // Pooled zero-GC InstancedMesh Impact Sparks for tactile HitStop + Shake hits
  const sparkCount = 24;
  const sparkGeo = new THREE.SphereGeometry(0.056, 6, 5);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffd272,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  const sparkStates = Array.from({ length: sparkCount }, () => ({
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
  }));
  sparkInst.frustumCulled = false;
  sparkInst.visible = false;
  outdoorRoot.add(sparkInst);

  const parryRingGeo = new THREE.TorusGeometry(0.42, 0.036, 8, 28);
  const parryRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe594,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryRingMesh = new THREE.Mesh(parryRingGeo, parryRingMat);
  parryRingMesh.visible = false;
  outdoorRoot.add(parryRingMesh);

  // Zero-GC pooled micro-FX droplets (swim splashes, landing dust puffs, glide wind-motes, Day 12 watering drops)
  const fxDropletCount = 40;
  const fxDropletGeo = new THREE.SphereGeometry(0.042, 6, 5);
  const fxDropletMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
  });
  const fxDropletInst = new THREE.InstancedMesh(fxDropletGeo, fxDropletMat, fxDropletCount);
  const fxDrops = Array.from({ length: fxDropletCount }, () => ({
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.5,
  }));
  for (let i = 0; i < fxDropletCount; i++) {
    _color.setHex(0xffffff);
    fxDropletInst.setColorAt(i, _color);
  }
  if (fxDropletInst.instanceColor) fxDropletInst.instanceColor.needsUpdate = true;
  fxDropletInst.frustumCulled = false;
  fxDropletInst.visible = false;
  outdoorRoot.add(fxDropletInst);
  let fxCursor = 0;
  let fxColorsDirty = false;
  const spawnFxDroplet = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    hexColor: number
  ) => {
    const slot = fxCursor;
    fxCursor = (fxCursor + 1) % fxDropletCount;
    const d = fxDrops[slot];
    d.x = x;
    d.y = y;
    d.z = z;
    d.vx = vx;
    d.vy = vy;
    d.vz = vz;
    d.life = maxLife;
    d.maxLife = maxLife;
    _color.setHex(hexColor);
    fxDropletInst.setColorAt(slot, _color);
    fxColorsDirty = true;
    fxDropletInst.visible = true;
  };
  const emitBurstRing = (
    cx: number,
    cy: number,
    cz: number,
    count: number,
    speedXZ: number,
    speedY: number,
    maxLife: number,
    hexColor: number
  ) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      spawnFxDroplet(
        cx + Math.cos(a) * 0.2,
        cy,
        cz + Math.sin(a) * 0.2,
        Math.cos(a) * speedXZ,
        speedY + (i % 2) * 0.28,
        Math.sin(a) * speedXZ,
        maxLife,
        hexColor
      );
    }
  };

  const staticBakeOpts = { bakeSolidColors: true };
  // Reserve #4 & Proposal #2 (Performance): Merge static building sub-meshes by shared material + solid vertex colors
  mergeStaticGroupByMaterial(
    farmhouse.group,
    new Set<THREE.Object3D>([
      farmhouse.cellarDoor,
      farmhouse.cellarGlowStrip,
      farmhouse.cellarLight,
      farmhouse.chimneyShadowAnom,
    ]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(milaCottage, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(pukhlyaHouse, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(barnGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(coopGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(hivesGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(apiaryRackGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(busStop, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(postOfficeGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(mailboxGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(stoneCairnGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(brookBridgeGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(
    pond.group,
    new Set<THREE.Object3D>([pond.waterMesh, pond.pondEye]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    greenhouse.group,
    new Set<THREE.Object3D>([greenhouse.bloomGroup]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    thirdHouse.group,
    new Set<THREE.Object3D>([thirdHouse.silhouetteGroup]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    windmillRig.group,
    new Set<THREE.Object3D>([windmillRig.bladesPivot]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    stoneWellRig.group,
    new Set<THREE.Object3D>([stoneWellRig.bucketPivot, stoneWellRig.bellPivot]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    cedarDockRig.group,
    new Set<THREE.Object3D>([cedarDockRig.skiffPivot, cedarDockRig.bobberLanternPivot]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(
    watchRidgeRig.group,
    new Set<THREE.Object3D>([watchRidgeRig.gnomonShadow]),
    staticBakeOpts
  );
  mergeStaticGroupByMaterial(orchardGroup, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(coopFeeder, new Set(), staticBakeOpts);
  mergeStaticGroupByMaterial(yardWateringCan, new Set(), staticBakeOpts);
  mergeRigHierarchyByMaterial(meadowBus, meadowBus.group);
  for (let pi = 0; pi < plotRigs.length; pi++) {
    mergeStaticGroupByMaterial(
      plotRigs[pi].group,
      new Set<THREE.Object3D>([plotRigs[pi].cropGroup, plotRigs[pi].soilMesh])
    );
  }

  // Batch static sub-meshes inside each bone of articulated R01 character & chicken rigs
  mergeRigHierarchyByMaterial(garr, garr.group);
  mergeRigHierarchyByMaterial(mila, mila.group);
  mergeRigHierarchyByMaterial(pukhlya, pukhlya.group);
  for (let ci = 0; ci < chickens.length; ci++) {
    mergeRigHierarchyByMaterial(chickens[ci], chickens[ci].group);
  }
  // Distant merged LOD proxies for R01 NPCs & chickens (full articulated rig within 11-15m, merged proxy beyond)
  const r01LodProxies: Array<{
    root: THREE.Group;
    hiPivot: THREE.Group;
    farProxy: THREE.Group;
    distSq: number;
  }> = [];
  const registerLodProxy = (root: THREE.Group, hiPivot: THREE.Group, thresholdMeters: number) => {
    const farProxy = createMergedLodProxy(hiPivot);
    root.add(farProxy);
    r01LodProxies.push({ root, hiPivot, farProxy, distSq: thresholdMeters * thresholdMeters });
  };
  registerLodProxy(mila.group, mila.bodyPivot, 13);
  registerLodProxy(pukhlya.group, pukhlya.bodyPivot, 13);
  for (let ci = 0; ci < chickens.length; ci++) {
    registerLodProxy(chickens[ci].group, chickens[ci].bodyPivot, 10.5);
  }

  freezeStaticExcept(windmillRig.group, new Set<THREE.Object3D>([windmillRig.bladesPivot]));
  freezeStaticExcept(
    stoneWellRig.group,
    new Set<THREE.Object3D>([stoneWellRig.bucketPivot, stoneWellRig.bellPivot])
  );
  freezeStaticExcept(
    cedarDockRig.group,
    new Set<THREE.Object3D>([cedarDockRig.skiffPivot, cedarDockRig.bobberLanternPivot])
  );
  freezeStaticExcept(watchRidgeRig.group, new Set<THREE.Object3D>([watchRidgeRig.gnomonShadow]));

  // Freeze immutable static environment transform matrices to save per-frame CPU overhead
  [
    ground,
    mainPath,
    treesGroup,
    fencePostInst,
    fenceRailInst,
    fenceCapInst,
    grassInst,
    flowerInst,
    reedInst,
    cattailInst,
    pebbleInst,
    fernInst,
    cloverInst,
    plotStakeInst,
    lilyPadInst,
    lotusBloomInst,
    yardWateringCan,
    coopFeeder,
    milaCottage,
    hivesGroup,
    apiaryRackGroup,
    coopGroup,
    pukhlyaHouse,
    barnGroup,
    busStop,
    postOfficeGroup,
    mailboxGroup,
    stoneCairnGroup,
    brookBridgeGroup,
    orchardGroup,
    brookMesh,
    coveWaterMesh,
    interiorRig.propMap['post_ledger'],
    interiorRig.propMap['root_arches'],
  ].forEach(freezeStaticMatrices);

  progressTracker.advance('scene', 'Meadow & landmarks built');

  // Day 21 Ending A ("Урожай") Instanced Subsurface Plot Eyes
  const harvestEyeCount = 108;
  const harvestEyeGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const harvestEyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8dcc8,
    roughness: 0.18,
    clearcoat: 1.0,
    emissive: 0x2b1218,
    emissiveIntensity: 0.06,
  });
  const harvestEyesInst = new THREE.InstancedMesh(harvestEyeGeo, harvestEyeMat, harvestEyeCount);
  let heIdx = 0;
  plotPositions.forEach(([px, pz]) => {
    for (let r = 0; r < 18; r++) {
      const ox = ((r % 6) - 2.5) * 0.34;
      const oz = (Math.floor(r / 6) - 1) * 0.52;
      _v1.set(px + ox, 0.34, pz + oz);
      _quat.identity();
      _scale.set(1, 0.55, 1);
      _mat4.compose(_v1, _quat, _scale);
      harvestEyesInst.setMatrixAt(heIdx++, _mat4);
    }
  });
  harvestEyesInst.instanceMatrix.needsUpdate = true;
  harvestEyesInst.computeBoundingSphere();
  harvestEyesInst.visible = false;
  outdoorRoot.add(harvestEyesInst);

  const edgeSilhouetteRig = createEdgeSilhouetteGroup();
  const edgeSilhouette = edgeSilhouetteRig.group;
  edgeSilhouette.position.set(-17.5, 0, 9.5);
  edgeSilhouette.visible = false;
  outdoorRoot.add(edgeSilhouette);

  // Organic Bioluminescent Markers (Deep saturated tones, low bloom!) + Hitboxes
  const interactables: THREE.Object3D[] = [];
  const markers: Array<{ mesh: THREE.Group; baseY: number; kind: InteractionTargetKind; id?: number; label: string; hitMesh: THREE.Mesh }> = [];
  const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

  function registerInteractable(
    pos: [number, number, number],
    size: [number, number, number],
    kind: InteractionTargetKind,
    label: string,
    markerColor: number,
    id?: number
  ) {
    const hitGeo = new THREE.BoxGeometry(...size);
    const hitMesh = new THREE.Mesh(hitGeo, sharedHitMat);
    hitMesh.position.set(pos[0], pos[1] + size[1] * 0.5, pos[2]);
    hitMesh.userData = { kind, id, label };
    outdoorRoot.add(hitMesh);
    interactables.push(hitMesh);

    const marker = createBioluminescentMarker(markerColor, isSoftwareGl);
    marker.position.set(pos[0], pos[1], pos[2] + (kind === 'plot' ? (id === 1 ? 1.54 : 1.36) : 0));
    outdoorRoot.add(marker);
    markers.push({ mesh: marker, baseY: pos[1], kind, id, label, hitMesh });
  }

  plotPositions.forEach(([px, pz], idx) => {
    registerInteractable([px, 0, pz], [2.4, 1.4, 2.4], 'plot', `Plot ${idx + 1}`, 0xa63a5a, idx);
  });
  registerInteractable([-1.45, 0, 3.0], [1.1, 1.2, 1.1], 'watering_can', 'Watering Can', 0x5b8792);
  registerInteractable([7.6, 0, 4.6], [5.8, 1.5, 5.0], 'pond', 'Pond', 0x227890);
  registerInteractable([7.8, 0, -2.5], [4.2, 2.0, 4.0], 'coop', 'Chicken Coop', 0xa67022);
  registerInteractable([-7.8, 0, 0.5], [1.6, 2.2, 1.6], 'mila', 'Mila', 0xa63c62);
  registerInteractable([10.0, 0, -2.2], [2.0, 2.4, 2.0], 'pukhlya', 'Elder Pukhlya', 0x9c651c);
  registerInteractable([11.8, 0, -3.25], [1.4, 1.4, 1.2], 'apiary_rack', 'Apiary Comb Stand', 0xd69628);
  registerInteractable([2.3, 0, -2.5], [1.3, 1.8, 1.3], 'mailbox', 'Mailbox', 0xa62f46);
  registerInteractable([1.9, 0.35, -5.1], [1.5, 1.6, 1.5], 'porch_chair', 'Porch Hearth', 0xb36c1e);
  registerInteractable([-3.2, getMeadowTerrainHeight(-3.2, -3.5), -3.5], [2.2, 1.8, 1.6], 'hearth_table', 'Hearth Table', 0xd99038);
  registerInteractable([0, 0, -5.8], [1.5, 2.2, 1.2], 'hero_house', 'Farmhouse Door', 0xc98b44);
  registerInteractable([-13.5, 0, -2.5], [1.5, 2.0, 1.4], 'mila_house', "Mila's Cottage", 0xb85a76);
  registerInteractable([13.2, 0, -4.6], [1.5, 2.0, 1.4], 'pukhlya_house', "Pukhlya's House", 0xb8762c);
  registerInteractable([4.8, 0, -8.4], [2.0, 2.2, 1.4], 'barn', 'Barn Workshop', 0x8c5a32);
  registerInteractable([-7.6, 0, -6.0], [2.4, 2.2, 2.0], 'third_house', 'Third House', 0x8f6742);
  registerInteractable([-3.85, 0, -8.0], [1.8, 1.4, 2.0], 'cellar', 'Cellar Hatch', 0xad5218);
  registerInteractable([-13.5, 0, -10.5], [3.5, 2.8, 3.2], 'greenhouse', 'Greenhouse', 0x3b7a5e);
  registerInteractable([BUS_STOP_POS.x, 0, BUS_STOP_POS.z], [3.4, 2.4, 2.5], 'bus_stop', 'Bus Stop', 0x526b8c);
  registerInteractable([POST_OFFICE_POS.interactX, 0, POST_OFFICE_POS.interactZ], [2.4, 2.2, 2.2], 'post_office', 'Post Office', 0xc9934b);
  registerInteractable([-28.0, getMeadowTerrainHeight(-28.0, -30.0), -30.0], [5.2, 5.5, 5.2], 'windmill', 'Old Windmill', 0xc79a52);
  registerInteractable([-36.0, getMeadowTerrainHeight(-36.0, 8.0), 8.0], [3.0, 2.8, 3.0], 'old_well', 'Stone Well', 0x5b8da3);
  registerInteractable([33.0, getMeadowTerrainHeight(33.0, 12.0), 12.0], [5.2, 2.2, 2.8], 'brook_bridge', 'Brook Bridge', 0x8c7048);
  registerInteractable([-18.0, getMeadowTerrainHeight(-18.0, 30.0), 30.0], [3.0, 2.6, 3.0], 'stone_cairn', 'Stone Cairn', 0x7d8a72);
  registerInteractable([36.8, 0.22, 36.5], [4.8, 2.2, 3.0], 'cedar_dock', 'Cedar Dock', 0x875f3f);
  registerInteractable([-46.0, getMeadowTerrainHeight(-46.0, -16.0), -16.0], [3.6, 2.8, 3.6], 'watch_ridge', 'Watch Ridge', 0xc9a04e);
  const milaInteract = markers.find((m) => m.kind === 'mila') ?? null;
  const pukhlyaInteract = markers.find((m) => m.kind === 'pukhlya') ?? null;
  const thirdHouseInteract = markers.find((m) => m.kind === 'third_house') ?? null;
  const postOfficeInteract = markers.find((m) => m.kind === 'post_office') ?? null;
  const guidanceRig = createGuidanceVisualRig(scene);
  const _guidanceTargetPos = new THREE.Vector3();
  const _guidanceTargetOut: GuidanceWorldTarget = {
    key: '',
    position: _guidanceTargetPos,
    ringRadius: 1,
    iconHeight: 1.5,
  };
  const guidanceWorldCoords: Partial<
    Record<InteractionTargetKind, { x: number; y: number; z: number; ringRadius: number; iconHeight: number }>
  > = {
    watering_can: { x: -1.45, y: 0, z: 3.0, ringRadius: 0.72, iconHeight: 1.28 },
    coop: { x: 7.8, y: 0, z: -2.25, ringRadius: 1.45, iconHeight: 1.95 },
    porch_chair: { x: 1.9, y: 0.35, z: -5.1, ringRadius: 0.96, iconHeight: 1.68 },
    pond: { x: 5.3, y: 0, z: 4.6, ringRadius: 1.45, iconHeight: 1.65 },
    hero_house: { x: 0, y: 0, z: -5.8, ringRadius: 1.1, iconHeight: 2.15 },
    mila_house: { x: -13.5, y: 0, z: -2.5, ringRadius: 1.15, iconHeight: 2.2 },
    pukhlya_house: { x: 13.2, y: 0, z: -4.6, ringRadius: 1.15, iconHeight: 2.2 },
    post_office: { x: POST_OFFICE_POS.interactX, y: 0, z: POST_OFFICE_POS.interactZ, ringRadius: 1.4, iconHeight: 2.35 },
    bus_stop: { x: BUS_STOP_POS.x, y: 0, z: BUS_STOP_POS.z, ringRadius: 1.5, iconHeight: 2.4 },
    old_well: { x: -36.0, y: getMeadowTerrainHeight(-36.0, 8.0), z: 8.0, ringRadius: 1.6, iconHeight: 2.55 },
    stone_cairn: { x: -18.0, y: getMeadowTerrainHeight(-18.0, 30.0), z: 30.0, ringRadius: 1.5, iconHeight: 2.45 },
    cedar_dock: { x: 36.8, y: 0.22, z: 36.5, ringRadius: 1.65, iconHeight: 2.2 },
  };
  const resolveGuidanceWorldTarget = (spec: GuidanceTargetSpec): GuidanceWorldTarget | null => {
    if (spec.kind === 'plot' && typeof spec.plotId === 'number') {
      const pp = plotPositions[spec.plotId];
      if (!pp) return null;
      _guidanceTargetPos.set(pp[0], 0, pp[1]);
      _guidanceTargetOut.key = spec.key;
      _guidanceTargetOut.ringRadius = spec.plotId === 1 ? 1.76 : 1.52;
      _guidanceTargetOut.iconHeight = 1.65;
      return _guidanceTargetOut;
    }
    if (spec.kind === 'mila') {
      _guidanceTargetPos.copy(mila.group.position);
      _guidanceTargetOut.key = spec.key;
      _guidanceTargetOut.ringRadius = 0.98;
      _guidanceTargetOut.iconHeight = 2.2;
      return _guidanceTargetOut;
    }
    const coord = guidanceWorldCoords[spec.kind];
    if (!coord) return null;
    _guidanceTargetPos.set(coord.x, coord.y, coord.z);
    _guidanceTargetOut.key = spec.key;
    _guidanceTargetOut.ringRadius = coord.ringRadius;
    _guidanceTargetOut.iconHeight = coord.iconHeight;
    return _guidanceTargetOut;
  };
  const SWEATER_PUKHLYA_Y = getMeadowTerrainHeight(1.35, -4.3);
  const PUKHLYA_HOME_Y = getMeadowTerrainHeight(10.0, -2.2);
  let lastGuidanceHints: boolean | null = null;
  let lastGuidanceHighlightCount = -1;
  let lastGuidancePointerVisible: boolean | null = null;
  let lastGuidanceTargetKey = '';

  // Post-processing Composer (GPU High/Ultra only): Bloom reduced 80% & high threshold for pastel clarity
  let composer: EffectComposer | null = null;
  let renderPass: RenderPass | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let dreadPass: ShaderPass | null = null;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth || 1280, container.clientHeight || 720),
      0.02, // 80% reduced bloom strength (was 0.10)
      0.16, // tight halo radius
      0.985 // strict threshold so walls, sky, and soil never bloom
    );
    composer.addPass(bloomPass);
    dreadPass = new ShaderPass(DreadPostShader);
    composer.addPass(dreadPass);
  }

  // Cached shared crop geometries & materials (Deep saturated pigments, restrained emissive)
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.45, 8);
  const bulbGeo = new THREE.SphereGeometry(0.16, 10, 10);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4c8044, roughness: 0.82 });
  const bloomNormalMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4728e,
    roughness: 0.48,
    sheen: 0.3,
  });
  const bloomReadyMat = new THREE.MeshPhysicalMaterial({
    color: 0xc96985,
    emissive: 0x360d19,
    emissiveIntensity: 0.06,
    roughness: 0.42,
    clearcoat: 0.2,
  });
  const weirdReadyMat = new THREE.MeshPhysicalMaterial({
    color: 0xcdb6a8,
    emissive: 0x3d0d1a,
    emissiveIntensity: 0.07,
    roughness: 0.34,
    clearcoat: 0.45,
  });

  function syncPlotsVisuals() {
    simState.plots.forEach((p, idx) => {
      const rig = plotRigs[idx];
      if (!rig) return;
      while (rig.cropGroup.children.length > 0) {
        rig.cropGroup.remove(rig.cropGroup.children[0]);
      }
      if (p.state === 'empty') return;

      const stageScale = p.state === 'planted' ? 0.52 : p.state === 'watered' ? 0.78 : 1.15;
      const isWeird = p.crop === 'root_eye' || p.crop === 'tooth_bulb';
      const headMat = p.state === 'ready' ? (isWeird ? weirdReadyMat : bloomReadyMat) : bloomNormalMat;

      for (let k = -1; k <= 1; k += 2) {
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.scale.setScalar(stageScale);
        stem.position.set(k * 0.42, 0.22 * stageScale, k * 0.25);
        stem.castShadow = true;
        const bulb = new THREE.Mesh(bulbGeo, headMat);
        bulb.scale.setScalar(stageScale);
        bulb.position.set(k * 0.42, 0.46 * stageScale, k * 0.25);
        bulb.castShadow = true;
        rig.cropGroup.add(stem, bulb);
      }
    });
  }
  syncPlotsVisuals();

  // Movement, Jump (Squash & Stretch), Day 12 Director Choreography, and Camera State
  const keysHeld = new Set<string>();
  let virtualMoveX = 0;
  let virtualMoveZ = 0;
  let playerVelY = 0;
  let isGrounded = true;
  let coyoteTimer = 0;
  let jumpBufferTimer = 0;
  let squashScaleX = 1;
  let squashScaleY = 1;
  let landingImpactTimer = 0;
  let walkCycleDist = 0;
  let stepSfxAccum = 0;
  let curMoveSpeed = 0;
  let prevGarrYaw = Math.PI;
  let interactReachTimer = 0;
  let flyGlideActive = false;
  let aimShootTimer = 0;
  let fenceLungeTimer = 0;
  let inWaterSwim = false;
  let wasInWaterSwim = false;
  let seedShotTimer = 0;
  const seedShotVel = new THREE.Vector3();
  let activeActionMode: ExpressiveActionMode = 'none';
  const hitStop = new HitStopController();
  const _hitStopScratch = { simDt: 0, hitStopActive: false, hitStopRemaining: 0, flashAlpha: 0 };
  const cameraShake = new CameraShakeRig();
  const _shakeScratch = { offsetX: 0, offsetY: 0, offsetZ: 0, rotZ: 0, pitchX: 0, active: false };
  let appliedShakeX = 0;
  let appliedShakeY = 0;
  let appliedShakeZ = 0;
  let appliedShakeRotZ = 0;
  let appliedShakePitchX = 0;
  let lastHitCount = 0;
  let lastParryCount = 0;
  let parryRingTimer = 0;
  let hitFovOffset = 0;
  let lastTelegraphSin = 0;
  let recenterActive = false;
  let scaredCooldown = 0;
  let activeInputMode: InputMode = 'keyboard';
  let lastGamepadInteractDown = false;
  let lastGamepadJumpDown = false;

  const triggerTargetImpact = (targetIdx: number, hitPos: THREE.Vector3, isMelee = false) => {
    const t = sparringTargets[targetIdx];
    if (!t) return;
    const parryEval = evaluateParryWindow(lastTelegraphSin, t.wobbleVel, isMelee);
    t.wobbleVel = (targetIdx === 1 ? 14.5 : 11.5) * (parryEval.isParry ? 1.32 : 1.0);
    t.flashTimer = parryEval.isParry ? 0.24 : 0.18;
    hitStop.trigger(parryEval.hitStopMs);
    cameraShake.addDirectionalTrauma(
      parryEval.trauma,
      hitPos.x - garr.group.position.x,
      hitPos.z - garr.group.position.z
    );
    hitFovOffset = Math.min(2.4, hitFovOffset + (parryEval.isParry ? 2.1 : 1.3));
    lastHitCount++;
    if (parryEval.isParry) {
      lastParryCount++;
      parryRingTimer = 0.28;
      parryRingMesh.position.copy(hitPos);
      parryRingMesh.lookAt(camera.position);
      parryRingMesh.scale.setScalar(0.55);
      parryRingMesh.visible = true;
    }
    audioEngine.playPureWaveChord();
    sparkMat.color.setHex(parryEval.isParry ? 0xfff0a8 : 0xffd272);
    for (let i = 0; i < sparkCount; i++) {
      const sp = sparkStates[i];
      const ang = (i / sparkCount) * Math.PI * 2;
      const spd = (2.4 + (i % 5) * 0.68) * (parryEval.isParry ? 1.35 : 1.0);
      sp.x = hitPos.x;
      sp.y = hitPos.y;
      sp.z = hitPos.z;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = (2.1 + (i % 4) * 0.72) * (parryEval.isParry ? 1.25 : 1.0);
      sp.vz = Math.sin(ang) * spd;
      sp.life = 0.42 + (i % 3) * 0.08;
    }
    sparkInst.visible = true;
  };

  // Day 12 Real-time Event Choreography & Day 7 Pre-Freeze Sequence State
  let day12EventTime = 0;
  let day12HardstopDone = false;
  let day12WaveAnimTime = 0;
  let day12StepBackAnimTime = 0;
  let day12ReadyNotified = false;
  let day12CocoaPlayed = false;
  let day12SixthWatchTime = 0;
  let day12SixthCluckTriggered = false;
  let warmWavePulse = 0;
  let blinkDesatPulse = 0;
  let day7SequenceTimer = 0;
  let day7FootstepTimer = 0;
  const hiddenNeighborHint = { visible: false, speaker: 'pukhlya' as const, screenX: 0, screenY: 0 };
  const hiddenWorldPrompt: WorldPromptData = { visible: false, screenX: 0, screenY: 0, label: '' };

  const pointerNdc = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  let lastMoveRaycast = 0;
  const pointerDownPos = { x: 0, y: 0 };
  const initialCanvasRect = renderer.domElement.getBoundingClientRect();
  let cachedViewW = container.clientWidth || initialCanvasRect.width || window.innerWidth;
  let cachedViewH = container.clientHeight || initialCanvasRect.height || window.innerHeight;
  let cachedRectLeft = initialCanvasRect.left;
  let cachedRectTop = initialCanvasRect.top;
  const updatePointerNdc = (clientX: number, clientY: number) => {
    const viewW = cachedViewW || 1;
    const viewH = cachedViewH || 1;
    pointerNdc.x = ((clientX - cachedRectLeft) / viewW) * 2 - 1;
    pointerNdc.y = -((clientY - cachedRectTop) / viewH) * 2 + 1;
  };

  // RMB + LMB Cursor-Directed Movement State + Ground Steering Reticle
  let leftMouseHeld = false;
  let rightMouseHeld = false;
  let rightDownTime = 0;
  let chordMoveActive = false;
  let chordMoveUsed = false;

  const cursorReticleGroup = new THREE.Group();
  const reticleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: 0xe6a23c, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
  );
  reticleRing.rotation.x = -Math.PI / 2;
  const reticleDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd782, transparent: true, opacity: 0.92, depthWrite: false })
  );
  reticleDot.rotation.x = -Math.PI / 2;
  reticleDot.position.y = 0.006;
  cursorReticleGroup.add(reticleRing, reticleDot);
  cursorReticleGroup.position.y = 0.04;
  cursorReticleGroup.visible = false;
  outdoorRoot.add(cursorReticleGroup);

  function applyGraphicsSettings() {
    const isHighOrUltra = graphicsQuality === 'high' || graphicsQuality === 'ultra';
    renderer.shadowMap.enabled = !isSoftwareGl && isHighOrUltra;
    keyLight.castShadow = activeInteriorId === null && !isSoftwareGl && isHighOrUltra;
    godRaysGroup.visible = isHighOrUltra;
    grassInst.count = graphicsQuality === 'low' ? 60 : graphicsQuality === 'medium' ? 140 : grassCount;
    flowerInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 28 : flowerCount;
    reedInst.count = graphicsQuality === 'low' ? 20 : graphicsQuality === 'medium' ? 30 : reedCount;
    cattailInst.count = graphicsQuality === 'low' ? 0 : Math.min(cattailCount, Math.ceil(reedInst.count / 2));
    pebbleInst.count = graphicsQuality === 'low' ? 24 : graphicsQuality === 'medium' ? 48 : pebbleCount;
    fernInst.count = graphicsQuality === 'low' ? 16 : graphicsQuality === 'medium' ? 32 : fernCount;
    cloverInst.count = graphicsQuality === 'low' ? 24 : graphicsQuality === 'medium' ? 56 : cloverCount;
    beeSwarmInst.count = graphicsQuality === 'low' ? 10 : graphicsQuality === 'medium' ? 16 : beeCount;
    beeWingsInst.count = beeSwarmInst.count;
    smokerPuffInst.count = graphicsQuality === 'low' ? 4 : graphicsQuality === 'medium' ? 8 : smokerPuffCount;
    dewMistInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 8 : dewMistCount;
    sporeInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 24 : sporeCount;
    petalInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 14 : petalCount;
    snowInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 28 : snowCount;
    smokeInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 12 : smokeCount;
    mothInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 6 : mothCount;
    fireflyInst.count = graphicsQuality === 'low' ? 0 : graphicsQuality === 'medium' ? 10 : fireflyCount;
    lilyPadInst.count = graphicsQuality === 'low' ? 6 : lilyPadCount;
    lotusBloomInst.count = graphicsQuality === 'low' ? 4 : lilyPadCount;
    fenceCapInst.visible = graphicsQuality !== 'low';
    if (bloomPass) {
      bloomPass.enabled = !isSoftwareGl && isHighOrUltra;
      bloomPass.strength = graphicsQuality === 'ultra' ? 0.038 : 0.024;
      bloomPass.threshold = 0.97;
      bloomPass.radius = 0.18;
    }
    if (dreadPass) {
      dreadPass.enabled = !isSoftwareGl && graphicsQuality === 'ultra';
    }
  }
  applyGraphicsSettings();

  let cvInitialized = false;
  let cvCampaign = '';
  let cvProtagonist = '';
  let cvWinterFrost = false;
  let cvCarryingEmber = false;
  let cvPondThawed = false;
  let cvEnding: string | null = null;
  let cvScreen = '';
  let cvInterior: InteriorId | null = null;
  let cvActionMode = '';
  let cvShowThird = false;

  function syncCampaignVisuals() {
    const campaign = simState.campaignMode ?? 'main';
    const protagonist = simState.protagonist ?? 'garr';
    const isWinterFrost = campaign === 'winter_frost' || simState.day >= 22;
    const carryingEmber = Boolean(simState.carryingEmber);
    const pondThawed = Boolean(simState.pondThawed);
    const ending = simState.ending ?? null;
    const showThird = isThirdHouseVisible(simState);
    if (
      cvInitialized &&
      cvCampaign === campaign &&
      cvProtagonist === protagonist &&
      cvWinterFrost === isWinterFrost &&
      cvCarryingEmber === carryingEmber &&
      cvPondThawed === pondThawed &&
      cvEnding === ending &&
      cvScreen === screenState &&
      cvInterior === activeInteriorId &&
      cvActionMode === activeActionMode &&
      cvShowThird === showThird
    ) {
      return;
    }
    cvInitialized = true;
    cvCampaign = campaign;
    cvProtagonist = protagonist;
    cvWinterFrost = isWinterFrost;
    cvCarryingEmber = carryingEmber;
    cvPondThawed = pondThawed;
    cvEnding = ending;
    cvScreen = screenState;
    cvInterior = activeInteriorId;
    cvActionMode = activeActionMode;
    cvShowThird = showThird;

    const isAct2Campaign = campaign === 'lower_apiaries';
    const isMilaPlayer = protagonist === 'mila';
    garr.hatPivot.visible = !isMilaPlayer;
    garr.milaCostumeGroup.visible = isMilaPlayer;
    garr.hairBowGroup.visible = isMilaPlayer;
    if (screenState === 'title' || activeInteriorId !== null || activeActionMode !== 'fence_lunge') {
      garr.hipCaneGroup.visible = !isMilaPlayer;
    }
    mila.group.visible = !isMilaPlayer;
    if (milaInteract) {
      milaInteract.mesh.visible = !isMilaPlayer;
      milaInteract.hitMesh.visible = !isMilaPlayer;
    }
    groundMat.color.setHex(
      isWinterFrost ? 0xe8f1f8 : isAct2Campaign ? 0xdcccb2 : 0xdbe6d5
    );
    pondIceMesh.visible = isWinterFrost;
    pondIceRimMesh.visible = isWinterFrost;
    pondIceShardsInst.visible = isWinterFrost;
    pondIceGlow.visible = isWinterFrost && pondThawed;
    playerLantern.color.setHex(carryingEmber ? 0xff8c2b : 0xffc675);
    postOfficeGroup.visible = isAct2Campaign;
    if (postOfficeInteract) {
      postOfficeInteract.mesh.visible = isAct2Campaign;
      postOfficeInteract.hitMesh.visible = isAct2Campaign;
    }
    setDatasetIfChanged('campaign', campaign);
    setDatasetIfChanged('protagonist', protagonist);

    thirdHouse.group.visible = showThird;
    elderberryBush.visible = !showThird;
    thirdHouse.silhouetteGroup.visible = showThird && ending === 'seventh';
    if (thirdHouseInteract) {
      thirdHouseInteract.mesh.visible = showThird;
      thirdHouseInteract.hitMesh.visible = showThird;
    }
    setDatasetIfChanged('thirdHouse', showThird ? 'visible' : 'hidden');
    setDatasetIfChanged('interior', activeInteriorId ?? 'outdoor');
  }

  function triggerJumpInternal() {
    jumpBufferTimer = 0.12;
  }

  let lastHoveredLabel: string | null = null;
  let lastPointerCursor = '';
  const raycastHits: THREE.Intersection[] = [];

  const setPointerCursor = (cursorStyle: string) => {
    if (cursorStyle !== lastPointerCursor) {
      lastPointerCursor = cursorStyle;
      renderer.domElement.style.cursor = cursorStyle;
    }
  };

  const setHoveredState = (label: string | null, cursorStyle: string) => {
    if (label !== lastHoveredLabel) {
      lastHoveredLabel = label;
      callbacksRef.current.onHoverChange?.(label);
    }
    setPointerCursor(cursorStyle);
  };

  function syncChordSteering(buttonsBitmask?: number) {
    if (typeof buttonsBitmask === 'number') {
      leftMouseHeld = (buttonsBitmask & 1) !== 0;
      rightMouseHeld = (buttonsBitmask & 2) !== 0;
    }
    const bothDown = screenState === 'playing' && leftMouseHeld && rightMouseHeld;
    chordMoveActive = bothDown;
    if (bothDown) {
      chordMoveUsed = true;
      controls.enableRotate = false;
      controls.enablePan = false;
      setPointerCursor('crosshair');
    } else if (!leftMouseHeld && !rightMouseHeld) {
      controls.enableRotate = true;
      controls.enablePan = true;
    }
  }

  const triggerNearestInteractInternal = () => {
    if (activeInteriorId !== null) {
      let bestId: string | null = null;
      let bestDist = 2.6;
      for (const [id, obj] of Object.entries(interiorRig.propMap)) {
        if (!obj.visible) continue;
        const dx = garr.group.position.x - obj.position.x;
        const dz = garr.group.position.z - obj.position.z;
        const d = Math.hypot(dx, dz);
        if (d < bestDist) {
          bestDist = d;
          bestId = id;
        }
      }
      if (bestId) {
        callbacksRef.current.onInteriorItemClick?.(bestId);
      }
      return;
    }
    if (activeStreamedRegion) {
      const regItems = activeStreamedRegion.getInteractables(activeWorldState);
      let bestItem: RegionInteractable | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < regItems.length; i++) {
        const it = regItems[i];
        const d = Math.hypot(garr.group.position.x - it.x, garr.group.position.z - it.z);
        if (d <= it.radius && d < bestDist) {
          bestDist = d;
          bestItem = it;
        }
      }
      if (bestItem) {
        interactReachTimer = 0.52;
        if (bestItem.kind === 'transition' && bestItem.transitionId) {
          void transitionThroughGateInternal(bestItem.transitionId);
        } else {
          callbacksRef.current.onRegionInteract?.(bestItem);
        }
      }
      return;
    }

    // Check R01 physical transition signposts (Quiet Meadow -> Old Village / Great Forest)
    for (let i = 0; i < r01TransitionInteractables.length; i++) {
      const gate = r01TransitionInteractables[i];
      const d = Math.hypot(garr.group.position.x - gate.x, garr.group.position.z - gate.z);
      if (d <= gate.radius && gate.transitionId) {
        interactReachTimer = 0.52;
        void transitionThroughGateInternal(gate.transitionId);
        return;
      }
    }

    let nearest: { kind: InteractionTargetKind; id?: number; dist: number } | null = null;
    for (const m of markers) {
      if (!m.mesh.visible) continue;
      const d = garr.group.position.distanceTo(m.mesh.position);
      if (d < 3.6 && (!nearest || d < nearest.dist)) {
        nearest = { kind: m.kind, id: m.id, dist: d };
      }
    }
    if (nearest) {
      interactReachTimer = 0.52;
      if (nearest.kind === 'pukhlya') pukhlyaGreetTimer = 3.2;
      callbacksRef.current.onInteract(nearest.kind, nearest.id);
    }
  };

  // Event Listeners
  const onKeyDown = (e: KeyboardEvent) => {
    if (screenState !== 'playing') return;
    if (activeInputMode !== 'keyboard' && !isMobileViewport) {
      activeInputMode = 'keyboard';
      setDatasetIfChanged('inputMode', 'keyboard');
      callbacksRef.current.onInputModeChange?.('keyboard');
    }
    keysHeld.add(e.code);

    if (e.code === keyBindings.jump || e.code === 'Space') {
      triggerJumpInternal();
    }
    if (e.code === keyBindings.recenterCamera || e.code === 'KeyV') {
      recenterActive = true;
    }
    if (e.code === keyBindings.interact) {
      triggerNearestInteractInternal();
    }
    if (activeInteriorId === null && !e.repeat) {
      if (e.code === 'KeyF') {
        flyGlideActive = !flyGlideActive;
        if (flyGlideActive) {
          inWaterSwim = false;
          if (isGrounded) {
            playerVelY = 3.6;
            isGrounded = false;
          }
          audioEngine.playActionSfx('jump');
        }
      } else if (e.code === 'KeyQ') {
        aimShootTimer = 0.85;
        fenceLungeTimer = 0;
        let aimYaw = garr.group.rotation.y;
        let bestQDist = 6.5;
        for (let ti = 0; ti < sparringTargets.length; ti++) {
          const trg = sparringTargets[ti];
          const dx = trg.rig.group.position.x - garr.group.position.x;
          const dz = trg.rig.group.position.z - garr.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d < bestQDist && d > 0.2) {
            bestQDist = d;
            aimYaw = Math.atan2(dx, dz);
          }
        }
        garr.group.rotation.y = aimYaw;
        seedShotMesh.position.set(
          garr.group.position.x + Math.sin(aimYaw) * 0.52,
          garr.group.position.y + 1.15,
          garr.group.position.z + Math.cos(aimYaw) * 0.52
        );
        seedShotVel.set(Math.sin(aimYaw) * 11.5, 2.2, Math.cos(aimYaw) * 11.5);
        seedShotTimer = 1.1;
        seedShotMesh.visible = true;
        audioEngine.playUiClick();
      } else if (e.code === 'KeyR') {
        fenceLungeTimer = 0.65;
        aimShootTimer = 0;
        let lungeYaw = garr.group.rotation.y;
        let bestIdx = -1;
        let bestDist = 3.65;
        for (let ti = 0; ti < sparringTargets.length; ti++) {
          const trg = sparringTargets[ti];
          const dx = trg.rig.group.position.x - garr.group.position.x;
          const dz = trg.rig.group.position.z - garr.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d <= bestDist) {
            bestDist = d;
            bestIdx = ti;
            if (d > 0.2) lungeYaw = Math.atan2(dx, dz);
          }
        }
        garr.group.rotation.y = lungeYaw;
        garr.group.position.x = THREE.MathUtils.clamp(
          garr.group.position.x + Math.sin(lungeYaw) * 0.38,
          WORLD_BOUNDS.minX + 0.5,
          WORLD_BOUNDS.maxX - 0.5
        );
        garr.group.position.z = THREE.MathUtils.clamp(
          garr.group.position.z + Math.cos(lungeYaw) * 0.38,
          WORLD_BOUNDS.minZ + 0.5,
          WORLD_BOUNDS.maxZ - 0.5
        );
        audioEngine.playActionSfx('step');
        if (bestIdx >= 0) {
          const hitTrg = sparringTargets[bestIdx];
          _v1.set(
            hitTrg.rig.group.position.x,
            hitTrg.rig.hitCenterY,
            hitTrg.rig.group.position.z
          );
          triggerTargetImpact(bestIdx, _v1, true);
        }
      }
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keysHeld.delete(e.code);
    if ((e.code === keyBindings.jump || e.code === 'Space') && playerVelY > 0) {
      playerVelY *= 0.48;
    }
  };

  const clearInputState = () => {
    keysHeld.clear();
    virtualMoveX = 0;
    virtualMoveZ = 0;
    jumpBufferTimer = 0;
    leftMouseHeld = false;
    rightMouseHeld = false;
    chordMoveActive = false;
    chordMoveUsed = false;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    cursorReticleGroup.visible = false;
    setHoveredState(null, '');
  };

  const onVisibilityChange = () => {
    if (document.hidden) clearInputState();
  };

  const onPointerLeave = () => setHoveredState(null, '');
  const onPointerMove = (e: PointerEvent) => {
    updatePointerNdc(e.clientX, e.clientY);
    syncChordSteering(e.buttons);

    if (screenState !== 'playing') return;
    if (chordMoveActive) {
      setHoveredState(null, 'crosshair');
      return;
    }
    if (e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - lastMoveRaycast < 65) return;
    lastMoveRaycast = now;

    raycaster.setFromCamera(pointerNdc, camera);
    raycastHits.length = 0;
    raycaster.intersectObjects(activeInteriorId ? interiorRig.interactables : interactables, false, raycastHits);
    if (raycastHits.length > 0 && raycastHits[0].object.visible) {
      const label = raycastHits[0].object.userData.label ?? null;
      setHoveredState(label, 'pointer');
    } else {
      setHoveredState(null, '');
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    updatePointerNdc(e.clientX, e.clientY);
    pointerDownPos.x = e.clientX;
    pointerDownPos.y = e.clientY;

    if (e.button === 0) leftMouseHeld = true;
    if (e.button === 2) {
      rightMouseHeld = true;
      rightDownTime = performance.now();
      if (!leftMouseHeld) chordMoveUsed = false;
    }
    syncChordSteering(e.buttons);

    if (e.shiftKey && e.button === 0 && !chordMoveActive) {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    } else {
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const wasChordUsed = chordMoveUsed;
    if (e.button === 0) leftMouseHeld = false;
    if (e.button === 2) {
      rightMouseHeld = false;
      const tapMs = performance.now() - rightDownTime;
      if (
        screenState === 'playing' &&
        keyBindings.jump === 'MouseRight' &&
        !wasChordUsed &&
        !leftMouseHeld &&
        tapMs < 280
      ) {
        triggerJumpInternal();
      }
    }
    syncChordSteering(e.buttons);
    if (!leftMouseHeld && !rightMouseHeld) {
      chordMoveUsed = false;
      setPointerCursor('');
    }

    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    if (e.button !== 0 || screenState !== 'playing' || wasChordUsed) return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    updatePointerNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    raycastHits.length = 0;
    if (activeInteriorId !== null) {
      raycaster.intersectObjects(interiorRig.interactables, false, raycastHits);
      if (raycastHits.length > 0 && raycastHits[0].object.userData.interiorItemId) {
        callbacksRef.current.onInteriorItemClick?.(raycastHits[0].object.userData.interiorItemId as string);
      }
      return;
    }
    raycaster.intersectObjects(interactables, false, raycastHits);
    if (raycastHits.length > 0 && raycastHits[0].object.visible) {
      const { kind, id } = raycastHits[0].object.userData as { kind: InteractionTargetKind; id?: number };
      interactReachTimer = 0.52;
      if (kind === 'pukhlya') pukhlyaGreetTimer = 3.2;
      callbacksRef.current.onInteract(kind, id);
    }
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();
  const onControlsStart = () => {
    recenterActive = false;
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const resized = w !== cachedViewW || h !== cachedViewH;
    cachedViewW = w;
    cachedViewH = h;
    const rect = renderer.domElement.getBoundingClientRect();
    cachedRectLeft = rect.left;
    cachedRectTop = rect.top;
    if (!resized) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) composer.setSize(w, h);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputState);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', onResize);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', clearInputState);
  renderer.domElement.addEventListener('contextmenu', onContextMenu);
  controls.addEventListener('start', onControlsStart);

  if(isSoftwareGl)simplifyLighting(scene);
  progressTracker.advance('shaders', 'Compiling meadow shaders...');
  if (!isSoftwareGl && typeof renderer.compileAsync === 'function') {
    renderer
      .compileAsync(scene, camera)
      .then(() => {
        if (!disposed) progressTracker.complete('Meadow ready');
      })
      .catch(() => {
        if (!disposed) progressTracker.complete('Meadow ready');
      });
  } else {
    if (!isSoftwareGl) renderer.compile(scene, camera);
    progressTracker.complete('Meadow ready');
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  let frameId = 0;
  let disposed = false;

  let activeSyncFence: WebGLSync | null = null;
  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (activeSyncFence) {
      gl.deleteSync(activeSyncFence);
      activeSyncFence = null;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    activeSyncFence = sync;
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (activeSyncFence) {
          gl.deleteSync(activeSyncFence);
          activeSyncFence = null;
        }
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (activeSyncFence) {
          gl.deleteSync(activeSyncFence);
          activeSyncFence = null;
        }
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  let parked = false;
  function tick() {
    if (disposed) return;
    if (screenState === 'title' && !activeInteriorId) {
      parked = true;
      return;
    }

    // Restore clean un-shaken camera transform before OrbitControls or follow math
    if (
      appliedShakeX !== 0 ||
      appliedShakeY !== 0 ||
      appliedShakeZ !== 0 ||
      appliedShakeRotZ !== 0 ||
      appliedShakePitchX !== 0
    ) {
      camera.position.x -= appliedShakeX;
      camera.position.y -= appliedShakeY;
      camera.position.z -= appliedShakeZ;
      camera.rotation.z -= appliedShakeRotZ;
      camera.rotation.x -= appliedShakePitchX;
      appliedShakeX = 0;
      appliedShakeY = 0;
      appliedShakeZ = 0;
      appliedShakeRotZ = 0;
      appliedShakePitchX = 0;
    }

    timer.update();

    // Pause fast-path: keep camera orbit smooth & advance timer without stepping world/particles/GPUBuffers
    if (screenState === 'paused') {
      controls.update();
      if (composer && !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra')) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
      return;
    }

    const rawDt = timer.getDelta();
    const clampedFrameDt = Math.min(rawDt, isSoftwareGl ? 0.18 : 0.05);
    const realDt = Math.min(rawDt, 1.5);
    const hitStep = hitStop.step(realDt, _hitStopScratch);
    // HitStop freezes simDt for 50..100ms while cameraShake, flash, & sparks stay live
    const dt = Math.min(hitStep.simDt, clampedFrameDt);
    const elapsed = timer.getElapsed();
    windTimeUniform.value = elapsed;

    const dread =
      dreadOverride !== null ? Math.max(0, Math.min(1, dreadOverride)) : cachedDreadBase;
    if (dread !== lastShadowDread) {
      lastShadowDread = dread;
      cachedShadowCfg = computeShadowConfig(dread);
    }
    const shadowCfg = cachedShadowCfg;
    audioEngine.setDread(dread);
    const dreadQ = Math.round(dread * 1000);
    if (dreadQ !== lastDsDreadQ) {
      lastDsDreadQ = dreadQ;
      setDatasetIfChanged('dread', dread.toFixed(3));
    }
    const shadowLenQ = Math.round(shadowCfg.shadowLength * 10);
    if (shadowLenQ !== lastDsShadowLenQ) {
      lastDsShadowLenQ = shadowLenQ;
      setDatasetIfChanged('shadowLen', shadowCfg.shadowLength.toFixed(1));
    }
    const treeMulQ = Math.round(shadowCfg.treeShadowMultiplier * 100);
    if (treeMulQ !== lastDsTreeMulQ) {
      lastDsTreeMulQ = treeMulQ;
      setDatasetIfChanged('treeShadowMul', shadowCfg.treeShadowMultiplier.toFixed(2));
    }
    const ovrQ = dreadOverride === null ? -9999 : Math.round(dreadOverride * 100);
    if (ovrQ !== lastDsDreadOvrQ) {
      lastDsDreadOvrQ = ovrQ;
      setDatasetIfChanged('dreadOverride', dreadOverride === null ? 'auto' : dreadOverride.toFixed(2));
    }
    const traumaQ = Math.round(cameraShake.trauma * 100);
    const hitStopFlag = hitStep.hitStopActive ? 1 : 0;
    if (
      hitStopFlag !== lastDsCombatHitStop ||
      traumaQ !== lastDsCombatTraumaQ ||
      lastHitCount !== lastDsCombatHits ||
      lastParryCount !== lastDsCombatParries
    ) {
      lastDsCombatHitStop = hitStopFlag;
      lastDsCombatTraumaQ = traumaQ;
      lastDsCombatHits = lastHitCount;
      lastDsCombatParries = lastParryCount;
      setDatasetIfChanged(
        'combatJuice',
        `${hitStopFlag}:${cameraShake.trauma.toFixed(2)}:${lastHitCount}:${lastParryCount}`
      );
    }

    // 1. Atmosphere, Sky, Fog & Shadows (campaign biome-tinted via pre-allocated lookup)
    const isEvening = simState.phase === 'evening';
    const isWinterBiome = simState.campaignMode === 'winter_frost' || simState.day >= 22;
    garden.update(elapsed, isEvening, isWinterBiome);
    const biomeKey = isWinterBiome
      ? 'winter_frost'
      : simState.campaignMode === 'lower_apiaries'
        ? 'lower_apiaries'
        : simState.campaignMode === 'mila_prequel'
          ? 'mila_prequel'
          : 'main';
    const biomeCfg = BIOME_ATMOSPHERE[biomeKey];
    if (!activeInteriorId && screenState === 'playing') {
      if (activeStreamedRegion) {
        activeStreamedRegion.update(dt, elapsed, {
          world: activeWorldState,
          playerX: garr.group.position.x,
          playerZ: garr.group.position.z,
          playerSpeed: curMoveSpeed,
          speakingNpcId,
        });
      } else {
        valley.update(dt, graphicsQuality, isWinterBiome);
        const camX = camera.position.x;
        const camZ = camera.position.z;
        for (let li = 0; li < r01LodProxies.length; li++) {
          const lp = r01LodProxies[li];
          const dx = lp.root.position.x - camX;
          const dz = lp.root.position.z - camZ;
          const useFar = dx * dx + dz * dz > lp.distSq;
          lp.hiPivot.visible = !useFar;
          lp.farProxy.visible = useFar;
        }
      }
    }
    skyDome.position.set(garr.group.position.x, 0, garr.group.position.z);
    const daySky = _color.setHex(biomeCfg.daySkyHex);
    const dreadBlend = Math.min(1, dread * 0.65 + (isEvening ? 0.5 : 0));
    if (activeStreamedRegion && activeInteriorId === null) {
      const regAtmo = activeStreamedRegion.getAtmosphere(activeWorldState);
      skyColor.setHex(regAtmo.skyColorHex);
      (scene.background as THREE.Color).copy(skyColor);
      skyDome.visible = true;
      skyUniforms.uHorizonColor.value.copy(skyColor);
      skyUniforms.uZenithColor.value.setHex(regAtmo.zenithColorHex);
      skyUniforms.uWarmBand.value = isEvening ? 0.14 : 0.24;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(regAtmo.fogColorHex);
        scene.fog.density = regAtmo.fogDensity;
      }
    } else {
      skyColor.setRGB(
        THREE.MathUtils.lerp(daySky.r, biomeCfg.duskR, dreadBlend),
        THREE.MathUtils.lerp(daySky.g, biomeCfg.duskG, dreadBlend),
        THREE.MathUtils.lerp(daySky.b, biomeCfg.duskB, dreadBlend)
      );
      (scene.background as THREE.Color).copy(skyColor);
      skyDome.visible = activeInteriorId === null;
      skyUniforms.uHorizonColor.value.copy(skyColor);
      skyUniforms.uZenithColor.value.setRGB(
        THREE.MathUtils.lerp(biomeCfg.zenithR, 0.07, dreadBlend),
        THREE.MathUtils.lerp(biomeCfg.zenithG, 0.06, dreadBlend),
        THREE.MathUtils.lerp(biomeCfg.zenithB, 0.16, dreadBlend)
      );
      skyUniforms.uWarmBand.value =
        (isEvening ? 0.14 : THREE.MathUtils.lerp(biomeCfg.warmBand, 0.06, dread)) +
        (simState.carryingEmber ? 0.08 : 0);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyColor);
        scene.fog.density = .009 + biomeCfg.baseFog + dread * 0.01 + (isEvening ? 0.006 : 0);
      }
    }

    // Pond darkening on Day 12+ & dynamic caustic surface shimmer (outdoor only)
    const pondDarkened = Boolean(simState.day12PondDarkened);
    if (pondDarkened !== lastPondDarkened) {
      lastPondDarkened = pondDarkened;
      const pondMat = pond.waterMesh.material as THREE.MeshPhysicalMaterial;
      pondMat.color.setHex(pondDarkened ? 0x193442 : 0x406564);
      brookWaterMat.color.setHex(pondDarkened ? 0x203642 : 0x406862);
    }
    if (activeInteriorId === null) {
      pond.waterMesh.position.y = 0.032 + Math.sin(elapsed * 1.45) * 0.008;
      brookMesh.position.y = -0.18 + Math.sin(elapsed * 1.3 + 0.6) * 0.008;

      // Task 14D (Slice A): Live 3D Hearth Table state, steam animation & Pond Bobber ripple physics
      const ruralState = getRuralLifeState(activeWorldState);
      hearthTableRig.teaCupsGroup.visible = ruralState.hearthTeaCount > 0 || ruralState.cozyReturnCompleted;
      hearthTableRig.honeyBowlGroup.visible = ruralState.honeyBaitCount > 0 || ruralState.coopFedWithHoney;
      hearthTableRig.amberCandleFlame.scale.setScalar(
        ruralState.amberLanternCharged ? 1.32 + Math.sin(elapsed * 6.5) * 0.14 : 0.72
      );
      hearthTableRig.decorWreath.visible = ruralState.porchDecor === 'lavender_wreath';
      hearthTableRig.decorChimes.visible = ruralState.porchDecor === 'brass_chimes';
      hearthTableRig.decorKintsugi.visible = ruralState.porchDecor === 'kintsugi_lantern';
      if (hearthTableRig.decorChimes.visible) {
        hearthTableRig.decorChimes.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
      }
      for (let sp = 0; sp < hearthTableRig.steamPuffs.length; sp++) {
        const puff = hearthTableRig.steamPuffs[sp];
        const phase = (elapsed * 0.45 + sp * 0.25) % 1;
        puff.position.y = 1.66 + phase * 0.62;
        puff.position.x = -0.52 + Math.sin(elapsed * 1.5 + sp * 1.4) * 0.08 + (sp % 2) * 0.36;
        const sc = 0.65 + phase * 0.85;
        puff.scale.setScalar(sc);
      }

      pondBobberGroup.visible = pondBobberMode !== 'idle' && activeStreamedRegion === null;
      if (pondBobberGroup.visible) {
        const isBite = pondBobberMode === 'bite';
        bobberFloat.position.y = isBite
          ? -0.075 + Math.sin(elapsed * 18) * 0.032
          : Math.sin(elapsed * 3.1) * 0.022;
        bobberTip.position.y = bobberFloat.position.y + 0.21;
        const rPhase1 = (elapsed * (isBite ? 1.9 : 0.75)) % 1;
        const rPhase2 = (rPhase1 + 0.5) % 1;
        bobberRipple1.scale.setScalar(0.8 + rPhase1 * (isBite ? 4.4 : 2.6));
        bobberRippleMat1.opacity = (1 - rPhase1) * (isBite ? 0.85 : 0.52);
        bobberRipple2.scale.setScalar(0.8 + rPhase2 * (isBite ? 4.8 : 2.9));
        bobberRippleMat2.opacity = (1 - rPhase2) * (isBite ? 0.75 : 0.28);
      }
    }

    // Outer countryside kinetic landmarks (skip updates while indoors or beyond visual horizon)
    if (activeInteriorId === null) {
      const maxOuterAnimDistSq = 68 * 68;
      if (camera.position.distanceToSquared(windmillRig.group.position) < maxOuterAnimDistSq) {
        windmillRig.bladesPivot.rotation.z -= dt * (0.42 + dread * 0.28);
      }
      if (camera.position.distanceToSquared(stoneWellRig.group.position) < maxOuterAnimDistSq) {
        stoneWellRig.bucketPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.045;
        stoneWellRig.bellPivot.rotation.z = Math.sin(elapsed * 1.7 + 0.4) * (0.04 + dread * 0.05);
      }
      if (camera.position.distanceToSquared(cedarDockRig.group.position) < maxOuterAnimDistSq) {
        cedarDockRig.skiffPivot.position.y = -0.09 + Math.sin(elapsed * 1.4) * 0.025;
        cedarDockRig.skiffPivot.rotation.z = Math.sin(elapsed * 1.1 + 0.3) * 0.042;
        cedarDockRig.bobberLanternPivot.rotation.z = Math.sin(elapsed * 1.85) * 0.075;
      }
      if (camera.position.distanceToSquared(watchRidgeRig.group.position) < maxOuterAnimDistSq) {
        watchRidgeRig.gnomonShadow.rotation.y = 0.65 + dread * 0.25 + Math.sin(elapsed * 0.6) * 0.03;
      }
    }

    // Key light shadow direction & stretch (plus dynamic ground silhouettes for all trees & buildings)
    const stretchFactor = (shadowCfg.shadowLength - 20) / 130;
    const baseSunAngle = simState.day === 2 ? 0.4 : simState.day === 12 ? 0.6 : 0.75;
    const sunElev = THREE.MathUtils.lerp(14, 6, stretchFactor);
    const rawSunX = simState.day === 17 ? 0 : Math.cos(baseSunAngle) * 18;
    const rawSunZ = simState.day === 17 ? 22 : -Math.sin(baseSunAngle) * 16;
    let sunX = rawSunX;
    let sunZ = rawSunZ;

    if (simState.day !== 17 && (shadowCfg.turnsTowardPlayer || (simState.day === 12 && day12EventTime > 4.5))) {
      const turnAmt = simState.day === 12 && simState.day12EyeActive ? 0.5 : shadowCfg.playerTurnFactor;
      _v1.copy(garr.group.position).normalize().multiplyScalar(-20);
      sunX = THREE.MathUtils.lerp(sunX, _v1.x, turnAmt);
      sunZ = THREE.MathUtils.lerp(sunZ, _v1.z, turnAmt);
    }
    if (activeStreamedRegion) {
      const regAtmo = activeStreamedRegion.getAtmosphere(activeWorldState);
      keyLight.target.position.set(garr.group.position.x, garr.group.position.y, garr.group.position.z);
      keyLight.position.set(
        garr.group.position.x + sunX * 1.4,
        garr.group.position.y + sunElev * 1.6,
        garr.group.position.z + sunZ * 1.4
      );
      skyUniforms.uSunDir.value.set(sunX, sunElev, sunZ).normalize();
      keyLight.color.setHex(regAtmo.sunTintHex);
      keyLight.intensity = regAtmo.sunIntensity;
    } else {
      keyLight.target.position.set(0, 0, 0);
      keyLight.position.set(sunX, sunElev, sunZ);
      skyUniforms.uSunDir.value.set(sunX, sunElev, sunZ).normalize();
      keyLight.color.setHex(biomeCfg.sunHex);
      keyLight.intensity = (isEvening ? 0.58 : 1.85 - dread * 0.44) * (isWinterBiome ? 0.92 : 1.0);
    }
    porchLight.color.setHex(isWinterBiome ? 0xffae52 : 0xf5a94c);
    porchLight.intensity =
      (isEvening ? 1.18 : 0.54) +
      (isWinterBiome ? 0.28 : 0) +
      Math.sin(elapsed * 9.5) * 0.05;

    if (pondIceGlow.visible) {
      pondIceGlowMat.opacity = 0.56 + 0.18 * Math.sin(elapsed * 2.6);
      const glowPulse = 0.96 + 0.06 * Math.sin(elapsed * 2.2);
      pondIceGlow.scale.set(glowPulse, glowPulse, 1);
    }

    // Stage 3 Atmosphere & Silhouette Rim Balance (clear key/fill contrast without washing pastel hues)
    hemiLight.color.setRGB(
      THREE.MathUtils.lerp(isWinterBiome ? 0.72 : 0.68, 0.36, dreadBlend),
      THREE.MathUtils.lerp(isWinterBiome ? 0.85 : 0.83, 0.34, dreadBlend),
      THREE.MathUtils.lerp(isWinterBiome ? 0.99 : 0.95, 0.58, dreadBlend)
    );
    hemiLight.groundColor.setRGB(
      THREE.MathUtils.lerp(isWinterBiome ? 0.36 : 0.25, 0.14, dreadBlend),
      THREE.MathUtils.lerp(isWinterBiome ? 0.38 : 0.21, 0.12, dreadBlend),
      THREE.MathUtils.lerp(isWinterBiome ? 0.46 : 0.16, 0.18, dreadBlend)
    );
    rimLight.color.setRGB(
      THREE.MathUtils.lerp(isWinterBiome ? 0.72 : 0.62, 0.54, dreadBlend),
      THREE.MathUtils.lerp(isWinterBiome ? 0.86 : 0.72, 0.48, dreadBlend),
      THREE.MathUtils.lerp(1.0, 0.88, dreadBlend)
    );
    rimLight.intensity = (isEvening ? 0.46 : 0.34 + dread * 0.14) + (isWinterBiome ? 0.12 : 0);
    const hearthEmissive =
      (isEvening ? 0.46 + Math.sin(elapsed * 5.2) * 0.04 : 0.08 + dread * 0.14) +
      (isWinterBiome ? 0.24 : 0);
    farmhouse.windowMat.emissiveIntensity = hearthEmissive;
    mcWinMat.emissiveIntensity = hearthEmissive * 0.92;
    warmSpillMat.opacity =
      (isEvening ? 0.34 + Math.sin(elapsed * 5.2) * 0.025 : 0.09 + dread * 0.07) +
      (isWinterBiome ? 0.08 : 0);

    if (activeInteriorId === null) {
      // Update dynamic directional shadows (away from sun <= 0.55, Lerp toward player > 0.55; trees 2x at high dread)
      const sunAwayLen = Math.hypot(rawSunX, rawSunZ) || 1;
      const sunAwayX = -rawSunX / sunAwayLen;
      const sunAwayZ = -rawSunZ / sunAwayLen;
      const turnToPlayerAlpha = shadowCfg.turnsTowardPlayer
        ? Math.min(1, (dread - 0.55) / 0.35)
        : 0;
      const shadowLengthScale = shadowCfg.shadowLength / 20;
      dirShadowMat.opacity = 0.42 + dread * 0.22;

      let anyShadowDirty = false;
      for (let i = 0; i < shadowCasters.length; i++) {
        const sc = shadowCasters[i];
        const ox = sc.sourceGroup.position.x;
        const oz = sc.sourceGroup.position.z;
        let dirty = false;
        if (ox !== sc.lastOx || oz !== sc.lastOz) {
          sc.groundY = getMeadowTerrainHeight(ox, oz);
          sc.lastOx = ox;
          sc.lastOz = oz;
          dirty = true;
        }
        let targetDirX = sunAwayX;
        let targetDirZ = sunAwayZ;
        if (!sc.isPlayer && turnToPlayerAlpha > 0) {
          const dx = garr.group.position.x - ox;
          const dz = garr.group.position.z - oz;
          const dLen = Math.hypot(dx, dz) || 1;
          targetDirX = THREE.MathUtils.lerp(sunAwayX, dx / dLen, turnToPlayerAlpha);
          targetDirZ = THREE.MathUtils.lerp(sunAwayZ, dz / dLen, turnToPlayerAlpha);
        }
        if (Math.abs(targetDirX - sc.curDirX) > 1e-5 || Math.abs(targetDirZ - sc.curDirZ) > 1e-5) {
          const dampRate = 1 - Math.exp(-8 * dt);
          sc.curDirX = THREE.MathUtils.lerp(sc.curDirX, targetDirX, dampRate);
          sc.curDirZ = THREE.MathUtils.lerp(sc.curDirZ, targetDirZ, dampRate);
          sc.lastRotY = Math.atan2(sc.curDirX, sc.curDirZ);
          dirty = true;
        } else if (sc.curDirX !== targetDirX || sc.curDirZ !== targetDirZ) {
          sc.curDirX = targetDirX;
          sc.curDirZ = targetDirZ;
          sc.lastRotY = Math.atan2(sc.curDirX, sc.curDirZ);
          dirty = true;
        }
        const lenMul = sc.isTree
          ? shadowLengthScale * shadowCfg.treeShadowMultiplier
          : shadowLengthScale;
        if (Math.abs(lenMul - sc.lastLenMul) > 1e-5) {
          sc.lastLenMul = lenMul;
          dirty = true;
        }
        if (dirty) {
          _dsPos.set(sc.lastOx, sc.groundY + 0.015, sc.lastOz);
          _dsQuat.setFromAxisAngle(_dsUp, sc.lastRotY);
          _dsScale.set(sc.baseWidth, 1, sc.baseLength * sc.lastLenMul);
          _dsMat.compose(_dsPos, _dsQuat, _dsScale);
          dirShadowInst.setMatrixAt(sc.instanceIdx, _dsMat);
          anyShadowDirty = true;
        }
      }
      if (anyShadowDirty) {
        dirShadowInst.instanceMatrix.needsUpdate = true;
      }

      // Day 12 Morning Micro-Signal #3: thin chimney counter-shadow that "thinks" and tucks back
      if (simState.day === 12 && simState.phase === 'morning' && elapsed < 14) {
        farmhouse.chimneyShadowAnom.visible = true;
        farmhouse.chimneyShadowAnom.rotation.z = elapsed > 10 ? THREE.MathUtils.damp(farmhouse.chimneyShadowAnom.rotation.z, 0.08, 6, dt) : 0.65;
      } else {
        farmhouse.chimneyShadowAnom.visible = false;
      }

      // Day 4+ drifting cloud ground shadows (zero-GC indexed loop)
      cloudShadowsGroup.visible = graphicsQuality !== 'low' && simState.day >= 4 && !isEvening;
      if (cloudShadowsGroup.visible) {
        const csChildren = cloudShadowsGroup.children;
        for (let ci = 0; ci < csChildren.length; ci++) {
          csChildren[ci].position.x = (((elapsed * (0.45 + ci * 0.12) + ci * 11) % 34) - 17);
        }
      }

      // Day 15..20: Cellar hatch widens progressively each day with rich copper-amber glow
      if (simState.day >= 15) {
        const cellarCrack = 0.08 + Math.min(0.34, (simState.day - 15) * 0.068);
        farmhouse.cellarDoor.rotation.z = cellarCrack;
        farmhouse.cellarLight.intensity = 1.45 + (simState.day - 15) * 0.16 + Math.sin(elapsed * 4) * 0.15;
        farmhouse.cellarLight.visible = true;
        (farmhouse.cellarGlowStrip.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, 0.55 + (simState.day - 15) * 0.06);
      } else {
        farmhouse.cellarDoor.rotation.z = 0;
        farmhouse.cellarLight.intensity = 0;
        farmhouse.cellarLight.visible = false;
        (farmhouse.cellarGlowStrip.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }

    // Day 9+ Stealth-Growing Greenhouse ("don't look" mechanic: grows when camera looks away, snaps when viewed!)
    if (activeInteriorId === null) {
      if (simState.day >= 9) {
        camera.getWorldDirection(_v1);
        _v2.copy(greenhouse.group.position).sub(camera.position).normalize();
        const lookDot = _v1.dot(_v2);
        if (lookDot < 0.45) {
          greenhouseStealthScale = Math.min(1.38, greenhouseStealthScale + dt * 0.18);
        } else {
          greenhouseStealthScale = THREE.MathUtils.damp(greenhouseStealthScale, 0.35, 9, dt);
        }
        greenhouse.bloomGroup.scale.setScalar(greenhouseStealthScale);
      } else {
        greenhouse.bloomGroup.scale.setScalar(0.25);
      }
    }

    // Sync campaign, protagonist, Third House / Elderberry Bush visibility & Ending C wave silhouette
    syncCampaignVisuals();
    if (thirdHouse.silhouetteGroup.visible) {
      thirdHouse.waveArmPivot.rotation.z = Math.sin(elapsed * 3.8) * 0.45 + 0.35;
      thirdHouse.headPivot.rotation.z = Math.sin(elapsed * 1.35) * 0.055;
      thirdHouse.headPivot.rotation.y = Math.sin(elapsed * 0.72) * 0.08;
    }

    // Handle Live Warm 3D Interior Mode cleanly without tearing down outdoor world
    if (activeInteriorId !== null && screenState === 'playing') {
      outdoorRoot.visible = false;
      porchLight.visible = false;
      keyLight.castShadow = false;
      interiorRig.group.visible = true;

      const isHeroLike = activeInteriorId === 'hero_house' || activeInteriorId === 'third_house';
      const isMila = activeInteriorId === 'mila_house';
      const isPukhlya = activeInteriorId === 'pukhlya_house';
      const isCellar = activeInteriorId === 'cellar';
      const isGreenhouse = activeInteriorId === 'greenhouse';
      const isCoop = activeInteriorId === 'coop_interior';
      const isBarn = activeInteriorId === 'barn';
      const isPostOffice = activeInteriorId === 'post_office';
      const isRootGallery = activeInteriorId === 'root_gallery';

      const candlesPrepared = simState.milaCandlesPrepared ?? 0;
      const carryingEmberFlag = simState.carryingEmber ? 1 : 0;
      if (styleSnapshot !== simState || styleRoom !== activeInteriorId) {
        styleSnapshot = simState;
        styleRoom = activeInteriorId;
        interiorStyleKey = `${activeInteriorId}:${simState.day}:${simState.phase}:${simState.ending ?? 'none'}:${simState.campaignMode ?? 'main'}:${simState.milaTeacupsArranged ?? 0}:${simState.milaMaskSeams ?? 0}:${candlesPrepared}:${carryingEmberFlag}`;
      }
      if (interiorStyleKey !== lastStyledInteriorKey) {
        lastStyledInteriorKey = interiorStyleKey;

        // Strictly warm 2200K-2900K light colors per room!
        const wallMat = interiorRig.wallMesh.material as THREE.MeshStandardMaterial;
        const floorMat = interiorRig.floorMesh.material as THREE.MeshStandardMaterial;
        const roomTheme = INTERIOR_ROOM_THEMES[activeInteriorId] ?? INTERIOR_ROOM_THEMES.default;
        wallMat.color.setHex(roomTheme.wallHex);
        floorMat.color.setHex(roomTheme.floorHex);
        interiorRig.warmMainLight.color.setHex(roomTheme.mainColorHex);
        interiorRig.warmAccentLight.color.setHex(roomTheme.accentColorHex);

        let mainIntensity = roomTheme.mainIntensity;
        let accentIntensity = roomTheme.accentIntensity;
        if (isPukhlya) {
          const prequelLit = simState.campaignMode === 'mila_prequel' ? Math.max(0, candlesPrepared) : 3;
          mainIntensity += prequelLit * 0.28;
          accentIntensity += prequelLit * 0.25;
        } else if (isCellar && simState.day >= 14) {
          mainIntensity = 2.8;
          accentIntensity = 1.72;
        } else if (isHeroLike && simState.campaignMode === 'winter_frost' && simState.carryingEmber) {
          mainIntensity += 0.55;
          accentIntensity += 0.55;
          interiorRig.warmAccentLight.color.setHex(0xff9f45);
        }
        interiorRig.warmMainLight.intensity = mainIntensity;
        interiorRig.warmAccentLight.intensity = accentIntensity;

        // Toggle room props only when interior or day/ending state changes
        interiorRig.propMap['kettle'].visible = isHeroLike;
        interiorRig.propMap['armchair'].visible = isHeroLike || isCellar;
        interiorRig.chairParcelMesh.visible = isHeroLike && simState.day >= 16;
        interiorRig.chairSeatMesh.scale.y = 1;
        interiorRig.chairSeatMesh.position.y = 0.28;
        interiorRig.propMap['cellar_table'].visible = isHeroLike || isMila || isCellar || isPostOffice;
        interiorRig.propMap['calendar'].visible = isHeroLike;
        interiorRig.propMap['knitting_basket'].visible = isHeroLike || isCellar;
        interiorRig.propMap['kitchen_window'].visible = isHeroLike || isMila;
        interiorRig.propMap['pantry_door'].visible = isHeroLike;
        interiorRig.propMap['teacups'].visible = isMila;
        interiorRig.propMap['kintsugi_mask'].visible = isMila && simState.campaignMode === 'mila_prequel';
        const seamCount = simState.milaMaskSeams ?? 0;
        for (let ki = 0; ki < interiorRig.kintsugiSeams.length; ki++) {
          interiorRig.kintsugiSeams[ki].visible = ki < seamCount;
        }
        interiorRig.propMap['basement_door'].visible = isMila;
        interiorRig.milaHostMesh.visible = isMila && simState.protagonist !== 'mila';
        interiorRig.propMap['cellar_shelves'].visible = isCellar || isPukhlya;
        interiorRig.propMap['nails_shelf'].visible = isBarn || isPukhlya;
        interiorRig.propMap['perch_sixth'].visible = isCoop;
        interiorRig.propMap['pink_seedlings'].visible = isGreenhouse;
        interiorRig.propMap['post_ledger'].visible = isPostOffice;
        interiorRig.propMap['root_arches'].visible = isRootGallery;

        const teacups = interiorRig.teacupMeshes;
        const visibleCups =
          simState.campaignMode === 'mila_prequel'
            ? Math.max(0, Math.min(25, simState.milaTeacupsArranged ?? 5))
            : arith.teacupsCount;
        for (let ci = 0; ci < teacups.length; ci++) {
          teacups[ci].visible = ci < visibleCups;
        }
        const tableCups = interiorRig.tableCups;
        for (let ci = 0; ci < tableCups.length; ci++) {
          if (activeInteriorId === 'third_house' || activeInteriorId === 'mila_house') {
            tableCups[ci].visible = true;
          } else if (isCellar) {
            tableCups[ci].visible = ci === 0 || simState.day >= 20;
          } else {
            tableCups[ci].visible = false;
          }
        }
        const socks = interiorRig.sockMeshes;
        for (let si = 0; si < socks.length; si++) {
          socks[si].visible = isCellar && simState.day >= 18 && si < arith.socksPairsCount;
        }
        const nails = interiorRig.nailMeshes;
        for (let ni = 0; ni < nails.length; ni++) {
          nails[ni].visible = isBarn && (simState.day >= 17 || ni < 22);
        }
        const candleGroups = interiorRig.candleGroups;
        const candleFlames = interiorRig.candleFlames;
        const litCandlesCount = isPukhlya && simState.campaignMode === 'mila_prequel' ? Math.max(0, candlesPrepared) : 3;
        for (let fi = 0; fi < candleGroups.length; fi++) {
          const cg = candleGroups[fi];
          cg.visible = isPukhlya || isCellar;
          cg.rotation.z = isCellar ? -0.22 : isPukhlya ? 0.22 : 0;
          const fl = candleFlames[fi];
          if (fl) fl.visible = (isPukhlya || isCellar) && fi < litCandlesCount;
        }
        interiorRig.pantryDoorPivot.rotation.y =
          activeInteriorId === 'third_house' || (activeInteriorId === 'hero_house' && simState.day >= 19) ? 0.24 : 0;
      }

      if (isPukhlya) {
        const litRatio = simState.campaignMode === 'mila_prequel' ? Math.max(0, candlesPrepared) / 3 : 1;
        interiorRig.warmMainLight.intensity = (2.35 + litRatio * 0.85) + Math.sin(elapsed * 7.5) * (0.08 + litRatio * 0.17);
      } else if (isRootGallery) {
        interiorRig.warmMainLight.intensity = 2.85 + Math.sin(elapsed * 2.4) * 0.22;
        interiorRig.warmAccentLight.intensity = 1.9 + Math.cos(elapsed * 1.9) * 0.18;
      } else if (isHeroLike && simState.campaignMode === 'winter_frost' && simState.carryingEmber) {
        interiorRig.warmAccentLight.intensity = 2.27 + Math.sin(elapsed * 5.2) * 0.22;
      }
      if (isMila) {
        if (simState.campaignMode === 'mila_prequel' && (simState.milaMaskSeams ?? 0) > 0 && interiorRig.kintsugiSeams[0]) {
          const seamMat = interiorRig.kintsugiSeams[0].material as THREE.MeshStandardMaterial;
          seamMat.emissiveIntensity = 0.26 + (0.5 + 0.5 * Math.sin(elapsed * 2.1)) * 0.18;
        }
        const host = interiorRig.milaHostRig;
        const hostBreath = Math.sin(elapsed * 1.85);
        const hostBlink = computeBlinkEnvelope(elapsed, 3.8, 0.9);
        const hostExpr = computeNpcDialogueExpression(
          elapsed,
          speakingNpcId === 'mila',
          0.3,
          _npcExprOut
        );
        const hostGazeYaw = THREE.MathUtils.clamp(
          Math.atan2(
            garr.group.position.x - host.group.position.x,
            garr.group.position.z - host.group.position.z
          ) - host.group.rotation.y,
          -0.45,
          0.45
        );
        host.bodyPivot.position.y = hostBreath * 0.010;
        host.torsoPivot.rotation.x = hostBreath * 0.020 + hostExpr.torsoLeanX;
        host.torsoPivot.rotation.y = hostExpr.torsoTurnY;
        host.skirtPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.02;
        host.neckPivot.rotation.y = hostGazeYaw * 0.35;
        host.headPivot.rotation.y = hostGazeYaw * 0.65;
        host.headPivot.rotation.x = Math.sin(elapsed * 0.9) * 0.02 + hostExpr.headNodX;
        host.headPivot.rotation.z = hostExpr.headTiltZ;
        host.leftEyeGroup.rotation.y = THREE.MathUtils.clamp(hostGazeYaw * 0.4, -0.22, 0.22);
        host.rightEyeGroup.rotation.y = host.leftEyeGroup.rotation.y;
        host.leftUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, hostBlink);
        host.rightUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, hostBlink);
        host.leftLowerLid.rotation.x = host.rightLowerLid.rotation.x = 0.34 - 0.14 * hostBlink;
        host.mouthJawPivot.rotation.x = hostExpr.jawOpen;
        host.leftArmGroup.rotation.x = -0.14 - hostExpr.armLiftX;
        host.leftArmGroup.rotation.z = -0.05 - hostExpr.armSpreadZ;
        host.leftForearmPivot.rotation.set(
          -0.24 - hostExpr.forearmBendX,
          hostExpr.forearmSupinateY,
          0.04 + hostExpr.armSpreadZ * 0.3,
        );
        host.leftHandPivot.rotation.set(
          hostExpr.wristPitchX,
          hostExpr.forearmSupinateY * 0.22,
          Math.sin(elapsed * 1.2) * 0.04 + hostExpr.wristRollZ,
        );
        for (let fi = 0; fi < host.leftFingerJoints.length; fi++) {
          const openCurl = Math.max(0.06, 0.28 + fi * 0.08 - hostExpr.fingerOpen * 0.24);
          host.leftFingerJoints[fi].rotation.x = openCurl;
          if (host.leftDistalFingers?.[fi]) host.leftDistalFingers[fi].rotation.x = openCurl * 0.78;
        }
      }

      if (isPukhlya || isCellar) {
        const candleFlames = interiorRig.candleFlames;
        for (let fi = 0; fi < candleFlames.length; fi++) {
          const fl = candleFlames[fi];
          if (fl && fl.visible) fl.rotation.z = 0.05 * Math.sin(elapsed * 6 + fi);
        }
      }
      interiorRig.curtainSilhouette.visible = isMila && simState.day >= 12 && Math.sin(elapsed * 0.8) > 0.72;

      // Knitting needles rhythm in Cellar (1 beat/sec, or joyful accelerated in Ending B)
      if (isCellar || activeInteriorId === 'third_house') {
        const needleInterval = simState.ending === 'sweater' ? 0.34 : 1.0;
        interiorNeedleTimer += dt;
        if (interiorNeedleTimer >= needleInterval) {
          interiorNeedleTimer = 0;
          audioEngine.playNeedlesTickSfx(simState.ending === 'sweater');
        }
      }

      // Free-walkable player movement inside the warm 3D room
      let inMoveX = virtualMoveX;
      let inMoveZ = virtualMoveZ;
      if (keysHeld.has(keyBindings.moveForward) || keysHeld.has('ArrowUp')) inMoveZ -= 1;
      if (keysHeld.has(keyBindings.moveBackward) || keysHeld.has('ArrowDown')) inMoveZ += 1;
      if (keysHeld.has(keyBindings.moveLeft) || keysHeld.has('ArrowLeft')) inMoveX -= 1;
      if (keysHeld.has(keyBindings.moveRight) || keysHeld.has('ArrowRight')) inMoveX += 1;

      const inMoving = inMoveX !== 0 || inMoveZ !== 0;
      if (inMoving && interiorActionKind !== 'none') {
        interiorActionKind = 'none';
        interiorActionTimer = 0;
      }

      let actionSittingBlend = 0;
      let actionReachRight = 0;
      let actionLeanForward = 0;
      let actionPopJumpY = 0;
      let actionHeadGlanceY = 0;
      let cushionSquash = 0;

      if (interiorActionKind !== 'none') {
        interiorActionTimer += dt;
        const tAct = interiorActionTimer;
        if (tAct >= interiorActionDuration) {
          interiorActionKind = 'none';
          interiorActionTimer = 0;
          interiorActionEjected = false;
        } else if (interiorActionKind === 'sit_eject') {
          // Armchair at (1.85, 0, -1.65) rotY = -0.45 -> forward (-0.435, 0.900)
          const seatX = 1.79;
          const seatZ = -1.52;
          const standX = 1.44;
          const standZ = -0.84;
          if (tAct < 0.30) {
            const u = tAct / 0.30;
            const sU = u * u * (3 - 2 * u);
            let px = THREE.MathUtils.lerp(interiorActionOriginX, seatX, sU);
            let pz = THREE.MathUtils.lerp(interiorActionOriginZ, seatZ, sU);
            if (interiorRig.propMap['cellar_table']?.visible) {
              const td = Math.hypot(px, pz - 0.25);
              if (td > 0.001 && td < 1.28) {
                px = (px / td) * 1.28;
                pz = 0.25 + ((pz - 0.25) / td) * 1.28;
              }
            }
            garr.group.position.set(px, -44.9, pz);
            const targetYaw = u < 0.45 ? Math.atan2(seatX - interiorActionOriginX, seatZ - interiorActionOriginZ) : -0.45;
            let yd = targetYaw - garr.group.rotation.y;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            garr.group.rotation.y += yd * (1 - Math.exp(-14 * dt));
            actionSittingBlend = THREE.MathUtils.clamp((u - 0.35) / 0.65, 0, 1);
            cushionSquash = actionSittingBlend * 0.85;
            walkCycleDist += dt * 2.4;
          } else if (tAct < 0.48) {
            // Two-frame uncanny seated pause before spring-eject!
            garr.group.position.set(seatX, -44.9, seatZ);
            garr.group.rotation.y = -0.45;
            actionSittingBlend = 1;
            cushionSquash = 1 + Math.sin((tAct - 0.30) * 45) * 0.14;
            actionHeadGlanceY = -0.25;
          } else if (tAct < 0.84) {
            if (!interiorActionEjected) {
              interiorActionEjected = true;
              audioEngine.playActionSfx('jump');
            }
            const u = (tAct - 0.48) / 0.36;
            const sU = 1 - Math.pow(1 - u, 2);
            garr.group.position.set(
              THREE.MathUtils.lerp(seatX, standX, sU),
              -44.9,
              THREE.MathUtils.lerp(seatZ, standZ, sU)
            );
            const faceChairYaw = Math.atan2(1.85 - standX, -1.65 - standZ);
            let yd = faceChairYaw - garr.group.rotation.y;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            garr.group.rotation.y += yd * (1 - Math.exp(-12 * dt));
            actionSittingBlend = Math.max(0, 1 - u * 2.4);
            actionPopJumpY = Math.sin(u * Math.PI) * 0.24;
            cushionSquash = -Math.sin(u * Math.PI) * 0.25 * (1 - u);
          } else {
            const faceChairYaw = Math.atan2(1.85 - standX, -1.65 - standZ);
            let yd = faceChairYaw - garr.group.rotation.y;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            garr.group.rotation.y += yd * (1 - Math.exp(-10 * dt));
            garr.group.position.set(standX, -44.9, standZ);
          }
        } else if (interiorActionKind === 'sit_calm') {
          const seatX = 1.79;
          const seatZ = -1.52;
          const standX = 1.44;
          const standZ = -0.84;
          if (tAct < 0.35) {
            const u = tAct / 0.35;
            const sU = u * u * (3 - 2 * u);
            let px = THREE.MathUtils.lerp(interiorActionOriginX, seatX, sU);
            let pz = THREE.MathUtils.lerp(interiorActionOriginZ, seatZ, sU);
            if (interiorRig.propMap['cellar_table']?.visible) {
              const td = Math.hypot(px, pz - 0.25);
              if (td > 0.001 && td < 1.28) {
                px = (px / td) * 1.28;
                pz = 0.25 + ((pz - 0.25) / td) * 1.28;
              }
            }
            garr.group.position.set(px, -44.9, pz);
            garr.group.rotation.y = THREE.MathUtils.lerp(garr.group.rotation.y, -0.45, 1 - Math.exp(-10 * dt));
            actionSittingBlend = THREE.MathUtils.clamp((u - 0.35) / 0.65, 0, 1);
            cushionSquash = actionSittingBlend * 0.78;
            walkCycleDist += dt * 2.0;
          } else if (tAct < 1.45) {
            garr.group.position.set(seatX, -44.9, seatZ);
            garr.group.rotation.y = -0.45;
            actionSittingBlend = 1;
            cushionSquash = 0.85;
            actionHeadGlanceY = Math.sin((tAct - 0.35) * 2.2) * 0.34;
          } else {
            const u = (tAct - 1.45) / 0.45;
            garr.group.position.set(
              THREE.MathUtils.lerp(seatX, standX, u),
              -44.9,
              THREE.MathUtils.lerp(seatZ, standZ, u)
            );
            actionSittingBlend = Math.max(0, 1 - u * 1.8);
            cushionSquash = actionSittingBlend * 0.5;
          }
        } else if (interiorActionKind === 'play_ribbon') {
          const standX = 1.38;
          const standZ = -0.95;
          const u = Math.min(1, tAct / 0.32);
          garr.group.position.set(
            THREE.MathUtils.lerp(interiorActionOriginX, standX, u),
            -44.9,
            THREE.MathUtils.lerp(interiorActionOriginZ, standZ, u)
          );
          const faceChairYaw = Math.atan2(1.85 - standX, -1.65 - standZ);
          garr.group.rotation.y = THREE.MathUtils.lerp(garr.group.rotation.y, faceChairYaw, 1 - Math.exp(-12 * dt));
          actionReachRight = Math.sin(Math.min(1, tAct / interiorActionDuration) * Math.PI);
          interiorRig.chairParcelMesh.rotation.z = Math.sin(tAct * 14) * 0.12 * actionReachRight;
          interiorRig.chairParcelMesh.rotation.y = Math.cos(tAct * 11) * 0.08 * actionReachRight;
        } else if (interiorActionKind === 'count_hens' || interiorActionKind === 'listen_jam') {
          const targetObj = interiorRig.propMap[interiorActionKind === 'count_hens' ? 'kitchen_window' : 'basement_door'];
          const tx = targetObj ? targetObj.position.x * 0.72 : 0;
          const tz = targetObj ? Math.max(-1.72, targetObj.position.z + 0.95) : -1.5;
          const u = Math.min(1, tAct / 0.32);
          garr.group.position.set(
            THREE.MathUtils.lerp(interiorActionOriginX, tx, u),
            -44.9,
            THREE.MathUtils.lerp(interiorActionOriginZ, tz, u)
          );
          if (targetObj) {
            const lookYaw = Math.atan2(targetObj.position.x - tx, targetObj.position.z - tz);
            garr.group.rotation.y = THREE.MathUtils.lerp(garr.group.rotation.y, lookYaw, 1 - Math.exp(-10 * dt));
          }
          actionLeanForward = Math.sin(Math.min(1, tAct / interiorActionDuration) * Math.PI) * 0.24;
        }
      } else {
        interiorRig.chairParcelMesh.rotation.set(0, 0, 0);
      }

      interiorRig.chairSeatMesh.scale.y = THREE.MathUtils.damp(
        interiorRig.chairSeatMesh.scale.y,
        Math.max(0.75, 1 - cushionSquash * 0.18),
        18,
        dt
      );
      interiorRig.chairSeatMesh.position.y = 0.28 - (1 - interiorRig.chairSeatMesh.scale.y) * 0.18;

      const nextActionDs = interiorActionKind === 'none' ? '' : `${interiorActionKind}:${actionSittingBlend > 0.5 ? 'sit' : 'move'}`;
      if (nextActionDs !== lastInteriorActionDs) {
        lastInteriorActionDs = nextActionDs;
        if (nextActionDs) setDatasetIfChanged('interiorAction', nextActionDs);
        else deleteDatasetIfPresent('interiorAction');
      }

      if (inMoving) {
        const len = Math.hypot(inMoveX, inMoveZ) || 1;
        const nx = inMoveX / len;
        const nz = inMoveZ / len;
        const stepDist = 3.2 * dt;
        let nextX = THREE.MathUtils.clamp(garr.group.position.x + nx * stepDist, -2.75, 2.75);
        let nextZ = THREE.MathUtils.clamp(garr.group.position.z + nz * stepDist, -1.75, 2.55);

        // Gentle circular push-out around center table when visible
        if (interiorRig.propMap['cellar_table']?.visible) {
          const tx = nextX;
          const tz = nextZ - 0.25;
          const td = Math.hypot(tx, tz);
          if (td > 0.001 && td < 1.28) {
            nextX = (tx / td) * 1.28;
            nextZ = 0.25 + (tz / td) * 1.28;
          }
        }
        garr.group.position.set(nextX, -44.9, nextZ);

        const targetYaw = Math.atan2(nx, nz);
        let yawDiff = targetYaw - garr.group.rotation.y;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        garr.group.rotation.y += yawDiff * (1 - Math.exp(-12 * dt));

        walkCycleDist += stepDist;
        stepSfxAccum += stepDist;
        if (stepSfxAccum > 1.05) {
          stepSfxAccum %= 1;
          audioEngine.playActionSfx('step');
        }
      } else if (interiorActionKind === 'none') {
        garr.group.position.y = -44.9;
      }

      const inGait = computeGaitProfile(inMoving ? 0.68 : 0, walkCycleDist, 0, elapsed, true, 'none', 0, _gaitPoseOut);
      const inBlink = computeBlinkEnvelope(elapsed, 4.1, 0.3);
      const targetBodyY = inGait.bobY * (1 - actionSittingBlend) - actionSittingBlend * 0.14 + actionPopJumpY;
      const targetChestLeanX = inGait.chestLeanX + actionLeanForward - actionSittingBlend * 0.06;
      const targetShoulderL = inGait.shoulderSwingL * (1 - actionSittingBlend) + actionSittingBlend * -0.45;
      const targetShoulderR =
        inGait.shoulderSwingR * (1 - actionSittingBlend) * (1 - actionReachRight) +
        actionSittingBlend * -0.45 +
        actionReachRight * -0.98;
      const targetElbowL = inGait.elbowBendL * (1 - actionSittingBlend) + actionSittingBlend * 0.85;
      const targetElbowR =
        inGait.elbowBendR * (1 - actionSittingBlend) * (1 - actionReachRight) +
        actionSittingBlend * 0.85 +
        actionReachRight * 0.42;
      const targetThighL = inGait.thighSwingL * (1 - actionSittingBlend) + actionSittingBlend * -1.34;
      const targetThighR = inGait.thighSwingR * (1 - actionSittingBlend) + actionSittingBlend * -1.34;
      const targetKneeL = inGait.kneeBendL * (1 - actionSittingBlend) + actionSittingBlend * 1.38;
      const targetKneeR = inGait.kneeBendR * (1 - actionSittingBlend) + actionSittingBlend * 1.38;

      garr.bodyPivot.position.y = THREE.MathUtils.damp(garr.bodyPivot.position.y, targetBodyY, 16, dt);
      garr.pelvisGroup.rotation.y = THREE.MathUtils.damp(garr.pelvisGroup.rotation.y, inGait.pelvisTwistY * (1 - actionSittingBlend), 12, dt);
      garr.torsoPivot.rotation.y = THREE.MathUtils.damp(garr.torsoPivot.rotation.y, inGait.chestTwistY * (1 - actionSittingBlend), 12, dt);
      garr.torsoPivot.rotation.x = THREE.MathUtils.damp(garr.torsoPivot.rotation.x, targetChestLeanX, 12, dt);
      garr.spineUpperPivot.rotation.set(
        THREE.MathUtils.damp(garr.spineUpperPivot.rotation.x, inGait.spinePitchX * (1 - actionSittingBlend), 12, dt),
        THREE.MathUtils.damp(garr.spineUpperPivot.rotation.y, inGait.spineTwistY * (1 - actionSittingBlend), 12, dt),
        THREE.MathUtils.damp(garr.spineUpperPivot.rotation.z, inGait.spineRollZ * (1 - actionSittingBlend), 12, dt)
      );
      garr.leftClaviclePivot.rotation.set(0, inGait.clavicleSwingL, -inGait.clavicleLiftL);
      garr.rightClaviclePivot.rotation.set(0, inGait.clavicleSwingR, inGait.clavicleLiftR);
      garr.headPivot.rotation.x = THREE.MathUtils.damp(garr.headPivot.rotation.x, inGait.headPitchX + actionLeanForward * 0.5, 10, dt);
      garr.headPivot.rotation.y = THREE.MathUtils.damp(garr.headPivot.rotation.y, actionHeadGlanceY, 10, dt);
      garr.leftArmPivot.rotation.x = THREE.MathUtils.damp(garr.leftArmPivot.rotation.x, targetShoulderL, 14, dt);
      garr.rightArmPivot.rotation.x = THREE.MathUtils.damp(garr.rightArmPivot.rotation.x, targetShoulderR, 14, dt);
      garr.leftForearmPivot.rotation.x = THREE.MathUtils.damp(garr.leftForearmPivot.rotation.x, -targetElbowL, 14, dt);
      garr.rightForearmPivot.rotation.x = THREE.MathUtils.damp(garr.rightForearmPivot.rotation.x, -targetElbowR, 14, dt);
      garr.leftLegPivot.rotation.x = THREE.MathUtils.damp(garr.leftLegPivot.rotation.x, targetThighL, 16, dt);
      garr.rightLegPivot.rotation.x = THREE.MathUtils.damp(garr.rightLegPivot.rotation.x, targetThighR, 16, dt);
      garr.leftKneePivot.rotation.x = THREE.MathUtils.damp(garr.leftKneePivot.rotation.x, targetKneeL, 16, dt);
      garr.rightKneePivot.rotation.x = THREE.MathUtils.damp(garr.rightKneePivot.rotation.x, targetKneeR, 16, dt);
      garr.leftAnklePivot.rotation.x = THREE.MathUtils.damp(garr.leftAnklePivot.rotation.x, inGait.anklePitchL * (1 - actionSittingBlend) - actionSittingBlend * 0.08, 14, dt);
      garr.rightAnklePivot.rotation.x = THREE.MathUtils.damp(garr.rightAnklePivot.rotation.x, inGait.anklePitchR * (1 - actionSittingBlend) - actionSittingBlend * 0.08, 14, dt);
      garr.leftToePivot.rotation.x = THREE.MathUtils.damp(garr.leftToePivot.rotation.x, inGait.toePitchL, 14, dt);
      garr.rightToePivot.rotation.x = THREE.MathUtils.damp(garr.rightToePivot.rotation.x, inGait.toePitchR, 14, dt);
      garr.leftHandPivot.rotation.x = THREE.MathUtils.damp(garr.leftHandPivot.rotation.x, inGait.wristPitchL, 12, dt);
      garr.rightHandPivot.rotation.x = THREE.MathUtils.damp(garr.rightHandPivot.rotation.x, inGait.wristPitchR, 12, dt);
      for (let fi = 0; fi < garr.leftFingers.length; fi++) {
        const targetCurl = inGait.fingerCurlL + fi * 0.06;
        garr.leftFingers[fi].rotation.x = THREE.MathUtils.damp(garr.leftFingers[fi].rotation.x, targetCurl, 14, dt);
        garr.leftDistalFingers[fi].rotation.x = THREE.MathUtils.damp(garr.leftDistalFingers[fi].rotation.x, targetCurl * 0.82, 14, dt);
      }
      garr.leftThumb.rotation.x = THREE.MathUtils.damp(garr.leftThumb.rotation.x, 0.35, 14, dt);
      garr.rightThumb.rotation.x = THREE.MathUtils.damp(garr.rightThumb.rotation.x, 0.45, 14, dt);
      garr.slingshotGroup.visible = false;
      garr.caneGripGroup.visible = false;
      garr.hipCaneGroup.visible = simState.protagonist !== 'mila';
      garr.hatPivot.rotation.x = THREE.MathUtils.damp(garr.hatPivot.rotation.x, inGait.hatTiltX, 10, dt);
      garr.scarfTailPivot.rotation.x = THREE.MathUtils.damp(garr.scarfTailPivot.rotation.x, inGait.scarfFlowX, 10, dt);
      stepGarments(Math.max(.004,dt),elapsed,inMoving?3.2:0,.25);
      garr.cloakSolver.syncGeometry(garr.cloakGeo);
      updateLanternGrip();
      garr.lanternPivot.rotation.z = inGait.lanternSwayZ;
      const inEyeGlanceY = Math.sin(elapsed * 0.72) * 0.09;
      garr.leftEyeGroup.rotation.y = inEyeGlanceY;
      garr.rightEyeGroup.rotation.y = inEyeGlanceY;
      garr.leftEyeGroup.rotation.x = Math.sin(elapsed * 0.48) * 0.035;
      garr.rightEyeGroup.rotation.x = garr.leftEyeGroup.rotation.x;
      garr.leftUpperLid.rotation.x = THREE.MathUtils.lerp(-.42,.31, inBlink);
      garr.rightUpperLid.rotation.x = THREE.MathUtils.lerp(-.42,.31, inBlink);
      garr.leftLowerLid.rotation.x = THREE.MathUtils.lerp(.34,.24, inBlink);
      garr.rightLowerLid.rotation.x = THREE.MathUtils.lerp(.34,.24, inBlink);
      garr.jawPivot.rotation.x = 0.015 + Math.sin(elapsed * 2.1) * 0.012;

      garr.lanternPivot.localToWorld(playerLantern.position.set(0,-.116,0));
      playerLantern.intensity = 0.65 + Math.sin(elapsed * 7.5) * 0.05;
      const roomX = Math.round(garr.group.position.x * 100);
      const roomZ = Math.round(garr.group.position.z * 100);
      if (roomX !== lastRoomX || roomZ !== lastRoomZ) {
        lastRoomX = roomX;
        lastRoomZ = roomZ;
        setDatasetIfChanged('interiorPlayer', `${garr.group.position.x.toFixed(2)}:${garr.group.position.z.toFixed(2)}`);
      }

      // Highlight inspected item gently by focusing warm accent light
      const resolvedPropKey = resolveInteriorPropKey(highlightedInteriorItemId);
      if (resolvedPropKey && interiorRig.propMap[resolvedPropKey]) {
        const targetObj = interiorRig.propMap[resolvedPropKey];
        interiorRig.warmAccentLight.position.set(targetObj.position.x, -43.0, targetObj.position.z + 0.9);
      } else {
        interiorRig.warmAccentLight.position.set(-1.5, -43.0, -1.2);
      }

      camera.position.lerp(_v1.set(garr.group.position.x * 0.22, -41.85, 5.15), 1 - Math.exp(-8 * dt));
      controls.target.lerp(_v2.set(garr.group.position.x * 0.25, -44.15, -0.65), 1 - Math.exp(-8 * dt));
      controls.update();

      if (composer && !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra')) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
      return;
    } else {
      outdoorRoot.visible = activeStreamedRegion === null;
      porchLight.visible = activeStreamedRegion === null && porchLight.intensity > 0.001;
      keyLight.castShadow = !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra');
      interiorRig.group.visible = false;
      deleteDatasetIfPresent('interiorPlayer');
      deleteDatasetIfPresent('interiorAction');
    }

    // 2. Player Movement (WASD + RMB+LMB Cursor Steering + Sprint + Swim + Flight + Slingshot + Fencing), Full-Body Kinematics & Camera
    _v4.set(0, 0, 0); // Player velocity for Giant Eye lead tracking
    interactReachTimer = Math.max(0, interactReachTimer - dt);
    aimShootTimer = Math.max(0, aimShootTimer - dt);
    fenceLungeTimer = Math.max(0, fenceLungeTimer - dt);
    const garrBlink = computeBlinkEnvelope(elapsed, 4.1, 0.3);

    if (screenState === 'title') {
      cursorReticleGroup.visible = false;
      swimRippleMesh.visible = false;
      seedShotMesh.visible = false;
      flyGlideActive = false;
      inWaterSwim = false;
      activeActionMode = 'none';
      garr.slingshotGroup.visible = false;
      garr.caneGripGroup.visible = false;
      garr.hipCaneGroup.visible = simState.protagonist !== 'mila';

      const camX = 1.52 + Math.sin(elapsed * 0.28) * 0.34 + pointerNdc.x * 0.4;
      const camY = 1.98 + pointerNdc.y * 0.2;
      const camZ = 4.95 + Math.cos(elapsed * 0.22) * 0.14;
      camera.position.lerp(_v1.set(camX, camY, camZ), 1 - Math.exp(-3.5 * dt));
      controls.target.lerp(_v2.set(-0.62, 1.18, 1.88), 1 - Math.exp(-4 * dt));
      controls.update();

      const idleGait = computeGaitProfile(0, 0, 0, elapsed, true, 'none', 0, _gaitPoseOut);
      const idleFace = computeFacialExpression(elapsed, false, false, 0, 0, 'none', _facePoseOut);
      garr.group.position.set(0, 0, 2.0);
      garr.group.rotation.y = 0.26;
      garr.bodyPivot.position.set(idleGait.weightShiftX, idleGait.bobY, 0);
      garr.bodyPivot.rotation.set(0, 0, idleGait.bodyRollZ);
      garr.pelvisGroup.rotation.set(0, idleGait.pelvisTwistY, idleGait.hipDropZ);
      garr.torsoPivot.rotation.set(idleGait.chestLeanX, idleGait.chestTwistY, 0);
      garr.spineUpperPivot.rotation.set(idleGait.spinePitchX, idleGait.spineTwistY, idleGait.spineRollZ);
      garr.leftClaviclePivot.rotation.set(0, idleGait.clavicleSwingL, -idleGait.clavicleLiftL);
      garr.rightClaviclePivot.rotation.set(0, idleGait.clavicleSwingR, idleGait.clavicleLiftR);
      garr.neckPivot.rotation.y = THREE.MathUtils.damp(garr.neckPivot.rotation.y, pointerNdc.x * 0.14, 5, dt);
      garr.headPivot.rotation.y = THREE.MathUtils.damp(garr.headPivot.rotation.y, pointerNdc.x * 0.26 + idleGait.headTurnY, 6, dt);
      garr.headPivot.rotation.x = THREE.MathUtils.damp(garr.headPivot.rotation.x, -pointerNdc.y * 0.16 + idleGait.headPitchX, 6, dt);
      garr.headPivot.rotation.z = idleGait.headTiltZ;
      garr.hatPivot.rotation.x = idleGait.hatTiltX;
      garr.coatTailPivot.rotation.x = idleGait.coatTailX;
      garr.leftEyeGroup.rotation.y = THREE.MathUtils.clamp(pointerNdc.x * 0.22 + idleFace.eyeSaccadeY * 0.35, -0.24, 0.24);
      garr.rightEyeGroup.rotation.y = garr.leftEyeGroup.rotation.y;
      garr.leftEyeGroup.rotation.x = THREE.MathUtils.clamp(-pointerNdc.y * 0.14 + idleFace.eyeSaccadeX * 0.35, -0.15, 0.15);
      garr.rightEyeGroup.rotation.x = garr.leftEyeGroup.rotation.x;
      garr.leftUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, garrBlink);
      garr.rightUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, garrBlink);
      garr.leftLowerLid.rotation.x = THREE.MathUtils.lerp(0.34, 0.20, garrBlink);
      garr.rightLowerLid.rotation.x = THREE.MathUtils.lerp(0.34, 0.20, garrBlink);
      garr.leftBrow.rotation.z = Math.PI / 2 + idleFace.browTilt;
      garr.rightBrow.rotation.z = Math.PI / 2 - idleFace.browTilt;
      garr.leftBrow.position.y = BROW_BASE_Y.garr + idleFace.browLift * 0.36;
      garr.rightBrow.position.y = BROW_BASE_Y.garr + idleFace.browLift * 0.36;
      garr.jawPivot.rotation.x = idleFace.jawOpen;
      animateSmile(idleFace.mouthSmile);
      garr.leftArmPivot.rotation.set(idleGait.shoulderSwingL, 0, -idleGait.shoulderAbductL);
      garr.rightArmPivot.rotation.set(idleGait.shoulderSwingR, 0, -idleGait.shoulderAbductR);
      garr.leftForearmPivot.rotation.set(-idleGait.elbowBendL, idleGait.forearmRollL, -idleGait.elbowOutL);
      garr.rightForearmPivot.rotation.set(-idleGait.elbowBendR, idleGait.forearmRollR, -idleGait.elbowOutR);
      garr.leftHandPivot.rotation.set(idleGait.wristPitchL, idleGait.wristYawL, idleGait.wristRollL);
      garr.rightHandPivot.rotation.set(idleGait.wristPitchR, idleGait.wristYawR, idleGait.wristRollR);
      for (let fi = 0; fi < garr.leftFingers.length; fi++) {
        const fRot = 0.22 + fi * 0.085 + Math.sin(elapsed * 1.45 + fi * 0.42) * 0.055;
        garr.leftFingers[fi].rotation.x = fRot;
        garr.leftDistalFingers[fi].rotation.x = fRot * 0.80;
      }
      garr.leftThumb.rotation.x = idleGait.thumbCurlL;
      garr.leftLegPivot.rotation.x = 0;
      garr.rightLegPivot.rotation.x = 0;
      garr.leftKneePivot.rotation.x = 0.04;
      garr.rightKneePivot.rotation.x = 0.04;
      garr.leftToePivot.rotation.x = 0;
      garr.rightToePivot.rotation.x = 0;
      updateLanternGrip();
      garr.lanternPivot.rotation.z = idleGait.lanternSwayZ;
      garr.scarfTailPivot.rotation.x = idleGait.scarfFlowX;
      stepGarments(Math.max(.004,dt),elapsed,0,.75);
      garr.cloakSolver.syncGeometry(garr.cloakGeo);
      garr.lanternPivot.localToWorld(playerLantern.position.set(0,-.116,0));
      playerLantern.intensity = 0.3 + Math.sin(elapsed * 8.2) * 0.03;
    } else if (screenState === 'playing') {
      let moveX = virtualMoveX;
      let moveZ = virtualMoveZ;
      if (keysHeld.has(keyBindings.moveForward) || keysHeld.has('ArrowUp')) moveZ -= 1;
      if (keysHeld.has(keyBindings.moveBackward) || keysHeld.has('ArrowDown')) moveZ += 1;
      if (keysHeld.has(keyBindings.moveLeft) || keysHeld.has('ArrowLeft')) moveX -= 1;
      if (keysHeld.has(keyBindings.moveRight) || keysHeld.has('ArrowRight')) moveX += 1;

      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      if (pads) {
        for (let pi = 0; pi < pads.length; pi++) {
          const pad = pads[pi];
          if (!pad || !pad.connected) continue;
          const ax0 = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
          const ax1 = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
          const dUp = pad.buttons[12]?.pressed ? -1 : 0;
          const dDown = pad.buttons[13]?.pressed ? 1 : 0;
          const dLeft = pad.buttons[14]?.pressed ? -1 : 0;
          const dRight = pad.buttons[15]?.pressed ? 1 : 0;
          const padInteract = Boolean(pad.buttons[0]?.pressed);
          const padJump = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed);
          const padActive =
            ax0 !== 0 || ax1 !== 0 || dUp !== 0 || dDown !== 0 || dLeft !== 0 || dRight !== 0 || padInteract || padJump;
          if (padActive && activeInputMode !== 'gamepad') {
            activeInputMode = 'gamepad';
            setDatasetIfChanged('inputMode', 'gamepad');
            callbacksRef.current.onInputModeChange?.('gamepad');
          }
          moveX += ax0 + dLeft + dRight;
          moveZ += ax1 + dUp + dDown;
          if (padInteract && !lastGamepadInteractDown) {
            triggerNearestInteractInternal();
          }
          if (padJump && !lastGamepadJumpDown) {
            triggerJumpInternal();
          }
          lastGamepadInteractDown = padInteract;
          lastGamepadJumpDown = padJump;
          break;
        }
      }

      let hasWorldSteering = false;
      cursorReticleGroup.visible = false;

      if (moveX === 0 && moveZ === 0 && chordMoveActive) {
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(_groundPlane, _cursorTarget)) {
          _cursorTarget.x = THREE.MathUtils.clamp(_cursorTarget.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
          _cursorTarget.z = THREE.MathUtils.clamp(_cursorTarget.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
          const cursorSteer = computeCursorMoveDirection(
            garr.group.position.x,
            garr.group.position.z,
            _cursorTarget.x,
            _cursorTarget.z,
            0.28
          );
          cursorReticleGroup.visible = true;
          cursorReticleGroup.position.set(
            _cursorTarget.x,
            getMeadowTerrainHeight(_cursorTarget.x, _cursorTarget.z) + 0.035,
            _cursorTarget.z
          );
          reticleRing.rotation.z = elapsed * 1.4;
          const pulse = 0.88 + Math.sin(elapsed * 7.5) * 0.14;
          cursorReticleGroup.scale.setScalar(pulse);
          if (cursorSteer.active) {
            _v3.set(cursorSteer.x, 0, cursorSteer.z);
            hasWorldSteering = true;
          }
        }
      }

      // Shallow pond & eastern meadow brook swimming zones (Quiet Meadow only)
      const isInCentralPond =
        !activeStreamedRegion &&
        Math.hypot((garr.group.position.x - 7.6) / 3.15, (garr.group.position.z - 4.6) / 2.45) < 0.94;
      const waterSurfaceY = isInCentralPond ? 0.04 : -0.18;
      inWaterSwim =
        !activeStreamedRegion &&
        !flyGlideActive &&
        isInMeadowWater(garr.group.position.x, garr.group.position.z) &&
        garr.group.position.y < waterSurfaceY + 0.25;
      if (inWaterSwim && !wasInWaterSwim) {
        audioEngine.playActionSfx('water');
        for (let si = 0; si < 6; si++) {
          const sa = (si / 6) * Math.PI * 2 + elapsed;
          spawnFxDroplet(
            garr.group.position.x + Math.cos(sa) * 0.24,
            waterSurfaceY + 0.08,
            garr.group.position.z + Math.sin(sa) * 0.24,
            Math.cos(sa) * 1.35,
            1.65 + (si % 3) * 0.35,
            Math.sin(sa) * 1.35,
            0.48,
            0x8de2f2
          );
        }
      } else if (inWaterSwim && (moveX !== 0 || moveZ !== 0 || hasWorldSteering) && Math.sin(elapsed * 9.5) > 0.94) {
        spawnFxDroplet(
          garr.group.position.x + (Math.random() - 0.5) * 0.3,
          waterSurfaceY + 0.06,
          garr.group.position.z + (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 0.8,
          1.1,
          (Math.random() - 0.5) * 0.8,
          0.38,
          0x9be8f7
        );
      }
      wasInWaterSwim = inWaterSwim;

      const isMoving = moveX !== 0 || moveZ !== 0 || hasWorldSteering;
      const isSprinting =
        isMoving && (keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight'));
      const speedCap = flyGlideActive ? 7.6 : inWaterSwim ? 3.55 : isSprinting ? 7.35 : 5.6;
      const targetSpeed = isMoving ? speedCap : 0;
      curMoveSpeed = THREE.MathUtils.damp(curMoveSpeed, targetSpeed, 14, dt);

      if (isMoving) {
        if (!hasWorldSteering) {
          camera.getWorldDirection(_v1);
          _v1.y = 0;
          _v1.normalize();
          _v2.crossVectors(_v1, THREE.Object3D.DEFAULT_UP).normalize();
          _v3.set(0, 0, 0).addScaledVector(_v1, -moveZ).addScaledVector(_v2, moveX).normalize();
        }
        _v4.copy(_v3).multiplyScalar(targetSpeed);

        const stepDist = curMoveSpeed * dt;
        const candX = garr.group.position.x + _v3.x * stepDist;
        const candZ = garr.group.position.z + _v3.z * stepDist;
        if (activeStreamedRegion) {
          activeStreamedRegion.resolveCollision(candX, candZ, 0.55, _regionColScratch);
          garr.group.position.x = _regionColScratch.x;
          garr.group.position.z = _regionColScratch.z;
        } else {
          garr.group.position.x = THREE.MathUtils.clamp(
            candX,
            WORLD_BOUNDS.minX + 0.5,
            WORLD_BOUNDS.maxX - 0.5
          );
          garr.group.position.z = THREE.MathUtils.clamp(
            candZ,
            WORLD_BOUNDS.minZ + 0.5,
            WORLD_BOUNDS.maxZ - 0.5
          );
        }

        const targetYaw = Math.atan2(_v3.x, _v3.z);
        let diff = targetYaw - garr.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        garr.group.rotation.y += diff * (1 - Math.exp(-12 * dt));

        // Integrate stride length, not total distance times instantaneous speed.
        const stride = THREE.MathUtils.lerp(1.05,1.68,THREE.MathUtils.smoothstep(curMoveSpeed,5.3,7.35));
        const strideDelta=stepDist/stride;
        walkCycleDist += strideDelta*Math.PI/3.35;
        stepSfxAccum += strideDelta;
        const stepPeriod = 1;
        if (isGrounded && !flyGlideActive && !inWaterSwim && stepSfxAccum > stepPeriod) {
          stepSfxAccum %= 1;
          audioEngine.playActionSfx('step');
        }
      }

      let yawDelta = garr.group.rotation.y - prevGarrYaw;
      while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
      while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      prevGarrYaw = garr.group.rotation.y;
      const turnRate = dt > 0.001 ? yawDelta / dt : 0;

      // Priority resolution across expressive motion stances
      let actionTimer = 0;
      if (aimShootTimer > 0) {
        activeActionMode = 'aim_shoot';
        actionTimer = 0.85 - aimShootTimer;
      } else if (fenceLungeTimer > 0) {
        activeActionMode = 'fence_lunge';
        actionTimer = 0.65 - fenceLungeTimer;
      } else if (flyGlideActive) {
        activeActionMode = 'fly';
      } else if (inWaterSwim) {
        activeActionMode = 'swim';
      } else {
        activeActionMode = 'none';
      }

      landingImpactTimer = Math.max(0, landingImpactTimer - dt * 3.8);
      const gait = computeGaitProfile(
        curMoveSpeed / 5.6,
        walkCycleDist,
        turnRate,
        elapsed,
        isGrounded && !flyGlideActive,
        activeActionMode,
        actionTimer,
        _gaitPoseOut,
        landingImpactTimer
      );
      const gx = garr.group.position.x;
      const gz = garr.group.position.z;
      const garrSlope = sampleCachedSlope(garrTerrainCache, gx, gz, garr.group.rotation.y);
      applySlopeToGaitPose(
        gait,
        garrSlope.pitch,
        garrSlope.roll,
        isGrounded && !flyGlideActive && !inWaterSwim
      );
      const isWinterFrostMode = simState.campaignMode === 'winter_frost' || simState.day >= 22;
      const coldFactor =
        isWinterFrostMode && !simState.carryingEmber
          ? Math.max(0, Math.min(1, (48 - (simState.livingWarmth ?? 70)) / 48))
          : 0;
      applyBiomeAndProtagonistToPose(
        gait,
        elapsed,
        simState.protagonist === 'mila' ? 'mila' : 'garr',
        coldFactor,
        activeActionMode
      );
      const facePose = computeFacialExpression(elapsed, isMoving, isSprinting, dread, 0, activeActionMode, _facePoseOut);
      const reachAlpha = interactReachTimer > 0 ? Math.sin((interactReachTimer / 0.52) * Math.PI) : 0;

      garr.slingshotGroup.visible = activeActionMode === 'aim_shoot';
      garr.slingshotBand.scale.set(1, 1 + gait.slingshotDrawPull * 1.45, 1);
      garr.slingshotBand.position.z = 0.01 - gait.slingshotDrawPull * 0.045;
      garr.caneGripGroup.visible = activeActionMode === 'fence_lunge';
      garr.hipCaneGroup.visible = simState.protagonist !== 'mila' && activeActionMode !== 'fence_lunge';

      garr.bodyPivot.position.x = THREE.MathUtils.damp(garr.bodyPivot.position.x, gait.weightShiftX, 10, dt);
      garr.bodyPivot.position.y = THREE.MathUtils.damp(garr.bodyPivot.position.y, gait.bobY, 14, dt);
      garr.bodyPivot.rotation.x = THREE.MathUtils.damp(garr.bodyPivot.rotation.x, gait.bodyPitchX, 10, dt);
      garr.bodyPivot.rotation.z = THREE.MathUtils.damp(garr.bodyPivot.rotation.z, gait.bodyRollZ, 12, dt);
      garr.pelvisGroup.rotation.y = THREE.MathUtils.damp(garr.pelvisGroup.rotation.y, gait.pelvisTwistY, 14, dt);
      garr.pelvisGroup.rotation.z = THREE.MathUtils.damp(garr.pelvisGroup.rotation.z, gait.hipDropZ, 12, dt);
      garr.torsoPivot.rotation.y = THREE.MathUtils.damp(garr.torsoPivot.rotation.y, gait.chestTwistY - reachAlpha * 0.14, 14, dt);
      garr.torsoPivot.rotation.x = THREE.MathUtils.damp(garr.torsoPivot.rotation.x, gait.chestLeanX + reachAlpha * 0.12, 12, dt);
      garr.spineUpperPivot.rotation.x = THREE.MathUtils.damp(garr.spineUpperPivot.rotation.x, gait.spinePitchX, 14, dt);
      garr.spineUpperPivot.rotation.y = THREE.MathUtils.damp(garr.spineUpperPivot.rotation.y, gait.spineTwistY, 14, dt);
      garr.spineUpperPivot.rotation.z = THREE.MathUtils.damp(garr.spineUpperPivot.rotation.z, gait.spineRollZ, 14, dt);
      garr.leftClaviclePivot.rotation.y = THREE.MathUtils.damp(garr.leftClaviclePivot.rotation.y, gait.clavicleSwingL, 14, dt);
      garr.leftClaviclePivot.rotation.z = THREE.MathUtils.damp(garr.leftClaviclePivot.rotation.z, -gait.clavicleLiftL, 14, dt);
      garr.rightClaviclePivot.rotation.y = THREE.MathUtils.damp(garr.rightClaviclePivot.rotation.y, gait.clavicleSwingR, 14, dt);
      garr.rightClaviclePivot.rotation.z = THREE.MathUtils.damp(garr.rightClaviclePivot.rotation.z, gait.clavicleLiftR, 14, dt);
      garr.neckPivot.rotation.x = THREE.MathUtils.damp(garr.neckPivot.rotation.x, gait.headPitchX * 0.45, 12, dt);
      garr.neckPivot.rotation.y = THREE.MathUtils.damp(garr.neckPivot.rotation.y, gait.neckTwistY, 12, dt);
      garr.headPivot.rotation.x = THREE.MathUtils.damp(garr.headPivot.rotation.x, gait.headPitchX * 0.55 - reachAlpha * 0.08, 12, dt);
      garr.headPivot.rotation.y = THREE.MathUtils.damp(garr.headPivot.rotation.y, gait.headTurnY, 12, dt);
      garr.headPivot.rotation.z = THREE.MathUtils.damp(garr.headPivot.rotation.z, gait.headTiltZ, 12, dt);
      garr.hatPivot.rotation.x = THREE.MathUtils.damp(garr.hatPivot.rotation.x, gait.hatTiltX, 10, dt);
      garr.coatTailPivot.rotation.x = THREE.MathUtils.damp(garr.coatTailPivot.rotation.x, gait.coatTailX, 10, dt);

      const garrInDialogue = !isMoving && activeActionMode === 'none' && speakingNpcId !== null;
      const garrDialogExpr = computeNpcDialogueExpression(elapsed, garrInDialogue, 2.3, _npcExprOut);
      const leftShoulderGoal = gait.shoulderSwingL - reachAlpha * 0.92 - garrDialogExpr.armLiftX * 0.55;
      garr.leftArmPivot.rotation.x = THREE.MathUtils.damp(garr.leftArmPivot.rotation.x, leftShoulderGoal, 14, dt);
      garr.rightArmPivot.rotation.x = THREE.MathUtils.damp(garr.rightArmPivot.rotation.x, gait.shoulderSwingR, 14, dt);
      garr.rightArmPivot.rotation.z = THREE.MathUtils.damp(garr.rightArmPivot.rotation.z, -gait.shoulderAbductR, 12, dt);
      garr.leftForearmPivot.rotation.x = THREE.MathUtils.damp(
        garr.leftForearmPivot.rotation.x,
        -(gait.elbowBendL + reachAlpha * 0.25 + garrDialogExpr.forearmBendX * 0.55),
        14,
        dt,
      );
      garr.rightForearmPivot.rotation.x = THREE.MathUtils.damp(garr.rightForearmPivot.rotation.x, -gait.elbowBendR, 14, dt);
      garr.leftForearmPivot.rotation.y = THREE.MathUtils.damp(
        garr.leftForearmPivot.rotation.y,
        gait.forearmRollL + reachAlpha * 0.42 + garrDialogExpr.forearmSupinateY * 0.65,
        13,
        dt,
      );
      garr.rightForearmPivot.rotation.y = THREE.MathUtils.damp(garr.rightForearmPivot.rotation.y, gait.forearmRollR, 13, dt);
      garr.leftForearmPivot.rotation.z = THREE.MathUtils.damp(garr.leftForearmPivot.rotation.z, -gait.elbowOutL, 14, dt);
      garr.rightForearmPivot.rotation.z = THREE.MathUtils.damp(garr.rightForearmPivot.rotation.z, -gait.elbowOutR, 14, dt);
      garr.leftHandPivot.rotation.x = THREE.MathUtils.damp(
        garr.leftHandPivot.rotation.x,
        gait.wristPitchL + reachAlpha * 0.15 + garrDialogExpr.wristPitchX * 0.65,
        14,
        dt,
      );
      garr.leftHandPivot.rotation.y = THREE.MathUtils.damp(garr.leftHandPivot.rotation.y, gait.wristYawL, 14, dt);
      garr.leftHandPivot.rotation.z = THREE.MathUtils.damp(
        garr.leftHandPivot.rotation.z,
        gait.wristRollL + garrDialogExpr.wristRollZ * 0.6,
        14,
        dt,
      );
      garr.rightHandPivot.rotation.x = THREE.MathUtils.damp(garr.rightHandPivot.rotation.x, gait.wristPitchR, 14, dt);
      garr.rightHandPivot.rotation.y = THREE.MathUtils.damp(garr.rightHandPivot.rotation.y, gait.wristYawR, 14, dt);
      garr.rightHandPivot.rotation.z = THREE.MathUtils.damp(garr.rightHandPivot.rotation.z, gait.wristRollR, 14, dt);

      _fingerWaves[0] = gait.fingerWave0;
      _fingerWaves[1] = gait.fingerWave1;
      _fingerWaves[2] = gait.fingerWave2;
      _fingerWaves[3] = gait.fingerWave3;
      for (let fi = 0; fi < garr.leftFingers.length; fi++) {
        const targetCurl = Math.max(
          0.08,
          gait.fingerCurlL + reachAlpha * 0.45 - garrDialogExpr.fingerOpen * 0.22 + fi * 0.085 + (_fingerWaves[fi] ?? 0),
        );
        garr.leftFingers[fi].rotation.x = THREE.MathUtils.damp(garr.leftFingers[fi].rotation.x, targetCurl, 16, dt);
        garr.leftDistalFingers[fi].rotation.x = THREE.MathUtils.damp(garr.leftDistalFingers[fi].rotation.x, targetCurl * 0.80, 16, dt);
      }
      garr.leftThumb.rotation.x = THREE.MathUtils.damp(garr.leftThumb.rotation.x, gait.thumbCurlL + reachAlpha * 0.30, 16, dt);
      garr.rightThumb.rotation.x = activeActionMode === 'aim_shoot' || activeActionMode === 'fence_lunge' ? 0.68 : gait.thumbCurlR;

      garr.leftLegPivot.rotation.x = THREE.MathUtils.damp(garr.leftLegPivot.rotation.x, gait.thighSwingL, 16, dt);
      garr.rightLegPivot.rotation.x = THREE.MathUtils.damp(garr.rightLegPivot.rotation.x, gait.thighSwingR, 16, dt);
      garr.leftKneePivot.rotation.x = THREE.MathUtils.damp(garr.leftKneePivot.rotation.x, gait.kneeBendL, 16, dt);
      garr.rightKneePivot.rotation.x = THREE.MathUtils.damp(garr.rightKneePivot.rotation.x, gait.kneeBendR, 16, dt);
      garr.leftAnklePivot.rotation.x = THREE.MathUtils.damp(garr.leftAnklePivot.rotation.x, gait.anklePitchL, 16, dt);
      garr.rightAnklePivot.rotation.x = THREE.MathUtils.damp(garr.rightAnklePivot.rotation.x, gait.anklePitchR, 16, dt);
      garr.leftToePivot.rotation.x = THREE.MathUtils.damp(garr.leftToePivot.rotation.x, gait.toePitchL, 16, dt);
      garr.rightToePivot.rotation.x = THREE.MathUtils.damp(garr.rightToePivot.rotation.x, gait.toePitchR, 16, dt);

      updateLanternGrip();
      garr.lanternPivot.rotation.z = THREE.MathUtils.damp(garr.lanternPivot.rotation.z, gait.lanternSwayZ, 10, dt);
      garr.lanternPivot.rotation.x = THREE.MathUtils.damp(garr.lanternPivot.rotation.x, gait.lanternSwayX, 10, dt);
      garr.scarfTailPivot.rotation.x = THREE.MathUtils.damp(garr.scarfTailPivot.rotation.x, gait.scarfFlowX, 10, dt);
      garr.scarfTailPivot.rotation.z = THREE.MathUtils.damp(garr.scarfTailPivot.rotation.z, gait.scarfFlowZ, 10, dt);

      // Day 12 Mirrored Left-Arm Wave Animation (unsettling mirror cue!)
      if (day12WaveAnimTime > 0) {
        day12WaveAnimTime = Math.max(0, day12WaveAnimTime - dt);
        garr.leftArmPivot.rotation.z = -2.4 + Math.sin(elapsed * 14) * 0.35;
        for (let fi = 0; fi < garr.leftFingers.length; fi++) {
          garr.leftFingers[fi].rotation.x = 0.08 + fi * 0.03;
          garr.leftDistalFingers[fi].rotation.x = 0.08;
        }
      } else {
        garr.leftArmPivot.rotation.z = THREE.MathUtils.damp(garr.leftArmPivot.rotation.z, -gait.shoulderAbductL-.04, 12, dt);
      }

      // Expressive Saccadic Eyes, Blink/Squint Eyelids, Brows & Lip/Jaw Articulation
      const speaker=speakingNpcId==='mila'?mila:speakingNpcId==='pukhlya'?pukhlya:null;
      let gaze=facePose.eyeSaccadeY;
      if(speaker){
        const other=speaker.group.position,here=garr.group.position;
        const bearing=Math.atan2(other.x-here.x,other.z-here.z)-garr.group.rotation.y;
        gaze+=THREE.MathUtils.clamp(Math.sin(bearing),-.27,.27);
      }
      garr.leftEyeGroup.rotation.y=garr.rightEyeGroup.rotation.y=THREE.MathUtils.damp(garr.leftEyeGroup.rotation.y,gaze,17,dt);
      garr.leftEyeGroup.rotation.x = facePose.eyeSaccadeX + reachAlpha*.29;
      garr.rightEyeGroup.rotation.x = garr.leftEyeGroup.rotation.x;
      const upperClosure = Math.max(facePose.blink, facePose.squint * 0.46);
      garr.leftUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, upperClosure);
      garr.rightUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, activeActionMode === 'aim_shoot' ? Math.max(facePose.blink, 0.68) : upperClosure);
      garr.leftLowerLid.rotation.x = THREE.MathUtils.lerp(0.34, 0.20, Math.max(facePose.blink, facePose.squint * 0.55));
      garr.rightLowerLid.rotation.x = THREE.MathUtils.lerp(0.34, 0.20, Math.max(facePose.blink, facePose.squint * 0.55));
      garr.leftBrow.rotation.z = Math.PI / 2 + facePose.browTilt;
      garr.rightBrow.rotation.z = Math.PI / 2 - facePose.browTilt;
      garr.leftBrow.position.y = BROW_BASE_Y.garr + (facePose.browLift + facePose.browInner) * 0.36;
      garr.rightBrow.position.y = BROW_BASE_Y.garr + (facePose.browLift + facePose.browInner) * 0.36;
      garr.jawPivot.rotation.x = facePose.jawOpen + facePose.lipPart * 0.35;
      animateSmile(facePose.mouthSmile);

      const groundY = sampleCachedGroundY(garrTerrainCache, garr.group.position.x, garr.group.position.z);
      if (isGrounded && !flyGlideActive) coyoteTimer = 0.1;
      else coyoteTimer = Math.max(0, coyoteTimer - dt);
      jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

      if (jumpBufferTimer > 0 && (coyoteTimer > 0 || flyGlideActive)) {
        if (flyGlideActive) {
          flyGlideActive = false;
        }
        playerVelY = 6.8;
        isGrounded = false;
        coyoteTimer = 0;
        jumpBufferTimer = 0;
        squashScaleX = 0.85;
        squashScaleY = 1.18;
        audioEngine.playActionSfx('jump');
      }

      if (flyGlideActive) {
        const flyFloor = Math.max(groundY, waterSurfaceY) + 0.86;
        garr.group.position.y = THREE.MathUtils.damp(garr.group.position.y, flyFloor, 5.5, dt);
        playerVelY = 0;
        isGrounded = false;
        if (isMoving && Math.sin(elapsed * 16) > 0.72) {
          spawnFxDroplet(
            garr.group.position.x - Math.sin(garr.group.rotation.y) * 0.42,
            garr.group.position.y + 0.72,
            garr.group.position.z - Math.cos(garr.group.rotation.y) * 0.42,
            (Math.random() - 0.5) * 0.45,
            0.22,
            (Math.random() - 0.5) * 0.45,
            0.42,
            0xf7e6be
          );
        }
      } else if (inWaterSwim) {
        garr.group.position.y = THREE.MathUtils.damp(garr.group.position.y, waterSurfaceY - 0.36, 9.0, dt);
        playerVelY = 0;
        isGrounded = true;
      } else if (!isGrounded) {
        playerVelY -= 19.5 * dt;
        garr.group.position.y += playerVelY * dt;
        if (garr.group.position.y <= groundY) {
          const impactStrength = Math.min(1, Math.max(0.25, Math.abs(playerVelY) / 9.5));
          garr.group.position.y = groundY;
          playerVelY = 0;
          isGrounded = true;
          landingImpactTimer = impactStrength;
          squashScaleX = 1.22;
          squashScaleY = 0.78;
          audioEngine.playActionSfx('land');
          const landColor = isWinterFrostMode ? 0xeaf5ff : 0xe6d6b0;
          emitBurstRing(
            garr.group.position.x,
            groundY + 0.08,
            garr.group.position.z,
            5,
            1.15,
            0.78,
            0.38,
            landColor
          );
        }
      } else {
        garr.group.position.y = THREE.MathUtils.damp(garr.group.position.y, groundY, 16, dt);
        if (isWinterFrostMode && isSprinting && Math.sin(elapsed * 20) > 0.85) {
          spawnFxDroplet(
            garr.group.position.x,
            groundY + 0.06,
            garr.group.position.z,
            (Math.random() - 0.5) * 0.65,
            0.48,
            (Math.random() - 0.5) * 0.65,
            0.28,
            0xeaf5ff
          );
        }
      }

      // Pond & Brook Swim Ripple Update
      if (inWaterSwim) {
        swimRippleMesh.visible = true;
        swimRippleMesh.position.set(garr.group.position.x, waterSurfaceY + 0.018, garr.group.position.z);
        const rippleCycle = (elapsed * 1.65) % 1;
        swimRippleMesh.scale.setScalar(0.65 + rippleCycle * 1.15);
        (swimRippleMesh.material as THREE.MeshBasicMaterial).opacity = (1 - rippleCycle) * 0.56;
      } else {
        swimRippleMesh.visible = false;
      }

      // Botanical Seed Slingshot Projectile Update + Target Hit Detection (HitStop + Shake + Sparks)
      if (seedShotTimer > 0) {
        seedShotTimer = Math.max(0, seedShotTimer - dt);
        seedShotMesh.visible = true;
        seedShotMesh.position.addScaledVector(seedShotVel, dt);
        seedShotVel.y -= 9.5 * dt;
        seedShotMesh.rotation.y += dt * 10;

        for (let ti = 0; ti < sparringTargets.length; ti++) {
          const trg = sparringTargets[ti];
          const dx = seedShotMesh.position.x - trg.rig.group.position.x;
          const dy = seedShotMesh.position.y - trg.rig.hitCenterY;
          const dz = seedShotMesh.position.z - trg.rig.group.position.z;
          if (Math.hypot(dx, dy, dz) <= trg.rig.hitRadius) {
            triggerTargetImpact(ti, seedShotMesh.position, false);
            seedShotTimer = 0;
            seedShotMesh.visible = false;
            break;
          }
        }

        const seedGroundY = getMeadowTerrainHeight(seedShotMesh.position.x, seedShotMesh.position.z);
        if (seedShotMesh.position.y <= seedGroundY + 0.04 || seedShotTimer <= 0) {
          seedShotTimer = 0;
          seedShotMesh.visible = false;
        }
      } else {
        seedShotMesh.visible = false;
      }

      // Update Verlet Cloth Simulation for Garr's Traveler Cape & Mila's apron/bow follow-through
      if (dt > 0) {
        const winterGust = isWinterBiome ? 0.55 + 0.35 * Math.sin(elapsed * 0.35) : 0;
        stepGarments(dt,elapsed,curMoveSpeed,1+dread*.45,playerVelY,yawDelta,isGrounded,flyGlideActive,inWaterSwim,activeActionMode==='fence_lunge',winterGust);
        garr.cloakSolver.syncGeometry(
          garr.cloakGeo,
          graphicsQuality === 'low' && (Math.floor(elapsed * 30) & 1) === 1
        );
        if (garr.milaCostumeGroup.visible) {
          garr.milaCostumeGroup.rotation.x = -garr.cloakSolver.lastApronFlutter;
          garr.hairBowGroup.rotation.x = garr.cloakSolver.lastBowTilt;
        }
      }

      squashScaleX = THREE.MathUtils.damp(squashScaleX, 1, 14, dt);
      squashScaleY = THREE.MathUtils.damp(squashScaleY, 1, 14, dt);
      garr.bodyPivot.scale.set(squashScaleX, squashScaleY, squashScaleX);

      const moveTag = curMoveSpeed > 5.9 ? 'run' : curMoveSpeed > 0.35 ? 'walk' : 'idle';
      const garrYQ = Math.round(garr.group.position.y * 100);
      if (
        activeActionMode !== lastGarrMotionMode ||
        moveTag !== lastGarrMoveTag ||
        garrYQ !== lastGarrMotionYQ
      ) {
        lastGarrMotionMode = activeActionMode;
        lastGarrMoveTag = moveTag;
        lastGarrMotionYQ = garrYQ;
        setDatasetIfChanged('garrMotion', `${activeActionMode}:${moveTag}:${garr.group.position.y.toFixed(2)}`);
      }

      garr.lanternPivot.localToWorld(playerLantern.position.set(0,-.116,0));
      const emberLanternBoost = simState.carryingEmber ? 0.85 + Math.sin(elapsed * 6.5) * 0.12 : 0;
      playerLantern.intensity = (isEvening ? 1.05 : 0.75) + emberLanternBoost + Math.sin(elapsed * 8.2) * 0.05;

      // Center directional keyLight shadow frustum cleanly around Garr across expanded pastures
      keyLight.target.position.set(garr.group.position.x, groundY, garr.group.position.z);
      keyLight.position.set(garr.group.position.x + sunX, groundY + sunElev, garr.group.position.z + sunZ);

      _v1.set(garr.group.position.x, garr.group.position.y + 1.24, garr.group.position.z);
      _v2.copy(_v1).sub(controls.target);
      controls.target.add(_v2.multiplyScalar(1 - Math.exp(-8 * clampedFrameDt)));
      camera.position.add(_v2);

      if (recenterActive) {
        _v2.set(garr.group.position.x, garr.group.position.y + 2.68, garr.group.position.z + 4.3);
        camera.position.lerp(_v2, 1 - Math.exp(-5 * clampedFrameDt));
        if (camera.position.distanceTo(_v2) < 0.15) recenterActive = false;
      }
      controls.update();

      // Reserve #5: Directional spatial stereo ambience anchored to camera position & look vector
      camera.getWorldDirection(_v1);
      audioEngine.updateOutdoorSpatialAmbience(
        camera.position.x,
        camera.position.z,
        _v1.x,
        _v1.z,
        activeInteriorId === null,
        clampedFrameDt
      );
    }

    // Smooth dynamic FOV response (sprint / flight / sparring impact punch)
    hitFovOffset = THREE.MathUtils.damp(hitFovOffset, 0, 9.5, realDt);
    const baseTargetFov = isMobileViewport && cachedViewH > cachedViewW ? 52 : 46;
    const speedFovBoost = screenState === 'playing' && curMoveSpeed > 5.8 ? (curMoveSpeed - 5.8) * 0.72 : 0;
    const desiredFov = baseTargetFov + speedFovBoost + hitFovOffset;
    if (Math.abs(camera.fov - desiredFov) > 0.025) {
      camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 8, realDt);
      camera.updateProjectionMatrix();
    }

    // Update Sparring Targets telegraph sway, wobble + secondaryPivot recoil + white hit-flash, parry ring & pooled sparks in realDt
    lastTelegraphSin = Math.sin(elapsed * 2.1);
    const telegraphActive = lastTelegraphSin >= 0.65;
    for (let ti = 0; ti < sparringTargets.length; ti++) {
      const trg = sparringTargets[ti];
      const idleSwingZ = ti === 0 && Math.abs(trg.wobble) < 0.05 ? lastTelegraphSin * 0.065 : 0;
      if (Math.abs(trg.wobble) > 0.001 || Math.abs(trg.wobbleVel) > 0.001) {
        const subDt = Math.min(realDt, 0.05) * 0.25;
        for (let s = 0; s < 4; s++) {
          const accel = -trg.wobble * 95 - trg.wobbleVel * 7.5;
          trg.wobbleVel += accel * subDt;
          trg.wobble += trg.wobbleVel * subDt;
        }
        trg.wobble = THREE.MathUtils.clamp(trg.wobble, -2.2, 2.2);
        trg.rig.pivotGroup.rotation.z = trg.wobble * 0.12 + idleSwingZ;
        trg.rig.pivotGroup.rotation.x = Math.abs(trg.wobble) * 0.05;
        trg.rig.secondaryPivot.rotation.z = trg.wobble * (ti === 1 ? 0.34 : 0.16);
        trg.rig.secondaryPivot.rotation.x = Math.abs(trg.wobble) * 0.08;
      } else {
        trg.rig.pivotGroup.rotation.z = idleSwingZ;
        trg.rig.pivotGroup.rotation.x = 0;
        trg.rig.secondaryPivot.rotation.z = 0;
        trg.rig.secondaryPivot.rotation.x = 0;
      }
      if (trg.flashTimer > 0) {
        trg.flashTimer = Math.max(0, trg.flashTimer - realDt);
        const flashIntensity = (trg.flashTimer / 0.24) * 1.45;
        for (const fm of trg.rig.flashMaterials) {
          fm.emissive.setHex(0xffe9bd);
          fm.emissiveIntensity = flashIntensity;
        }
      } else {
        const warnGlow = telegraphActive ? 0.18 : 0;
        for (const fm of trg.rig.flashMaterials) {
          if (warnGlow > 0) fm.emissive.setHex(0xd99b2e);
          if (fm.emissiveIntensity !== warnGlow) fm.emissiveIntensity = warnGlow;
        }
      }
    }

    if (parryRingTimer > 0) {
      parryRingTimer = Math.max(0, parryRingTimer - realDt);
      const u = 1 - parryRingTimer / 0.28;
      parryRingMesh.scale.setScalar(0.55 + u * 2.15);
      parryRingMat.opacity = (1 - u) * 0.85;
      parryRingMesh.visible = parryRingTimer > 0;
    }

    if (sparkInst.visible) {
      let anySparkAlive = false;
      for (let i = 0; i < sparkCount; i++) {
        const sp = sparkStates[i];
        if (sp.life > 0) {
          anySparkAlive = true;
          sp.life = Math.max(0, sp.life - realDt);
          sp.vy -= 11.5 * realDt;
          sp.x += sp.vx * realDt;
          sp.y = Math.max(0.04, sp.y + sp.vy * realDt);
          sp.z += sp.vz * realDt;
          _v1.set(sp.x, sp.y, sp.z);
          _quat.identity();
          _scale.setScalar(Math.max(0.01, (sp.life / 0.5) * 1.25));
        } else {
          _v1.set(0, -10, 0);
          _quat.identity();
          _scale.setScalar(0);
        }
        _mat4.compose(_v1, _quat, _scale);
        sparkInst.setMatrixAt(i, _mat4);
      }
      sparkInst.instanceMatrix.needsUpdate = true;
      sparkInst.visible = anySparkAlive;
    }

    if (fxDropletInst.visible) {
      let anyDropAlive = false;
      for (let i = 0; i < fxDropletCount; i++) {
        const dp = fxDrops[i];
        if (dp.life > 0) {
          anyDropAlive = true;
          dp.life = Math.max(0, dp.life - realDt);
          dp.vy -= 7.8 * realDt;
          dp.x += dp.vx * realDt;
          dp.y += dp.vy * realDt;
          dp.z += dp.vz * realDt;
          _v1.set(dp.x, dp.y, dp.z);
          _quat.identity();
          _scale.setScalar(Math.max(0.01, (dp.life / dp.maxLife) * 1.05));
        } else {
          _v1.set(0, -10, 0);
          _quat.identity();
          _scale.setScalar(0);
        }
        _mat4.compose(_v1, _quat, _scale);
        fxDropletInst.setMatrixAt(i, _mat4);
      }
      fxDropletInst.instanceMatrix.needsUpdate = true;
      if (fxColorsDirty && fxDropletInst.instanceColor) {
        fxDropletInst.instanceColor.needsUpdate = true;
        fxColorsDirty = false;
      }
      fxDropletInst.visible = anyDropAlive;
    }

    // Apply bounded Trauma CameraShake right before render (restored cleanly next tick)
    const shake = cameraShake.step(realDt, elapsed, reducedShake, _shakeScratch);
    if (shake.active) {
      appliedShakeX = shake.offsetX;
      appliedShakeY = shake.offsetY;
      appliedShakeZ = shake.offsetZ;
      appliedShakeRotZ = shake.rotZ;
      appliedShakePitchX = shake.pitchX;
      camera.position.x += appliedShakeX;
      camera.position.y += appliedShakeY;
      camera.position.z += appliedShakeZ;
      camera.rotation.z += appliedShakeRotZ;
      camera.rotation.x += appliedShakePitchX;
    }

    const milestone = cachedMilestone;
    let smokerRaise = 0;

    // 3..6 Outdoor-Only NPCs, Creatures & Horizon Apparitions (skipped completely while inside interiors)
    if (activeInteriorId === null) {
    // 3. Mila Full-Body Kinematics (Breathing, skirt sway, multi-joint watering, blinking eyelids & jaw, faces Day 5+, 30s walk-by hint)
    let milaTargetX = milestone.isDay20EarlyMilaAtGate ? -2.4 : -7.8;
    let milaTargetZ = milestone.isDay20EarlyMilaAtGate ? -0.8 : 0.5;
    let milaWalking = false;

    if (
      neighborWalkBy &&
      neighborWalkBy.speaker === 'mila' &&
      simState.ending !== 'sweater' &&
      !milestone.isDay20EarlyMilaAtGate
    ) {
      neighborWalkBy.timer += dt;
      if (neighborWalkBy.phase === 'approaching') {
        milaTargetX = garr.group.position.x + (garr.group.position.x >= 0 ? -2.0 : 2.0);
        milaTargetZ = THREE.MathUtils.clamp(garr.group.position.z + 0.45, -7, 13);
        const stepDist = Math.hypot(milaTargetX - mila.group.position.x, milaTargetZ - mila.group.position.z);
        if (stepDist < 0.25 || neighborWalkBy.timer > 6.5) {
          neighborWalkBy.phase = 'pausing';
          neighborWalkBy.timer = 0;
        } else {
          const speed = 2.45;
          mila.group.position.x += ((milaTargetX - mila.group.position.x) / stepDist) * Math.min(stepDist, speed * dt);
          mila.group.position.z += ((milaTargetZ - mila.group.position.z) / stepDist) * Math.min(stepDist, speed * dt);
          milaWalking = true;
        }
      } else if (neighborWalkBy.phase === 'pausing') {
        if (neighborWalkBy.timer >= 8.5) {
          neighborWalkBy.phase = 'returning';
          neighborWalkBy.timer = 0;
        }
      } else if (neighborWalkBy.phase === 'returning') {
        const homeDist = Math.hypot(-7.8 - mila.group.position.x, 0.5 - mila.group.position.z);
        if (homeDist < 0.25 || neighborWalkBy.timer > 6.5) {
          mila.group.position.x = -7.8;
          mila.group.position.z = 0.5;
          neighborWalkBy = null;
        } else {
          const speed = 2.3;
          mila.group.position.x += ((-7.8 - mila.group.position.x) / homeDist) * Math.min(homeDist, speed * dt);
          mila.group.position.z += ((0.5 - mila.group.position.z) / homeDist) * Math.min(homeDist, speed * dt);
          milaWalking = true;
        }
      }
    } else {
      mila.group.position.x = THREE.MathUtils.damp(mila.group.position.x, milaTargetX, 6, dt);
      mila.group.position.z = THREE.MathUtils.damp(mila.group.position.z, milaTargetZ, 6, dt);
    }

    const milaGroundY = sampleCachedGroundY(milaTerrainCache, mila.group.position.x, mila.group.position.z);
    mila.group.position.y = THREE.MathUtils.damp(mila.group.position.y, milaGroundY, 14, dt);

    if (milaInteract) {
      milaInteract.baseY = mila.group.position.y;
      milaInteract.mesh.position.x = mila.group.position.x;
      milaInteract.mesh.position.z = mila.group.position.z;
      milaInteract.hitMesh.position.set(
        mila.group.position.x,
        mila.group.position.y + 1.1,
        mila.group.position.z
      );
    }

    const dxMila = garr.group.position.x - mila.group.position.x;
    const dzMila = garr.group.position.z - mila.group.position.z;
    const angleToGarr = Math.atan2(dxMila, dzMila);
    if (simState.day >= 5 || (neighborWalkBy?.speaker === 'mila' && neighborWalkBy.phase === 'pausing')) {
      mila.group.rotation.y = angleToGarr;
    } else if (milaWalking) {
      const moveAngle = neighborWalkBy?.phase === 'returning'
        ? Math.atan2(-7.8 - mila.group.position.x, 0.5 - mila.group.position.z)
        : Math.atan2(milaTargetX - mila.group.position.x, milaTargetZ - mila.group.position.z);
      mila.group.rotation.y = THREE.MathUtils.damp(mila.group.rotation.y, moveAngle, 7, dt);
    } else {
      mila.group.rotation.y = THREE.MathUtils.damp(mila.group.rotation.y, 0.5, 4, dt);
    }
    const milaSlope = sampleCachedSlope(
      milaTerrainCache,
      mila.group.position.x,
      mila.group.position.z,
      mila.group.rotation.y
    );
    const milaBreath = Math.sin(elapsed * 1.85);
    const milaStride = milaWalking ? Math.sin(elapsed * 8.2) : 0;
    const milaWeightShift = milaWalking ? 0 : Math.sin(elapsed * 0.56 + 1.1) * 0.018;
    const milaCamDist = camera.position.distanceTo(mila.group.position);
    const skipMilaMicroLod = shouldSkipHighDetailLod(milaCamDist, false);
    const milaSpeaking = speakingNpcId === 'mila';
    const milaExpr = computeNpcDialogueExpression(elapsed, milaSpeaking, 0.4, _npcExprOut);
    mila.bodyPivot.position.x = milaWeightShift;
    mila.bodyPivot.position.y = milaWalking ? Math.abs(milaStride) * 0.042 : milaBreath * 0.012;
    mila.bodyPivot.rotation.z = milaWeightShift * 0.85;
    mila.torsoPivot.rotation.x = (milaWalking ? 0.06 : milaBreath * 0.022 + milaExpr.torsoLeanX) + milaSlope.pitch * 0.45;
    mila.torsoPivot.rotation.y = milaExpr.torsoTurnY;
    mila.spineUpperPivot.rotation.set(
      milaWalking ? 0.04 : milaBreath * 0.018,
      milaWalking ? -milaStride * 0.06 : -milaWeightShift * 1.1,
      milaWalking ? -milaStride * 0.025 : -milaWeightShift * 1.2,
    );
    mila.leftClaviclePivot.rotation.z = -(milaWalking ? 0.03 : milaBreath * 0.015 + milaExpr.armLiftX * 0.08);
    mila.rightClaviclePivot.rotation.z = milaWalking ? 0.03 : milaBreath * 0.015;
    mila.skirtPivot.rotation.z = Math.sin(elapsed * (milaWalking ? 3.2 : 1.1)) * (milaWalking ? 0.055 : 0.018);
    mila.neckPivot.rotation.y = Math.sin(elapsed * 0.7) * 0.03;
    mila.headPivot.rotation.x = Math.sin(elapsed * 0.9) * 0.022 + milaExpr.headNodX;
    mila.headPivot.rotation.z = milaSpeaking ? milaExpr.headTiltZ : milaSlope.roll * 0.25 + Math.sin(elapsed * 0.62) * 0.022;
    mila.ribbonTailPivot.rotation.x = 0.08 + Math.sin(elapsed * 2.1) * 0.06;
    mila.leftLegPivot.rotation.x = milaWalking ? milaStride * 0.52 : Math.sin(elapsed * 0.92) * 0.018;
    mila.rightLegPivot.rotation.x = milaWalking ? -milaStride * 0.52 : -Math.sin(elapsed * 0.92) * 0.018;
    mila.leftKneePivot.rotation.x = milaWalking ? Math.max(0, -milaStride) * 0.55 : 0.04;
    mila.rightKneePivot.rotation.x = milaWalking ? Math.max(0, milaStride) * 0.55 : 0.04;
    mila.leftAnklePivot.rotation.x = milaWalking ? -milaStride * 0.22 : 0;
    mila.rightAnklePivot.rotation.x = milaWalking ? milaStride * 0.22 : 0;
    mila.leftArmGroup.rotation.x = milaWalking
      ? -milaStride * 0.36
      : Math.sin(elapsed * 1.15) * 0.045 - milaExpr.armLiftX;
    mila.leftArmGroup.rotation.z = -0.05 - milaExpr.armSpreadZ;
    mila.leftForearmPivot.rotation.set(
      -0.22 + Math.sin(elapsed * 1.15 + 0.55) * 0.055 - milaExpr.forearmBendX,
      0.16 + Math.sin(elapsed * 0.85) * 0.06 + milaExpr.forearmSupinateY,
      0.04 + milaExpr.armSpreadZ * 0.28,
    );
    mila.leftHandPivot.rotation.set(
      Math.sin(elapsed * 1.1) * 0.05 + milaExpr.wristPitchX,
      milaExpr.forearmSupinateY * 0.24,
      Math.sin(elapsed * 1.05) * 0.05 + milaExpr.wristRollZ,
    );

    mila.stringTie.visible = simState.day >= 11;
    mila.stringKnot.visible = simState.day >= 11;
    mila.eyeGlowMat.opacity = shadowCfg.glowEyesEnabled ? 0.28 + (dread - 0.6) * 0.55 : 0;

    if (!skipMilaMicroLod) {
      mila.leftFingers.rotation.x = 0;
      for (let fi = 0; fi < mila.leftFingerJoints.length; fi++) {
        const curl = Math.max(
          0.07,
          0.24 + fi * 0.085 - milaExpr.fingerOpen * 0.24 + Math.sin(elapsed * 1.55 + fi * 0.45) * 0.05,
        );
        mila.leftFingerJoints[fi].rotation.x = curl;
        if (mila.leftDistalFingers?.[fi]) mila.leftDistalFingers[fi].rotation.x = curl * 0.80;
      }
      const pourGripCurl = simState.day === 12 ? 0.16 + Math.sin(elapsed * 2.4) * 0.12 : 0;
      for (let fi = 0; fi < mila.rightFingerJoints.length; fi++) {
        const grip = 0.62 + fi * 0.05 + pourGripCurl;
        mila.rightFingerJoints[fi].rotation.x = grip;
        if (mila.rightDistalFingers?.[fi]) mila.rightDistalFingers[fi].rotation.x = grip * 1.15;
      }
      const pScale = 1 - shadowCfg.pupilShrink;
      mila.leftPupil.scale.setScalar(pScale);
      mila.rightPupil.scale.setScalar(pScale);
      const milaGazeYaw = THREE.MathUtils.clamp(Math.sin(angleToGarr - mila.group.rotation.y) * 0.26, -0.26, 0.26);
      mila.leftEyeGroup.rotation.x = mila.rightEyeGroup.rotation.x = simState.day === 12 ? 0.24 : 0;
      mila.leftEyeGroup.rotation.y = milaGazeYaw;
      mila.rightEyeGroup.rotation.y = milaGazeYaw;
      const milaBlink = computeBlinkEnvelope(elapsed, 3.8, 1.4);
      mila.leftUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, milaBlink);
      mila.rightUpperLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, milaBlink);
      mila.leftLowerLid.rotation.x = mila.rightLowerLid.rotation.x = 0.34 - 0.14 * milaBlink;
      mila.mouthJawPivot.rotation.x = milaExpr.jawOpen;
    }

    // Mila keeps smiling and watering during Day 12 without raising eyes (with copper spout droplets)
    const waterWave = simState.day === 12 ? Math.sin(elapsed * 2.4) : 0;
    mila.armGroup.rotation.x = milaWalking ? milaStride * 0.34 : -0.10 + waterWave * 0.2;
    mila.rightForearmPivot.rotation.x = -0.44 + waterWave * 0.18;
    mila.rightHandPivot.rotation.x = 0.12 + waterWave * 0.24;
    if (simState.day === 12 && screenState === 'playing' && Math.sin(elapsed * 10.5) > 0.72) {
      mila.canRoseSpoutTip.getWorldPosition(_spoutWorldPos);
      spawnFxDroplet(
        _spoutWorldPos.x + (Math.random() - 0.5) * 0.06,
        _spoutWorldPos.y,
        _spoutWorldPos.z + (Math.random() - 0.5) * 0.06,
        (Math.random() - 0.5) * 0.25,
        -0.45,
        (Math.random() - 0.5) * 0.25,
        0.55,
        0x7ed4eb
      );
    }

    // Elder Pukhlya Full-Body Kinematics + Distance LOD (Idle weight-shift sway, coat hem, gaitered boots, expressive micro-face, lifting bee smoker!)
    const pukhlyaDist = garr.group.position.distanceTo(pukhlya.group.position);
    const pukhlyaCamDist = camera.position.distanceTo(pukhlya.group.position);
    const skipPukhlyaMicroLod = shouldSkipHighDetailLod(pukhlyaCamDist, false);
    pukhlyaGreetTimer = Math.max(0, pukhlyaGreetTimer - dt);
    const targetBeeBlend = computeBeeSwarmBlend(pukhlyaDist, beePlayerOrbitBlend, 4.8);
    beePlayerOrbitBlend = THREE.MathUtils.damp(
      beePlayerOrbitBlend,
      pukhlyaGreetTimer > 0 ? Math.max(0.9, targetBeeBlend) : targetBeeBlend,
      5.5,
      dt
    );
    smokerRaise = Math.max(
      pukhlyaGreetTimer > 0 ? Math.min(1, pukhlyaGreetTimer * 1.4) : 0,
      beePlayerOrbitBlend * 0.65
    );

    const pukhlyaBreath = Math.sin(elapsed * 1.65);
    const pukhlyaSway = Math.sin(elapsed * 0.92);
    pukhlya.bodyPivot.position.y = pukhlyaBreath * 0.018;
    pukhlya.bodyPivot.rotation.z = pukhlyaSway * 0.028;
    pukhlya.torsoPivot.rotation.x = pukhlyaBreath * 0.026 - smokerRaise * 0.04;
    pukhlya.torsoPivot.rotation.y = pukhlyaSway * 0.035;
    pukhlya.spineUpperPivot.rotation.set(pukhlyaBreath * 0.02, pukhlyaSway * 0.03, pukhlyaSway * 0.018);
    pukhlya.leftClaviclePivot.rotation.z = -(pukhlyaBreath * 0.015);
    pukhlya.rightClaviclePivot.rotation.z = smokerRaise * 0.08 + pukhlyaBreath * 0.015;
    pukhlya.coatHemPivot.rotation.x = 0.03 + Math.sin(elapsed * 1.65) * 0.022;
    pukhlya.leftLegPivot.rotation.x = pukhlyaSway * 0.02;
    pukhlya.rightLegPivot.rotation.x = -pukhlyaSway * 0.02;
    pukhlya.leftKneePivot.rotation.x = 0.05;
    pukhlya.rightKneePivot.rotation.x = 0.05;
    pukhlya.leftAnklePivot.rotation.x = 0;
    pukhlya.rightAnklePivot.rotation.x = 0;
    pukhlya.smokerBellowsPivot.rotation.z =
      -0.18 + Math.sin(elapsed * (2.6 + smokerRaise * 3.8)) * (0.12 + smokerRaise * 0.18);

    const pukhlyaSpeaking = speakingNpcId === 'pukhlya' || pukhlyaGreetTimer > 0;
    const pukhlyaExpr = computeNpcDialogueExpression(elapsed, pukhlyaSpeaking, 1.15, _npcExprOut);
    if (!skipPukhlyaMicroLod) {
      const pukhlyaBlink = computeBlinkEnvelope(elapsed, 4.4, 2.2);
      pukhlya.beardPivot.rotation.x = 0.03 + Math.abs(pukhlyaBreath) * 0.035 + pukhlyaExpr.jawOpen * 0.50;
      pukhlya.mouthJawPivot.rotation.x = pukhlyaExpr.jawOpen;
      pukhlya.mustachePivot.rotation.z = Math.sin(elapsed * 2.1) * 0.025 + pukhlyaExpr.gesturePulse * 0.035;
      pukhlya.leftLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, pukhlyaBlink);
      pukhlya.rightLid.rotation.x = THREE.MathUtils.lerp(-0.43, 0.28, pukhlyaBlink);
      pukhlya.leftLowerLid.rotation.x = pukhlya.rightLowerLid.rotation.x = 0.34 - 0.14 * pukhlyaBlink;
      const browRaise = (smokerRaise * 0.005 + pukhlyaExpr.browLift + Math.sin(elapsed * 1.3) * 0.0012);
      pukhlya.leftBrow.position.y = BROW_BASE_Y.pukhlya + browRaise;
      pukhlya.rightBrow.position.y = BROW_BASE_Y.pukhlya + browRaise;
      pukhlya.leftFingers.rotation.x = 0;
      pukhlya.rightFingers.rotation.x = 0;
      for (let fi = 0; fi < pukhlya.leftFingerJoints.length; fi++) {
        const curlL = Math.max(0.18, 0.52 + fi * 0.05 - pukhlyaExpr.fingerOpen * 0.18 + Math.sin(elapsed * 1.5 + fi * 0.4) * 0.04);
        pukhlya.leftFingerJoints[fi].rotation.x = curlL;
        if (pukhlya.leftDistalFingers?.[fi]) pukhlya.leftDistalFingers[fi].rotation.x = curlL * 0.92;
      }
      for (let fi = 0; fi < pukhlya.rightFingerJoints.length; fi++) {
        const curlR = 0.62 + fi * 0.05 + smokerRaise * 0.18 + Math.sin(elapsed * 2.4 + fi * 0.35) * 0.04;
        pukhlya.rightFingerJoints[fi].rotation.x = curlR;
        if (pukhlya.rightDistalFingers?.[fi]) pukhlya.rightDistalFingers[fi].rotation.x = curlR * 1.05;
      }
    }

    if (simState.ending === 'sweater') {
      mila.maskGroup.visible = false;
      mila.innerSmileMesh.visible = true;
      pukhlya.group.position.set(1.35, SWEATER_PUKHLYA_Y, -4.3);
      pukhlya.group.lookAt(garr.group.position.x, SWEATER_PUKHLYA_Y, garr.group.position.z);
      pukhlya.leftArmPivot.rotation.z = 0.85;
      pukhlya.rightArmPivot.rotation.z = -0.85;
      pukhlya.neckPivot.rotation.y = 0;
      pukhlya.headPivot.rotation.y = 0;
      pukhlya.headPivot.rotation.z = 0;
      pukhlya.leftForearmPivot.rotation.x = -0.25;
      pukhlya.rightForearmPivot.rotation.x = -0.25;
      pukhlya.rightHandPivot.rotation.x = 0;
    } else {
      mila.maskGroup.visible = true;
      mila.innerSmileMesh.visible = false;
      let pukhlyaWalking = false;
      let pukhlyaTargetX = 10.0;
      let pukhlyaTargetZ = -2.2;
      if (neighborWalkBy && neighborWalkBy.speaker === 'pukhlya') {
        neighborWalkBy.timer += dt;
        if (neighborWalkBy.phase === 'approaching') {
          pukhlyaTargetX = garr.group.position.x + (garr.group.position.x <= 4 ? 2.15 : -2.15);
          pukhlyaTargetZ = THREE.MathUtils.clamp(garr.group.position.z + 0.4, -7, 13);
          const stepDist = Math.hypot(
            pukhlyaTargetX - pukhlya.group.position.x,
            pukhlyaTargetZ - pukhlya.group.position.z
          );
          if (stepDist < 0.28 || neighborWalkBy.timer > 7.5) {
            neighborWalkBy.phase = 'pausing';
            neighborWalkBy.timer = 0;
          } else {
            const speed = 2.4;
            pukhlya.group.position.x +=
              ((pukhlyaTargetX - pukhlya.group.position.x) / stepDist) * Math.min(stepDist, speed * dt);
            pukhlya.group.position.z +=
              ((pukhlyaTargetZ - pukhlya.group.position.z) / stepDist) * Math.min(stepDist, speed * dt);
            pukhlyaWalking = true;
          }
        } else if (neighborWalkBy.phase === 'pausing') {
          pukhlyaGreetTimer = Math.max(pukhlyaGreetTimer, 0.3);
          if (neighborWalkBy.timer >= 8.5) {
            neighborWalkBy.phase = 'returning';
            neighborWalkBy.timer = 0;
          }
        } else if (neighborWalkBy.phase === 'returning') {
          const homeDist = Math.hypot(10.0 - pukhlya.group.position.x, -2.2 - pukhlya.group.position.z);
          if (homeDist < 0.28 || neighborWalkBy.timer > 7.5) {
            pukhlya.group.position.set(10.0, PUKHLYA_HOME_Y, -2.2);
            neighborWalkBy = null;
          } else {
            const speed = 2.3;
            pukhlya.group.position.x +=
              ((10.0 - pukhlya.group.position.x) / homeDist) * Math.min(homeDist, speed * dt);
            pukhlya.group.position.z +=
              ((-2.2 - pukhlya.group.position.z) / homeDist) * Math.min(homeDist, speed * dt);
            pukhlyaWalking = true;
          }
        }
      } else {
        pukhlya.group.position.x = THREE.MathUtils.damp(pukhlya.group.position.x, 10.0, 5, dt);
        pukhlya.group.position.z = THREE.MathUtils.damp(pukhlya.group.position.z, -2.2, 5, dt);
      }

      const pukhlyaGroundY = sampleCachedGroundY(pukhlyaTerrainCache, pukhlya.group.position.x, pukhlya.group.position.z);
      pukhlya.group.position.y = THREE.MathUtils.damp(pukhlya.group.position.y, pukhlyaGroundY, 14, dt);

      if (pukhlyaInteract) {
        pukhlyaInteract.baseY = pukhlya.group.position.y;
        pukhlyaInteract.mesh.position.x = pukhlya.group.position.x;
        pukhlyaInteract.mesh.position.z = pukhlya.group.position.z;
        pukhlyaInteract.hitMesh.position.set(
          pukhlya.group.position.x,
          pukhlya.group.position.y + 1.2,
          pukhlya.group.position.z
        );
      }

      const dxP = garr.group.position.x - pukhlya.group.position.x;
      const dzP = garr.group.position.z - pukhlya.group.position.z;
      const angleP = Math.atan2(dxP, dzP);
      const bodyTurnTarget = pukhlyaWalking
        ? neighborWalkBy?.phase === 'returning'
          ? Math.atan2(10.0 - pukhlya.group.position.x, -2.2 - pukhlya.group.position.z)
          : Math.atan2(pukhlyaTargetX - pukhlya.group.position.x, pukhlyaTargetZ - pukhlya.group.position.z)
        : neighborWalkBy?.speaker === 'pukhlya' && neighborWalkBy.phase === 'pausing'
          ? angleP
          : pukhlyaDist < 6.5
            ? angleP * 0.55
            : 0;
      pukhlya.group.rotation.y = THREE.MathUtils.damp(pukhlya.group.rotation.y, bodyTurnTarget, 5, dt);
      const pukhlyaSlope = sampleCachedSlope(
        pukhlyaTerrainCache,
        pukhlya.group.position.x,
        pukhlya.group.position.z,
        pukhlya.group.rotation.y
      );
      pukhlya.torsoPivot.rotation.x += pukhlyaSlope.pitch * 0.45;

      if (pukhlyaWalking) {
        const pStride = Math.sin(elapsed * 7.6);
        pukhlya.bodyPivot.position.y = Math.abs(pStride) * 0.04;
        pukhlya.leftLegPivot.rotation.x = pStride * 0.48;
        pukhlya.rightLegPivot.rotation.x = -pStride * 0.48;
        pukhlya.leftKneePivot.rotation.x = Math.max(0, -pStride) * 0.52;
        pukhlya.rightKneePivot.rotation.x = Math.max(0, pStride) * 0.52;
        pukhlya.leftAnklePivot.rotation.x = -pStride * 0.2;
        pukhlya.rightAnklePivot.rotation.x = pStride * 0.2;
        pukhlya.leftArmPivot.rotation.x = -pStride * 0.34;
      }
      pukhlya.leftArmPivot.rotation.z = -0.06 - pukhlyaExpr.armSpreadZ * 0.65;
      pukhlya.rightArmPivot.rotation.z = THREE.MathUtils.damp(pukhlya.rightArmPivot.rotation.z, 0.06 - smokerRaise * 0.14, 6, dt);
      if (!pukhlyaWalking) {
        pukhlya.leftArmPivot.rotation.x = -0.18 + Math.sin(elapsed * 1.1) * 0.045 - pukhlyaExpr.armLiftX * 0.65;
      }
      pukhlya.leftForearmPivot.rotation.set(
        -0.34 + Math.sin(elapsed * 1.1 + 0.5) * 0.07 - pukhlyaExpr.forearmBendX * 0.65,
        0.14 + pukhlyaExpr.forearmSupinateY * 0.55,
        0.05,
      );
      pukhlya.leftHandPivot.rotation.set(pukhlyaExpr.wristPitchX * 0.65, 0, pukhlyaExpr.wristRollZ * 0.65);

      // Lift right arm + forearm + wrist cleanly to hoist and pump brass bee smoker
      const rShoulderGoal = THREE.MathUtils.lerp(0.04 * Math.sin(elapsed * 2.6), -0.92, smokerRaise);
      const rForearmGoal = THREE.MathUtils.lerp(-0.16 + Math.sin(elapsed * 2.6) * 0.09, -0.74, smokerRaise);
      const rHandGoal = THREE.MathUtils.lerp(0.08, -0.22 + Math.sin(elapsed * 5.2) * 0.1, smokerRaise);
      pukhlya.rightArmPivot.rotation.x = THREE.MathUtils.damp(pukhlya.rightArmPivot.rotation.x, rShoulderGoal, 6.5, dt);
      pukhlya.rightForearmPivot.rotation.x = THREE.MathUtils.damp(pukhlya.rightForearmPivot.rotation.x, rForearmGoal, 6.5, dt);
      pukhlya.rightHandPivot.rotation.x = THREE.MathUtils.damp(pukhlya.rightHandPivot.rotation.x, rHandGoal, 7.5, dt);

      if (pukhlyaDist < 6.5) {
        const targetHeadY = THREE.MathUtils.clamp(angleP - pukhlya.group.rotation.y, -0.58, 0.58);
        pukhlya.neckPivot.rotation.y = THREE.MathUtils.damp(pukhlya.neckPivot.rotation.y, targetHeadY * 0.35, 4.5, dt);
        pukhlya.headPivot.rotation.y = THREE.MathUtils.damp(pukhlya.headPivot.rotation.y, targetHeadY * 0.65, 4.5, dt);
        if (!skipPukhlyaMicroLod) {
          pukhlya.leftEyeGroup.rotation.y = THREE.MathUtils.clamp(targetHeadY * 0.35, -0.22, 0.22);
          pukhlya.rightEyeGroup.rotation.y = pukhlya.leftEyeGroup.rotation.y;
        }
      } else {
        pukhlya.neckPivot.rotation.y = THREE.MathUtils.damp(pukhlya.neckPivot.rotation.y, 0, 3, dt);
        pukhlya.headPivot.rotation.y = THREE.MathUtils.damp(pukhlya.headPivot.rotation.y, Math.sin(elapsed * 0.7) * 0.14, 3, dt);
        if (!skipPukhlyaMicroLod) {
          pukhlya.leftEyeGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.08;
          pukhlya.rightEyeGroup.rotation.y = pukhlya.leftEyeGroup.rotation.y;
        }
      }
      pukhlya.headPivot.rotation.x = pukhlyaSpeaking ? pukhlyaExpr.headNodX * 1.4 : 0;
      pukhlya.headPivot.rotation.z = pukhlyaSpeaking
        ? Math.sin(elapsed * 1.95 + 0.8) * 0.055
        : pukhlyaSlope.roll * 0.25;
    }

    // Emit walk-by neighbor screen anchor when pausing near Garr
    if (neighborWalkBy && neighborWalkBy.phase === 'pausing') {
      const npcPos = neighborWalkBy.speaker === 'mila' ? mila.group.position : pukhlya.group.position;
      _v1.set(npcPos.x, 1.92, npcPos.z).project(camera);
      const sx = THREE.MathUtils.clamp((_v1.x * 0.5 + 0.5) * cachedViewW, 140, Math.max(150, cachedViewW - 140));
      const sy = THREE.MathUtils.clamp((-_v1.y * 0.5 + 0.5) * cachedViewH, 100, Math.max(120, cachedViewH - 100));
      neighborHintWasVisible = true;
      callbacksRef.current.onNeighborHintUpdate?.({
        visible: true,
        speaker: neighborWalkBy.speaker,
        screenX: Math.round(sx),
        screenY: Math.round(sy),
      });
    } else if (neighborHintWasVisible) {
      neighborHintWasVisible = false;
      callbacksRef.current.onNeighborHintUpdate?.(hiddenNeighborHint);
    }

    const activeWalkDist = neighborWalkBy
      ? garr.group.position.distanceTo(
          neighborWalkBy.speaker === 'mila' ? mila.group.position : pukhlya.group.position
        )
      : 99;
    if (neighborWalkBy) {
      const nKey = `${neighborWalkBy.speaker}:${neighborWalkBy.phase}:${Math.round(activeWalkDist * 100)}`;
      if (nKey !== lastDsNeighborSig) {
        lastDsNeighborSig = nKey;
        setDatasetIfChanged(
          'neighborHint',
          `${neighborWalkBy.speaker}:${neighborWalkBy.phase}:${activeWalkDist.toFixed(2)}`
        );
      }
    } else if (lastDsNeighborSig !== 'idle') {
      lastDsNeighborSig = 'idle';
      setDatasetIfChanged('neighborHint', 'idle');
    }
    const pukhlyaSig =
      Math.round(pukhlyaDist * 100) * 1000000 +
      Math.round(beePlayerOrbitBlend * 100) * 1000 +
      Math.round(smokerRaise * 100);
    if (pukhlyaSig !== lastDsPukhlyaSig) {
      lastDsPukhlyaSig = pukhlyaSig;
      setDatasetIfChanged(
        'pukhlyaState',
        `${pukhlyaDist.toFixed(2)}:${beePlayerOrbitBlend.toFixed(2)}:${smokerRaise.toFixed(2)}`
      );
    }

    // Day 21 Ending A ("Урожай"): Thousands of small polite eyes open across all garden beds
    harvestEyesInst.visible = simState.ending === 'harvest';

    // Day 21 Ending C ("Седьмая"): Vintage Meadow Bus rolls smoothly to stop & turns wheels
    const showSeventhBus =
      simState.ending === 'seventh' ||
      (simState.day === 21 && !simState.scaredChickens && simState.blinkedPondDay14 && simState.sweaterRows >= 20);
    meadowBus.group.visible = showSeventhBus;
    if (showSeventhBus) {
      const targetBusX = simState.ending === 'seventh' ? 2.6 : 5.4;
      const prevX = meadowBus.group.position.x;
      meadowBus.group.position.x = THREE.MathUtils.damp(prevX, targetBusX, 2.2, dt);
      const busSpeed = Math.abs(meadowBus.group.position.x - prevX);
      const wheels = meadowBus.wheels;
      for (let wi = 0; wi < wheels.length; wi++) {
        wheels[wi].rotation.y += busSpeed * 2.2;
      }
    }

    // 4. Chickens (Day 6 circle, Day 7 pre-freeze 2s footstep cutout + 6th frozen + 7th head tracking, Day 12 silence & 5+2, Day 16 Seventh at mailbox)
    const distToCoop = garr.group.position.distanceTo(coopGroup.position);
    if (scaredCooldown > 0) scaredCooldown -= dt;
    if (screenState === 'playing' && !isGrounded && distToCoop < 3.6 && scaredCooldown <= 0) {
      scaredCooldown = 3;
      callbacksRef.current.onPlayerNearChickensFast?.();
    }

    // Day 7: footsteps stop strictly 2 seconds before the hens freeze in place!
    let day7FootstepsActive = false;
    let day7HensFrozen = false;
    if (simState.day === 7 && screenState === 'playing') {
      if (distToCoop < 8.5 || simState.fedChickensToday) {
        day7SequenceTimer = Math.min(4.5, day7SequenceTimer + dt);
      }
      if (day7SequenceTimer < 2.0 && !simState.fedChickensToday) {
        day7FootstepsActive = distToCoop < 8.5;
        if (day7FootstepsActive) {
          day7FootstepTimer += dt;
          if (day7FootstepTimer >= 0.42) {
            day7FootstepTimer = 0;
            audioEngine.playChickenStepSfx();
          }
        }
      } else if (day7SequenceTimer >= 4.0 || (simState.fedChickensToday && day7SequenceTimer >= 2.0)) {
        day7HensFrozen = true;
      }
    }
    const chickenTimerQ = Math.round(day7SequenceTimer * 100);
    if (
      simState.day !== lastDsChickenDay ||
      chickenTimerQ !== lastDsChickenTimerQ ||
      day7HensFrozen !== lastDsChickenFrozen ||
      day7FootstepsActive !== lastDsChickenSteps
    ) {
      lastDsChickenDay = simState.day;
      lastDsChickenTimerQ = chickenTimerQ;
      lastDsChickenFrozen = day7HensFrozen;
      lastDsChickenSteps = day7FootstepsActive;
      setDatasetIfChanged(
        'chickenState',
        `${simState.day}:${day7SequenceTimer.toFixed(2)}:${day7HensFrozen ? 'frozen' : 'moving'}:${day7FootstepsActive ? 'steps_on' : 'steps_silent'}`
      );
    }

    if (simState.day === 12 && distToCoop < 4.5 && !day12SixthCluckTriggered) {
      day12SixthWatchTime += realDt;
      if (day12SixthWatchTime > 5.0) {
        day12SixthCluckTriggered = true;
        audioEngine.speakWhisper('kw', 'whisper', 'en-US');
      }
    }

    for (let idx = 0; idx < chickens.length; idx++) {
      const c = chickens[idx];
      const isSixth = idx === 5;
      const isSeventh = idx === 6;
      const baseA = chickenHomeAngles[idx];

      // Natural blinking eyelids & beak motion on active hens
      const henBlink = computeBlinkEnvelope(elapsed, 3.4, idx * 0.7);
      c.leftLid.rotation.x = THREE.MathUtils.lerp(-0.78, 0.1, henBlink);
      c.rightLid.rotation.x = THREE.MathUtils.lerp(-0.78, 0.1, henBlink);

      // 6th hen ALWAYS stands apart and completely frozen (even during feeding!)
      if (isSixth && !(simState.day === 12 && simState.eventResolvedToday) && simState.ending !== 'seventh') {
        c.group.position.set(5.45, 0, -2.55);
        c.group.rotation.y = 0.65;
        c.headPivot.rotation.set(0.18, 0, 0);
        c.leftLegPivot.rotation.x = 0;
        c.rightLegPivot.rotation.x = 0;
        c.leftWingPivot.rotation.z = 0;
        c.rightWingPivot.rotation.z = 0;
        continue;
      }

      if (simState.ending === 'seventh') {
        c.group.position.x = 2.4 + Math.cos(baseA) * 2.8;
        c.group.position.z = 16.2 + Math.sin(baseA) * 2.4;
        c.group.lookAt(2.4, 0.4, 17.5);
        c.headPivot.rotation.set(0, 0, 0);
        c.leftLegPivot.rotation.x = 0;
        c.rightLegPivot.rotation.x = 0;
      } else if (simState.day === 12 && simState.day12EyeActive) {
        c.group.lookAt(-2.75, 0.5, 1.5);
        c.group.position.y = 0;
        c.headPivot.rotation.set(0, 0, 0);
        c.leftLegPivot.rotation.x = 0;
        c.rightLegPivot.rotation.x = 0;
      } else if (simState.day === 12 && simState.eventResolvedToday) {
        if (idx < 5) {
          c.group.position.x = 6.2 + idx * 0.75;
          c.group.position.z = -1.6;
        } else {
          c.group.position.x = 7.4 + (idx - 5) * 0.85;
          c.group.position.z = -2.6;
        }
        c.group.lookAt(0, 0.5, -8.5);
        c.headPivot.rotation.set(0, 0, 0);
      } else if (simState.day === 16 && isSeventh) {
        c.group.position.set(1.65, 0, -2.2);
        c.group.lookAt(garr.group.position.x, 0.4, garr.group.position.z);
        c.headPivot.lookAt(garr.group.position.x, 1.05, garr.group.position.z);
      } else if (milestone.isDay6ChickenRing && distToCoop > 4.2) {
        c.group.position.x = 4.8 + Math.cos(baseA) * 2.35;
        c.group.position.z = -1.2 + Math.sin(baseA) * 2.35;
        c.group.lookAt(4.8, 0.2, -1.2);
        c.headPivot.rotation.set(0, 0, 0);
      } else if (day7HensFrozen && !isSeventh) {
        c.group.position.y = 0;
        c.group.lookAt(garr.group.position.x, 0.25, garr.group.position.z);
        c.headPivot.rotation.set(0, 0, 0);
        c.leftLegPivot.rotation.x = 0;
        c.rightLegPivot.rotation.x = 0;
      } else if (simState.skippedFeedingYesterday && !simState.fedChickensToday && simState.phase !== 'evening') {
        const gateSlot = isSeventh ? 5 : idx;
        const targetX = 5.8 + gateSlot * 0.42;
        const targetZ = -0.35 + (idx % 2) * 0.26;
        c.group.position.x = THREE.MathUtils.damp(c.group.position.x, targetX, 5, dt);
        c.group.position.z = THREE.MathUtils.damp(c.group.position.z, targetZ, 5, dt);
        c.group.position.y = 0;
        c.group.lookAt(0, 0.3, 2.0);
        c.bodyPivot.position.y = 0;
        c.leftLegPivot.rotation.x = 0;
        c.rightLegPivot.rotation.x = 0;
        c.leftWingPivot.rotation.z = 0;
        c.rightWingPivot.rotation.z = 0;
        c.headPivot.rotation.set(0.06, Math.sin(elapsed * 0.9 + idx) * 0.08, 0);
      } else {
        const wander = isSeventh && simState.day >= 7 ? 0 : Math.sin(elapsed * 1.4 + idx) * 0.35;
        c.group.position.x = 7.8 + Math.cos(baseA) * 1.85 + wander;
        c.group.position.z = -1.8 + Math.sin(baseA) * 1.45;
        const stepOsc = Math.sin(elapsed * 5.8 + idx * 1.3);
        const peckWave = Math.max(0, Math.sin(elapsed * 3.1 + idx * 2.1));
        c.tailPivot.rotation.x = 0.08 * Math.sin(elapsed * 4.5 + idx);
        c.upperBeakPivot.rotation.x = -peckWave * 0.14;
        c.lowerBeakPivot.rotation.x = peckWave * 0.22;

        if (isSeventh) {
          c.group.rotation.y = THREE.MathUtils.damp(c.group.rotation.y, 0.35, 4, dt);
          c.headPivot.lookAt(garr.group.position.x, 1.05, garr.group.position.z);
          c.group.position.y = 0;
          c.leftLegPivot.rotation.x = 0;
          c.rightLegPivot.rotation.x = 0;
          c.leftWingPivot.rotation.z = 0;
          c.rightWingPivot.rotation.z = 0;
        } else if (simState.day >= 7) {
          c.group.lookAt(garr.group.position.x, 0.4, garr.group.position.z);
          c.bodyPivot.position.y = Math.abs(stepOsc) * 0.028;
          c.leftLegPivot.rotation.x = stepOsc * 0.28;
          c.rightLegPivot.rotation.x = -stepOsc * 0.28;
          c.leftWingPivot.rotation.z = Math.abs(stepOsc) * 0.09;
          c.rightWingPivot.rotation.z = -Math.abs(stepOsc) * 0.09;
          c.headPivot.rotation.set(0, 0, 0);
        } else {
          c.group.rotation.y = elapsed * 0.3 + idx;
          c.bodyPivot.position.y = Math.abs(stepOsc) * 0.032;
          c.leftLegPivot.rotation.x = stepOsc * 0.36;
          c.rightLegPivot.rotation.x = -stepOsc * 0.36;
          c.leftWingPivot.rotation.z = 0.04 + Math.max(0, stepOsc) * 0.14;
          c.rightWingPivot.rotation.z = -0.04 - Math.max(0, stepOsc) * 0.14;
          c.headPivot.rotation.x = Math.sin(elapsed * 5.2 + idx) * 0.14 + peckWave * 0.22;
        }
      }
    }

    // 5. Soil Eye Peeks (0.4s) & Day 12 47s Director's Cut Giant Eye & Day 14 Pond Eye
    for (let i = 0; i < 6; i++) {
      if (soilEyeTimers[i] > 0) {
        soilEyeTimers[i] -= dt;
        plotRigs[i].soilEye.visible = soilEyeTimers[i] > 0;
      }
    }

    const giantRig = plotRigs[1];
    const largeBedWorldPos = giantRig.group.position;
    if (simState.day === 12 && simState.day12EyeActive && screenState === 'playing') {
      day12EventTime += realDt;
      giantRig.giantEye.visible = true;

      // 0..1.5s: Sinusoidal earth breathing & 5 radial cracks + pearl light
      if (day12EventTime < 1.5) {
        giantRig.soilMesh.position.y = 0.19 + Math.sin(day12EventTime * 10) * 0.045;
        giantRig.cracksGroup.visible = day12EventTime > 0.55;
        giantRig.pearlGlowLight.intensity = day12EventTime > 0.9 ? 0.68 : 0;
        giantRig.giantEye.position.y = -0.85;
        giantRig.giantIris.position.set(0, 0, 0.96);
        giantRig.giantPupil.position.set(0, 0, 1.0);
      }
      // 1.5..2.2s: 21-frame emergence (0.7s @ 30fps) + warm cocoa pour SFX
      else if (day12EventTime < 2.2) {
        if (!day12CocoaPlayed) {
          day12CocoaPlayed = true;
          audioEngine.setEventSilenceDuck(true);
          audioEngine.playCocoaPourSfx(garr.group.position.z < -4);
        }
        const rawRise = Math.min(1, (day12EventTime - 1.5) / 0.7);
        const frame21 = Math.floor(rawRise * 21) / 21;
        giantRig.cracksGroup.visible = true;
        giantRig.pearlGlowLight.intensity = 0.72;
        giantRig.giantEye.position.y = THREE.MathUtils.lerp(-0.85, 1.32, frame21 * frame21 * (3 - 2 * frame21));
        giantRig.soilMesh.position.y = 0.28;
        giantRig.giantUpperLid.rotation.x = -0.15;
        giantRig.giantLowerLid.rotation.x = 0.12;
      }
      // 2.2s+: Hardstop beat -> Open wide -> Refocus -> Parallax iris+pupil tracking -> 4.2s Blink
      else {
        if (!day12HardstopDone) {
          day12HardstopDone = true;
        }
        giantRig.cracksGroup.visible = true;
        giantRig.pearlGlowLight.intensity = 0.78;
        giantRig.giantEye.position.y = 1.32 + Math.sin(elapsed * 2.2) * 0.025;
        giantRig.giantUpperLid.rotation.x = THREE.MathUtils.damp(giantRig.giantUpperLid.rotation.x, -0.78, 8, dt);
        giantRig.giantLowerLid.rotation.x = THREE.MathUtils.damp(giantRig.giantLowerLid.rotation.x, 0.64, 8, dt);

        if (day12EventTime < 3.9) {
          // Refocus House -> Coop -> Pond
          const seg = Math.floor((day12EventTime - 2.2) / 0.56);
          if (seg === 0) giantRig.giantEye.lookAt(0, 2, -8.5);
          else if (seg === 1) giantRig.giantEye.lookAt(7.8, 1, -4.2);
          else giantRig.giantEye.lookAt(7.6, 0.5, 4.6);
          giantRig.giantPupil.scale.setScalar(0.7);
          giantRig.giantIris.position.set(0, 0, 0.96);
          giantRig.giantPupil.position.set(0, 0, 1.0);
        } else {
          // Lock onto player + velocity lead vector + iris/pupil parallax!
          if (!day12ReadyNotified) {
            day12ReadyNotified = true;
            callbacksRef.current.onDay12EyePhase?.('ready_to_wave');
          }
          const leadX = garr.group.position.x + _v4.x * 0.35;
          const leadZ = garr.group.position.z + _v4.z * 0.35;
          giantRig.giantEye.lookAt(leadX, 1.15, leadZ);
          giantRig.giantPupil.scale.setScalar(1.0);

          // Parallax iris + pupil micro-offset relative to player direction
          const relX = THREE.MathUtils.clamp((leadX - largeBedWorldPos.x) * 0.015, -0.11, 0.11);
          const relY = THREE.MathUtils.clamp((garr.group.position.y + 0.9 - 1.32) * 0.04, -0.07, 0.07);
          giantRig.giantIris.position.x = THREE.MathUtils.damp(giantRig.giantIris.position.x, relX * 0.65, 10, dt);
          giantRig.giantIris.position.y = THREE.MathUtils.damp(giantRig.giantIris.position.y, relY * 0.65, 10, dt);
          giantRig.giantPupil.position.x = THREE.MathUtils.damp(giantRig.giantPupil.position.x, relX, 12, dt);
          giantRig.giantPupil.position.y = THREE.MathUtils.damp(giantRig.giantPupil.position.y, relY, 12, dt);

          // Gentle 4° tilt curiosity cue
          if (day12EventTime > 5.4 && day12EventTime < 6.8) {
            giantRig.giantEye.rotation.z += Math.sin((day12EventTime - 5.4) * Math.PI) * 0.07;
          }

          // Natural 4.2s blink cycle with 1-frame -25% saturation pulse
          const blinkPhase = (day12EventTime - 3.9) % 4.2;
          if (blinkPhase < 0.24) {
            giantRig.giantUpperLid.rotation.x = 0.05;
            giantRig.giantLowerLid.rotation.x = -0.05;
            blinkDesatPulse = 1.0;
          } else {
            blinkDesatPulse = Math.max(0, blinkDesatPulse - dt * 5);
          }

          // Check physical walk-away (> 7.2m from Large Bed triggers quiet Step Back)
          if (garr.group.position.distanceTo(largeBedWorldPos) > 7.2) {
            callbacksRef.current.onDay12EyePhase?.('stepped_back');
          } else if (day12EventTime >= 47) {
            callbacksRef.current.onDay12EyePhase?.('timed_out');
          }
        }
      }
    } else if (day12WaveAnimTime > 0) {
      // Branch A: Wave reaction — lower eyelid lifts upward into happy squint + recede softly
      giantRig.giantEye.visible = true;
      giantRig.giantPupil.scale.setScalar(0.5);
      giantRig.giantLowerLid.rotation.x = THREE.MathUtils.damp(giantRig.giantLowerLid.rotation.x, 0.02, 10, dt);
      giantRig.giantUpperLid.rotation.x = THREE.MathUtils.damp(giantRig.giantUpperLid.rotation.x, -0.38, 8, dt);
      giantRig.giantEye.position.y = THREE.MathUtils.damp(giantRig.giantEye.position.y, -0.85, 3.2, dt);
      giantRig.pearlGlowLight.intensity = THREE.MathUtils.damp(giantRig.pearlGlowLight.intensity, 0, 4, dt);
    } else if (day12StepBackAnimTime > 0) {
      // Branch B: Step Back reaction — upper eyelid closes slowly top-down like a hood
      day12StepBackAnimTime = Math.max(0, day12StepBackAnimTime - dt);
      giantRig.giantEye.visible = day12StepBackAnimTime > 0.1;
      giantRig.giantUpperLid.rotation.x = THREE.MathUtils.damp(giantRig.giantUpperLid.rotation.x, 0.26, 7, dt);
      giantRig.giantEye.position.y = THREE.MathUtils.damp(giantRig.giantEye.position.y, -0.9, 3.5, dt);
      giantRig.cracksGroup.visible = false;
      giantRig.pearlGlowLight.intensity = 0;
    } else if (simState.day === 20 && !simState.eventResolvedToday && !simState.day20EyeChoice) {
      giantRig.giantEye.visible = true;
      giantRig.cracksGroup.visible = true;
      giantRig.pearlGlowLight.intensity = 0.65;
      giantRig.giantEye.position.y = 1.05 + Math.sin(elapsed * 1.8) * 0.03;
      giantRig.giantUpperLid.rotation.x = -0.68;
      giantRig.giantLowerLid.rotation.x = 0.52;
      giantRig.giantEye.lookAt(garr.group.position.x, 1.1, garr.group.position.z);
    } else {
      giantRig.giantEye.visible = false;
      giantRig.cracksGroup.visible = false;
      giantRig.pearlGlowLight.intensity = 0;
      giantRig.soilMesh.position.y = 0.19;
    }
    giantRig.pearlGlowLight.visible = giantRig.pearlGlowLight.intensity > 0.001;
    const day12TimeQ = Math.round(day12EventTime * 100);
    const day12YQ = Math.round(giantRig.giantEye.position.y * 100);
    if (
      Boolean(simState.day12EyeActive) !== lastDsDay12Active ||
      day12TimeQ !== lastDsDay12TimeQ ||
      giantRig.giantEye.visible !== lastDsDay12Vis ||
      day12YQ !== lastDsDay12Y_Q
    ) {
      lastDsDay12Active = Boolean(simState.day12EyeActive);
      lastDsDay12TimeQ = day12TimeQ;
      lastDsDay12Vis = giantRig.giantEye.visible;
      lastDsDay12Y_Q = day12YQ;
      setDatasetIfChanged(
        'day12Eye',
        `${simState.day12EyeActive ? '1' : '0'}:${day12EventTime.toFixed(2)}:${giantRig.giantEye.visible ? '1' : '0'}:${giantRig.giantEye.position.y.toFixed(2)}`
      );
    }
    const greenhouseQ = Math.round(greenhouseStealthScale * 100);
    if (greenhouseQ !== lastDsGreenhouseQ) {
      lastDsGreenhouseQ = greenhouseQ;
      setDatasetIfChanged('greenhouse', greenhouseStealthScale.toFixed(2));
    }
    const posXQ = Math.round(garr.group.position.x * 100);
    const posZQ = Math.round(garr.group.position.z * 100);
    if (posXQ !== lastDsPosXQ || posZQ !== lastDsPosZQ || chordMoveActive !== lastDsChordActive) {
      lastDsPosXQ = posXQ;
      lastDsPosZQ = posZQ;
      lastDsChordActive = chordMoveActive;
      setDatasetIfChanged(
        'playerPos',
        `${garr.group.position.x.toFixed(2)}:${garr.group.position.z.toFixed(2)}:${chordMoveActive ? '1' : '0'}`
      );
    }

    warmWavePulse = Math.max(0, warmWavePulse - dt * 0.8);

    pond.pondEye.visible = milestone.isDay14PondEyeVisible;
    if (pond.pondEye.visible) {
      const blink = Math.abs(Math.sin(elapsed * 0.9)) < 0.08 ? 0.1 : 1;
      pond.pondEye.position.y = 0.08 + Math.sin(elapsed * 2.1) * 0.022;
      pond.pondEye.scale.set(1, 1, blink);
    }

    // 6. Edge Silhouette
    const distSil = garr.group.position.distanceTo(edgeSilhouette.position);
    edgeSilhouette.visible = dread > 0.22 && distSil > 7.5;
    if (edgeSilhouette.visible) {
      const lookYaw = Math.atan2(
        garr.group.position.x - edgeSilhouette.position.x,
        garr.group.position.z - edgeSilhouette.position.z
      );
      edgeSilhouetteRig.bodyPivot.rotation.y = lookYaw;
      edgeSilhouetteRig.bodyPivot.rotation.z = Math.sin(elapsed * 0.9) * 0.022;
      edgeSilhouetteRig.headPivot.rotation.z = Math.sin(elapsed * 0.55) * 0.05;
      edgeSilhouetteRig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.04;
      edgeSilhouetteRig.rightArmPivot.rotation.x = -Math.sin(elapsed * 1.1) * 0.04;
    }
    } else if (neighborHintWasVisible) {
      neighborHintWasVisible = false;
      callbacksRef.current.onNeighborHintUpdate?.(hiddenNeighborHint);
    }

    // 7. Markers, Guidance Visuals, World-Space Prompt & Throttled Minimap
    if (activeInteriorId === null) {
      for (let idx = 0; idx < markers.length; idx++) {
        const mk = markers[idx];
        if (mk.mesh.visible) {
          mk.mesh.position.y = mk.baseY + Math.sin(elapsed * 2.2 + idx) * 0.05;
        }
      }
    }

    const guidancePlan = cachedGuidancePlan;
    const guidanceStatus = guidanceRig.update({
      enabled: Boolean(simState.hintsEnabled),
      playing: screenState === 'playing',
      inInterior: activeInteriorId !== null,
      elapsed,
      playerPos: garr.group.position,
      camera,
      activeTargets: guidancePlan.activeTargets,
      resolveWorldTarget: resolveGuidanceWorldTarget,
    });
    const hintsOn = Boolean(simState.hintsEnabled);
    if (
      hintsOn !== lastGuidanceHints ||
      guidanceStatus.highlightCount !== lastGuidanceHighlightCount ||
      guidanceStatus.pointerVisible !== lastGuidancePointerVisible ||
      guidanceStatus.pointerTargetKey !== lastGuidanceTargetKey
    ) {
      lastGuidanceHints = hintsOn;
      lastGuidanceHighlightCount = guidanceStatus.highlightCount;
      lastGuidancePointerVisible = guidanceStatus.pointerVisible;
      lastGuidanceTargetKey = guidanceStatus.pointerTargetKey;
      document.body.dataset.guidance = `${hintsOn ? 'on' : 'off'}:highlights=${guidanceStatus.highlightCount}:pointer=${guidanceStatus.pointerVisible ? 1 : 0}:target=${guidanceStatus.pointerTargetKey}`;
    }

    if (callbacksRef.current.onWorldPromptUpdate) {
      if (activeStreamedRegion && screenState === 'playing') {
        const regItems = activeStreamedRegion.getInteractables(activeWorldState);
        let bestIt: RegionInteractable | null = null;
        let bestD = Infinity;
        for (let ri = 0; ri < regItems.length; ri++) {
          const it = regItems[ri];
          const d = Math.hypot(garr.group.position.x - it.x, garr.group.position.z - it.z);
          if (d <= it.radius && d < bestD) {
            bestD = d;
            bestIt = it;
          }
        }
        if (bestIt) {
          _v4.set(bestIt.x, bestIt.y + 1.8, bestIt.z);
          _v4.project(camera);
          const sx = Math.round((_v4.x * 0.5 + 0.5) * cachedViewW);
          const sy = Math.round((-_v4.y * 0.5 + 0.5) * cachedViewH);
          const inFront = _v4.z <= 1 && sx > 24 && sx < cachedViewW - 24 && sy > 24 && sy < cachedViewH - 24;
          const labelTxt = bestIt.labelRu;
          if (inFront) {
            const moved =
              !lastWorldPrompt.visible ||
              lastWorldPrompt.label !== labelTxt ||
              Math.abs(sx - lastWorldPrompt.screenX) >= 3 ||
              Math.abs(sy - lastWorldPrompt.screenY) >= 3;
            if (moved) {
              lastWorldPrompt.visible = true;
              lastWorldPrompt.screenX = sx;
              lastWorldPrompt.screenY = sy;
              lastWorldPrompt.label = labelTxt;
              lastWorldPrompt.kind = undefined;
              lastWorldPrompt.id = undefined;
              callbacksRef.current.onWorldPromptUpdate({ ...lastWorldPrompt });
            }
          } else if (lastWorldPrompt.visible) {
            lastWorldPrompt.visible = false;
            callbacksRef.current.onWorldPromptUpdate(hiddenWorldPrompt);
          }
        } else if (lastWorldPrompt.visible) {
          lastWorldPrompt.visible = false;
          callbacksRef.current.onWorldPromptUpdate(hiddenWorldPrompt);
        }
      } else {
        // Also check R01 physical transition signposts first when near them
        let r01Gate: RegionInteractable | null = null;
        if (screenState === 'playing') {
          for (let gi = 0; gi < r01TransitionInteractables.length; gi++) {
            const g = r01TransitionInteractables[gi];
            if (Math.hypot(garr.group.position.x - g.x, garr.group.position.z - g.z) <= g.radius) {
              r01Gate = g;
              break;
            }
          }
        }
        if (r01Gate) {
          _v4.set(r01Gate.x, r01Gate.y + 2.1, r01Gate.z);
          _v4.project(camera);
          const sx = Math.round((_v4.x * 0.5 + 0.5) * cachedViewW);
          const sy = Math.round((-_v4.y * 0.5 + 0.5) * cachedViewH);
          if (_v4.z <= 1) {
            lastWorldPrompt.visible = true;
            lastWorldPrompt.screenX = sx;
            lastWorldPrompt.screenY = sy;
            lastWorldPrompt.label = r01Gate.labelRu;
            lastWorldPrompt.kind = undefined;
            lastWorldPrompt.id = undefined;
            callbacksRef.current.onWorldPromptUpdate({ ...lastWorldPrompt });
          }
        } else {
          let nearestM: (typeof markers)[number] | null = null;
          let nearestDist = 4.0;
          if (screenState === 'playing' && simState.hintsEnabled) {
            for (let mi = 0; mi < markers.length; mi++) {
              const m = markers[mi];
              if (!m.mesh.visible) continue;
              const d = garr.group.position.distanceTo(m.mesh.position);
              if (d < nearestDist) {
                nearestDist = d;
                nearestM = m;
              }
            }
          }
          if (nearestM) {
            _v4.set(nearestM.mesh.position.x, nearestM.mesh.position.y + 1.45, nearestM.mesh.position.z);
            _v4.project(camera);
            const viewW = cachedViewW;
            const viewH = cachedViewH;
            const sx = Math.round((_v4.x * 0.5 + 0.5) * viewW);
            const sy = Math.round((-_v4.y * 0.5 + 0.5) * viewH);
            const inFront = _v4.z <= 1 && sx > 24 && sx < viewW - 24 && sy > 24 && sy < viewH - 24;
            if (inFront) {
              const moved =
                !lastWorldPrompt.visible ||
                lastWorldPrompt.kind !== nearestM.kind ||
                lastWorldPrompt.id !== nearestM.id ||
                lastWorldPrompt.label !== nearestM.label ||
                Math.abs(sx - lastWorldPrompt.screenX) >= 3 ||
                Math.abs(sy - lastWorldPrompt.screenY) >= 3;
              if (moved) {
                lastWorldPrompt.visible = true;
                lastWorldPrompt.screenX = sx;
                lastWorldPrompt.screenY = sy;
                lastWorldPrompt.label = nearestM.label;
                lastWorldPrompt.kind = nearestM.kind;
                lastWorldPrompt.id = nearestM.id;
                callbacksRef.current.onWorldPromptUpdate({ ...lastWorldPrompt });
              }
            } else if (lastWorldPrompt.visible) {
              lastWorldPrompt.visible = false;
              callbacksRef.current.onWorldPromptUpdate(hiddenWorldPrompt);
            }
          } else if (lastWorldPrompt.visible) {
            lastWorldPrompt.visible = false;
            callbacksRef.current.onWorldPromptUpdate(hiddenWorldPrompt);
          }
        }
      }
    }

    if (callbacksRef.current.onMinimapUpdate && screenState === 'playing') {
      if (activeStreamedRegion) {
        if (elapsed - lastRegionMinimapEmit >= 0.14) {
          lastRegionMinimapEmit = elapsed;
          activeStreamedRegion.fillMinimapDots(
            garr.group.position.x,
            garr.group.position.z,
            activeWorldState,
            regionMinimapPool
          );
          callbacksRef.current.onMinimapUpdate(regionMinimapPool.slice());
        }
      } else {
        const pNorm = normalizeWorldToMinimap(
          garr.group.position.x,
          garr.group.position.z,
          minimapRadius,
          _minimapScratch
        );
        const dayChangedForMap = simState.day !== lastMinimapDay;
        const movedEnoughForMap =
          Math.abs(pNorm.nx - lastMinimapNx) >= 0.018 ||
          Math.abs(pNorm.nz - lastMinimapNz) >= 0.018;
        if (dayChangedForMap || (movedEnoughForMap && elapsed - lastMinimapEmitTime >= 0.1)) {
          lastMinimapNx = pNorm.nx;
          lastMinimapNz = pNorm.nz;
          lastMinimapDay = simState.day;
          lastMinimapEmitTime = elapsed;
          playerMinimapDot.nx = pNorm.nx;
          playerMinimapDot.nz = pNorm.nz;
          normalizeWorldToMinimap(mila.group.position.x, mila.group.position.z, minimapRadius, milaMinimapDot);
          normalizeWorldToMinimap(
            pukhlya.group.position.x,
            pukhlya.group.position.z,
            minimapRadius,
            pukhlyaMinimapDot
          );
          // Third House is NEVER placed on the minimap (isThirdHouseOnMinimap() === false)
          void isThirdHouseOnMinimap();
          callbacksRef.current.onMinimapUpdate(
            (simState.day >= 14 ? minimapCellarPool : minimapBasePool).slice()
          );
        }
      }
    }

    if (sporeInst.count > 0 && activeInteriorId === null) {
      sporeInst.visible = true;
      const sporeArr = sporeInst.instanceMatrix.array;
      for (let i = 0; i < sporeInst.count; i++) {
        const sp = sporeData[i];
        const sc = 0.7 + Math.sin(elapsed * 2 + sp.phase) * 0.3;
        writeInstUniformMatrix(
          sporeArr,
          i,
          sp.x + Math.sin(elapsed * 0.45 + sp.phase) * 0.6,
          sp.y + Math.sin(elapsed * 0.8 + sp.phase) * 0.28,
          sp.z + Math.cos(elapsed * 0.4 + sp.phase) * 0.6,
          sc
        );
      }
      sporeInst.instanceMatrix.needsUpdate = true;
    } else {
      sporeInst.visible = false;
    }

    const isWinterFrost = simState.campaignMode === 'winter_frost' || simState.day >= 22;
    if (petalInst.count > 0 && activeInteriorId === null && !isWinterFrost) {
      petalInst.visible = true;
      for (let i = 0; i < petalInst.count; i++) {
        const pt = petalData[i];
        const fallY = ((pt.y - elapsed * pt.speed) % 2.8 + 2.8) % 2.8 + 0.15;
        _v1.set(
          pt.x + Math.sin(elapsed * 0.65 + pt.phase) * 0.9,
          fallY,
          pt.z + Math.cos(elapsed * 0.55 + pt.phase) * 0.75
        );
        _euler.set(elapsed * 1.1 + pt.phase, elapsed * 0.8 + pt.phase, Math.sin(elapsed + pt.phase) * 0.7);
        _quat.setFromEuler(_euler);
        _scale.setScalar(0.82 + Math.sin(elapsed * 1.4 + pt.phase) * 0.18);
        _mat4.compose(_v1, _quat, _scale);
        petalInst.setMatrixAt(i, _mat4);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    } else {
      petalInst.visible = false;
    }

    if (snowInst.count > 0 && activeInteriorId === null && isWinterFrost) {
      snowInst.visible = true;
      const snowWindX = 0.55 + 0.35 * Math.sin(elapsed * 0.35);
      for (let i = 0; i < snowInst.count; i++) {
        const sn = snowData[i];
        const fallY = ((sn.y - elapsed * sn.speed) % 4.6 + 4.6) % 4.6 + 0.12;
        _v1.set(
          sn.x + Math.sin(elapsed * 0.5 + sn.phase) * (0.75 + snowWindX * 0.45),
          fallY,
          sn.z + Math.cos(elapsed * 0.45 + sn.phase) * 0.65
        );
        _euler.set(elapsed * 0.7 + sn.phase, elapsed * 0.6, sn.phase);
        _quat.setFromEuler(_euler);
        _scale.setScalar(0.75 + Math.sin(elapsed + sn.phase) * 0.25);
        _mat4.compose(_v1, _quat, _scale);
        snowInst.setMatrixAt(i, _mat4);
      }
      snowInst.instanceMatrix.needsUpdate = true;
    } else {
      snowInst.visible = false;
    }

    const beesInRange =
      beePlayerOrbitBlend > 0.01 ||
      camera.position.distanceToSquared(hivesGroup.position) < 58 * 58;
    if (beeSwarmInst.count > 0 && activeInteriorId === null && beesInRange) {
      beeSwarmInst.visible = true;
      beeWingsInst.visible = true;
      for (let i = 0; i < beeSwarmInst.count; i++) {
        const b = beeData[i];
        const coords = computeBeeTargetCoords(
          i,
          b.hiveIdx,
          b.radius,
          b.speed,
          b.yBase,
          b.phase,
          elapsed,
          garr.group.position.x,
          garr.group.position.z,
          beePlayerOrbitBlend,
          _beeCoordsOut
        );
        _v1.set(coords.x, coords.y + garr.group.position.y * beePlayerOrbitBlend, coords.z);
        _euler.set(0, coords.yaw, 0);
        _quat.setFromEuler(_euler);
        _scale.setScalar(1);
        _mat4.compose(_v1, _quat, _scale);
        beeSwarmInst.setMatrixAt(i, _mat4);
        const wingFlap = 0.55 + Math.abs(Math.sin(elapsed * 40 + b.phase * 3.1)) * 0.95;
        _scale.set(1, wingFlap, 1);
        _mat4.compose(_v1, _quat, _scale);
        beeWingsInst.setMatrixAt(i, _mat4);
      }
      beeSwarmInst.instanceMatrix.needsUpdate = true;
      beeWingsInst.instanceMatrix.needsUpdate = true;
    } else {
      beeSwarmInst.visible = false;
      beeWingsInst.visible = false;
    }

    const smokerInRange = camera.position.distanceToSquared(pukhlya.group.position) < 50 * 50;
    if (smokerPuffInst.count > 0 && activeInteriorId === null && smokerInRange) {
      smokerPuffInst.visible = true;
      pukhlya.smokerSpoutTip.getWorldPosition(smokerNozzleWorld);
      const puffIntensity = 0.55 + smokerRaise * 0.65;
      const puffArr = smokerPuffInst.instanceMatrix.array;
      for (let i = 0; i < smokerPuffInst.count; i++) {
        const age = ((elapsed * 0.85 + i * (1.8 / smokerPuffInst.count)) % 1.8) / 1.8;
        const sc = Math.max(0.01, (0.35 + age * 1.25) * (1 - age * 0.78) * puffIntensity);
        writeInstUniformMatrix(
          puffArr,
          i,
          smokerNozzleWorld.x + Math.sin(elapsed * 2.2 + i * 1.4) * 0.08 + age * 0.22,
          smokerNozzleWorld.y + age * 0.78,
          smokerNozzleWorld.z + Math.cos(elapsed * 1.9 + i * 1.1) * 0.08 + age * 0.14,
          sc
        );
      }
      smokerPuffInst.instanceMatrix.needsUpdate = true;
    } else {
      smokerPuffInst.visible = false;
    }

    if (smokeInst.count > 0 && activeInteriorId === null) {
      smokeInst.visible = true;
      const smokeArr = smokeInst.instanceMatrix.array;
      for (let i = 0; i < smokeInst.count; i++) {
        const sm = smokeData[i];
        const age = ((elapsed * 0.45 + sm.phase) % 6.0) / 6.0;
        const baseX = sm.chimney === 0 ? 1.8 : 14.95;
        const baseY = sm.chimney === 0 ? 6.2 : 4.3;
        const baseZ = sm.chimney === 0 ? -9.7 : -7.3;
        const puffs = (0.45 + age * 1.45) * (1 - age * 0.72);
        writeInstUniformMatrix(
          smokeArr,
          i,
          baseX + Math.sin(elapsed * 0.8 + sm.driftAngle) * 0.25 + age * 0.55,
          baseY + age * 2.8,
          baseZ + Math.cos(elapsed * 0.7 + sm.driftAngle) * 0.22 - age * 0.35,
          Math.max(0.01, puffs)
        );
      }
      smokeInst.instanceMatrix.needsUpdate = true;
    } else {
      smokeInst.visible = false;
    }

    const showMoths = activeInteriorId === null && (isEvening || dread > 0.32);
    if (mothInst.count > 0 && showMoths) {
      mothInst.visible = true;
      for (let i = 0; i < mothInst.count; i++) {
        const m = mothData[i];
        const ax = m.anchorPorch ? 0 : playerLantern.position.x;
        const ay = m.anchorPorch ? 2.65 : playerLantern.position.y + 0.12;
        const az = m.anchorPorch ? -3.2 : playerLantern.position.z;
        const ang = elapsed * m.speed + m.phase + .18 * Math.sin(elapsed * 1.7 + m.phase);
        const orbit = m.radius * (1 + .21 * Math.sin(ang * 2.3));
        _v1.set(
          ax + Math.cos(ang) * orbit,
          ay + Math.sin(elapsed * 5.2 + m.phase) * 0.16,
          az + Math.sin(ang) * orbit
        );
        _euler.set(Math.sin(elapsed * 22 + m.phase) * 0.7, -ang, 0);
        _quat.setFromEuler(_euler);
        _scale.setScalar(1);
        _mat4.compose(_v1, _quat, _scale);
        mothInst.setMatrixAt(i, _mat4);
      }
      mothInst.instanceMatrix.needsUpdate = true;
    } else {
      mothInst.visible = false;
    }

    const showFireflies = activeInteriorId === null && (isEvening || dread > 0.24 || simState.day >= 5);
    if (fireflyInst.count > 0 && showFireflies) {
      fireflyInst.visible = true;
      fireflyMat.opacity = 0.65 + 0.08 * Math.sin(elapsed * 1.4);
      const ffArr = fireflyInst.instanceMatrix.array;
      for (let i = 0; i < fireflyInst.count; i++) {
        const ff = fireflyAnchors[i];
        const pulse = 0.64 + 0.47 * Math.sin(elapsed * (2.2 + ff.speed) + ff.phase);
        writeInstUniformMatrix(
          ffArr,
          i,
          ff.x + Math.sin(elapsed * ff.speed + ff.phase) * 1.15,
          ff.baseY + Math.sin(elapsed * 2.3 + ff.phase) * 0.28,
          ff.z + Math.cos(elapsed * ff.speed * 0.85 + ff.phase) * 1.15,
          pulse
        );
      }
      fireflyInst.instanceMatrix.needsUpdate = true;
    } else {
      fireflyInst.visible = false;
    }

    // Reserve #4: Morning Meadow Dew Mist floating over grass (Days 1–6 morning/daytime)
    const showDewMist = activeInteriorId === null && simState.day <= 6 && !isEvening && dread < 0.35;
    if (dewMistInst.count > 0 && showDewMist) {
      dewMistInst.visible = true;
      dewMistMat.opacity = 0.12 + Math.sin(elapsed * 0.8) * 0.03;
      const dewArr = dewMistInst.instanceMatrix.array;
      for (let i = 0; i < dewMistInst.count; i++) {
        const dm = dewMistData[i];
        const dxMist = dm.x - garr.group.position.x;
        const dzMist = dm.z - garr.group.position.z;
        const wake = Math.max(0, 1 - (dxMist * dxMist + dzMist * dzMist) / 6.25);
        writeInstUniformMatrix(
          dewArr,
          i,
          dm.x + dxMist * wake * .4 + Math.sin(elapsed * dm.speed + dm.phase) * 1.1,
          dm.y + Math.sin(elapsed * 0.9 + dm.phase) * 0.04,
          dm.z + dzMist * wake * .4 + Math.cos(elapsed * dm.speed + dm.phase) * 0.85,
          0.9 - wake * .35 + Math.sin(elapsed * 0.55 + dm.phase) * 0.12
        );
      }
      dewMistInst.instanceMatrix.needsUpdate = true;
    } else {
      dewMistInst.visible = false;
    }

    // 8. Post-Processing Uniforms & Render
    if (composer && !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra')) {
      if (dreadPass) {
        dreadPass.uniforms.uTime.value = elapsed;
        dreadPass.uniforms.uDread.value = dread;
        dreadPass.uniforms.uGlitch.value = dread > 0.45 && Math.sin(elapsed * 7.3) > 0.985 ? 1.0 : 0.0;
        dreadPass.uniforms.uDesaturate.value = blinkDesatPulse;
        dreadPass.uniforms.uWarmWave.value = warmWavePulse;
      }
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  syncCampaignVisuals();
  if (initialScreen === 'playing') {
    if (initialSim.day === 1 && initialSim.phase === 'morning') {
      garr.group.position.set(0, 0, 9.2);
      garr.group.rotation.y = Math.PI;
      camera.position.set(.35, 2.24, 13.55);
      controls.target.set(0, 1.1, 8.8);
      controls.update();
    } else {
      garr.group.rotation.y = Math.PI;
      controls.target.set(0, 1.1, 2.0);
      controls.update();
    }
  }

  if (isSoftwareGl) {
    renderer.render(scene, camera);
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return {
    setGameState(sim, screen) {
      const prevDay = simState.day;
      const prevScreen = screenState;
      const prevCampaign = simState.campaignMode;
      const prevProtagonist = simState.protagonist;
      const prevPondThawed = Boolean(simState.pondThawed);
      const prevCarryingEmber = Boolean(simState.carryingEmber);
      const prevUnravelCount = simState.unravelClues?.length ?? 0;
      const prevPostCount = simState.postOfficeLetters?.length ?? 0;
      const plotsChanged = sim.plots !== simState.plots;
      const becameActiveEvent = !simState.day12EyeActive && sim.day12EyeActive;
      const dayChanged = sim.day !== simState.day;
      if (dayChanged || sim.phase !== simState.phase) arith = getInteriorArithmetic(sim);
      simState = sim;
      screenState = screen;
      if (parked && screen !== 'title') {
        parked = false;
        timer.update();
        frameId = isSoftwareGl ? window.setTimeout(tick, 0) : requestAnimationFrame(tick);
      }
      cachedDreadBase = getEffectiveDreadForRenderer(sim, activeWorldState?.rootMemory);
      cachedMilestone = computeMilestoneChoreography(sim);
      cachedGuidancePlan = computeGuidancePlan(sim);
      syncCampaignVisuals();
      if (!prevPondThawed && sim.pondThawed) {
        hitStop.trigger(68);
        cameraShake.addTrauma(0.42);
        emitBurstRing(7.6, 0.26, 4.6, 10, 1.8, 1.35, 0.58, 0xffbe66);
      }
      if (!prevCarryingEmber && sim.carryingEmber) {
        emitBurstRing(garr.group.position.x, garr.group.position.y + 0.9, garr.group.position.z, 6, 0.95, 1.05, 0.45, 0xff9a38);
      }
      if ((sim.unravelClues?.length ?? 0) > prevUnravelCount) {
        cameraShake.addTrauma(0.22);
        emitBurstRing(garr.group.position.x, garr.group.position.y + 0.85, garr.group.position.z, 6, 1.05, 0.95, 0.48, 0xd896b2);
      }
      if ((sim.postOfficeLetters?.length ?? 0) > prevPostCount) {
        emitBurstRing(-1.5, 0.85, 17.2, 5, 0.9, 0.95, 0.42, 0xe8c474);
      }
      if (dayChanged) {
        day7SequenceTimer = 0;
        day7FootstepTimer = 0;
      }
      if (plotsChanged) syncPlotsVisuals();
      if (becameActiveEvent) {
        day12EventTime = 0;
        day12HardstopDone = false;
        day12ReadyNotified = false;
        day12CocoaPlayed = false;
      }
      if (screen === 'title') {
        lastArrivalKey = '';
      }
      const arrivalKey = `${sim.day}:${sim.phase}:${screen}`;
      if (
        screen === 'playing' &&
        sim.day === 1 &&
        sim.phase === 'morning' &&
        activeInteriorId === null &&
        activeStreamedRegion === null &&
        lastArrivalKey !== arrivalKey &&
        (prevDay !== 1 || prevScreen === 'title' || !lastArrivalKey)
      ) {
        lastArrivalKey = arrivalKey;
        garr.group.position.set(0, 0, 9.2);
        garr.group.rotation.y = Math.PI;
        camera.position.set(.35, 2.24, 13.55);
        controls.target.set(0, 1.1, 8.8);
        controls.update();
      }
      const sweaterMat = garr.sweaterMesh.material as THREE.MeshPhysicalMaterial;
      if (sim.sweaterRows >= 17) {
        sweaterMat.color.setHex(0x793e3b);
      } else {
        sweaterMat.color.setHex(0x544637);
      }
      if (
        isSoftwareGl && screen !== 'title' &&
        (prevScreen !== screen ||
          dayChanged ||
          prevCampaign !== sim.campaignMode ||
          prevProtagonist !== sim.protagonist)
      ) {
        renderer.render(scene, camera);
      }
    },
    setGraphicsQuality(q) {
      if (graphicsQuality === q) return;
      graphicsQuality = q;
      applyGraphicsSettings();
    },
    setKeyBindings(b) {
      keyBindings = b;
    },
    setDreadOverride(val) {
      dreadOverride = val;
    },
    enterInterior(id) {
      flyGlideActive = false;
      inWaterSwim = false;
      if (activeInteriorId === null) {
        hasOutdoorSnapshot = true;
        savedOutdoorCamPos.copy(camera.position);
        savedOutdoorTarget.copy(controls.target);
        savedOutdoorPlayerPos.copy(garr.group.position);
        savedOutdoorPlayerYaw = garr.group.rotation.y;
      }
      activeInteriorId = id;
      outdoorRoot.visible = false;
      porchLight.visible = false;
      keyLight.castShadow = false;
      highlightedInteriorItemId = null;
      interiorNeedleTimer = 0;
      interiorActionKind = 'none';
      interiorActionTimer = 0;
      interiorActionEjected = false;
      lastInteriorActionDs = '';
      garr.group.position.set(-1.95, -44.9, 1.35);
      garr.group.rotation.y = Math.PI * 0.78;
      camera.position.set(0, -41.85, 5.15);
      controls.target.set(0, -44.15, -0.65);
      controls.update();
      setDatasetIfChanged('interior', id);
      setDatasetIfChanged('interiorPlayer', '-1.95:1.35');
      deleteDatasetIfPresent('interiorAction');
    },
    exitInterior() {
      activeInteriorId = null;
      outdoorRoot.visible = activeStreamedRegion === null;
      porchLight.visible = activeStreamedRegion === null && porchLight.intensity > 0.001;
      keyLight.castShadow = !isSoftwareGl && (graphicsQuality === 'high' || graphicsQuality === 'ultra');
      highlightedInteriorItemId = null;
      interiorActionKind = 'none';
      interiorActionTimer = 0;
      interiorActionEjected = false;
      lastInteriorActionDs = '';
      interiorRig.group.visible = false;
      if (hasOutdoorSnapshot) {
        garr.group.position.copy(savedOutdoorPlayerPos);
        garr.group.rotation.y = savedOutdoorPlayerYaw;
        hasOutdoorSnapshot = false;

        camera.position.copy(savedOutdoorCamPos);
        controls.target.copy(savedOutdoorTarget);
        controls.update();
      }
      setDatasetIfChanged('interior', 'outdoor');
      deleteDatasetIfPresent('interiorPlayer');
      deleteDatasetIfPresent('interiorAction');
    },
    highlightInteriorItem(itemId) {
      highlightedInteriorItemId = itemId;
    },
    triggerInteriorAction(itemId, action) {
      if (activeInteriorId === null) return;
      highlightedInteriorItemId = itemId;
      interiorActionOriginX = garr.group.position.x;
      interiorActionOriginZ = garr.group.position.z;
      interiorActionTimer = 0;
      interiorActionEjected = false;
      if (action === 'sit_chair') {
        if (activeInteriorId === 'hero_house' && simState.day < 16) {
          interiorActionKind = 'sit_eject';
          interiorActionDuration = 1.15;
        } else {
          interiorActionKind = 'sit_calm';
          interiorActionDuration = 1.9;
        }
      } else if (action === 'play_ribbon') {
        interiorActionKind = 'play_ribbon';
        interiorActionDuration = 1.1;
      } else if (action === 'count_hens') {
        interiorActionKind = 'count_hens';
        interiorActionDuration = 1.05;
      } else if (action === 'listen_jam') {
        interiorActionKind = 'listen_jam';
        interiorActionDuration = 1.15;
      } else {
        interiorActionKind = 'play_ribbon';
        interiorActionDuration = 0.95;
      }
    },
    setPattern(pattern) {
      activePattern = pattern;
      const ringMat = reticleRing.material as THREE.MeshBasicMaterial;
      if (pattern === 'triangle') ringMat.color.setHex(0xc8974c);
      else if (pattern === 'star') ringMat.color.setHex(0xd88c9a);
      else if (pattern === 'circle') ringMat.color.setHex(0x6b9e78);
      else ringMat.color.setHex(0xb8a3d8);
    },
    triggerPattern() {
      if (activePattern === 'decoy') {
        const ready = simState.plots.find((p) => p.state === 'ready');
        if (ready) callbacksRef.current.onInteract('plot', ready.id);
        else triggerNearestInteractInternal();
        return;
      }
      if (activePattern === 'star') {
        const waterable = simState.plots.find((p) => p.state !== 'empty' && !p.wateredToday);
        if (waterable) {
          callbacksRef.current.onInteract('plot', waterable.id);
          return;
        }
      }
      if (activePattern === 'circle') {
        const empty = simState.plots.find((p) => p.state === 'empty');
        if (empty) {
          callbacksRef.current.onInteract('plot', empty.id);
          return;
        }
      }
      triggerNearestInteractInternal();
    },
    syncExternalState(patch) {
      if (typeof patch.isMobile === 'boolean') {
        isMobileViewport = patch.isMobile;
        const targetFov = isMobileViewport && cachedViewH > cachedViewW ? 52 : 46;
        if (Math.abs(camera.fov - targetFov) > 0.5) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        renderer.setPixelRatio(
          isSoftwareGl ? .7 : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2)
        );
      }
      if (patch.inputMode && typeof document !== 'undefined') {
        activeInputMode = patch.inputMode;
        setDatasetIfChanged('inputMode', patch.inputMode);
      }
      if (typeof patch.reducedShake === 'boolean') {
        reducedShake = patch.reducedShake;
      }
    },
    recenterCamera() {
      recenterActive = true;
    },
    triggerJump() {
      triggerJumpInternal();
    },
    triggerNearestInteract() {
      triggerNearestInteractInternal();
    },
    triggerSoilEyePeek(plotId) {
      if (plotId >= 0 && plotId < 6) {
        soilEyeTimers[plotId] = 0.55;
      }
    },
    triggerScreenShake(amount) {
      cameraShake.addTrauma(amount);
    },
    triggerDay12WaveAnim() {
      day12WaveAnimTime = 1.65;
      warmWavePulse = 1.0;
      audioEngine.setEventSilenceDuck(false);
    },
    triggerDay12StepBackAnim() {
      day12StepBackAnimTime = 1.4;
      audioEngine.setEventSilenceDuck(false);
    },
    triggerNeighborWalkByHint(speaker) {
      neighborWalkBy = { speaker, phase: 'approaching', timer: 0 };
    },
    setVirtualMove(x, z) {
      virtualMoveX = x;
      virtualMoveZ = z;
    },
    setSpeakingNpc(speaker) {
      speakingNpcId = speaker;
    },
    setPondBobberState(mode) {
      pondBobberMode = mode;
    },
    setWorldState(world) {
      activeWorldState = world;
      cachedDreadBase = getEffectiveDreadForRenderer(simState, world.rootMemory);
      const isStillness =
        world.currentRegion === 'R04_LAKE_COUNTRY' &&
        getLakeDiscoveryState(world).stillness1700Active;
      audioEngine.setRegionSoundscape(world.currentRegion, isStillness);
    },
    getStreamingDiagnostics() {
      return worldStreaming.getDiagnostics();
    },
    transitionThroughGate(transitionId) {
      return transitionThroughGateInternal(transitionId);
    },
    enterRegion(regionId, arrival) {
      return enterRegionInternal(regionId, arrival);
    },
    getPlayerTransform() {
      if (activeInteriorId !== null && hasOutdoorSnapshot) {
        return {
          regionId: activeStreamedRegion?.regionId ?? 'R01_QUIET_MEADOW',
          x: savedOutdoorPlayerPos.x,
          y: savedOutdoorPlayerPos.y,
          z: savedOutdoorPlayerPos.z,
          yaw: savedOutdoorPlayerYaw,
        };
      }
      return {
        regionId: activeStreamedRegion?.regionId ?? 'R01_QUIET_MEADOW',
        x: garr.group.position.x,
        y: garr.group.position.y,
        z: garr.group.position.z,
        yaw: garr.group.rotation.y,
      };
    },
    teleportTo(x, z, yaw = 0) {
      return applyRegionEntryTransform(x, z, yaw);
    },
    dispose() {
      disposed = true;
      worldStreaming.cancelPendingLoad();
      if (activeStreamedRegion) {
        worldStreaming.dispose();
        activeStreamedRegion = null;
      }
      if (globalWin.__SILENT_FARM_WORLD__) {
        delete globalWin.__SILENT_FARM_WORLD__;
      }
      if (globalWin.__SILENT_FARM_DEBUG__) {
        delete globalWin.__SILENT_FARM_DEBUG__;
      }
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
        if (activeSyncFence) {
          const gl = renderer.getContext() as WebGL2RenderingContext;
          gl.deleteSync(activeSyncFence);
          activeSyncFence = null;
        }
      } else {
        cancelAnimationFrame(frameId);
      }
      audioEngine.setEventSilenceDuck(false);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputState);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', clearInputState);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      timer.dispose();
      valley.dispose();
      scans.dispose();
      ktx2Pipeline.dispose();
      guidanceRig.dispose();
      garr.cloakGeo.dispose();
      (garr.cloakMesh.material as THREE.Material).dispose();
      stemGeo.dispose();
      bulbGeo.dispose();
      stemMat.dispose();
      bloomNormalMat.dispose();
      bloomReadyMat.dispose();
      weirdReadyMat.dispose();
      sharedHitMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      fxDropletGeo.dispose();
      fxDropletMat.dispose();
      parryRingGeo.dispose();
      parryRingMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      pondIceGeo.dispose();
      pondIceRimGeo.dispose();
      pondIceShardGeo.dispose();
      pondIceMat.dispose();
      pondIceShardMat.dispose();
      pondIceGlowGeo.dispose();
      pondIceGlowMat.dispose();
      cloverGeo.dispose();
      cloverMat.dispose();
      beeGeo.dispose();
      beeMat.dispose();
      beeWingGeo.dispose();
      beeWingMat.dispose();
      smokerPuffGeo.dispose();
      smokerPuffMat.dispose();
      dewMistGeo.dispose();
      dewMistMat.dispose();
      swimRippleGeo.dispose();
      swimRippleMat.dispose();
      seedShotGeo.dispose();
      seedShotMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      mothGeo.dispose();
      mothMat.dispose();
      fireflyGeo.dispose();
      fireflyMat.dispose();
      warmSpillMat.dispose();
      sporeGeo.dispose();
      sporeMat.dispose();
      harvestEyeGeo.dispose();
      harvestEyeMat.dispose();
      skyDome.geometry.dispose();
      skyDomeMat.dispose();
      groundGeo.dispose();
      brookGeo.dispose();
      coveWaterGeo.dispose();
      brookWaterMat.dispose();
      orchardCanopyMat.dispose();
      appleMat.dispose();
      orchardCrownGeo.dispose();
      appleGeo.dispose();
      keyLight.shadow.dispose();
      renderPass?.dispose();
      bloomPass?.dispose();
      dreadPass?.dispose();
      composer?.dispose();
      envRenderTarget.dispose();
      scene.environment = null;
      const sharedTexSet = new Set<THREE.Texture>(Object.values(tex));
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      const disposedTextures = new Set<THREE.Texture>();
      const textureFields = [
        'map',
        'normalMap',
        'bumpMap',
        'roughnessMap',
        'metalnessMap',
        'alphaMap',
        'emissiveMap',
        'aoMap',
      ] as const;
      scene.traverse((obj) => {
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          (obj as THREE.InstancedMesh).dispose();
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const rawMat = mesh.material;
        if (rawMat) {
          const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
          for (let mi = 0; mi < mats.length; mi++) {
            const mat = mats[mi];
            if (!mat || disposedMats.has(mat)) continue;
            disposedMats.add(mat);
            const matRecord = mat as unknown as Record<string, unknown>;
            for (let fi = 0; fi < textureFields.length; fi++) {
              const maybeTex = matRecord[textureFields[fi]];
              if (
                maybeTex instanceof THREE.Texture &&
                !sharedTexSet.has(maybeTex) &&
                !disposedTextures.has(maybeTex)
              ) {
                disposedTextures.add(maybeTex);
                maybeTex.dispose();
              }
            }
            mat.dispose();
          }
        }
      });
      clearModelAssetCache(tex);
      renderer.renderLists?.dispose?.();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
