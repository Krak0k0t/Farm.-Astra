import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import {
  createEdgeSilhouetteGroup,
  createGarrModel as buildGarrModel,
  createMilaModel as buildMilaModel,
  createPukhlyaModel as buildPukhlyaModel,
  type EdgeSilhouetteRig,
  type GarrRig,
  type MilaRig,
  type PukhlyaRig,
} from './characters';
export { createEdgeSilhouetteGroup, type EdgeSilhouetteRig, type GarrRig, type MilaRig, type PukhlyaRig };

const contactShadowPools = new WeakMap<THREE.CanvasTexture, { geo: THREE.CircleGeometry; mat: THREE.MeshBasicMaterial }>();
let sharedContactShadowGeo: THREE.CircleGeometry | null = null;

interface ChickenSharedAssets {
  beakMat: THREE.MeshPhysicalMaterial;
  eyeMat: THREE.MeshPhysicalMaterial;
  irisRingMat: THREE.MeshStandardMaterial;
  eyeGlintMat: THREE.MeshBasicMaterial;
  drumstickGeo: THREE.ConeGeometry;
  shankGeo: THREE.CylinderGeometry;
  halluxGeo: THREE.CapsuleGeometry;
  toeGeo: THREE.CapsuleGeometry;
  bodyGeo: THREE.LatheGeometry;
  upperWingGeo: THREE.SphereGeometry;
  wingBarGeo: THREE.CapsuleGeometry;
  primaryWingGeo: THREE.ConeGeometry;
  wingTipGeo: THREE.ConeGeometry;
  hackleGeo: THREE.ConeGeometry;
  tailCushionGeo: THREE.SphereGeometry;
  plumeGeoSide: THREE.ConeGeometry;
  plumeGeoCenter: THREE.ConeGeometry;
  tailTipGeo: THREE.ConeGeometry;
  collarBandGeo: THREE.TorusGeometry;
  headGeo: THREE.SphereGeometry;
  upperBeakGeo: THREE.ConeGeometry;
  lowerBeakGeo: THREE.ConeGeometry;
  combLobeGeos: THREE.SphereGeometry[];
  wattleGeo: THREE.SphereGeometry;
  earPatchGeo: THREE.SphereGeometry;
  irisRingGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  eyeGlintGeo: THREE.SphereGeometry;
  lidGeo: THREE.SphereGeometry;
  nostrilGeo: THREE.SphereGeometry;
  spurGeo: THREE.ConeGeometry;
}

interface FarmPlotSharedAssets {
  frameMat: THREE.MeshStandardMaterial;
  frameTrimMat: THREE.MeshStandardMaterial;
  ironBracketMat: THREE.MeshPhysicalMaterial;
  soilMat: THREE.MeshStandardMaterial;
  crackMat: THREE.MeshBasicMaterial;
  sWhiteMat: THREE.MeshPhysicalMaterial;
  sIrisMat: THREE.MeshStandardMaterial;
  sPupilMat: THREE.MeshStandardMaterial;
  sLidMat: THREE.MeshStandardMaterial;
  stdBedFrameGeo: THREE.BoxGeometry;
  stdBedRailGeo: THREE.BoxGeometry;
  largeBedRailGeo: THREE.BoxGeometry;
  stdSoilGeo: THREE.BoxGeometry;
  cornerGeo: THREE.BoxGeometry;
  cornerRivetGeo: THREE.CylinderGeometry;
  crackGeo: THREE.PlaneGeometry;
  sWhiteGeo: THREE.SphereGeometry;
  sIrisGeo: THREE.TorusGeometry;
  sPupilGeo: THREE.SphereGeometry;
  sLidGeo: THREE.TorusGeometry;
}

const chickenSharedPool = new WeakMap<ProceduralTextureSet, ChickenSharedAssets>();
const farmPlotSharedPool = new WeakMap<ProceduralTextureSet, FarmPlotSharedAssets>();

function disposeAssetRecord(record: object | undefined): void {
  if (!record) return;
  const values = Object.values(record);
  for (let i = 0; i < values.length; i++) {
    const val = values[i];
    if (Array.isArray(val)) {
      for (let j = 0; j < val.length; j++) {
        const item = val[j];
        if (item instanceof THREE.BufferGeometry || item instanceof THREE.Material) {
          item.dispose();
        }
      }
    } else if (val instanceof THREE.BufferGeometry || val instanceof THREE.Material) {
      val.dispose();
    }
  }
}

export function clearModelAssetCache(tex: ProceduralTextureSet): void {
  const shadowEntry = contactShadowPools.get(tex.contactShadow);
  if (shadowEntry) {
    shadowEntry.geo.dispose();
    shadowEntry.mat.dispose();
    contactShadowPools.delete(tex.contactShadow);
  }
  if (sharedContactShadowGeo) {
    sharedContactShadowGeo.dispose();
    sharedContactShadowGeo = null;
  }
  const chickenEntry = chickenSharedPool.get(tex);
  if (chickenEntry) {
    disposeAssetRecord(chickenEntry);
    chickenSharedPool.delete(tex);
  }
  const plotEntry = farmPlotSharedPool.get(tex);
  if (plotEntry) {
    disposeAssetRecord(plotEntry);
    farmPlotSharedPool.delete(tex);
  }
}

export function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  radius = 0.85
): THREE.Mesh {
  if (!sharedContactShadowGeo) {
    sharedContactShadowGeo = new THREE.CircleGeometry(1, 24);
  }
  let entry = contactShadowPools.get(tex);
  if (!entry) {
    entry = {
      geo: sharedContactShadowGeo,
      mat: new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    };
    contactShadowPools.set(tex, entry);
  }
  const disc = new THREE.Mesh(entry.geo, entry.mat);
  disc.scale.setScalar(radius);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  parent.add(disc);
  return disc;
}


export function createGarrModel(tex: ProceduralTextureSet): GarrRig {
  return buildGarrModel(tex, addContactShadow);
}

export function createMilaModel(tex: ProceduralTextureSet): MilaRig {
  return buildMilaModel(tex, addContactShadow);
}

export function createPukhlyaModel(tex: ProceduralTextureSet): PukhlyaRig {
  return buildPukhlyaModel(tex, addContactShadow);
}

export interface ChickenRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  body: THREE.Mesh;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  tailPivot: THREE.Group;
  upperBeakPivot: THREE.Group;
  lowerBeakPivot: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
}

/**
 * Chicken 0..6 Maximum-Detail Cinema Sculpt & Full Kinematic Rig —
 * Articulated hip/drumstick legs w/ grounded amber shanks + 4-toed claws (flush at y = 0),
 * LatteGeometry pear plumage body + animated wing flaps + fanned 5-plume tail pivot,
 * pecking upper/lower beak pivots & blinking nictitating eyelids.
 * Preserves 6th downcast stillness (index === 5) & 7th calm head-tracking (index === 6).
 */
export function createChickenModel(index: number, tex: ProceduralTextureSet): ChickenRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.38);

  const isSixth = index === 5;
  const isSeventh = index === 6;
  const henPalettes = [0xfbf4ea, 0xf6ead6, 0xeddcc4, 0xf9efe2, 0xf2e2cb];
  const bodyColor = isSeventh ? 0xf2eadf : isSixth ? 0xcac3bf : henPalettes[index % henPalettes.length];

  let shared = chickenSharedPool.get(tex);
  if (!shared) {
    const bodyProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.125, 0.03),
      new THREE.Vector2(0.215, 0.14),
      new THREE.Vector2(0.205, 0.28),
      new THREE.Vector2(0.145, 0.38),
      new THREE.Vector2(0.0, 0.41),
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyProfile, 22);
    bodyGeo.computeTangents();
    shared = {
      beakMat: new THREE.MeshPhysicalMaterial({
        color: 0xe4a534,
        roughness: 0.34,
        clearcoat: 0.25,
      }),
      eyeMat: new THREE.MeshPhysicalMaterial({ color: 0x100b14, roughness: 0.06, clearcoat: 1.0 }),
      irisRingMat: new THREE.MeshStandardMaterial({ color: 0xc27b2b, roughness: 0.35 }),
      eyeGlintMat: new THREE.MeshBasicMaterial({ color: 0xf7efe4 }),
      drumstickGeo: new THREE.ConeGeometry(0.056, 0.11, 10),
      shankGeo: new THREE.CylinderGeometry(0.015, 0.012, 0.13, 8),
      halluxGeo: new THREE.CapsuleGeometry(0.006, 0.022, 4, 6),
      toeGeo: new THREE.CapsuleGeometry(0.007, 0.042, 4, 6),
      bodyGeo,
      upperWingGeo: new THREE.SphereGeometry(0.125, 14, 10),
      wingBarGeo: new THREE.CapsuleGeometry(0.028, 0.16, 4, 8),
      primaryWingGeo: new THREE.ConeGeometry(0.072, 0.19, 8),
      wingTipGeo: new THREE.ConeGeometry(0.022, 0.085, 6),
      hackleGeo: new THREE.ConeGeometry(0.138, 0.12, 14),
      tailCushionGeo: new THREE.SphereGeometry(0.095, 10, 8),
      plumeGeoSide: new THREE.ConeGeometry(0.062, 0.23, 8),
      plumeGeoCenter: new THREE.ConeGeometry(0.062, 0.29, 8),
      tailTipGeo: new THREE.ConeGeometry(0.028, 0.09, 6),
      collarBandGeo: new THREE.TorusGeometry(0.105, 0.011, 6, 16),
      headGeo: new THREE.SphereGeometry(0.118, 16, 14),
      upperBeakGeo: new THREE.ConeGeometry(0.036, 0.095, 8),
      lowerBeakGeo: new THREE.ConeGeometry(0.026, 0.072, 8),
      combLobeGeos: [0, 1, 2, 3].map((c) => new THREE.SphereGeometry(0.028 - c * 0.002, 8, 8)),
      wattleGeo: new THREE.SphereGeometry(0.022, 8, 8),
      earPatchGeo: new THREE.SphereGeometry(0.016, 6, 6),
      irisRingGeo: new THREE.SphereGeometry(0.024, 10, 8),
      eyeGeo: new THREE.SphereGeometry(0.019, 10, 10),
      eyeGlintGeo: new THREE.SphereGeometry(0.0045, 6, 6),
      lidGeo: new THREE.SphereGeometry(0.0255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
      nostrilGeo: new THREE.SphereGeometry(0.005, 6, 6),
      spurGeo: new THREE.ConeGeometry(0.006, 0.018, 6),
    };
    chickenSharedPool.set(tex, shared);
  }

  const featherMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    normalMap: tex.featherNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughness: 0.8,
    sheen: 0.65,
    sheenColor: new THREE.Color(isSeventh ? 0xffeef2 : 0xffffff),
  });
  const covertMat = new THREE.MeshPhysicalMaterial({
    color: isSeventh ? 0xe5d9ce : isSixth ? 0xb5ada9 : 0xe9dbc6,
    normalMap: tex.featherNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.84,
    sheen: 0.48,
  });
  const combMat = new THREE.MeshPhysicalMaterial({
    color: isSeventh ? 0x8d1b2f : isSixth ? 0x9e7c7c : 0xd64345,
    roughness: 0.4,
    clearcoat: 0.28,
  });
  const { beakMat, eyeMat, irisRingMat, eyeGlintMat } = shared;

  // 1. Articulated Leg Pivots at Hip (y = 0.19) w/ Grounded Claws at y = 0
  const makeChickenLeg = (lx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.19, -0.004);
    const drumstick = new THREE.Mesh(shared.drumstickGeo, covertMat);
    drumstick.rotation.x = Math.PI;
    drumstick.position.set(0, -0.035, -0.002);
    drumstick.castShadow = true;

    const shank = new THREE.Mesh(shared.shankGeo, beakMat);
    shank.position.set(0, -0.122, 0.004);
    shank.castShadow = true;

    const spur = new THREE.Mesh(shared.spurGeo, beakMat);
    spur.rotation.x = -Math.PI * 0.58;
    spur.position.set(lx < 0 ? 0.011 : -0.011, -0.135, -0.008);

    const rearHallux = new THREE.Mesh(shared.halluxGeo, beakMat);
    rearHallux.rotation.x = Math.PI / 2;
    rearHallux.position.set(0, -0.183, -0.016);
    legPivot.add(drumstick, shank, spur, rearHallux);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(shared.toeGeo, beakMat);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = t * 0.38;
      toe.position.set(t * 0.014, -0.182, 0.029);
      legPivot.add(toe);
    }
    group.add(legPivot);
    return legPivot;
  };
  const leftLegPivot = makeChickenLeg(-0.075);
  const rightLegPivot = makeChickenLeg(0.075);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // 2. Sculpted LatheGeometry Plumage Body + Animated Wings & 5-Plume Tail
  const body = new THREE.Mesh(shared.bodyGeo, featherMat);
  body.scale.set(0.95, 0.9, 1.28);
  body.position.set(0, 0.1, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyPivot.add(body);

  const makeWing = (wx: number) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(wx * 0.86, 0.3, 0.02);
    const upperWing = new THREE.Mesh(shared.upperWingGeo, featherMat);
    upperWing.scale.set(0.42, 0.78, 1.32);
    upperWing.position.set(wx * 0.14, -0.03, -0.04);
    upperWing.rotation.z = wx < 0 ? 0.14 : -0.14;
    upperWing.castShadow = true;

    const wingBar = new THREE.Mesh(shared.wingBarGeo, covertMat);
    wingBar.scale.set(0.5, 1.0, 0.95);
    wingBar.rotation.x = Math.PI * 0.45;
    wingBar.position.set(wx * 0.18, -0.045, -0.04);

    const primaryWing = new THREE.Mesh(shared.primaryWingGeo, covertMat);
    primaryWing.scale.set(0.42, 1.0, 0.95);
    primaryWing.rotation.x = -Math.PI * 0.62;
    primaryWing.position.set(wx * 0.1, -0.06, -0.13);
    primaryWing.castShadow = true;
    wingPivot.add(upperWing, wingBar, primaryWing);
    for (let ft = 0; ft < 3; ft++) {
      const fTip = new THREE.Mesh(shared.wingTipGeo, covertMat);
      fTip.scale.set(0.45, 1.0, 0.85);
      fTip.rotation.x = -Math.PI * 0.64 + ft * 0.1;
      fTip.position.set(wx * 0.12, -0.045 - ft * 0.018, -0.165 - ft * 0.018);
      wingPivot.add(fTip);
    }
    bodyPivot.add(wingPivot);
    return wingPivot;
  };
  const leftWingPivot = makeWing(-0.185);
  const rightWingPivot = makeWing(0.185);

  const hackle = new THREE.Mesh(shared.hackleGeo, covertMat);
  hackle.position.set(0, 0.37, 0.11);
  hackle.rotation.x = 0.28;
  bodyPivot.add(hackle);

  if (isSeventh) {
    const throatRibbon = new THREE.Mesh(shared.collarBandGeo, combMat);
    throatRibbon.rotation.x = Math.PI / 2 - 0.16;
    throatRibbon.position.set(0, 0.39, 0.115);
    const bellPendant = new THREE.Mesh(shared.eyeGlintGeo, beakMat);
    bellPendant.scale.setScalar(2.8);
    bellPendant.position.set(0, 0.372, 0.215);
    bodyPivot.add(throatRibbon, bellPendant);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.28, -0.2);
  const tailCushion = new THREE.Mesh(shared.tailCushionGeo, covertMat);
  tailCushion.scale.set(0.88, 0.82, 1.1);
  tailPivot.add(tailCushion);

  [-0.32, -0.16, 0, 0.16, 0.32].forEach((ta, ti) => {
    const isCenter = ti === 2;
    const plume = new THREE.Mesh(
      isCenter ? shared.plumeGeoCenter : shared.plumeGeoSide,
      isCenter || ti % 2 === 1 ? featherMat : covertMat
    );
    plume.scale.set(0.44, 1.0, 0.88);
    plume.rotation.x = -Math.PI * 0.34 - (isCenter ? 0.06 : 0);
    plume.rotation.z = ta;
    plume.position.set(ta * 0.16, 0.07, -0.04);
    plume.castShadow = true;
    const plumeTip = new THREE.Mesh(shared.tailTipGeo, covertMat);
    plumeTip.scale.set(0.4, 1.0, 0.72);
    plumeTip.rotation.x = -Math.PI * 0.36;
    plumeTip.rotation.z = ta;
    plumeTip.position.set(ta * 0.24, isCenter ? 0.155 : 0.125, -0.125);
    tailPivot.add(plume, plumeTip);
  });
  bodyPivot.add(tailPivot);

  // 3. Articulated Head (`headPivot`) with Pecking Upper/Lower Beak Pivots, Eyelids & Serrated Comb
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.39, 0.15);

  const head = new THREE.Mesh(shared.headGeo, featherMat);
  head.scale.set(0.94, 1.02, 1.05);
  head.position.set(0, 0.06, 0.02);
  head.castShadow = true;

  const upperBeakPivot = new THREE.Group();
  upperBeakPivot.position.set(0, 0.056, 0.105);
  const upperBeak = new THREE.Mesh(shared.upperBeakGeo, beakMat);
  upperBeak.scale.set(0.85, 1.0, 0.72);
  upperBeak.rotation.x = Math.PI * 0.52;
  upperBeak.position.set(0, 0, 0.043);
  [-0.009, 0.009].forEach((nx) => {
    const nostril = new THREE.Mesh(shared.nostrilGeo, combMat);
    nostril.scale.set(0.85, 0.7, 1.2);
    nostril.position.set(nx, 0.008, 0.016);
    upperBeakPivot.add(nostril);
  });
  upperBeakPivot.add(upperBeak);

  const lowerBeakPivot = new THREE.Group();
  lowerBeakPivot.position.set(0, 0.04, 0.102);
  const lowerBeak = new THREE.Mesh(shared.lowerBeakGeo, beakMat);
  lowerBeak.scale.set(0.8, 1.0, 0.6);
  lowerBeak.rotation.x = Math.PI * 0.45;
  lowerBeak.position.set(0, -0.004, 0.033);
  lowerBeakPivot.add(lowerBeak);

  for (let c = 0; c < 4; c++) {
    const lobe = new THREE.Mesh(shared.combLobeGeos[c], combMat);
    lobe.scale.set(0.58, 1.28, 0.9);
    lobe.position.set(0, 0.172 - Math.abs(c - 1.5) * 0.009, 0.072 - c * 0.036);
    lobe.castShadow = true;
    headPivot.add(lobe);
  }
  [-0.024, 0.024].forEach((wx) => {
    const wattle = new THREE.Mesh(shared.wattleGeo, combMat);
    wattle.scale.set(0.65, 1.35, 0.8);
    wattle.position.set(wx, 0.005, 0.105);
    const earPatch = new THREE.Mesh(shared.earPatchGeo, featherMat);
    earPatch.scale.set(0.45, 0.9, 0.85);
    earPatch.position.set(wx * 4.1, 0.058, 0.015);
    headPivot.add(wattle, earPatch);
  });

  const makeChickenEye = (ex: number) => {
    const irisRing = new THREE.Mesh(shared.irisRingGeo, irisRingMat);
    irisRing.position.set(ex * 0.96, 0.082, 0.09);
    const eye = new THREE.Mesh(shared.eyeGeo, eyeMat);
    eye.position.set(ex * 1.02, 0.082, 0.094);
    const eyeGlint = new THREE.Mesh(shared.eyeGlintGeo, eyeGlintMat);
    eyeGlint.position.set(ex * 1.06, 0.09, 0.108);
    const lid = new THREE.Mesh(shared.lidGeo, featherMat);
    lid.position.set(ex * 0.99, 0.083, 0.093);
    lid.rotation.x = -0.78;
    headPivot.add(irisRing, eye, eyeGlint, lid);
    return lid;
  };
  const leftLid = makeChickenEye(-0.078);
  const rightLid = makeChickenEye(0.078);

  headPivot.add(head, upperBeakPivot, lowerBeakPivot);
  if (isSixth) {
    headPivot.rotation.x = 0.24; // Subtle downcast stillness
  }

  bodyPivot.add(headPivot);
  return {
    group,
    bodyPivot,
    headPivot,
    body,
    leftLegPivot,
    rightLegPivot,
    leftWingPivot,
    rightWingPivot,
    tailPivot,
    upperBeakPivot,
    lowerBeakPivot,
    leftLid,
    rightLid,
  };
}

export interface FarmhouseRig {
  group: THREE.Group;
  cellarDoor: THREE.Mesh;
  cellarLight: THREE.PointLight;
  cellarGlowStrip: THREE.Mesh;
  windowMat: THREE.MeshStandardMaterial;
  chimneyShadowAnom: THREE.Mesh;
}

export function createFarmhouseGroup(tex: ProceduralTextureSet): FarmhouseRig {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd3bfaa,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.92,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.woodRoughness,
    roughness: 0.8,
  });
  const darkBeamMat = new THREE.MeshStandardMaterial({
    color: 0x4b3220,
    normalMap: tex.woodNormal,
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x63564a,
    map:tex.woodColor,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.74,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xc99648,
    emissive: 0x8f4e16,
    emissiveIntensity: 0.08,
    roughness: 0.32,
  });

  // Foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 5.6), stoneMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.1, 4.8), wallMat);
  walls.position.y = 2.1;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);
  const trim=new THREE.InstancedMesh(new THREE.BoxGeometry(.055,3.08,.075),darkBeamMat,36);
  const plank=new THREE.Matrix4();
  for(let i=0;i<18;i++)for(let side=0;side<2;side++){
    trim.setMatrixAt(i*2+side,plank.makeTranslation(-3.06+i*.36,2.09,side?2.4:-2.4));
  }
  trim.castShadow=true;group.add(trim);

  // Pitched roof (beveled ExtrudeGeometry) + ridge beam
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.55, 0);
  roofShape.lineTo(0, 2.15);
  roofShape.lineTo(3.55, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 5.5,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.center();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 4.65;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 5.75), darkBeamMat);
  ridgeBeam.position.y = 5.75;
  ridgeBeam.castShadow = true;
  group.add(ridgeBeam);

  // Stone Chimney + cap + terracotta flue pot
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.85, 0.72), stoneMat);
  chimney.position.set(1.8, 5.1, -1.2);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), darkBeamMat);
  chimneyCap.position.set(1.8, 6.08, -1.2);
  const fluePot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.42, 8), roofMat);
  fluePot.position.set(1.8, 6.32, -1.2);
  fluePot.castShadow = true;
  group.add(chimney, chimneyCap, fluePot);

  // Day 12 Morning Micro-signal #3: uncanny flagpole-thin counter-shadow extending from chimney side
  const chimneyShadowAnom = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 6.2),
    new THREE.MeshBasicMaterial({
      color: 0x0b0814,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  chimneyShadowAnom.rotation.x = -Math.PI / 2;
  chimneyShadowAnom.rotation.z = 0.65;
  chimneyShadowAnom.position.set(1.9, 0.025, 1.6);
  chimneyShadowAnom.visible = false;
  group.add(chimneyShadowAnom);

  // Porch deck, steps & timber posts
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.35, 1.9), timberMat);
  porchDeck.position.set(0, 0.175, 3.35);
  porchDeck.receiveShadow = true;
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.48), timberMat);
  porchStep.position.set(0, 0.08, 4.48);
  porchStep.receiveShadow = true;
  group.add(porchDeck, porchStep);

  // Corner timber beams
  const cornerBeamGeo = new THREE.BoxGeometry(0.24, 3.15, 0.24);
  [
    [-3.05, 2.1, 2.38],
    [3.05, 2.1, 2.38],
    [-3.05, 2.1, -2.38],
    [3.05, 2.1, -2.38],
  ].forEach(([bx, by, bz]) => {
    const beam = new THREE.Mesh(cornerBeamGeo, darkBeamMat);
    beam.position.set(bx, by, bz);
    beam.castShadow = true;
    group.add(beam);
  });

  const porchPostGeo = new THREE.CylinderGeometry(0.09, 0.1, 2.6, 10);
  [-2.6, -0.9, 0.9, 2.6].forEach((x) => {
    const post = new THREE.Mesh(porchPostGeo, darkBeamMat);
    post.position.set(x, 1.6, 4.1);
    post.castShadow = true;
    group.add(post);
  });

  // Front door with brass handle, lintel trim & shuttered front windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.14), timberMat);
  door.position.set(0, 1.55, 2.44);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 0.18), darkBeamMat);
  doorHeader.position.set(0, 2.64, 2.45);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a64a,
      metalness: 0.92,
      roughness: 0.24,
      roughnessMap: tex.metalScratchRoughness,
      anisotropy: 0.5,
    })
  );
  knob.position.set(0.36, 1.5, 2.53);
  group.add(door, doorHeader, knob);

  const winFrameGeo = new THREE.BoxGeometry(1.24, 1.14, 0.1);
  const winGlassGeo = new THREE.BoxGeometry(1.06, 0.96, 0.12);
  const mullionVGeo = new THREE.BoxGeometry(0.06, 0.98, 0.14);
  const mullionHGeo = new THREE.BoxGeometry(1.08, 0.06, 0.14);
  const sillGeo = new THREE.BoxGeometry(1.36, 0.09, 0.2);
  const shutterGeo = new THREE.BoxGeometry(0.34, 1.08, 0.07);
  [-1.85, 1.85].forEach((x) => {
    const winFrame = new THREE.Mesh(winFrameGeo, darkBeamMat);
    winFrame.position.set(x, 2.1, 2.42);
    const win = new THREE.Mesh(winGlassGeo, windowMat);
    win.position.set(x, 2.1, 2.45);
    const mullionV = new THREE.Mesh(mullionVGeo, darkBeamMat);
    mullionV.position.set(x, 2.1, 2.46);
    const mullionH = new THREE.Mesh(mullionHGeo, darkBeamMat);
    mullionH.position.set(x, 2.1, 2.46);
    const sill = new THREE.Mesh(sillGeo, timberMat);
    sill.position.set(x, 1.49, 2.48);
    group.add(winFrame, win, mullionV, mullionH, sill);
    [-0.78, 0.78].forEach((sx) => {
      const shutter = new THREE.Mesh(shutterGeo, roofMat);
      shutter.position.set(x + sx, 2.1, 2.45);
      shutter.castShadow = true;
      group.add(shutter);
    });
  });

  // Porch lantern iron wall arm, cap ring & casing (muted warm amber)
  const lanternIronMat = new THREE.MeshPhysicalMaterial({ color: 0x3b3532, metalness: 0.85, roughness: 0.35 });
  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.26), lanternIronMat);
  lanternArm.position.set(-0.78, 2.74, 2.5);
  const porchLanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), lanternIronMat);
  porchLanternCap.position.set(-0.78, 2.71, 2.58);
  const porchLanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8), lanternIronMat);
  porchLanternBody.position.set(-0.78, 2.55, 2.58);
  const porchLanternGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xd99b45,
      emissive: 0x9c5416,
      emissiveIntensity: 0.08,
      roughness: 0.24,
      clearcoat: 0.75,
    })
  );
  porchLanternGlass.position.set(-0.78, 2.42, 2.58);
  group.add(lanternArm, porchLanternCap, porchLanternBody, porchLanternGlass);

  // Porch rocking chair with curved runners and armrests
  const chairGroup = new THREE.Group();
  chairGroup.position.set(1.9, 0.36, 3.35);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.65), timberMat);
  seat.position.y = 0.42;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.1), timberMat);
  back.position.set(0, 0.78, -0.28);
  back.rotation.x = -0.15;
  const chairLegGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6);
  const chairArmGeo = new THREE.BoxGeometry(0.08, 0.06, 0.58);
  const chairRockerGeo = new THREE.BoxGeometry(0.06, 0.05, 0.82);
  [-0.34, 0.34].forEach((cx) => {
    const legF = new THREE.Mesh(chairLegGeo, darkBeamMat);
    legF.position.set(cx, 0.21, 0.24);
    const legB = new THREE.Mesh(chairLegGeo, darkBeamMat);
    legB.position.set(cx, 0.21, -0.24);
    const armRest = new THREE.Mesh(chairArmGeo, timberMat);
    armRest.position.set(cx, 0.66, 0);
    const rocker = new THREE.Mesh(chairRockerGeo, darkBeamMat);
    rocker.position.set(cx, 0.025, 0);
    chairGroup.add(legF, legB, armRest, rocker);
  });
  chairGroup.add(seat, back);
  group.add(chairGroup);

  // Cellar hatch on side of farmhouse with plank battens, brass hinges, padlock & amber crack glow
  const cellarBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc79948,
    metalness: 0.9,
    roughness: 0.28,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const cellarFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 1.86), stoneMat);
  cellarFrame.position.set(-3.85, 0.13, 0.5);
  cellarFrame.castShadow = true;
  cellarFrame.receiveShadow = true;
  group.add(cellarFrame);

  const cellarDoor = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.1, 1.64), timberMat);
  cellarDoor.position.set(-3.85, 0.29, 0.5);
  cellarDoor.castShadow = true;
  cellarDoor.receiveShadow = true;
  const cellarBattenGeo = new THREE.BoxGeometry(1.26, 0.03, 0.14);
  const cellarHingeGeo = new THREE.BoxGeometry(0.32, 0.045, 0.12);
  [-0.5, 0.5].forEach((hz) => {
    const batten = new THREE.Mesh(cellarBattenGeo, darkBeamMat);
    batten.position.set(0, 0.055, hz);
    const hinge = new THREE.Mesh(cellarHingeGeo, cellarBrassMat);
    hinge.position.set(-0.5, 0.065, hz);
    cellarDoor.add(batten, hinge);
  });
  const latch = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 12), cellarBrassMat);
  latch.rotation.x = Math.PI / 2;
  latch.position.set(0.54, 0.07, 0);
  const padlockBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.11), cellarBrassMat);
  padlockBody.position.set(0.61, 0.04, 0);
  cellarDoor.add(latch, padlockBody);
  group.add(cellarDoor);

  const cellarGlowStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xd96b27, transparent: true, opacity: 0 })
  );
  cellarGlowStrip.rotation.x = -Math.PI / 2;
  cellarGlowStrip.position.set(-3.85, 0.265, 1.32);
  group.add(cellarGlowStrip);

  const cellarLight = new THREE.PointLight(0xd96b27, 0, 8.5, 2);
  cellarLight.position.set(-3.85, 0.65, 0.9);
  group.add(cellarLight);

  return { group, cellarDoor, cellarLight, cellarGlowStrip, windowMat, chimneyShadowAnom };
}

export interface PlotRig {
  group: THREE.Group;
  soilMesh: THREE.Mesh;
  cropGroup: THREE.Group;
  soilEye: THREE.Group;
  giantEye: THREE.Group;
  giantUpperLid: THREE.Mesh;
  giantLowerLid: THREE.Mesh;
  giantIris: THREE.Mesh;
  giantPupil: THREE.Mesh;
  cracksGroup: THREE.Group;
  pearlGlowLight: THREE.PointLight;
}

/**
 * Farm Bed & Day 12 Giant Eye Centerpiece Overhaul —
 * Normal-mapped wood frame & furrowed soil, 5 radial earth cracks, pearlescent subsurface light,
 * and ultra-detailed Giant Eye with sclera capillary veins, fibrous iris, articulated eyelids, and shadows.
 */
export function createFarmPlotGroup(tex: ProceduralTextureSet, isLargePlot = false): PlotRig {
  const group = new THREE.Group();
  const plotScale = isLargePlot ? 1.15 : 1.0;

  let shared = farmPlotSharedPool.get(tex);
  if (!shared) {
    shared = {
      frameMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.woodColor,
        normalMap: tex.woodNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: tex.woodRoughness,
        roughness: 0.78,
      }),
      frameTrimMat: new THREE.MeshStandardMaterial({
        color: 0xb68b5d,
        map: tex.woodColor,
        normalMap: tex.woodNormal,
        roughness: 0.72,
      }),
      ironBracketMat: new THREE.MeshPhysicalMaterial({
        color: 0x3b3842,
        metalness: 0.9,
        roughness: 0.42,
        roughnessMap: tex.metalScratchRoughness,
      }),
      soilMat: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.soilColor,
        normalMap: tex.soilNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: tex.soilRoughness,
        roughness: 0.94,
      }),
      crackMat: new THREE.MeshBasicMaterial({
        color: 0xe6dac9,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
      sWhiteMat: new THREE.MeshPhysicalMaterial({ color: 0xf4eadb, roughness: 0.14, clearcoat: 0.92 }),
      sIrisMat: new THREE.MeshStandardMaterial({ color: 0x6f4b32, roughness: 0.25 }),
      sPupilMat: new THREE.MeshStandardMaterial({ color: 0x160f1d, roughness: 0.08 }),
      sLidMat: new THREE.MeshStandardMaterial({ color: 0x4b3526, map: tex.soilColor, roughness: 0.9 }),
      stdBedFrameGeo: new THREE.BoxGeometry(2.3, 0.28, 2.3),
      stdBedRailGeo: new THREE.BoxGeometry(2.38, 0.05, 0.14),
      largeBedRailGeo: new THREE.BoxGeometry(2.38 * 1.15, 0.05, 0.14),
      stdSoilGeo: new THREE.BoxGeometry(2.05, 0.24, 2.05),
      cornerGeo: new THREE.BoxGeometry(0.12, 0.3, 0.12),
      cornerRivetGeo: new THREE.CylinderGeometry(0.032, 0.036, 0.04, 8),
      crackGeo: new THREE.PlaneGeometry(0.14, 1.38),
      sWhiteGeo: new THREE.SphereGeometry(0.18, 12, 10),
      sIrisGeo: new THREE.TorusGeometry(0.095, 0.018, 6, 16),
      sPupilGeo: new THREE.SphereGeometry(0.072, 10, 8),
      sLidGeo: new THREE.TorusGeometry(0.185, 0.026, 6, 16, Math.PI),
    };
    farmPlotSharedPool.set(tex, shared);
  }

  const bedFrame = new THREE.Mesh(
    isLargePlot ? new THREE.BoxGeometry(2.3 * plotScale, 0.28, 2.3 * plotScale) : shared.stdBedFrameGeo,
    shared.frameMat
  );
  bedFrame.position.y = 0.14;
  bedFrame.receiveShadow = true;
  bedFrame.castShadow = true;
  group.add(bedFrame);

  // Hand-carpentered beveled top ledge trim rails around all 4 bed edges
  const railGeo = isLargePlot ? shared.largeBedRailGeo : shared.stdBedRailGeo;
  const rOff = 1.12 * plotScale;
  [
    [0, rOff, 0],
    [0, -rOff, 0],
    [rOff, 0, Math.PI / 2],
    [-rOff, 0, Math.PI / 2],
  ].forEach(([rx, rz, ry]) => {
    const rail = new THREE.Mesh(railGeo, shared!.frameTrimMat);
    rail.position.set(rx, 0.285, rz);
    rail.rotation.y = ry;
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  });

  // Corner iron brackets + top cap rivets
  const cOff = 1.14 * plotScale;
  [
    [-cOff, -cOff],
    [cOff, -cOff],
    [-cOff, cOff],
    [cOff, cOff],
  ].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(shared.cornerGeo, shared.ironBracketMat);
    corner.position.set(cx, 0.14, cz);
    corner.castShadow = true;
    const rivet = new THREE.Mesh(shared.cornerRivetGeo, shared.ironBracketMat);
    rivet.position.set(cx, 0.31, cz);
    group.add(corner, rivet);
  });

  const soilMesh = new THREE.Mesh(
    isLargePlot ? new THREE.BoxGeometry(2.05 * plotScale, 0.24, 2.05 * plotScale) : shared.stdSoilGeo,
    shared.soilMat
  );
  soilMesh.position.y = 0.19;
  soilMesh.receiveShadow = true;
  group.add(soilMesh);

  const cropGroup = new THREE.Group();
  cropGroup.position.y = 0.31;
  group.add(cropGroup);

  // 5 radial soil cracks for Day 12 Director's Cut
  const cracksGroup = new THREE.Group();
  cracksGroup.position.y = 0.326;
  cracksGroup.visible = false;
  for (let i = 0; i < 5; i++) {
    const crack = new THREE.Mesh(shared.crackGeo, shared.crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.rotation.z = (i / 5) * Math.PI * 2 + 0.2;
    crack.position.set(Math.sin(crack.rotation.z) * 0.56, 0, Math.cos(crack.rotation.z) * 0.56);
    cracksGroup.add(crack);
  }
  group.add(cracksGroup);

  // Matte milky-pearl upward illumination for Day 12 grass tips (never harsh bloom)
  const pearlGlowLight = new THREE.PointLight(0xefe6d8, 0, 5.5, 2);
  pearlGlowLight.visible = false;
  pearlGlowLight.position.set(0, 0.6, 0);
  group.add(pearlGlowLight);

  // Peekaboo soil eye (0.4s) with iris ring & soil-rim eyelid folds
  const soilEye = new THREE.Group();
  soilEye.position.y = 0.33;
  soilEye.visible = false;
  const sWhite = new THREE.Mesh(shared.sWhiteGeo, shared.sWhiteMat);
  sWhite.scale.set(1, 0.5, 1);
  const sIris = new THREE.Mesh(shared.sIrisGeo, shared.sIrisMat);
  sIris.rotation.x = Math.PI / 2;
  sIris.position.y = 0.056;
  const sPupil = new THREE.Mesh(shared.sPupilGeo, shared.sPupilMat);
  sPupil.position.y = 0.062;
  const sLidNorth = new THREE.Mesh(shared.sLidGeo, shared.sLidMat);
  sLidNorth.rotation.x = Math.PI * 0.5;
  sLidNorth.position.set(0, 0.015, 0);
  const sLidSouth = new THREE.Mesh(shared.sLidGeo, shared.sLidMat);
  sLidSouth.rotation.set(Math.PI * 0.5, 0, Math.PI);
  sLidSouth.position.set(0, 0.015, 0);
  soilEye.add(sWhite, sIris, sPupil, sLidNorth, sLidSouth);
  group.add(soilEye);

  // Hero Overhaul: Multi-part Cinematic Day 12 Giant Eye
  const giantEye = new THREE.Group();
  giantEye.position.y = -0.85;
  giantEye.scale.setScalar(1.15);
  giantEye.visible = false;

  const gSclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex.scleraVeinColor,
      roughness: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.4,
      iridescence: 0.22,
      sheen: 0.3,
    })
  );
  gSclera.castShadow = true;
  gSclera.receiveShadow = true;

  const gIris = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex.eyeIrisColor,
      normalMap: tex.eyeIrisNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.22,
      clearcoat: 0.8,
      iridescence: 0.35,
    })
  );
  gIris.position.z = 0.52;

  const gLimbalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.415, 0.024, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e0e14, roughness: 0.28 })
  );
  gLimbalRing.position.z = 0.72;

  const giantPupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x0b0610, roughness: 0.08 })
  );
  giantPupil.position.z = 0.81;

  // Glossy convex wet cornea dome & crisp specular catchlights
  const gCornea = new THREE.Mesh(
    new THREE.SphereGeometry(0.47, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      ior: 1.44,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  gCornea.position.z = 0.57;
  const gGlintMat = new THREE.MeshBasicMaterial({ color: 0xfff4e6 });
  const gCatchlightMain = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), gGlintMat);
  gCatchlightMain.position.set(0.15, 0.16, 0.98);
  const gCatchlightSub = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), gGlintMat);
  gCatchlightSub.position.set(-0.14, -0.12, 0.97);

  // Articulated earth-flesh Eyelids with beveled creases & soil-root tendrils
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x4f362a,
    map: tex.soilColor,
    normalMap: tex.soilNormal,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const giantUpperLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.875, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    lidMat
  );
  giantUpperLid.rotation.x = -0.75; // open position
  giantUpperLid.castShadow = true;
  const upperLidCrease = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.042, 8, 28, Math.PI), lidMat);
  upperLidCrease.rotation.y = Math.PI * 0.5;
  giantUpperLid.add(upperLidCrease);

  const giantLowerLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.872, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    lidMat
  );
  giantLowerLid.rotation.x = 0.62;
  giantLowerLid.castShadow = true;
  const lowerLidCrease = new THREE.Mesh(new THREE.TorusGeometry(0.868, 0.036, 8, 28, Math.PI), lidMat);
  lowerLidCrease.rotation.y = -Math.PI * 0.5;
  giantLowerLid.add(lowerLidCrease);

  const rootMat = new THREE.MeshStandardMaterial({ color: 0x3b261c, roughness: 0.94 });
  const rootGeo = new THREE.ConeGeometry(0.055, 0.65, 6);
  for (let rt = 0; rt < 6; rt++) {
    const rAng = (rt / 6) * Math.PI * 2 + 0.25;
    const rootTendril = new THREE.Mesh(rootGeo, rootMat);
    rootTendril.position.set(Math.cos(rAng) * 0.88, -0.22 + (rt % 2) * 0.14, Math.sin(rAng) * 0.72);
    rootTendril.rotation.z = Math.cos(rAng) * 0.85;
    rootTendril.rotation.x = Math.sin(rAng) * 0.65;
    giantEye.add(rootTendril);
  }

  giantEye.add(gSclera, gIris, gLimbalRing, giantPupil, gCornea, gCatchlightMain, gCatchlightSub, giantUpperLid, giantLowerLid);
  group.add(giantEye);

  return {
    group,
    soilMesh,
    cropGroup,
    soilEye,
    giantEye,
    giantUpperLid,
    giantLowerLid,
    giantIris: gIris,
    giantPupil,
    cracksGroup,
    pearlGlowLight,
  };
}

export interface PondRig {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  pondEye: THREE.Group;
}

export function createPondGroup(tex: ProceduralTextureSet): PondRig {
  const group = new THREE.Group();

  const bankMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
  });
  const bank = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.38, 12, 32), bankMat);
  bank.rotation.x = Math.PI / 2;
  bank.scale.set(1.15, 0.85, 0.6);
  bank.position.y = 0.08;
  bank.receiveShadow = true;
  group.add(bank);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x509ea9,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(3.3, 32), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.scale.set(1.12, 0.82, 1);
  waterMesh.position.y = 0.04;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.8,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb09468, roughness: 0.92 });
  const plankGeo = new THREE.BoxGeometry(1.42, 0.12, 0.52);
  for (let pi = 0; pi < 5; pi++) {
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, 0.26, 1.56 + pi * 0.56);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }
  const stringerGeo = new THREE.BoxGeometry(0.14, 0.12, 2.86);
  [-0.58, 0.58].forEach((sx) => {
    const stringer = new THREE.Mesh(stringerGeo, woodMat);
    stringer.position.set(sx, 0.16, 2.7);
    group.add(stringer);
  });
  const pilingGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.62, 10);
  const ropeCoilGeo = new THREE.TorusGeometry(0.1, 0.018, 6, 12);
  [
    [-0.66, 1.45],
    [0.66, 1.45],
    [-0.66, 4.02],
    [0.66, 4.02],
  ].forEach(([px, pz]) => {
    const piling = new THREE.Mesh(pilingGeo, woodMat);
    piling.position.set(px, 0.28, pz);
    piling.castShadow = true;
    const ropeCoil = new THREE.Mesh(ropeCoilGeo, ropeMat);
    ropeCoil.rotation.x = Math.PI / 2;
    ropeCoil.position.set(px, 0.5, pz);
    group.add(piling, ropeCoil);
  });
  const mooringRope = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.015, 6, 14, Math.PI * 0.85),
    ropeMat
  );
  mooringRope.rotation.z = Math.PI * 1.075;
  mooringRope.position.set(0, 0.84, 1.45);
  group.add(mooringRope);

  const pondEye = new THREE.Group();
  pondEye.position.set(0, 0.06, -0.3);
  pondEye.visible = false;
  const pSclera = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 24),
    new THREE.MeshBasicMaterial({ color: 0xebe0d0, transparent: true, opacity: 0.72 })
  );
  pSclera.rotation.x = -Math.PI / 2;
  const pIrisRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0x45697a, transparent: true, opacity: 0.64 })
  );
  pIrisRing.rotation.x = -Math.PI / 2;
  pIrisRing.position.y = 0.008;
  const pPupil = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 20),
    new THREE.MeshBasicMaterial({ color: 0x0e0614, transparent: true, opacity: 0.9 })
  );
  pPupil.rotation.x = -Math.PI / 2;
  pPupil.position.y = 0.012;
  const pCorneaDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.35),
    new THREE.MeshPhysicalMaterial({
      color: 0xc2e0e8,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
    })
  );
  pCorneaDome.scale.set(1, 0.16, 1);
  pCorneaDome.position.y = -0.02;
  pondEye.add(pSclera, pIrisRing, pPupil, pCorneaDome);
  group.add(pondEye);

  return { group, waterMesh, pondEye };
}

/**
 * Deeper jewel-toned organic bioluminescent mushroom marker (subdued emissiveIntensity so bloom never washes out to white!)
 */
export function createBioluminescentMarker(
  colorHex: number,
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.055, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xbda88d, roughness: 0.88 })
  );
  stem.position.y = 0.11;
  stem.castShadow = true;

  // Deep jewel-toned mushroom cap: low emissiveIntensity prevents bloom from washing to white
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.06,
      roughness: 0.38,
      clearcoat: 0.55,
      transmission: isSoftwareGl ? 0 : 0.14,
      transparent: true,
      opacity: 0.94,
    })
  );
  cap.position.y = 0.21;

  const dewdrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.08,
      roughness: 0.2,
      clearcoat: 0.9,
    })
  );
  dewdrop.position.y = 0.41;

  g.add(stem, cap, dewdrop);
  return g;
}

/**
 * Overhauled Bus Stop Shelter — Weathered wood slats, corrugated brushed-metal roof with anisotropy
 * & micro-scratch roughness, brass-framed timetable box, iron post, and warm shielded lantern.
 */
export function createBusStopGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.82,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4956,
    metalness: 0.82,
    roughness: 0.38,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.72,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c4a,
    metalness: 0.92,
    roughness: 0.28,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });

  // Stone platform pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.3), stoneMat);
  pad.position.set(0.2, 0.07, 0);
  pad.receiveShadow = true;
  pad.castShadow = true;
  g.add(pad);

  // Corner iron pillars
  [
    [-1.35, -0.78],
    [1.35, -0.78],
    [-1.35, 0.75],
    [1.35, 0.75],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.3, 10), ironMat);
    col.position.set(px, 1.22, pz);
    col.castShadow = true;
    g.add(col);
  });

  // Slatted timber rear wall + glass peep window
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.15, 0.14), woodMat);
  backLower.position.set(0, 0.7, -0.78);
  backLower.castShadow = true;
  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.14), woodMat);
  backUpper.position.set(0, 2.0, -0.78);
  backUpper.castShadow = true;
  const glassPane = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.6, 0.04),
    new THREE.MeshPhysicalMaterial({
      color: 0xd5e4eb,
      roughness: 0.1,
      clearcoat: 1.0,
      iridescence: 0.22,
      transparent: true,
      opacity: 0.36,
    })
  );
  glassPane.position.set(0, 1.52, -0.78);
  g.add(backLower, backUpper, glassPane);

  // Corrugated brushed metal roof beams + slanted sheet
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 2.05), ironMat);
  roof.position.set(0, 2.4, 0);
  roof.rotation.x = 0.09;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  for (let r = -1.4; r <= 1.45; r += 0.35) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.04), ironMat);
    rib.position.set(r, 2.47, 0);
    rib.rotation.x = 0.09;
    rib.castShadow = true;
    g.add(rib);
  }

  // Slatted wooden bench with iron end legs
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.11, 0.56), woodMat);
  bench.position.set(0, 0.56, -0.25);
  bench.castShadow = true;
  [-0.95, 0.95].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.5), ironMat);
    leg.position.set(bx, 0.28, -0.25);
    g.add(leg);
  });
  g.add(bench);

  // Brass-framed Timetable Notice Case with header bar
  const caseFrame = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.08), brassMat);
  caseFrame.position.set(0.85, 1.5, -0.68);
  const casePaper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.62),
    new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.9 })
  );
  casePaper.position.set(0.85, 1.5, -0.635);
  const caseHeader = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.02), ironMat);
  caseHeader.position.set(0.85, 1.76, -0.63);
  g.add(caseFrame, casePaper, caseHeader);

  // Stop Post + Enamel Meadow Route Sign + Route Crest + Warm Lantern
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.7, 10), ironMat);
  post.position.set(1.95, 1.35, 0.55);
  post.castShadow = true;
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.54, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0xd999a8, roughness: 0.38, clearcoat: 0.5 })
  );
  sign.position.set(1.95, 2.28, 0.55);
  sign.castShadow = true;
  const signBadge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.095), brassMat);
  signBadge.position.set(1.95, 2.42, 0.55);
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 8), ironMat);
  lampCap.position.set(1.95, 2.86, 0.55);
  const lampGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xd9a14e,
      emissive: 0x9c5618,
      emissiveIntensity: 0.08,
      roughness: 0.22,
      clearcoat: 0.85,
    })
  );
  lampGlass.position.set(1.95, 2.75, 0.55);
  g.add(post, sign, signBadge, lampCap, lampGlass);
  return g;
}

/**
 * Buried Rural Post Office Booth (Act II Lower Apiaries) — Stone plinth & step, clapboard walls,
 * shuttered parcel window with frosted warm glow, oak counter ledge, beveled gabled roof with chimney,
 * forged iron lantern bracket, and sculpted brass post-horn medallion (TubeGeometry).
 */
export function createPostOfficeGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd8c3a2,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.84,
  });
  const trimTimberMat = new THREE.MeshStandardMaterial({
    color: 0x6b4b32,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.86,
  });
  const roofSlateMat = new THREE.MeshStandardMaterial({
    color: 0x5e4c3f,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.88,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1a24f,
    metalness: 0.9,
    roughness: 0.26,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x38434e,
    metalness: 0.82,
    roughness: 0.38,
    roughnessMap: tex.metalScratchRoughness,
  });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd79c,
    emissive: 0xd98732,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  const enamelRoseMat = new THREE.MeshPhysicalMaterial({
    color: 0x9c4d5c,
    roughness: 0.34,
    clearcoat: 0.45,
  });

  // Stone foundation plinth + front oak threshold step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.9), stoneMat);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.38), trimTimberMat);
  frontStep.position.set(0, 0.05, 1.05);
  frontStep.receiveShadow = true;
  g.add(plinth, frontStep);

  // Main clapboard postal booth body + corner pilasters
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.02, 1.56), woodMat);
  body.position.y = 1.17;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  [
    [-0.98, -0.75],
    [0.98, -0.75],
    [-0.98, 0.75],
    [0.98, 0.75],
  ].forEach(([cx, cz]) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.04, 0.13), trimTimberMat);
    pilaster.position.set(cx, 1.18, cz);
    pilaster.castShadow = true;
    g.add(pilaster);
  });

  // Front parcel service window frame, warm glowing glass, shutters & wide oak sill counter
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.88, 0.09), trimTimberMat);
  winFrame.position.set(-0.08, 1.38, 0.78);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.7, 0.05), windowGlowMat);
  winGlass.position.set(-0.08, 1.38, 0.81);
  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.07), trimTimberMat);
  winMullionV.position.set(-0.08, 1.38, 0.83);
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.07), trimTimberMat);
  winMullionH.position.set(-0.08, 1.42, 0.83);
  const sillLedge = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.34), trimTimberMat);
  sillLedge.position.set(-0.08, 0.92, 0.9);
  sillLedge.castShadow = true;
  [-0.5, 0.34].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.22), ironMat);
    bracket.position.set(bx, 0.79, 0.86);
    g.add(bracket);
  });
  [-0.78, 0.62].forEach((sx) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.86, 0.055), trimTimberMat);
    shutter.position.set(sx, 1.38, 0.83);
    shutter.castShadow = true;
    g.add(shutter);
  });
  g.add(winFrame, winGlass, winMullionV, winMullionH, sillLedge);

  // Brass letter drop plate + slot beneath parcel sill + enameled wax seal crest
  const dropPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.04), brassMat);
  dropPlate.position.set(0.68, 1.15, 0.79);
  const dropSlot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.055), ironMat);
  dropSlot.position.set(0.68, 1.15, 0.8);
  const parcelSealBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.22), enamelRoseMat);
  parcelSealBox.position.set(-0.34, 1.03, 0.92);
  g.add(dropPlate, dropSlot, parcelSealBox);

  // Side paneled door + brass handle on +X face
  const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.78), trimTimberMat);
  sideDoor.position.set(1.01, 0.99, 0.05);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), brassMat);
  doorKnob.position.set(1.07, 0.96, 0.32);
  g.add(sideDoor, doorKnob);

  // Gable pediment + overhanging twin pitched cedar-slate roof planes + clay chimney
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.05, 0);
  gableShape.lineTo(1.05, 0);
  gableShape.lineTo(0, 0.68);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 1.56,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -0.78);
  const gableMesh = new THREE.Mesh(gableGeo, woodMat);
  gableMesh.position.y = 2.18;
  gableMesh.castShadow = true;
  g.add(gableMesh);

  [-1, 1].forEach((side) => {
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 2.02), roofSlateMat);
    roofSlab.position.set(side * 0.56, 2.52, 0.06);
    roofSlab.rotation.z = -side * 0.57;
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    g.add(roofSlab);
  });
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 2.08), trimTimberMat);
  ridgeCap.position.set(0, 2.9, 0.06);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.28), stoneMat);
  chimney.position.set(-0.58, 2.86, -0.45);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.36), roofSlateMat);
  chimneyCap.position.set(-0.58, 3.27, -0.45);
  g.add(ridgeCap, chimney, chimneyCap);

  // Sculpted brass post-horn medallion on the front gable pediment
  const crestBack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), enamelRoseMat);
  crestBack.rotation.x = Math.PI / 2;
  crestBack.scale.set(1.35, 1.0, 0.85);
  crestBack.position.set(0, 2.46, 0.81);
  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.19, 2.49, 0.85),
    new THREE.Vector3(-0.08, 2.38, 0.86),
    new THREE.Vector3(0.06, 2.39, 0.86),
    new THREE.Vector3(0.09, 2.51, 0.86),
    new THREE.Vector3(-0.04, 2.54, 0.86),
    new THREE.Vector3(0.14, 2.44, 0.855),
  ]);
  const postHorn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 18, 0.019, 7, false), brassMat);
  const hornBell = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.08, 10), brassMat);
  hornBell.rotation.z = -Math.PI / 2;
  hornBell.position.set(0.18, 2.43, 0.855);
  g.add(crestBack, postHorn, hornBell);

  // Corner iron gooseneck bracket + warm amber hanging lantern
  const bracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.98, 1.85, 0.78),
    new THREE.Vector3(0.98, 2.02, 0.96),
    new THREE.Vector3(0.98, 1.94, 1.08),
  ]);
  const lanternArm = new THREE.Mesh(new THREE.TubeGeometry(bracketCurve, 10, 0.022, 6, false), ironMat);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 8), ironMat);
  lanternCap.position.set(0.98, 1.87, 1.08);
  const lanternGlobe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.06, 0.14, 8),
    windowGlowMat
  );
  lanternGlobe.position.set(0.98, 1.77, 1.08);
  g.add(lanternArm, lanternCap, lanternGlobe);

  return g;
}

export interface BusRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightGlowMat: THREE.MeshPhysicalMaterial;
}

/**
 * Vintage Meadow Bus (Day 21 Secret Ending C) — Pastel sage & cream chassis with clearcoat lacquer,
 * iridescent windshield, brushed chrome bumpers, rotating rubber tires, and warm amber headlights.
 */
export function createMeadowBusGroup(tex: ProceduralTextureSet): BusRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x9eb8aa,
    roughness: 0.34,
    roughnessMap: tex.metalScratchRoughness,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const creamMat = new THREE.MeshPhysicalMaterial({
    color: 0xece3cf,
    roughness: 0.36,
    clearcoat: 0.78,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d4d8,
    metalness: 0.94,
    roughness: 0.2,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.75,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfd5e0,
    roughness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.25,
    transparent: true,
    opacity: 0.42,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222026, roughness: 0.88 });

  const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 2.25), bodyMat);
  lowerChassis.position.y = 1.05;
  lowerChassis.castShadow = true;
  lowerChassis.receiveShadow = true;

  const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(5.35, 1.1, 2.15), creamMat);
  upperCabin.position.y = 2.12;
  upperCabin.castShadow = true;

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.22, 2.22), creamMat);
  roofCap.position.y = 2.75;
  roofCap.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.98), glassMat);
  windshield.position.set(-2.69, 2.08, 0);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 2.34), chromeMat);
  frontBumper.position.set(-2.82, 0.56, 0);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 2.3), chromeMat);
  rearBumper.position.set(2.82, 0.56, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 1.15), chromeMat);
  grille.position.set(-2.8, 0.96, 0);
  const windshieldMullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.98, 0.07), chromeMat);
  windshieldMullion.position.set(-2.7, 2.08, 0);
  [-1.08, 1.08].forEach((rz) => {
    const roofRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.4, 8), chromeMat);
    roofRail.rotation.z = Math.PI / 2;
    roofRail.position.set(0.25, 2.94, rz * 0.9);
    const roofPostF = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), chromeMat);
    roofPostF.position.set(-1.95, 2.87, rz * 0.9);
    const roofPostB = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), chromeMat);
    roofPostB.position.set(2.45, 2.87, rz * 0.9);
    const sideMirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.12), chromeMat);
    sideMirror.position.set(-2.52, 2.02, rz * 1.18);
    group.add(roofRail, roofPostF, roofPostB, sideMirror);
  });

  group.add(lowerChassis, upperCabin, roofCap, windshield, windshieldMullion, frontBumper, rearBumper, grille);

  // Side windows + beltline chrome trim
  for (let i = -2; i <= 2; i++) {
    [-1.08, 1.08].forEach((wz) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.06), glassMat);
      win.position.set(i * 0.98, 2.12, wz);
      group.add(win);
    });
  }

  // Headlights with chrome bezels + amber roof marker lamps
  const headlightGlowMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ba6f,
    emissive: 0xb0721d,
    emissiveIntensity: 0.10,
    roughness: 0.2,
    clearcoat: 0.85,
  });
  [-0.78, 0.78].forEach((hz) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 8, 16), chromeMat);
    bezel.rotation.y = Math.PI / 2;
    bezel.position.set(-2.83, 0.92, hz);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), headlightGlowMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.82, 0.92, hz);
    const markerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), headlightGlowMat);
    markerLamp.position.set(-2.68, 2.78, hz * 0.82);
    group.add(bezel, hl, markerLamp);
  });

  // 4 Tires + brushed chrome hubcaps
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 18);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12);
  [
    [-1.65, -1.06],
    [-1.65, 1.06],
    [1.65, -1.06],
    [1.65, 1.06],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.46, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    w.add(hub);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels, headlightGlowMat };
}

export interface GreenhouseRig {
  group: THREE.Group;
  bloomGroup: THREE.Group;
}

/**
 * Day 9 Stealth-Growing Greenhouse — Stone plinth, wrought-iron brushed arches, clearcoat iridescent glass,
 * and interior bed whose blooms grow strictly while player looks away.
 */
export function createGreenhouseGroup(tex: ProceduralTextureSet): GreenhouseRig {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4846,
    metalness: 0.85,
    roughness: 0.42,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4e8e3,
    roughness: 0.1,
    clearcoat: 1.0,
    iridescence: 0.18,
    transparent: true,
    opacity: 0.32,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.soilColor,
    normalMap: tex.soilNormal,
    roughness: 0.95,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.46, 3.0), stoneMat);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const glassWalls = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.9, 2.75), glassMat);
  glassWalls.position.y = 1.4;
  group.add(glassWalls);

  // Corner & mid-wall wrought-iron ribs + eave cornice + copper ridge finial
  const ribGeo = new THREE.BoxGeometry(0.085, 2.0, 0.085);
  [
    [-1.58, -1.38],
    [1.58, -1.38],
    [-1.58, 1.38],
    [1.58, 1.38],
    [0, -1.38],
    [0, 1.38],
    [-1.58, 0],
    [1.58, 0],
  ].forEach(([rx, rz]) => {
    const rib = new THREE.Mesh(ribGeo, ironMat);
    rib.position.set(rx, 1.4, rz);
    rib.castShadow = true;
    group.add(rib);
  });
  const eaveRing = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.08, 2.92), ironMat);
  eaveRing.position.y = 2.38;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 4), glassMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.92;
  const spireFinial = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.34, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xb87344, metalness: 0.88, roughness: 0.3 })
  );
  spireFinial.position.y = 3.6;
  group.add(eaveRing, roof, spireFinial);

  const interiorBed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.8), soilMat);
  interiorBed.position.y = 0.52;
  interiorBed.receiveShadow = true;
  const bedCurb = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 1.94), stoneMat);
  bedCurb.position.y = 0.49;
  group.add(bedCurb, interiorBed);

  // Self-growing blooms inside greenhouse (scaled 0..1.4 by stealth growth!)
  const bloomGroup = new THREE.Group();
  bloomGroup.position.y = 0.64;
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x456e40, roughness: 0.8 });
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc647e,
    emissive: 0x3b0f1b,
    emissiveIntensity: 0.06,
    roughness: 0.38,
    clearcoat: 0.25,
  });
  const bloomStemGeo = new THREE.CylinderGeometry(0.035, 0.055, 0.72, 8);
  const bloomHeadGeo = new THREE.SphereGeometry(0.16, 12, 10);
  for (let i = 0; i < 6; i++) {
    const bx = ((i % 3) - 1) * 0.62;
    const bz = i < 3 ? -0.35 : 0.35;
    const stem = new THREE.Mesh(bloomStemGeo, stemMat);
    stem.position.set(bx, 0.36, bz);
    const flower = new THREE.Mesh(bloomHeadGeo, petalMat);
    flower.position.set(bx, 0.75, bz);
    bloomGroup.add(stem, flower);
  }
  group.add(bloomGroup);

  return { group, bloomGroup };
}

/**
 * Elder Pukhlya's Workshop Cottage — Timber & wax walls, copper chimney pot + cowl,
 * beeswax 2200K amber candle window, and honey-jar porch shelf.
 */
export function createPukhlyaHouseGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.84,
  });
  const waxWallMat = new THREE.MeshStandardMaterial({
    color: 0xd9be8a,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.88,
  });
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xb86d3e,
    metalness: 0.88,
    roughness: 0.3,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const candleWinMat = new THREE.MeshStandardMaterial({
    color: 0xe6a149,
    emissive: 0xb55712,
    emissiveIntensity: 0.14,
    roughness: 0.35,
  });
  const honeyJarMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfa038,
    roughness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.34, 3.6), stoneMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  plinth.castShadow = true;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.45, 3.25), waxWallMat);
  walls.position.y = 1.56;
  walls.castShadow = true;
  walls.receiveShadow = true;

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.15, 1.75, 4),
    new THREE.MeshStandardMaterial({ color: 0x735134, normalMap: tex.woodNormal, roughness: 0.8 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.55;
  roof.castShadow = true;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.65, 0.12), woodMat);
  door.position.set(-0.68, 1.15, 1.66);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.18), woodMat);
  doorHeader.position.set(-0.68, 2.02, 1.68);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), copperMat);
  handle.position.set(-0.36, 1.1, 1.74);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.86, 0.12), woodMat);
  winFrame.position.set(0.82, 1.52, 1.65);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.66, 0.14), candleWinMat);
  winGlass.position.set(0.82, 1.52, 1.67);
  const winShelf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.28), woodMat);
  winShelf.position.set(0.82, 1.05, 1.74);
  for (let hj = -1; hj <= 1; hj++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.16, 10), honeyJarMat);
    jar.position.set(0.82 + hj * 0.24, 1.18, 1.76);
    g.add(jar);
  }

  const copperFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 12), copperMat);
  copperFlue.position.set(1.15, 3.7, -0.8);
  copperFlue.castShadow = true;
  const cowlCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 12), copperMat);
  cowlCap.position.set(1.15, 4.44, -0.8);

  g.add(plinth, walls, roof, door, doorHeader, handle, winFrame, winGlass, winShelf, copperFlue, cowlCap);
  return g;
}

/**
 * Barn / Workshop ("Сарай") — Aged timber siding, stone plinth, rust-patina hardware,
 * X-braced sliding double doors, and loft pulley gable beam.
 */
export function createBarnGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xb88b63,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.86,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    color: 0x785337,
    normalMap: tex.woodNormal,
    roughness: 0.85,
  });
  const patinaIronMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b3f2b,
    metalness: 0.72,
    roughness: 0.52,
    roughnessMap: tex.metalScratchRoughness,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x614438,
    normalMap: tex.woodNormal,
    roughness: 0.82,
  });
  const sunsetWinMat = new THREE.MeshStandardMaterial({
    color: 0xd9924c,
    emissive: 0x8a4514,
    emissiveIntensity: 0.12,
    roughness: 0.34,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.64, 0.28, 3.84), stoneMat);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 3.6), timberMat);
  base.position.y = 1.42;
  base.castShadow = true;
  base.receiveShadow = true;

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.45, 0);
  roofShape.lineTo(0, 1.55);
  roofShape.lineTo(2.45, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 3.9,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  roofGeo.center();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 3.44;
  roof.castShadow = true;

  const doubleDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.05, 0.12), timberMat);
  doubleDoor.position.set(0, 1.15, 1.83);
  const doorCenterSeam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.05, 0.15), trimWoodMat);
  doorCenterSeam.position.set(0, 1.15, 1.84);
  const diagGeo = new THREE.BoxGeometry(0.085, 1.82, 0.055);
  const strapGeo = new THREE.BoxGeometry(0.34, 0.07, 0.04);
  const latchGeo = new THREE.BoxGeometry(0.06, 0.16, 0.05);
  [-0.44, 0.44].forEach((dx) => {
    const diagA = new THREE.Mesh(diagGeo, trimWoodMat);
    diagA.position.set(dx, 1.15, 1.89);
    diagA.rotation.z = 0.38;
    const diagB = new THREE.Mesh(diagGeo, trimWoodMat);
    diagB.position.set(dx, 1.15, 1.89);
    diagB.rotation.z = -0.38;
    const strapTop = new THREE.Mesh(strapGeo, patinaIronMat);
    strapTop.position.set(dx < 0 ? -0.72 : 0.72, 1.78, 1.895);
    const strapBot = new THREE.Mesh(strapGeo, patinaIronMat);
    strapBot.position.set(dx < 0 ? -0.72 : 0.72, 0.52, 1.895);
    const latch = new THREE.Mesh(latchGeo, patinaIronMat);
    latch.position.set(dx < 0 ? -0.1 : 0.1, 1.12, 1.905);
    g.add(diagA, diagB, strapTop, strapBot, latch);
  });
  const doorBeam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.16), patinaIronMat);
  doorBeam.position.set(0, 2.22, 1.85);

  const loftWindow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.1), sunsetWinMat);
  loftWindow.position.set(0, 2.98, 1.88);
  const hoistBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.65), trimWoodMat);
  hoistBeam.position.set(0, 3.82, 2.12);
  const pulleyWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), patinaIronMat);
  pulleyWheel.rotation.z = Math.PI / 2;
  pulleyWheel.position.set(0, 3.66, 2.34);

  g.add(plinth, base, roof, doubleDoor, doorCenterSeam, doorBeam, loftWindow, hoistBeam, pulleyWheel);
  return g;
}

/**
 * Elderberry Bush occupying the empty meadow lawn between Hero's Farmhouse and Mila's Cottage
 * on Days 1–14, returning cleanly only in Ending B ("sweater").
 * Uses 2-tier THREE.LOD for close foliage/berries and distant billboarded/low-poly mound.
 */
export function createElderberryBush(tex: ProceduralTextureSet): THREE.LOD {
  const lod = new THREE.LOD();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x4b3828,
    normalMap: tex.woodNormal,
    roughness: 0.9,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x456e42,
    roughness: 0.86,
  });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x527d4b,
    roughness: 0.84,
  });
  const berryMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b1f40,
    roughness: 0.32,
    clearcoat: 0.55,
  });

  const hi = new THREE.Group();
  addContactShadow(hi, tex.contactShadow, 1.15);
  const stemGeo = new THREE.CylinderGeometry(0.032, 0.055, 0.72, 6);
  for (let si = 0; si < 4; si++) {
    const a = (si / 4) * Math.PI * 2 + 0.35;
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(Math.cos(a) * 0.16, 0.32, Math.sin(a) * 0.16);
    stem.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
    stem.castShadow = true;
    hi.add(stem);
  }
  const sharedMoundGeo = new THREE.DodecahedronGeometry(1, 1);
  const mounds: [number, number, number, number, boolean][] = [
    [0, 0.68, 0, 0.68, true],
    [-0.52, 0.48, 0.25, 0.52, false],
    [0.54, 0.5, -0.2, 0.54, false],
    [-0.18, 0.54, -0.5, 0.5, true],
    [0.24, 0.46, 0.5, 0.48, false],
    [0.08, 0.92, -0.06, 0.42, true],
  ];
  for (const [mx, my, mz, r, light] of mounds) {
    const m = new THREE.Mesh(sharedMoundGeo, light ? crownMat : leafMat);
    m.position.set(mx, my, mz);
    m.scale.set(1.06 * r, 0.88 * r, 1.02 * r);
    m.castShadow = true;
    m.receiveShadow = true;
    hi.add(m);
  }
  const umbelTwigGeo = new THREE.CylinderGeometry(0.012, 0.018, 0.22, 5);
  const leafSprigGeo = new THREE.ConeGeometry(0.12, 0.28, 5);
  const berryGeo = new THREE.SphereGeometry(0.072, 7, 7);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const bx = Math.cos(a) * 0.68;
    const by = 0.46 + (i % 3) * 0.2;
    const bz = Math.sin(a) * 0.64;
    const b = new THREE.Mesh(berryGeo, berryMat);
    b.position.set(bx, by, bz);
    hi.add(b);
    if (i % 2 === 0) {
      const twig = new THREE.Mesh(umbelTwigGeo, stemMat);
      twig.position.set(bx * 0.9, by + 0.08, bz * 0.9);
      twig.rotation.z = (i % 4 === 0 ? 1 : -1) * 0.45;
      hi.add(twig);
    } else {
      const sprig = new THREE.Mesh(leafSprigGeo, crownMat);
      sprig.position.set(bx * 1.04, by + 0.05, bz * 1.04);
      sprig.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6);
      hi.add(sprig);
    }
  }

  const lo = new THREE.Group();
  addContactShadow(lo, tex.contactShadow, 1.1);
  const loOffsets: [number, number, number, number][] = [
    [0, 0.62, 0, 0.72],
    [-0.45, 0.46, 0.2, 0.5],
    [0.46, 0.48, -0.18, 0.5],
  ];
  for (const [lx, ly, lz, lr] of loOffsets) {
    const loMound = new THREE.Mesh(sharedMoundGeo, leafMat);
    loMound.position.set(lx, ly, lz);
    loMound.scale.set(1.08 * lr, 0.86 * lr, 1.05 * lr);
    lo.add(loMound);
  }

  lod.addLevel(hi, 0);
  lod.addLevel(lo, 24);
  return lod;
}

export interface ThirdHouseRig {
  group: THREE.Group;
  silhouetteGroup: THREE.Group;
  waveArmPivot: THREE.Group;
  headPivot: THREE.Group;
}

/**
 * The Third House ("дом, которого нет на карте") —
 * 100% clone of Aunt Ro's Farmhouse palette & geometry, appearing Day 15+ where the bush grew.
 * Includes the warm-window knitting silhouette waving with a normal hand in Ending C.
 */
export function createThirdHouseGroup(tex: ProceduralTextureSet): ThirdHouseRig {
  const clone = createFarmhouseGroup(tex);
  clone.cellarDoor.visible = false;
  clone.cellarGlowStrip.visible = false;
  clone.cellarLight.intensity = 0;
  clone.chimneyShadowAnom.visible = false;
  clone.group.scale.setScalar(0.76);

  // Warm-lit window knitting silhouette (visible in Ending C waving a normal hand)
  const silhouetteGroup = new THREE.Group();
  silhouetteGroup.position.set(-1.85, 1.95, 2.38);
  silhouetteGroup.visible = false;

  const silMat = new THREE.MeshStandardMaterial({ color: 0x261812, roughness: 0.9 });
  const shawlMat = new THREE.MeshStandardMaterial({ color: 0x3b221a, roughness: 0.94 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.34, 6, 10), silMat);
  const shawl = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.24, 12), shawlMat);
  shawl.position.y = 0.14;

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.38;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 10), silMat);
  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), silMat);
  hairBun.position.set(0, 0.04, -0.14);
  headPivot.add(head, hairBun);

  // Resting left forearm holding wooden knitting needles & rose yarn strand
  const knitArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 4, 8), silMat);
  knitArm.position.set(-0.2, 0.04, 0.08);
  knitArm.rotation.set(-0.85, 0, -0.32);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xb68a5c, roughness: 0.5 });
  const needleGeo = new THREE.CylinderGeometry(0.006, 0.004, 0.28, 6);
  [-1, 1].forEach((ns) => {
    const needle = new THREE.Mesh(needleGeo, needleMat);
    needle.position.set(-0.14 + ns * 0.03, -0.02, 0.18);
    needle.rotation.set(0.55, 0, ns * 0.42);
    silhouetteGroup.add(needle);
  });
  const yarnSkein = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xc97387, roughness: 0.85 })
  );
  yarnSkein.position.set(-0.24, -0.22, 0.14);

  // Articulated waving right arm + five-silhouette normal hand
  const waveArmPivot = new THREE.Group();
  waveArmPivot.position.set(0.22, 0.16, 0.04);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.25, 4, 8), silMat);
  arm.position.y = 0.16;
  const handPalm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), silMat);
  handPalm.scale.set(0.85, 1.1, 0.55);
  handPalm.position.set(0, 0.34, 0);
  waveArmPivot.add(arm, handPalm);
  const waveFingerGeo = new THREE.CapsuleGeometry(0.01, 0.032, 4, 5);
  for (let wf = 0; wf < 4; wf++) {
    const finger = new THREE.Mesh(waveFingerGeo, silMat);
    finger.position.set(-0.026 + wf * 0.017, 0.388, 0);
    waveArmPivot.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.024, 4, 5), silMat);
  thumb.position.set(-0.044, 0.352, 0.01);
  thumb.rotation.z = 0.65;
  waveArmPivot.add(thumb);

  silhouetteGroup.add(torso, shawl, headPivot, knitArm, yarnSkein, waveArmPivot);
  clone.group.add(silhouetteGroup);

  return { group: clone.group, silhouetteGroup, waveArmPivot, headPivot };
}

export interface InteriorDioramaRig {
  group: THREE.Group;
  warmMainLight: THREE.PointLight;
  warmAccentLight: THREE.PointLight;
  wallMesh: THREE.Mesh;
  floorMesh: THREE.Mesh;
  tableGroup: THREE.Group;
  tableCups: THREE.Group[];
  propMap: Record<string, THREE.Object3D>;
  interactables: THREE.Object3D[];
  teacupMeshes: THREE.Mesh[];
  sockMeshes: THREE.Mesh[];
  nailMeshes: THREE.Mesh[];
  candleGroups: THREE.Group[];
  candleFlames: THREE.Mesh[];
  pantryDoorPivot: THREE.Group;
  basementLatchGroup: THREE.Group;
  curtainSilhouette: THREE.Mesh;
  chairSeatMesh: THREE.Mesh;
  chairParcelMesh: THREE.Mesh;
  milaHostMesh: THREE.Group;
  milaHostRig: MilaRig;
  kintsugiSeams: THREE.Mesh[];
}

/**
 * Live Warm-Lit 3D Interior Room Stage placed off-world at (0, -45, 0).
 * Strictly warm 2200K–2900K light sources — zero cold indoor lights anywhere!
 */
export function createInteriorDioramaGroup(tex: ProceduralTextureSet): InteriorDioramaRig {
  const group = new THREE.Group();
  group.position.set(0, -45, 0);
  group.visible = false;

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xc29e74,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.78,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe8d9be,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.9,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b462b,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.82,
  });
  const fabricRoseMat = new THREE.MeshPhysicalMaterial({
    color: 0xd98fa2,
    normalMap: tex.woolNormal,
    roughness: 0.88,
    sheen: 0.45,
  });
  const fabricHoneyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9b37c,
    normalMap: tex.woolNormal,
    roughness: 0.88,
    sheen: 0.4,
  });
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc27c44,
    metalness: 0.88,
    roughness: 0.28,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.65,
  });
  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7eee2,
    roughness: 0.22,
    clearcoat: 0.85,
  });

  // 1. Warm Room Shell + Wooden Baseboard Wainscoting & Braided Hearth Rug
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.2, 6.8), floorMat);
  floorMesh.position.y = -0.1;
  floorMesh.receiveShadow = true;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.8, 0.2), wallMat);
  backWall.position.set(0, 1.9, -3.3);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, 6.8), wallMat);
  leftWall.position.set(-3.8, 1.9, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, 6.8), wallMat);
  rightWall.position.set(3.8, 1.9, 0);

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.26, 0.08), trimWoodMat);
  backBaseboard.position.set(0, 0.13, -3.18);
  const sideBaseboardGeo = new THREE.BoxGeometry(0.08, 0.26, 6.6);
  const leftBaseboard = new THREE.Mesh(sideBaseboardGeo, trimWoodMat);
  leftBaseboard.position.set(-3.68, 0.13, 0);
  const rightBaseboard = new THREE.Mesh(sideBaseboardGeo, trimWoodMat);
  rightBaseboard.position.set(3.68, 0.13, 0);

  const hearthRug = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.74, 0.022, 28), fabricHoneyMat);
  hearthRug.position.set(0, 0.011, 0.25);
  hearthRug.receiveShadow = true;
  const rugBorder = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.028, 6, 32), fabricRoseMat);
  rugBorder.rotation.x = Math.PI / 2;
  rugBorder.position.set(0, 0.018, 0.25);

  const botanicalFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.045), trimWoodMat);
  botanicalFrame.position.set(-1.95, 2.38, -3.18);
  const botanicalMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d2, roughness: 0.88 });
  const botanicalPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.7), botanicalMat);
  botanicalPaper.position.set(-1.95, 2.38, -3.154);
  const botanicalSprig = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.36, 5),
    new THREE.MeshStandardMaterial({ color: 0x5c7f54, roughness: 0.85 })
  );
  botanicalSprig.position.set(-1.95, 2.36, -3.14);

  group.add(
    floorMesh,
    backWall,
    leftWall,
    rightWall,
    backBaseboard,
    leftBaseboard,
    rightBaseboard,
    hearthRug,
    rugBorder,
    botanicalFrame,
    botanicalPaper,
    botanicalSprig
  );

  // Strictly Warm Interior Lights (2200K–2900K)
  const warmMainLight = new THREE.PointLight(0xffcf8f, 3.35, 16, 1.4);
  warmMainLight.position.set(0, 3.1, 0.6);
  const warmAccentLight = new THREE.PointLight(0xffb45c, 1.72, 10, 1.55);
  warmAccentLight.position.set(-1.8, 1.9, -1.6);
  group.add(warmMainLight, warmAccentLight);

  const propMap: Record<string, THREE.Object3D> = {};
  const interactables: THREE.Object3D[] = [];
  const registerProp = (id: string, obj: THREE.Object3D) => {
    propMap[id] = obj;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.interiorItemId = id;
        interactables.push(child);
      }
    });
    group.add(obj);
  };

  // Stove + Copper Kettle (crafted oven trim + burner trivet + spout + lid knob + handle)
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-2.35, 0, -2.35);
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.95, 0.9), new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.72 }));
  stove.position.y = 0.475;
  const cooktop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.96), new THREE.MeshStandardMaterial({ color: 0x262120, roughness: 0.52, metalness: 0.35 }));
  cooktop.position.y = 0.96;
  const burnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 18), new THREE.MeshStandardMaterial({ color: 0x1e1a1a, roughness: 0.45, metalness: 0.6 }));
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.set(0, 0.995, 0.08);
  const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.04), new THREE.MeshStandardMaterial({ color: 0x524844, roughness: 0.6 }));
  ovenDoor.position.set(0, 0.42, 0.45);
  const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.05), copperMat);
  ovenHandle.position.set(0, 0.6, 0.48);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), copperMat);
  kettle.position.set(0, 1.18, 0.08);
  const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16, Math.PI), copperMat);
  kettleHandle.position.set(0, 1.34, 0.08);
  const kettleSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.24, 8), copperMat);
  kettleSpout.position.set(0.19, 1.24, 0.08);
  kettleSpout.rotation.z = -0.68;
  const kettleKnob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), trimWoodMat);
  kettleKnob.position.set(0, 1.4, 0.08);
  kettleGroup.add(stove, cooktop, burnerRing, ovenDoor, ovenHandle, kettle, kettleHandle, kettleSpout, kettleKnob);
  registerProp('kettle', kettleGroup);

  // Armchair (turned wooden legs + rolled padded armrests + folded ribbon parcel)
  const armchairGroup = new THREE.Group();
  armchairGroup.position.set(1.85, 0, -1.65);
  armchairGroup.rotation.y = -0.45;
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.9), fabricHoneyMat);
  chairSeat.position.y = 0.28;
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.22), fabricHoneyMat);
  chairBack.position.set(0, 0.72, -0.35);
  const chairArmGeo = new THREE.CapsuleGeometry(0.11, 0.56, 6, 8);
  const chairLegGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.14, 8);
  [-0.43, 0.43].forEach((ax) => {
    const armRoll = new THREE.Mesh(chairArmGeo, fabricHoneyMat);
    armRoll.rotation.x = Math.PI / 2;
    armRoll.position.set(ax, 0.48, 0.02);
    armchairGroup.add(armRoll);
    [-0.36, 0.36].forEach((az) => {
      const cLeg = new THREE.Mesh(chairLegGeo, trimWoodMat);
      cLeg.position.set(ax * 0.86, 0.07, az);
      armchairGroup.add(cLeg);
    });
  });
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.38), fabricRoseMat);
  parcel.position.set(0, 0.54, 0.05);
  armchairGroup.add(chairSeat, chairBack, parcel);
  registerProp('armchair', armchairGroup);

  // Center Table (Teas / Album / Third House 2 Teas)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0, 0.25);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.09, 24), trimWoodMat);
  tableTop.position.y = 0.76;
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.76, 12), trimWoodMat);
  tableLeg.position.y = 0.38;
  tableGroup.add(tableTop, tableLeg);

  const tableCups: THREE.Group[] = [];
  const teaMat = new THREE.MeshStandardMaterial({ color: 0x874524, roughness: 0.2 });
  [-0.24, 0.24].forEach((cx, ci) => {
    const cupRig = new THREE.Group();
    cupRig.position.set(cx, 0.81, ci === 0 ? -0.06 : 0.08);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.02, 14), porcelainMat);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.1, 14), porcelainMat);
    mug.position.y = 0.06;
    const teaTop = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), teaMat);
    teaTop.rotation.x = -Math.PI / 2;
    teaTop.position.y = 0.105;
    cupRig.add(saucer, mug, teaTop);
    tableGroup.add(cupRig);
    tableCups.push(cupRig);
  });
  registerProp('cellar_table', tableGroup);

  // Calendar on back wall (wooden top hanger, brass tack, month header, ruled grid lines & crossed day)
  const calendarGroup = new THREE.Group();
  calendarGroup.position.set(-0.65, 1.95, -3.14);
  const calBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.03), trimWoodMat);
  const calPaper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.04), porcelainMat);
  calPaper.position.y = -0.02;
  const calHeader = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.045), fabricRoseMat);
  calHeader.position.set(0, 0.25, 0.005);
  const calHanger = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.055, 0.06), trimWoodMat);
  calHanger.position.set(0, 0.35, 0.01);
  const calPin = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), copperMat);
  calPin.position.set(0, 0.37, 0.04);
  const calCross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), new THREE.MeshBasicMaterial({ color: 0x9e3535 }));
  calCross.position.set(0.14, -0.14, 0.02);
  calendarGroup.add(calBack, calPaper, calHeader, calHanger, calPin, calCross);
  registerProp('calendar', calendarGroup);

  // Knitting Basket with Skeins
  const basketGroup = new THREE.Group();
  basketGroup.position.set(1.15, 0, -0.8);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.38, 16), fabricHoneyMat);
  basket.position.y = 0.19;
  const skein1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), fabricRoseMat);
  skein1.position.set(-0.08, 0.38, 0.04);
  const skein2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc27b94, roughness: 0.85 }));
  skein2.position.set(0.1, 0.36, -0.04);
  basketGroup.add(basket, skein1, skein2);
  registerProp('knitting_basket', basketGroup);

  // Kitchen Window & Lace Curtains + Mullions + Yard Backdrop
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0.95, 1.95, -3.14);
  const winBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.12),
    new THREE.MeshBasicMaterial({ color: 0x98b58b })
  );
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 1.02),
    new THREE.MeshBasicMaterial({ color: 0xf5dcb0, transparent: true, opacity: 0.58 })
  );
  winGlow.position.z = 0.01;
  const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.06), trimWoodMat);
  winFrameTop.position.set(0, 0.56, 0.02);
  const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 0.12), trimWoodMat);
  winFrameBot.position.set(0, -0.56, 0.03);
  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.08, 0.05), trimWoodMat);
  winMullionV.position.z = 0.02;
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.05), trimWoodMat);
  winMullionH.position.z = 0.02;
  const curtainSilhouette = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.45, 6, 8),
    new THREE.MeshBasicMaterial({ color: 0x3b241d, transparent: true, opacity: 0.65 })
  );
  curtainSilhouette.position.set(0.28, -0.1, 0.04);
  curtainSilhouette.visible = false;
  windowGroup.add(winBack, winGlow, winFrameTop, winFrameBot, winMullionV, winMullionH, curtainSilhouette);
  registerProp('kitchen_window', windowGroup);

  // Pantry / Bedroom Door (Right wall, cracked open a hand's width Day 19+ & Third House)
  const pantryDoorPivot = new THREE.Group();
  pantryDoorPivot.position.set(3.62, 0, -1.6);
  const pantryFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 1.05), trimWoodMat);
  pantryFrame.position.y = 1.125;
  const pantryKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), copperMat);
  pantryKnob.position.set(-0.09, 1.05, 0.36);
  pantryDoorPivot.add(pantryFrame, pantryKnob);
  registerProp('pantry_door', pantryDoorPivot);

  // Mila Teacup Shelf (24 or 25 teacups + carved shelf corbel brackets)
  const cupsGroup = new THREE.Group();
  cupsGroup.position.set(-1.95, 1.45, -3.08);
  const cupBoard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.42), trimWoodMat);
  cupsGroup.add(cupBoard);
  const corbelGeo = new THREE.BoxGeometry(0.08, 0.24, 0.26);
  [-0.85, 0.85].forEach((cx) => {
    const corbel = new THREE.Mesh(corbelGeo, trimWoodMat);
    corbel.position.set(cx, -0.14, -0.05);
    corbel.rotation.x = 0.25;
    cupsGroup.add(corbel);
  });
  const teacupMeshes: THREE.Mesh[] = [];
  const sharedCupGeo = new THREE.CylinderGeometry(0.055, 0.042, 0.085, 10);
  const dustyCupMat = new THREE.MeshStandardMaterial({ color: 0xded3c5, roughness: 0.75 });
  for (let i = 0; i < 25; i++) {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const cup = new THREE.Mesh(
      sharedCupGeo,
      i === 24 ? dustyCupMat : porcelainMat
    );
    cup.position.set(-0.92 + col * 0.22, 0.08 + row * 0.22, 0.02);
    cupsGroup.add(cup);
    teacupMeshes.push(cup);
  }
  registerProp('teacups', cupsGroup);

  // Mila Basement Door with Latch ON THE OUTSIDE
  const basementLatchGroup = new THREE.Group();
  basementLatchGroup.position.set(-3.62, 0, -0.4);
  const bDoor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 1.05), trimWoodMat);
  bDoor.position.y = 1.075;
  const bLatch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.34), copperMat);
  bLatch.position.set(0.11, 1.12, 0);
  basementLatchGroup.add(bDoor, bLatch);
  registerProp('basement_door', basementLatchGroup);

  // Smiling Host Figure for Mila inside her cottage (full articulated rig!)
  const milaHostRig = createMilaModel(tex);
  const milaHostMesh = milaHostRig.group;
  milaHostMesh.position.set(0.85, 0, 0.9);
  milaHostMesh.rotation.y = -0.3;
  group.add(milaHostMesh);

  // Cellar / Honey Shelves (placed at left rear so Warm Chair on the right never blocks it!)
  const shelvesGroup = new THREE.Group();
  shelvesGroup.position.set(-2.05, 0, -2.55);
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.15, 0.55), trimWoodMat);
  shelfFrame.position.y = 1.075;
  shelvesGroup.add(shelfFrame);
  const sockMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 21; i++) {
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.16), i % 3 === 0 ? fabricRoseMat : fabricHoneyMat);
    sock.position.set(-0.75 + (i % 7) * 0.24, 0.35 + Math.floor(i / 7) * 0.42, 0.3);
    shelvesGroup.add(sock);
    sockMeshes.push(sock);
  }
  registerProp('cellar_shelves', shelvesGroup);

  // Full Beeswax Candles resting on center table / bench (NO floating orphan flames!)
  const candleGroups: THREE.Group[] = [];
  const candleFlames: THREE.Mesh[] = [];
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4dca4, roughness: 0.55 });
  for (let c = 0; c < 3; c++) {
    const cRig = new THREE.Group();
    cRig.position.set(-0.42 + c * 0.42, 0.805, -0.32);
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.025, 10), copperMat);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.18 - c * 0.02, 10), waxMat);
    wax.position.y = 0.09;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.085, 8),
      new THREE.MeshBasicMaterial({ color: 0xffb347 })
    );
    flame.position.y = 0.215 - c * 0.02;
    cRig.add(holder, wax, flame);
    tableGroup.add(cRig);
    candleGroups.push(cRig);
    candleFlames.push(flame);
  }

  const nailMeshes: THREE.Mesh[] = [];
  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0, -2.25);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 0.9), trimWoodMat);
  benchTop.position.y = 0.43;
  benchGroup.add(benchTop);
  for (let n = 0; n < 33; n++) {
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.16, 6), copperMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(-0.8 + (n % 11) * 0.14, 0.9, -0.25 + Math.floor(n / 11) * 0.16);
    benchGroup.add(nail);
    nailMeshes.push(nail);
  }
  registerProp('nails_shelf', benchGroup);

  // Coop Perches (7 perches; 6th visibly shorter!)
  const perchesGroup = new THREE.Group();
  perchesGroup.position.set(-2.2, 0, -2.2);
  for (let p = 0; p < 7; p++) {
    const len = p === 5 ? 0.95 : 1.55; // 6th perch is shorter!
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 8), trimWoodMat);
    perch.rotation.z = Math.PI / 2;
    perch.position.set(0, 0.45 + (p % 3) * 0.38, p * 0.42);
    perchesGroup.add(perch);
  }
  registerProp('perch_sixth', perchesGroup);

  // Greenhouse Pink Seedlings Beds
  const ghBedGroup = new THREE.Group();
  ghBedGroup.position.set(0, 0, -0.5);
  const bedBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 1.4), trimWoodMat);
  bedBox.position.y = 0.26;
  ghBedGroup.add(bedBox);
  for (let s = 0; s < 6; s++) {
    const shoot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), fabricRoseMat);
    shoot.position.set(-1.2 + s * 0.48, 0.72, (s % 2 === 0 ? -0.25 : 0.25));
    ghBedGroup.add(shoot);
  }
  registerProp('pink_seedlings', ghBedGroup);

  // Expansion 3 Prop: Porcelain Kintsugi Mask resting on velvet cushion & turned oak pedestal with 3 progressive gold seams
  const kintsugiGroup = new THREE.Group();
  kintsugiGroup.position.set(1.65, 0, 0.35);
  const pedestalGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.26, 0.06),
      new THREE.Vector2(0.11, 0.13),
      new THREE.Vector2(0.08, 0.42),
      new THREE.Vector2(0.115, 0.64),
      new THREE.Vector2(0.095, 0.72),
      new THREE.Vector2(0.32, 0.78),
      new THREE.Vector2(0.32, 0.82),
      new THREE.Vector2(0.0, 0.82),
    ],
    20
  );
  const kPedestal = new THREE.Mesh(pedestalGeo, trimWoodMat);
  kPedestal.castShadow = true;
  kPedestal.receiveShadow = true;
  const kCushion = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.27, 0.045),
        new THREE.Vector2(0.22, 0.095),
        new THREE.Vector2(0.0, 0.11),
      ],
      18
    ),
    fabricRoseMat
  );
  kCushion.position.y = 0.82;
  const kCushionPiping = new THREE.Mesh(
    new THREE.TorusGeometry(0.258, 0.011, 6, 22),
    fabricHoneyMat
  );
  kCushionPiping.rotation.x = Math.PI / 2;
  kCushionPiping.position.y = 0.865;

  // Curved brass display easel + contoured oval porcelain smiling mask
  const maskAssembly = new THREE.Group();
  maskAssembly.position.set(0, 1.03, 0.01);
  maskAssembly.rotation.x = -0.38;
  const cradleWire = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.11, -0.14, -0.05),
        new THREE.Vector3(-0.08, 0.02, -0.08),
        new THREE.Vector3(0.08, 0.02, -0.08),
        new THREE.Vector3(0.11, -0.14, -0.05),
      ]),
      14,
      0.009,
      6,
      false
    ),
    copperMat
  );
  const kMaskShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.182, 22, 18, 0, Math.PI),
    porcelainMat
  );
  kMaskShell.scale.set(0.94, 1.04, 0.44);
  const kMaskRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.172, 0.012, 8, 24),
    porcelainMat
  );
  kMaskRim.scale.set(0.94, 1.04, 1);
  const kNoseBridge = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.05, 0.076),
        new THREE.Vector3(0, 0.0, 0.092),
        new THREE.Vector3(0, -0.03, 0.088),
      ]),
      8,
      0.011,
      6,
      false
    ),
    porcelainMat
  );
  const maskEyeMat = new THREE.MeshStandardMaterial({ color: 0x2b1d17, roughness: 0.45 });
  const maskBlushMat = new THREE.MeshStandardMaterial({ color: 0xe2958c, roughness: 0.7 });
  const maskEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), maskEyeMat);
  maskEyeL.scale.set(1.3, 0.62, 0.4);
  maskEyeL.position.set(-0.058, 0.035, 0.076);
  const maskEyeR = maskEyeL.clone();
  maskEyeR.position.x = 0.058;
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), maskBlushMat);
  cheekL.scale.set(1.25, 0.75, 0.25);
  cheekL.position.set(-0.086, -0.015, 0.068);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.086;
  const smileArc = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.044, -0.064, 0.07),
        new THREE.Vector3(0, -0.082, 0.082),
        new THREE.Vector3(0.044, -0.064, 0.07),
      ]),
      10,
      0.007,
      6,
      false
    ),
    maskEyeMat
  );

  // 3 distinct organic kintsugi gold repair veins toggled by simState.milaMaskSeams
  const goldKintsugiMat = new THREE.MeshStandardMaterial({
    color: 0xf0c75e,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x6b4b10,
    emissiveIntensity: 0.3,
  });
  const seamCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.155, 0.046),
      new THREE.Vector3(-0.048, 0.095, 0.074),
      new THREE.Vector3(-0.10, 0.05, 0.068),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.028, 0.015, 0.085),
      new THREE.Vector3(0.078, -0.015, 0.076),
      new THREE.Vector3(0.13, -0.05, 0.048),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.082, -0.085, 0.058),
      new THREE.Vector3(-0.01, -0.118, 0.07),
      new THREE.Vector3(0.065, -0.145, 0.048),
    ]),
  ];
  const kintsugiSeams = seamCurves.map((curve) => {
    const seamMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0068, 6, false), goldKintsugiMat);
    maskAssembly.add(seamMesh);
    return seamMesh;
  });

  maskAssembly.add(cradleWire, kMaskShell, kMaskRim, kNoseBridge, maskEyeL, maskEyeR, cheekL, cheekR, smileArc);
  kintsugiGroup.add(kPedestal, kCushion, kCushionPiping, maskAssembly);
  registerProp('kintsugi_mask', kintsugiGroup);

  // Expansion 1 Prop: Lower Apiaries Post Office Pigeonholes, Archival Ledger & Wool Balance Counter
  const postLedgerGroup = new THREE.Group();
  postLedgerGroup.position.set(0.72, 0, -2.42);
  const darkBronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0x423328,
    metalness: 0.78,
    roughness: 0.36,
  });
  const parchmentMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.86 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x7c573a, roughness: 0.58 });

  // Tall rear pigeonhole cabinet with molded cornice
  const postCabinet = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.05, 0.42), trimWoodMat);
  postCabinet.position.y = 1.025;
  const postCornice = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.11, 0.52), trimWoodMat);
  postCornice.position.y = 2.08;
  postLedgerGroup.add(postCabinet, postCornice);

  // 12 recessed cubbies (3x4) with beveled divider trim & 12 sorted envelopes
  for (let py = 0; py < 3; py++) {
    for (let px = 0; px < 4; px++) {
      const cx = -0.84 + px * 0.56;
      const cy = 0.72 + py * 0.44;
      const cubbyBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.06), fabricHoneyMat);
      cubbyBack.position.set(cx, cy, 0.21);
      const labelBrass = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.03), copperMat);
      labelBrass.position.set(cx, cy - 0.18, 0.24);
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.04), parchmentMat);
      env.position.set(cx + ((px % 2 === 0 ? -1 : 1) * 0.025), cy - 0.01, 0.255);
      env.rotation.z = ((px + py) % 3 - 1) * 0.06;
      const waxDot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8), fabricRoseMat);
      waxDot.rotation.x = Math.PI / 2;
      waxDot.position.set(cx + ((px % 2 === 0 ? -1 : 1) * 0.025), cy - 0.01, 0.28);
      postLedgerGroup.add(cubbyBack, labelBrass, env, waxDot);
    }
  }

  // Dedicated paneled sorting counter directly in front of the cabinet
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 0.58), trimWoodMat);
  counterBody.position.set(0, 0.39, 0.68);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.065, 0.68), counterTopMat);
  counterTop.position.set(0, 0.81, 0.68);
  postLedgerGroup.add(counterBody, counterTop);

  // Open 1994 Timetable Ledger on left counter side
  const ledgerCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.42), fabricRoseMat);
  ledgerCover.position.set(-0.62, 0.86, 0.68);
  ledgerCover.rotation.y = 0.08;
  const ledgerPageL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.38), parchmentMat);
  ledgerPageL.position.set(-0.74, 0.885, 0.67);
  ledgerPageL.rotation.set(0, 0.08, 0.05);
  const ledgerPageR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.38), parchmentMat);
  ledgerPageR.position.set(-0.5, 0.885, 0.69);
  ledgerPageR.rotation.set(0, 0.08, -0.05);
  postLedgerGroup.add(ledgerCover, ledgerPageL, ledgerPageR);

  // Brass Wool Balance Scale (turned pedestal + beam + twin copper pans) at center counter
  const scaleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.05, 12), darkBronzeMat);
  scaleBase.position.set(0.04, 0.865, 0.62);
  const scaleMast = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.38, 8), copperMat);
  scaleMast.position.set(0.04, 1.07, 0.62);
  const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.02), copperMat);
  scaleBeam.position.set(0.04, 1.24, 0.62);
  scaleBeam.rotation.z = -0.07;
  [-0.2, 0.2].forEach((sx, si) => {
    const panY = si === 0 ? 1.03 : 1.06;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.18, 5), darkBronzeMat);
    cord.position.set(0.04 + sx, panY + 0.1, 0.62);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 0.025, 12), copperMat);
    pan.position.set(0.04 + sx, panY, 0.62);
    postLedgerGroup.add(cord, pan);
  });
  postLedgerGroup.add(scaleBase, scaleMast, scaleBeam);

  // Turned Rosewax Stamp, sealed deed envelope & crimson wax puck resting cleanly ON counter
  const stampedLetter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.22), parchmentMat);
  stampedLetter.position.set(0.66, 0.855, 0.72);
  stampedLetter.rotation.y = -0.18;
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.026, 12), fabricRoseMat);
  waxSeal.position.set(0.68, 0.878, 0.73);
  const stampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.032, 12), copperMat);
  stampBase.position.set(0.88, 0.86, 0.62);
  const stampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.015, 0.11, 10), trimWoodMat);
  stampHandle.position.set(0.88, 0.93, 0.62);
  postLedgerGroup.add(stampedLetter, waxSeal, stampBase, stampHandle);
  registerProp('post_ledger', postLedgerGroup);

  // Expansion 4 Prop: Underground Root Gallery Arches, 7-Feather Nest & Solstice Lantern
  const rootArchesGroup = new THREE.Group();
  rootArchesGroup.position.set(0, 0, -1.2);
  const rootTimberMat = new THREE.MeshStandardMaterial({
    color: 0x543824,
    normalMap: tex.woodNormal,
    roughness: 0.9,
  });
  const rootBarkDarkMat = new THREE.MeshStandardMaterial({
    color: 0x3a2417,
    normalMap: tex.woodNormal,
    roughness: 0.94,
  });
  const rootMossMat = new THREE.MeshStandardMaterial({ color: 0x4f643e, roughness: 0.92 });
  const amberCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffc670,
    emissive: 0xff9230,
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });

  // Gnarled cathedral root arches anchored on flared root buttresses + spiraling tendril vines + knotted apex keystone
  const buttressGeo = new THREE.CylinderGeometry(0.14, 0.28, 0.42, 7);
  const keystoneKnotGeo = new THREE.DodecahedronGeometry(0.18, 1);
  const keystoneRingGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 12);
  for (let ar = -1; ar <= 1; ar++) {
    const span = 2.18 - Math.abs(ar) * 0.24;
    const crownY = 2.48 - Math.abs(ar) * 0.16;
    const zBase = ar * 1.15;

    [-1, 1].forEach((side) => {
      const bx = side * span;
      const buttress = new THREE.Mesh(buttressGeo, rootBarkDarkMat);
      buttress.position.set(bx, 0.18, zBase);
      buttress.rotation.z = side * 0.18;
      rootArchesGroup.add(buttress);

      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.04, zBase),
        new THREE.Vector3(bx * 0.92, crownY * 0.38, zBase + side * 0.1),
        new THREE.Vector3(bx * 0.52, crownY * 0.84, zBase - side * 0.06),
        new THREE.Vector3(0, crownY, zBase),
      ]);
      const mainRoot = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 18, 0.132, 8, false), rootTimberMat);
      rootArchesGroup.add(mainRoot);

      const tendrilCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx * 0.96, 0.06, zBase - side * 0.14),
        new THREE.Vector3(bx * 0.84, crownY * 0.46, zBase + side * 0.18),
        new THREE.Vector3(bx * 0.44, crownY * 0.86, zBase - side * 0.14),
        new THREE.Vector3(-side * 0.1, crownY * 0.98, zBase + side * 0.04),
      ]);
      const tendrilRoot = new THREE.Mesh(new THREE.TubeGeometry(tendrilCurve, 16, 0.052, 6, false), rootBarkDarkMat);
      rootArchesGroup.add(tendrilRoot);
    });

    const apexKnot = new THREE.Mesh(keystoneKnotGeo, rootTimberMat);
    apexKnot.scale.set(1.25, 0.88, 1.05);
    apexKnot.position.set(0, crownY, zBase);
    const apexRing = new THREE.Mesh(keystoneRingGeo, rootBarkDarkMat);
    apexRing.position.set(0, crownY - 0.02, zBase);
    apexRing.rotation.y = Math.PI / 2;
    rootArchesGroup.add(apexKnot, apexRing);
  }

  // Braided moss-and-twig 7-Feather Nest resting cleanly on the root floor
  const nestBase = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.1, 18), rootMossMat);
  nestBase.position.set(-0.95, 0.05, 0.35);
  const nestHollow = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.08, 16), rootBarkDarkMat);
  nestHollow.position.set(-0.95, 0.09, 0.35);
  const nestRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.105, 8, 22), fabricHoneyMat);
  nestRing.rotation.x = Math.PI / 2;
  nestRing.position.set(-0.95, 0.14, 0.35);
  const nestBraidOuter = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.055, 7, 22), rootTimberMat);
  nestBraidOuter.rotation.x = Math.PI / 2;
  nestBraidOuter.position.set(-0.95, 0.19, 0.35);
  const nestBraidInner = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.048, 7, 20), rootBarkDarkMat);
  nestBraidInner.rotation.x = Math.PI / 2;
  nestBraidInner.position.set(-0.95, 0.17, 0.35);
  rootArchesGroup.add(nestBase, nestHollow, nestRing, nestBraidOuter, nestBraidInner);

  // 7 sculpted feather vanes with central quill shafts (the 7th in distinct rose-gold wool tint)
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.quadraticCurveTo(0.068, 0.13, 0.044, 0.28);
  featherShape.quadraticCurveTo(0, 0.35, 0, 0.36);
  featherShape.quadraticCurveTo(0, 0.35, -0.044, 0.28);
  featherShape.quadraticCurveTo(-0.068, 0.13, 0, 0);
  const featherVaneGeo = new THREE.ExtrudeGeometry(featherShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.005,
    bevelThickness: 0.005,
  });
  featherVaneGeo.center();
  const quillGeo = new THREE.CylinderGeometry(0.006, 0.009, 0.3, 5);
  for (let f = 0; f < 7; f++) {
    const featherGroup = new THREE.Group();
    const vane = new THREE.Mesh(featherVaneGeo, f === 6 ? fabricRoseMat : porcelainMat);
    vane.position.y = 0.03;
    const quill = new THREE.Mesh(quillGeo, f === 6 ? copperMat : trimWoodMat);
    quill.position.y = 0.01;
    featherGroup.add(vane, quill);
    const fa = (f / 7) * Math.PI * 2;
    featherGroup.position.set(-0.95 + Math.cos(fa) * 0.26, 0.26, 0.35 + Math.sin(fa) * 0.26);
    featherGroup.rotation.y = -fa + Math.PI / 2;
    featherGroup.rotation.z = 0.38 + (f === 6 ? -0.14 : 0);
    featherGroup.rotation.x = 0.24;
    rootArchesGroup.add(featherGroup);
  }

  // Grounded tripartite spiraling root cradle holding the glowing amber Seed Heart
  const seedBaseX = 0.95;
  const seedBaseZ = 0.15;
  const seedPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.12, 10), rootBarkDarkMat);
  seedPlinth.position.set(seedBaseX, 0.06, seedBaseZ);
  rootArchesGroup.add(seedPlinth);
  for (let sr = 0; sr < 3; sr++) {
    const a0 = (sr / 3) * Math.PI * 2;
    const a1 = a0 + 0.85;
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(seedBaseX + Math.cos(a0) * 0.34, 0.06, seedBaseZ + Math.sin(a0) * 0.34),
      new THREE.Vector3(seedBaseX + Math.cos(a0 + 0.45) * 0.18, 0.45, seedBaseZ + Math.sin(a0 + 0.45) * 0.18),
      new THREE.Vector3(seedBaseX + Math.cos(a1) * 0.3, 0.82, seedBaseZ + Math.sin(a1) * 0.3),
      new THREE.Vector3(seedBaseX + Math.cos(a1 + 0.3) * 0.14, 1.06, seedBaseZ + Math.sin(a1 + 0.3) * 0.14),
    ]);
    const cradleRoot = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 14, 0.044, 6, false), rootTimberMat);
    rootArchesGroup.add(cradleRoot);
  }
  const seedHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), amberCoreMat);
  seedHeart.scale.set(0.95, 1.24, 0.95);
  seedHeart.position.set(seedBaseX, 0.88, seedBaseZ);
  const seedHalo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.016, 6, 20), copperMat);
  seedHalo.rotation.x = Math.PI / 2 - 0.25;
  seedHalo.position.set(seedBaseX, 0.88, seedBaseZ);
  rootArchesGroup.add(seedHeart, seedHalo);

  // Turned pedestal & wrought-bronze Solstice Lantern
  const solsticePedestal = new THREE.Group();
  solsticePedestal.position.set(0, 0, 0.65);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 12), rootBarkDarkMat);
  pedBase.position.y = 0.06;
  const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 0.56, 12), trimWoodMat);
  pedShaft.position.y = 0.4;
  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.08, 12), darkBronzeMat);
  pedCap.position.y = 0.72;
  solsticePedestal.add(pedBase, pedShaft, pedCap);

  const solsticeLantern = new THREE.Group();
  solsticeLantern.position.set(0, 0.76, 0.65);
  const lanternFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.05, 8), darkBronzeMat);
  lanternFoot.position.y = 0.025;
  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.34, 8), amberCoreMat);
  lanternCore.position.y = 0.22;
  const lanternTopRing = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 8), darkBronzeMat);
  lanternTopRing.position.y = 0.41;
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.14, 8), copperMat);
  lanternCap.position.y = 0.505;
  const lanternLoop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12), copperMat);
  lanternLoop.position.y = 0.6;
  solsticeLantern.add(lanternFoot, lanternCore, lanternTopRing, lanternCap, lanternLoop);
  const strutGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.38, 6);
  for (let ls = 0; ls < 4; ls++) {
    const la = (ls / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, darkBronzeMat);
    strut.position.set(Math.cos(la) * 0.175, 0.22, Math.sin(la) * 0.175);
    solsticeLantern.add(strut);
  }

  rootArchesGroup.add(solsticePedestal, solsticeLantern);
  registerProp('root_arches', rootArchesGroup);

  return {
    group,
    warmMainLight,
    warmAccentLight,
    wallMesh: backWall,
    floorMesh,
    tableGroup,
    tableCups,
    propMap,
    interactables,
    teacupMeshes,
    sockMeshes,
    nailMeshes,
    candleGroups,
    candleFlames,
    pantryDoorPivot,
    basementLatchGroup,
    curtainSilhouette,
    chairSeatMesh: chairSeat,
    chairParcelMesh: parcel,
    milaHostMesh,
    milaHostRig,
    kintsugiSeams,
  };
}

/**
 * Reserve #5: Cedar 3-Frame Honeycomb Inspection Rack beside Elder Pukhlya's wooden skeps.
 */
export function createApiaryRackGroup(tex: ProceduralTextureSet): THREE.Group {
  const rack = new THREE.Group();
  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.78,
  });
  const waxCombMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ad3e,
    roughness: 0.34,
    clearcoat: 0.42,
    sheen: 0.35,
  });
  const brassLugMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a448,
    metalness: 0.85,
    roughness: 0.28,
  });
  const legGeo = new THREE.BoxGeometry(0.08, 0.92, 0.08);
  const footGeo = new THREE.BoxGeometry(0.14, 0.06, 0.38);
  const pegGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6);
  [-0.42, 0.42].forEach((px) => {
    const leg = new THREE.Mesh(legGeo, cedarMat);
    leg.position.set(px, 0.46, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    const foot = new THREE.Mesh(footGeo, cedarMat);
    foot.position.set(px, 0.03, 0);
    foot.castShadow = true;
    const peg = new THREE.Mesh(pegGeo, brassLugMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(px, 0.86, 0);
    rack.add(leg, foot, peg);
  });
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.16), cedarMat);
  topRail.position.set(0, 0.9, 0);
  topRail.castShadow = true;
  const crossTie = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.05), cedarMat);
  crossTie.position.set(0, 0.28, 0);
  rack.add(topRail, crossTie);

  const frameWoodGeo = new THREE.BoxGeometry(0.2, 0.42, 0.055);
  const waxSheetGeo = new THREE.BoxGeometry(0.16, 0.34, 0.065);
  const earLugGeo = new THREE.BoxGeometry(0.24, 0.03, 0.075);
  for (let f = -1; f <= 1; f++) {
    const fx = f * 0.25;
    const frameWood = new THREE.Mesh(frameWoodGeo, cedarMat);
    frameWood.position.set(fx, 0.68, 0);
    frameWood.castShadow = true;
    const earLug = new THREE.Mesh(earLugGeo, brassLugMat);
    earLug.position.set(fx, 0.89, 0);
    const waxSheet = new THREE.Mesh(waxSheetGeo, waxCombMat);
    waxSheet.position.set(fx, 0.68, 0);
    rack.add(frameWood, earLug, waxSheet);
  }
  return rack;
}

export interface SparringTargetRig {
  group: THREE.Group;
  pivotGroup: THREE.Group;
  secondaryPivot: THREE.Group;
  hitCenterY: number;
  hitRadius: number;
  flashMaterials: THREE.MeshStandardMaterial[];
}

/**
 * Western Meadow Sparring Scarecrow (composite wood + burlap straw + brass ring target)
 * Reacts physically to KeyQ seed slingshot & KeyR fencing cane lunge with HitStop + Shake + Sparks.
 */
export function createSparringScarecrowGroup(tex: ProceduralTextureSet): SparringTargetRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.95);

  const postMat = new THREE.MeshStandardMaterial({
    color: 0x7b5638,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.88,
  });
  const burlapMat = new THREE.MeshStandardMaterial({
    color: 0xd5b17a,
    map: tex.strawColor,
    normalMap: tex.strawNormal,
    roughness: 0.92,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: 0xb64b5a,
    map: tex.woolColor,
    roughness: 0.86,
  });
  const brassTargetMat = new THREE.MeshStandardMaterial({
    color: 0xe3b457,
    metalness: 0.85,
    roughness: 0.28,
  });

  const baseMound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.62, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c4230, map: tex.soilColor, roughness: 0.96 })
  );
  baseMound.position.y = 0.09;
  baseMound.receiveShadow = true;
  group.add(baseMound);

  const pivotGroup = new THREE.Group();
  group.add(pivotGroup);

  const mainPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.082, 2.05, 10), postMat);
  mainPost.position.y = 1.02;
  mainPost.castShadow = true;
  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.38, 8), postMat);
  crossArm.rotation.z = Math.PI / 2;
  crossArm.position.y = 1.46;
  crossArm.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.78, 12), burlapMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 12), sashMat);
  belt.position.y = 0.96;
  const beltKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), sashMat);
  beltKnot.position.set(0.14, 0.96, 0.24);
  const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.03), sashMat);
  sashTail.position.set(0.17, 0.81, 0.25);
  sashTail.rotation.z = 0.18;
  const strawCollar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.046, 6, 12), burlapMat);
  strawCollar.rotation.x = Math.PI / 2;
  strawCollar.position.y = 1.62;
  const woolPatch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.03), sashMat);
  woolPatch.position.set(-0.14, 1.4, 0.24);
  woolPatch.rotation.set(-0.08, -0.35, 0.14);

  // Target concentric crest on chest
  const bullseye = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 18), brassTargetMat);
  bullseye.position.set(0, 1.26, 0.265);
  const bullseyeCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sashMat);
  bullseyeCore.position.set(0, 1.26, 0.265);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), burlapMat);
  head.position.y = 1.82;
  head.castShadow = true;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.03, 14), burlapMat);
  hatBrim.position.y = 1.98;
  hatBrim.rotation.x = -0.1;
  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.26, 12), burlapMat);
  hatCrown.position.y = 2.11;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.05, 12), sashMat);
  hatBand.position.y = 2.0 - 1.46;

  const secondaryPivot = new THREE.Group();
  secondaryPivot.position.y = 1.46;
  crossArm.position.y = 0;
  hatBrim.position.y = 1.98 - 1.46;
  hatCrown.position.y = 2.11 - 1.46;
  secondaryPivot.add(crossArm, hatBrim, hatCrown, hatBand);
  const strawCuffGeo = new THREE.ConeGeometry(0.11, 0.22, 8);
  [-0.58, 0.58].forEach((ax) => {
    const strawCuff = new THREE.Mesh(strawCuffGeo, burlapMat);
    strawCuff.position.set(ax, 0, 0);
    strawCuff.rotation.z = ax < 0 ? Math.PI / 2 : -Math.PI / 2;
    secondaryPivot.add(strawCuff);
  });

  pivotGroup.add(
    mainPost,
    torso,
    belt,
    beltKnot,
    sashTail,
    strawCollar,
    woolPatch,
    bullseye,
    bullseyeCore,
    head,
    secondaryPivot
  );

  return {
    group,
    pivotGroup,
    secondaryPivot,
    hitCenterY: 1.28,
    hitRadius: 1.15,
    flashMaterials: [burlapMat, sashMat, brassTargetMat],
  };
}

/**
 * Eastern Orchard Hammered-Brass Practice Bell Post (expanded pasture interactive prop).
 */
export function createBellTargetPostGroup(tex: ProceduralTextureSet): SparringTargetRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.72);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.84,
  });
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xdfb259,
    metalness: 0.88,
    roughness: 0.24,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b3842,
    metalness: 0.82,
    roughness: 0.42,
  });

  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0x8f8a81, map: tex.stoneColor, roughness: 0.9 })
  );
  basePlinth.position.y = 0.08;
  basePlinth.receiveShadow = true;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 0.16), woodMat);
  post.position.y = 1.125;
  post.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 4), woodMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 2.31;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.1), woodMat);
  arm.position.set(0.32, 2.02, 0);
  arm.castShadow = true;
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), woodMat);
  brace.position.set(0.18, 1.84, 0);
  brace.rotation.z = Math.PI / 4;
  const ironHook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12), ironMat);
  ironHook.position.set(0.58, 1.96, 0);
  group.add(basePlinth, post, cap, arm, brace, ironHook);

  const pivotGroup = new THREE.Group();
  pivotGroup.position.set(0.58, 1.96, 0);
  group.add(pivotGroup);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), bellMat);
  chain.position.y = -0.12;
  const bellCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.06, 14), bellMat);
  bellCrown.position.y = -0.24;
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.34, 16, 1, false), bellMat);
  bellBody.position.y = -0.4;
  bellBody.castShadow = true;
  const bellWaistBand = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.014, 6, 18), bellMat);
  bellWaistBand.rotation.x = Math.PI / 2;
  bellWaistBand.position.y = -0.39;
  const bellLipFlare = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 20), bellMat);
  bellLipFlare.rotation.x = Math.PI / 2;
  bellLipFlare.position.y = -0.565;
  const secondaryPivot = new THREE.Group();
  secondaryPivot.position.y = -0.34;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bellMat);
  clapper.position.y = -0.24;
  secondaryPivot.add(clapper);
  pivotGroup.add(chain, bellCrown, bellBody, bellWaistBand, bellLipFlare, secondaryPivot);

  return {
    group,
    pivotGroup,
    secondaryPivot,
    hitCenterY: 1.48,
    hitRadius: 1.05,
    flashMaterials: [bellMat],
  };
}

/**
 * Southern Meadow Standing-Stone Cairn & Moss Shrine for expanded world exploration.
 */
export function createStoneCairnGroup(tex: ProceduralTextureSet): THREE.Group {
  const cairn = new THREE.Group();
  addContactShadow(cairn, tex.contactShadow, 1.9);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x99958d,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x567d46,
    roughness: 0.92,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f7448,
    metalness: 0.78,
    roughness: 0.34,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.24, 10), stoneMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  cairn.add(plinth);

  const slabs: Array<[number, number, number, number, number, number, number]> = [
    [-0.65, 1.15, -0.25, 0.42, 2.1, 0.36, 0.12],
    [0.62, 1.05, -0.22, 0.4, 1.9, 0.34, -0.14],
    [0.0, 2.08, -0.24, 1.75, 0.32, 0.48, 0.02],
  ];
  slabs.forEach(([x, y, z, w, h, d, rz]) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    slab.position.set(x, y, z);
    slab.rotation.z = rz;
    slab.castShadow = true;
    slab.receiveShadow = true;
    cairn.add(slab);
  });

  const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mossMat);
  mossCap.scale.set(1.8, 0.22, 0.8);
  mossCap.position.set(-0.15, 2.26, -0.24);
  const pebbleOfferingGeo = new THREE.DodecahedronGeometry(1, 0);
  [
    [-0.62, 0.28, 0.56, 0.15],
    [-0.58, 0.44, 0.56, 0.11],
    [-0.56, 0.56, 0.55, 0.075],
    [0.58, 0.27, 0.48, 0.12],
  ].forEach(([px, py, pz, pr]) => {
    const st = new THREE.Mesh(pebbleOfferingGeo, stoneMat);
    st.scale.set(pr * 1.15, pr * 0.72, pr);
    st.position.set(px, py, pz);
    st.castShadow = true;
    cairn.add(st);
  });

  const altarLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8),
    new THREE.MeshStandardMaterial({
      color: 0xf4c272,
      emissive: 0xd98026,
      emissiveIntensity: 0.42,
      roughness: 0.35,
    })
  );
  altarLantern.position.set(0, 0.35, 0.28);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.08, 8), bronzeMat);
  lanternCap.position.set(0, 0.49, 0.28);
  const lanternBail = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 12, Math.PI), bronzeMat);
  lanternBail.position.set(0, 0.48, 0.28);
  cairn.add(mossCap, altarLantern, lanternCap, lanternBail);

  return cairn;
}

/**
 * Northern Smock-Style Timber & Plaster Windmill w/ Rotating Slatted Canvas Sails (expanded countryside).
 */
export function createWindmillGroup(tex: ProceduralTextureSet): {
  group: THREE.Group;
  bladesPivot: THREE.Group;
} {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 2.8);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xa29d93,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x805a3c,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.85,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xe6dbc9,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.9,
  });
  const sailClothMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4ead8,
    normalMap: tex.woolNormal,
    roughness: 0.86,
    sheen: 0.35,
    side: THREE.DoubleSide,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a448,
    metalness: 0.85,
    roughness: 0.28,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 1.35, 10), stoneMat);
  plinth.position.y = 0.675;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const stoneCourse = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.42, 0.14, 10), stoneMat);
  stoneCourse.position.y = 1.36;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 2.2, 4.6, 8), plasterMat);
  tower.position.y = 3.6;
  tower.castShadow = true;
  tower.receiveShadow = true;
  const timberBelt = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.72, 0.14, 8), timberMat);
  timberBelt.position.y = 4.55;
  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(1.72, 1.85, 8), timberMat);
  roofCap.position.y = 6.75;
  roofCap.castShadow = true;
  const cupolaSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 8), brassMat);
  cupolaSpire.position.y = 7.9;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.65, 0.16), timberMat);
  door.position.set(0, 0.85, 2.48);
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.22), stoneMat);
  doorLintel.position.set(0, 1.74, 2.48);
  const loftWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.72, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xe6a64c, emissive: 0x6b3a0e, emissiveIntensity: 0.25 })
  );
  loftWin.position.set(0, 3.6, 1.82);
  group.add(plinth, stoneCourse, tower, timberBelt, roofCap, cupolaSpire, door, doorLintel, loftWin);

  const hubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.15, 12), timberMat);
  hubShaft.rotation.x = Math.PI / 2;
  hubShaft.position.set(0, 5.55, 1.68);
  const hubCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 16), brassMat);
  hubCollar.position.set(0, 5.55, 2.24);
  group.add(hubShaft, hubCollar);

  const bladesPivot = new THREE.Group();
  bladesPivot.position.set(0, 5.55, 2.2);
  const sparGeo = new THREE.BoxGeometry(0.14, 3.85, 0.12);
  const sailGeo = new THREE.BoxGeometry(0.86, 2.95, 0.04);
  const ribGeo = new THREE.BoxGeometry(0.92, 0.055, 0.07);
  for (let b = 0; b < 4; b++) {
    const armGroup = new THREE.Group();
    armGroup.rotation.z = (b / 4) * Math.PI * 2;
    const spar = new THREE.Mesh(sparGeo, timberMat);
    spar.position.y = 1.92;
    spar.castShadow = true;
    const sail = new THREE.Mesh(sailGeo, sailClothMat);
    sail.position.set(0.46, 2.15, 0.03);
    sail.rotation.y = 0.14;
    sail.castShadow = true;
    armGroup.add(spar, sail);
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(ribGeo, timberMat);
      rib.position.set(0.46, 0.95 + r * 0.8, 0.055);
      rib.rotation.y = 0.14;
      armGroup.add(rib);
    }
    bladesPivot.add(armGroup);
  }
  group.add(bladesPivot);

  return { group, bladesPivot };
}

/**
 * Arched Timber & Cobble Footbridge across the Eastern Meadow Brook (x = 33, z = 12).
 */
export function createBrookBridgeGroup(tex: ProceduralTextureSet): THREE.Group {
  const bridge = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8f6642,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.84,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x8f8a81,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });

  const abutmentGeo = new THREE.BoxGeometry(1.15, 0.85, 2.55);
  const keystoneGeo = new THREE.BoxGeometry(0.32, 0.24, 2.28);
  [-2.8, 2.8].forEach((ax) => {
    const abutment = new THREE.Mesh(abutmentGeo, stoneMat);
    abutment.position.set(ax, 0.08, 0);
    abutment.receiveShadow = true;
    const coping = new THREE.Mesh(keystoneGeo, stoneMat);
    coping.position.set(ax * 0.86, 0.45, 0);
    bridge.add(abutment, coping);
  });

  const plankCount = 13;
  const plankGeo = new THREE.BoxGeometry(0.39, 0.1, 2.18);
  for (let i = 0; i < plankCount; i++) {
    const u = i / (plankCount - 1) - 0.5;
    const px = u * 5.2;
    const archY = 0.08 + (1 - (u * 2) * (u * 2)) * 0.42;
    const slope = -u * 0.36;
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(px, archY, 0);
    plank.rotation.z = slope;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }

  const postGeo = new THREE.BoxGeometry(0.11, 0.86, 0.11);
  const postCapGeo = new THREE.ConeGeometry(0.095, 0.09, 4);
  postCapGeo.rotateY(Math.PI / 4);
  const railGeo = new THREE.BoxGeometry(5.2, 0.08, 0.09);
  const curbGeo = new THREE.BoxGeometry(5.1, 0.08, 0.1);
  [-1.02, 1.02].forEach((rz) => {
    [-2.4, -0.8, 0.8, 2.4].forEach((px) => {
      const u = px / 5.2;
      const py = 0.08 + (1 - (u * 2) * (u * 2)) * 0.42;
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, py + 0.42, rz);
      post.castShadow = true;
      const postCap = new THREE.Mesh(postCapGeo, woodMat);
      postCap.position.set(px, py + 0.89, rz);
      bridge.add(post, postCap);
    });
    const rail = new THREE.Mesh(railGeo, woodMat);
    rail.position.set(0, 1.02, rz);
    rail.castShadow = true;
    const curb = new THREE.Mesh(curbGeo, woodMat);
    curb.position.set(0, 0.34, rz * 0.94);
    bridge.add(rail, curb);
  });

  return bridge;
}

/**
 * Western Mossy Stone Wishing Well & Bronze Fog Bell for expanded pasture exploration.
 */
export function createStoneWellGroup(tex: ProceduralTextureSet): {
  group: THREE.Group;
  bucketPivot: THREE.Group;
  bellPivot: THREE.Group;
} {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 1.55);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x8e8b84,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x725036,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.85,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c4a,
    metalness: 0.88,
    roughness: 0.28,
    roughnessMap: tex.copperPatinaRoughness,
  });

  const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 18), stoneMat);
  apron.position.y = 0.03;
  apron.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.86, 16, 1, true), stoneMat);
  rim.position.y = 0.43;
  rim.castShadow = true;
  rim.receiveShadow = true;
  const coping = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 8, 20), stoneMat);
  coping.rotation.x = Math.PI / 2;
  coping.position.y = 0.86;
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.84, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x1e404d, roughness: 0.08, clearcoat: 1.0 })
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.28;
  group.add(apron, rim, coping, waterDisc);

  const wellPostGeo = new THREE.CylinderGeometry(0.075, 0.085, 1.75, 8);
  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(wellPostGeo, woodMat);
    post.position.set(px, 1.62, 0);
    post.castShadow = true;
    group.add(post);
  });

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.72, 8), woodMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.y = 1.48;
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), bronzeMat);
  crankArm.position.set(0.95, 1.38, 0);
  const crankGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), woodMat);
  crankGrip.rotation.z = Math.PI / 2;
  crankGrip.position.set(1.04, 1.28, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.88, 4), woodMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.66;
  roof.castShadow = true;
  const roofFinial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), bronzeMat);
  roofFinial.position.y = 3.13;
  group.add(axle, crankArm, crankGrip, roof, roofFinial);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, 1.48, 0);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 6, 12), woodMat);
  coil.rotation.y = Math.PI / 2;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), woodMat);
  rope.position.y = -0.32;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 10), woodMat);
  bucket.position.y = -0.68;
  bucket.castShadow = true;
  const bucketHoop = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.012, 6, 12), bronzeMat);
  bucketHoop.rotation.x = Math.PI / 2;
  bucketHoop.position.y = -0.58;
  bucketPivot.add(coil, rope, bucket, bucketHoop);
  group.add(bucketPivot);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.95, 1.98, 0.14);
  const bellCup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.2, 12), bronzeMat);
  bellCup.position.y = -0.14;
  bellCup.castShadow = true;
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 6, 14), bronzeMat);
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -0.235;
  bellPivot.add(bellCup, bellRim);
  group.add(bellPivot);

  return { group, bucketPivot, bellPivot };
}

/**
 * Southern-Eastern Cedar Cove Timber Jetty, Tied Rowboat Skiff & Brass Bobber Lantern.
 * Anchored at world (35.5, 0, 36.5) with dry planks up to y = 0.22 spanning east into Cove water.
 */
export function createCedarDockGroup(tex: ProceduralTextureSet): {
  group: THREE.Group;
  skiffPivot: THREE.Group;
  bobberLanternPivot: THREE.Group;
} {
  const group = new THREE.Group();

  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0x875f3f,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughnessMap: tex.woodRoughness,
    roughness: 0.84,
  });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4c703e, roughness: 0.88 });
  const catHeadMat = new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.92 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb99b6b, roughness: 0.92 });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a448,
    metalness: 0.88,
    roughness: 0.25,
    roughnessMap: tex.metalScratchRoughness,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: 0xe68b2a,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });

  // Pilings (local X: -0.9 .. +3.5 corresponds to world X: 34.6 .. 39.0)
  const pileShortGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.5, 10);
  const pileMedGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.6, 10);
  const pileTallGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.1, 10);
  [-0.8, 0.7, 2.2, 3.5].forEach((px, pi) => {
    [-0.95, 0.95].forEach((pz) => {
      const topH = pi === 3 && pz > 0 ? 1.55 : pi === 0 ? 0.95 : 1.05;
      const pileGeo = pi === 3 && pz > 0 ? pileTallGeo : pi === 0 ? pileShortGeo : pileMedGeo;
      const pile = new THREE.Mesh(pileGeo, cedarMat);
      pile.position.set(px, (topH - 0.55) * 0.5, pz);
      pile.castShadow = true;
      pile.receiveShadow = true;
      group.add(pile);
    });
  });

  // Coiled rope + brass mooring cleats on jetty deck
  const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 6, 16), ropeMat);
  ropeCoil.rotation.x = Math.PI / 2;
  ropeCoil.position.set(2.85, 0.25, -0.58);
  const cleatGeo = new THREE.BoxGeometry(0.18, 0.045, 0.055);
  [1.45, 3.05].forEach((cx) => {
    const cleat = new THREE.Mesh(cleatGeo, brassMat);
    cleat.position.set(cx, 0.245, -0.88);
    group.add(cleat);
  });
  group.add(ropeCoil);

  // Jetty deck planks flush near y = 0.20..0.24 (shared geometry across 12 planks)
  const plankGeo = new THREE.BoxGeometry(0.36, 0.08, 2.15);
  for (let i = 0; i < 12; i++) {
    const px = -1.0 + i * 0.43;
    const plank = new THREE.Mesh(plankGeo, cedarMat);
    plank.position.set(px, 0.19, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }
  const stringerGeo = new THREE.BoxGeometry(4.95, 0.1, 0.12);
  [-0.98, 0.98].forEach((sz) => {
    const stringer = new THREE.Mesh(stringerGeo, cedarMat);
    stringer.position.set(1.35, 0.11, sz);
    group.add(stringer);
  });

  // Lantern arm on front-right piling
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.58), cedarMat);
  arm.position.set(3.5, 1.46, 1.18);
  const bobberLanternPivot = new THREE.Group();
  bobberLanternPivot.position.set(3.5, 1.42, 1.42);
  const lWire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), brassMat);
  lWire.position.y = -0.11;
  const lGlobe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.19, 10), lanternGlowMat);
  lGlobe.position.y = -0.3;
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.09, 10), brassMat);
  lCap.position.y = -0.19;
  bobberLanternPivot.add(lWire, lGlobe, lCap);
  group.add(arm, bobberLanternPivot);

  // Gently rocking Cedar Skiff moored off south edge of dock (over Cove water)
  const skiffPivot = new THREE.Group();
  skiffPivot.position.set(3.15, -0.09, -1.88);
  skiffPivot.rotation.y = 0.28;
  const hullProfile = [
    new THREE.Vector2(0.0, -0.12),
    new THREE.Vector2(0.56, -0.06),
    new THREE.Vector2(0.72, 0.16),
    new THREE.Vector2(0.66, 0.16),
    new THREE.Vector2(0.48, -0.02),
    new THREE.Vector2(0.0, -0.06),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 14);
  const hull = new THREE.Mesh(hullGeo, cedarMat);
  hull.scale.set(1.85, 1.0, 0.72);
  hull.castShadow = true;
  hull.receiveShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.92), cedarMat);
  seat.position.set(0, 0.09, 0);
  const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.85, 8), cedarMat);
  oarShaft.rotation.z = Math.PI / 2;
  oarShaft.position.set(0.1, 0.14, 0.22);
  const oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.14), cedarMat);
  oarBlade.position.set(-0.85, 0.14, 0.22);
  const mooringBell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), brassMat);
  mooringBell.position.set(1.12, 0.2, 0);
  const bowLine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), ropeMat);
  bowLine.rotation.x = Math.PI / 2;
  bowLine.position.set(0.56, 0.22, 0.45);
  bowLine.rotation.y = -0.35;
  skiffPivot.add(hull, seat, oarShaft, oarBlade, mooringBell, bowLine);
  group.add(skiffPivot);

  // Shoreline cattail reeds (shared stalk & seed head geometries)
  const reedStalkGeo = new THREE.CylinderGeometry(0.018, 0.024, 1.0, 6);
  const catHeadGeo = new THREE.CapsuleGeometry(0.032, 0.14, 4, 6);
  [
    [-1.4, -1.5],
    [-1.1, -1.8],
    [-0.9, 1.45],
    [0.15, 1.6],
  ].forEach(([rx, rz], ri) => {
    const stalk = new THREE.Mesh(reedStalkGeo, reedMat);
    stalk.scale.y = 0.92 + (ri % 2) * 0.22;
    stalk.position.set(rx, 0.28, rz);
    stalk.rotation.z = (ri % 2 === 0 ? 1 : -1) * 0.08;
    const cat = new THREE.Mesh(catHeadGeo, catHeadMat);
    cat.position.set(rx, 0.72 + (ri % 2) * 0.12, rz);
    group.add(stalk, cat);
  });

  return { group, skiffPivot, bobberLanternPivot };
}

/**
 * Western Watch Ridge Stone Boundary Plinth & Uncanny Dual-Shadow Brass Sundial.
 */
export function createWatchRidgeGroup(tex: ProceduralTextureSet): {
  group: THREE.Group;
  gnomonShadow: THREE.Mesh;
} {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 2.1);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9b968c,
    map: tex.stoneColor,
    normalMap: tex.stoneNormal,
    roughness: 0.9,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x5c7c48, roughness: 0.92 });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6a64c,
    metalness: 0.9,
    roughness: 0.24,
    roughnessMap: tex.metalScratchRoughness,
  });

  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.26, 12), stoneMat);
  stepBase.position.y = 0.13;
  stepBase.receiveShadow = true;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 1.15, 10), stoneMat);
  plinth.position.y = 0.82;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthCollar = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.045, 6, 16), stoneMat);
  plinthCollar.rotation.x = Math.PI / 2;
  plinthCollar.position.y = 1.38;
  const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.08, 24), brassMat);
  dialPlate.position.y = 1.44;
  dialPlate.castShadow = true;
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.028, 8, 24), brassMat);
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.y = 1.48;
  const tickGeo = new THREE.BoxGeometry(0.025, 0.015, 0.11);
  for (let t = 0; t < 12; t++) {
    const a = (t / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, brassMat);
    tick.position.set(Math.sin(a) * 0.62, 1.485, Math.cos(a) * 0.62);
    tick.rotation.y = a;
    group.add(tick);
  }
  const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 3), brassMat);
  gnomon.position.set(0, 1.72, -0.04);
  gnomon.rotation.x = -0.35;
  gnomon.castShadow = true;
  const gnomonRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 12), brassMat);
  gnomonRing.position.set(0, 1.7, -0.04);

  // Faint second shadow etched / cast across the sundial pointing homeward
  const gnomonShadow = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.012, 0.56),
    new THREE.MeshBasicMaterial({ color: 0x1e1824, transparent: true, opacity: 0.58 })
  );
  gnomonShadow.position.set(0.16, 1.488, 0.14);
  gnomonShadow.rotation.y = 0.65;

  group.add(stepBase, plinth, plinthCollar, dialPlate, dialRim, gnomon, gnomonRing, gnomonShadow);

  // Flanking boundary marker boulders + moss cushions (shared unit geometries)
  const ridgeBoulderGeo = new THREE.DodecahedronGeometry(1, 0);
  const ridgeMossGeo = new THREE.SphereGeometry(1, 7, 5);
  [
    [-1.65, 0.35, 0.45],
    [1.55, -0.5, 0.52],
    [0.35, -1.55, 0.48],
  ].forEach(([bx, bz, rad]) => {
    const boulder = new THREE.Mesh(ridgeBoulderGeo, stoneMat);
    boulder.scale.setScalar(rad);
    boulder.position.set(bx, rad * 0.55, bz);
    boulder.castShadow = true;
    const moss = new THREE.Mesh(ridgeMossGeo, mossMat);
    moss.scale.set(rad * 0.792, rad * 0.1872, rad * 0.72);
    moss.position.set(bx, rad * 0.92, bz);
    group.add(boulder, moss);
  });

  return { group, gnomonShadow };
}

