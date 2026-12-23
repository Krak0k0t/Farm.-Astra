import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import { VerletClothSolver } from './clothPhysics';
import {
  clothFinish,
  createHumanHand,
  createLivingSkinMaterial,
  panel,
  porcelain,
  portrait,
  sculptOrganicTube,
  taper,
} from './humanoid';

export interface GarrRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoPivot: THREE.Group;
  spineUpperPivot: THREE.Group;
  leftClaviclePivot: THREE.Group;
  rightClaviclePivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  leftUpperLid: THREE.Mesh;
  rightUpperLid: THREE.Mesh;
  leftLowerLid: THREE.Mesh;
  rightLowerLid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  jawPivot: THREE.Group;
  forelock: THREE.Group;
  leftTie: THREE.Group;
  rightTie: THREE.Group;
  lipSeam: THREE.Mesh;
  upperLip: THREE.Mesh;
  lowerLip: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftHandPivot: THREE.Group;
  rightHandPivot: THREE.Group;
  leftFingers: THREE.Group[];
  rightFingers: THREE.Group[];
  leftDistalFingers: THREE.Group[];
  rightDistalFingers: THREE.Group[];
  leftThumb: THREE.Group;
  rightThumb: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  leftToePivot: THREE.Group;
  rightToePivot: THREE.Group;
  scarfTailPivot: THREE.Group;
  coatTailPivot: THREE.Group;
  hatPivot: THREE.Group;
  lanternPivot: THREE.Group;
  hipCaneGroup: THREE.Group;
  caneGripGroup: THREE.Group;
  slingshotGroup: THREE.Group;
  slingshotBand: THREE.Mesh;
  sweaterMesh: THREE.Mesh;
  cloakMesh: THREE.Mesh;
  cloakGeo: THREE.BufferGeometry;
  cloakSolver: VerletClothSolver;
  milaCostumeGroup: THREE.Group;
  hairBowGroup: THREE.Group;
}

export interface MilaRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  skirtPivot: THREE.Group;
  torsoPivot: THREE.Group;
  spineUpperPivot: THREE.Group;
  leftClaviclePivot: THREE.Group;
  rightClaviclePivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  ribbonTailPivot: THREE.Group;
  maskGroup: THREE.Group;
  smileMesh: THREE.Mesh;
  innerSmileMesh: THREE.Mesh;
  stringTie: THREE.Mesh;
  stringKnot: THREE.Mesh;
  leftLowerLid: THREE.Mesh;
  rightLowerLid: THREE.Mesh;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftUpperLid: THREE.Mesh;
  rightUpperLid: THREE.Mesh;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  mouthJawPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  leftArmGroup: THREE.Group;
  leftForearmPivot: THREE.Group;
  leftHandPivot: THREE.Group;
  leftFingers: THREE.Group;
  leftFingerJoints: THREE.Group[];
  leftDistalFingers?: THREE.Group[];
  armGroup: THREE.Group;
  rightForearmPivot: THREE.Group;
  rightHandPivot: THREE.Group;
  rightFingers: THREE.Group;
  rightFingerJoints: THREE.Group[];
  rightDistalFingers?: THREE.Group[];
  eyeGlowMat: THREE.MeshBasicMaterial;
  canRoseSpoutTip: THREE.Object3D;
}

export interface PukhlyaRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  spineUpperPivot: THREE.Group;
  leftClaviclePivot: THREE.Group;
  rightClaviclePivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  coatHemPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  leftHandPivot: THREE.Group;
  leftFingers: THREE.Group;
  leftFingerJoints: THREE.Group[];
  leftDistalFingers?: THREE.Group[];
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  rightHandPivot: THREE.Group;
  rightFingers: THREE.Group;
  rightFingerJoints: THREE.Group[];
  rightDistalFingers?: THREE.Group[];
  leftLowerLid: THREE.Mesh;
  rightLowerLid: THREE.Mesh;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mustachePivot: THREE.Group;
  mouthJawPivot: THREE.Group;
  beardPivot: THREE.Group;
  smokerGroup: THREE.Group;
  smokerBellowsPivot: THREE.Group;
  smokerSpoutTip: THREE.Object3D;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
}

export interface EdgeSilhouetteRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
}

type ContactShadowFn = (
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  radius?: number,
) => THREE.Mesh;

function createAnisotropicHairMaterial(
  tex: ProceduralTextureSet,
  baseHex: number,
  sheenHex: number,
  roughness = 0.50,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: baseHex,
    normalMap: tex.heroHairNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness,
    metalness: 0.04,
    anisotropy: 0.62,
    sheen: 0.65,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(sheenHex),
  });
}

function createBootFoot(
  bootsMat: THREE.Material,
  trimMat: THREE.Material,
  soleMat: THREE.Material,
  brassMat: THREE.Material,
  stitchMat: THREE.Material,
  scale = 1.0,
): { footGroup: THREE.Group; toePivot: THREE.Group; tie: THREE.Group } {
  const s = scale;
  const footGroup = new THREE.Group();

  // Contoured Goodyear-welted sole (flush at local y = -0.095*s -> world y = 0.000)
  const soleY = -0.095 * s;
  const sole = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: soleY, rx: 0.048 * s, rz: 0.118 * s, oz: 0.046 * s },
        { y: soleY + 0.014 * s, rx: 0.050 * s, rz: 0.120 * s, oz: 0.046 * s },
      ],
      18,
      true,
      true,
    ),
    soleMat,
  );
  sole.castShadow = true;
  sole.receiveShadow = true;

  const heel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042 * s, 0.044 * s, 0.022 * s, 14),
    soleMat,
  );
  heel.position.set(0, soleY + 0.011 * s, -0.042 * s);
  heel.castShadow = true;

  const welt = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: soleY + 0.013 * s, rx: 0.051 * s, rz: 0.121 * s, oz: 0.046 * s },
        { y: soleY + 0.021 * s, rx: 0.050 * s, rz: 0.119 * s, oz: 0.046 * s },
      ],
      18,
      false,
      false,
    ),
    trimMat,
  );

  // Sculpted leather vamp & ankle quarter
  const vamp = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: soleY + 0.018 * s, rx: 0.048 * s, rz: 0.110 * s, oz: 0.040 * s },
        { y: soleY + 0.052 * s, rx: 0.046 * s, rz: 0.092 * s, oz: 0.028 * s },
        { y: soleY + 0.095 * s, rx: 0.045 * s, rz: 0.058 * s, oz: 0.004 * s },
      ],
      20,
      false,
      true,
    ),
    bootsMat,
  );
  vamp.castShadow = true;
  vamp.receiveShadow = true;

  const heelCounter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046 * s, 0.048 * s, 0.068 * s, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    trimMat,
  );
  heelCounter.position.set(0, soleY + 0.056 * s, -0.026 * s);

  const toePivot = new THREE.Group();
  toePivot.position.set(0, soleY + 0.014 * s, 0.098 * s);
  const toeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.046 * s, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    bootsMat,
  );
  toeCap.scale.set(1.0, 0.72, 1.38);
  toeCap.position.set(0, 0.004 * s, 0.018 * s);
  toeCap.castShadow = true;
  toePivot.add(toeCap);

  // Boot tongue, eyestays & crossed leather laces
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.036 * s, 0.095 * s, 0.012 * s), trimMat);
  tongue.position.set(0, soleY + 0.088 * s, 0.048 * s);
  tongue.rotation.x = -0.35;

  for (let row = 0; row < 4; row++) {
    const ly = soleY + (0.058 + row * 0.016) * s;
    const lz = (0.078 - row * 0.009) * s;
    for (const sx of [-0.019 * s, 0.019 * s]) {
      const eyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.003 * s, 0.003 * s, 0.005 * s, 8), brassMat);
      eyelet.rotation.x = Math.PI / 2;
      eyelet.position.set(sx, ly, lz);
      footGroup.add(eyelet);
    }
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.0022 * s, 0.0022 * s, 0.044 * s, 6), trimMat);
    lace.rotation.z = Math.PI / 2 + 0.22;
    lace.position.set(0, ly, lz + 0.003 * s);
    footGroup.add(lace);
  }

  const tie = new THREE.Group();
  tie.position.set(0, soleY + 0.118 * s, 0.045 * s);
  for (const d of [-1, 1] as const) {
    tie.add(
      new THREE.Mesh(
        taper(
          [
            [0, 0, 0, 0.0024 * s],
            [d * 0.016 * s, 0.005 * s, 0.007 * s, 0.002 * s],
            [d * 0.022 * s, -0.012 * s, 0.011 * s, 0.0018 * s],
            [d * 0.015 * s, -0.032 * s, 0.016 * s, 0.0014 * s],
          ],
          10,
          5,
        ),
        stitchMat,
      ),
    );
  }

  footGroup.add(sole, heel, welt, vamp, heelCounter, toePivot, tongue, tie);
  return { footGroup, toePivot, tie };
}

/**
 * Cinematic 1:1 Metric Adult Hero Rig — Garr (1.76m lean athletic rural build):
 * Real 7.6-head human proportions (no non-uniform body/head squashing), sculpted craniofacial head
 * with SSS living skin, deep recessed corneal eyes, multi-lock windswept hair, anatomical limbs,
 * 5-finger articulated hands, tailored Aran sweater, indigo overalls, Verlet wool cape & brass lantern.
 */
export function createGarrModel(
  tex: ProceduralTextureSet,
  addContactShadow: ContactShadowFn,
): GarrRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.56).position.y = 0.018;

  // Strict 1:1 metric root pivot (ZERO non-uniform body squash!)
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const pelvisGroup = new THREE.Group();
  bodyPivot.add(pelvisGroup);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.04, 0); // Natural human waist height (1.04m)
  bodyPivot.add(torsoPivot);

  // Calibrated PBR Materials
  const bootsMat = new THREE.MeshPhysicalMaterial({
    color: 0x4c2d1d,
    map: tex.leatherColor,
    normalMap: tex.leatherNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.44,
    roughnessMap: tex.metalScratchRoughness,
    clearcoat: 0.30,
    clearcoatRoughness: 0.38,
  });
  const bootTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f1b12,
    map: tex.leatherColor,
    normalMap: tex.leatherNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.52,
    clearcoat: 0.20,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x16110e,
    roughness: 0.93,
    normalMap: tex.leatherNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
  });
  const denimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    map: tex.denimColor,
    normalMap: tex.denimNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
    sheen: 0.48,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0x9cb4d6),
  });
  const denimCuffMat = new THREE.MeshPhysicalMaterial({
    color: 0x6f87a6,
    map: tex.denimColor,
    normalMap: tex.denimNormal,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughness: 0.90,
    sheen: 0.38,
  });
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0xc9924b, roughness: 0.66 });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcb35e,
    metalness: 0.94,
    roughness: 0.22,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.8,
    clearcoat: 0.25,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6c0ca,
    metalness: 0.92,
    roughness: 0.25,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.7,
  });
  const wroughtIronMat = new THREE.MeshPhysicalMaterial({
    color: 0x24282f,
    metalness: 0.86,
    roughness: 0.36,
    roughnessMap: tex.metalScratchRoughness,
  });
  const sweaterMat = new THREE.MeshPhysicalMaterial({
    color: 0xa17f5e,
    map: tex.woolColor,
    normalMap: tex.knittedCableNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.93,
    sheen: 0.82,
    sheenRoughness: 0.54,
    sheenColor: new THREE.Color(0xf7e3d4),
  });
  const sweaterRibMat = new THREE.MeshPhysicalMaterial({
    color: 0x765138,
    map: tex.woolColor,
    normalMap: tex.knittedCableNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.94,
    sheen: 0.72,
  });
  const scarfMat = new THREE.MeshPhysicalMaterial({
    color: 0xb83c27,
    map: tex.woolColor,
    normalMap: tex.knittedCableNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.90,
    sheen: 0.68,
    sheenColor: new THREE.Color(0xe89b8d),
  });
  const bedrollMat = new THREE.MeshPhysicalMaterial({
    color: 0x627355,
    map: tex.woolColor,
    normalMap: tex.denimNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.91,
    sheen: 0.34,
  });
  const skinMat = createLivingSkinMaterial(tex, 'garr', false);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: 0xb86e66,
    roughness: 0.44,
    clearcoat: 0.24,
    sheen: 0.3,
  });
  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xeed4c6,
    roughness: 0.38,
    clearcoat: 0.38,
  });
  const hairMat = createAnisotropicHairMaterial(tex, 0x3b2518, 0x9b6e4e, 0.52);
  const hairHighlightMat = createAnisotropicHairMaterial(tex, 0x4b3120, 0xb2825d, 0.48);
  const hatMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6a664,
    map: tex.strawColor,
    normalMap: tex.strawNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.86,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xf4deb6),
    side: THREE.DoubleSide,
  });
  const satchelMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c3623,
    map: tex.leatherColor,
    normalMap: tex.leatherNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.42,
    roughnessMap: tex.metalScratchRoughness,
    clearcoat: 0.36,
  });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.88 });
  const notebookCoverMat = new THREE.MeshStandardMaterial({ color: 0x543120, roughness: 0.74 });
  const lanternGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4cf90,
    roughness: 0.1,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.46,
    emissive: 0xc26e1d,
    emissiveIntensity: 0.16,
  });
  const filamentMat = new THREE.MeshBasicMaterial({ color: 0xf4a842 });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: 0x366e64,
    map: tex.woolColor,
    normalMap: tex.knittedCableNormal,
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughness: 0.91,
    sheen: 0.78,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(0x9fb8ae),
    side: THREE.DoubleSide,
  });
  clothFinish(tex, sweaterMat, sweaterRibMat, cloakMat, denimMat, denimCuffMat, bootsMat, scarfMat, satchelMat);

  // 1. Anatomically Proportioned 3-Joint Adult Legs (Hip y = 0.90 -> Knee y = 0.49 -> Ankle y = 0.095 -> Sole y = 0.000)
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.096, 0.90, 0);

    // Sculpted thigh trouser (quadriceps contour tapering cleanly toward knee)
    const thigh = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.06, rx: 0.088, rz: 0.094, oz: 0.002 },
          { y: -0.06, rx: 0.085, rz: 0.092, oz: 0.008, foldAmp: 0.015, foldFreq: 5 },
          { y: -0.22, rx: 0.074, rz: 0.078, oz: 0.005, foldAmp: 0.018, foldFreq: 6 },
          { y: -0.36, rx: 0.064, rz: 0.068, oz: 0.002 },
          { y: -0.425, rx: 0.061, rz: 0.065, oz: 0 },
        ],
        22,
        false,
        true,
      ),
      denimMat,
    );
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    legPivot.add(thigh);

    // Outer stitched denim seam & subtle reinforced knee work patch
    const outerSeam = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.39, 0.008), stitchMat);
    outerSeam.position.set(side * 0.076, -0.19, 0);
    const kneePatch = new THREE.Mesh(panel(0.096, 0.098, 0.018), denimCuffMat);
    kneePatch.position.set(0, -0.37, 0.059);
    kneePatch.castShadow = true;
    legPivot.add(outerSeam, kneePatch);

    // Articulated Knee Joint at y = -0.41 (world y = 0.49)
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.41, 0);
    legPivot.add(kneePivot);

    // Lower denim trouser leg with rolled cuff above boot shaft
    const lowerTrouser = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.025, rx: 0.062, rz: 0.066 },
          { y: -0.09, rx: 0.061, rz: 0.068, oz: -0.008, foldAmp: 0.022, foldFreq: 7 },
          { y: -0.195, rx: 0.056, rz: 0.060, oz: -0.004, foldAmp: 0.025, foldFreq: 8 },
          { y: -0.225, rx: 0.058, rz: 0.062 },
        ],
        20,
        true,
        true,
      ),
      denimMat,
    );
    lowerTrouser.castShadow = true;
    lowerTrouser.receiveShadow = true;

    const cuffRoll = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 10, 20), denimCuffMat);
    cuffRoll.rotation.x = Math.PI / 2;
    cuffRoll.position.set(0, -0.22, -0.002);
    cuffRoll.castShadow = true;

    // Tall weathered leather boot shaft gripping calf & tapering into ankle
    const bootShaft = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: -0.195, rx: 0.054, rz: 0.058, oz: -0.003 },
          { y: -0.285, rx: 0.049, rz: 0.054, oz: -0.004 },
          { y: -0.395, rx: 0.044, rz: 0.049, oz: 0 },
        ],
        18,
        false,
        true,
      ),
      bootsMat,
    );
    bootShaft.castShadow = true;
    bootShaft.receiveShadow = true;

    const bootCollar = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.009, 8, 18), bootTrimMat);
    bootCollar.rotation.x = Math.PI / 2;
    bootCollar.position.set(0, -0.205, -0.003);
    kneePivot.add(lowerTrouser, cuffRoll, bootShaft, bootCollar);

    // Articulated Ankle Joint at y = -0.395 (world y = 0.095 -> sole flush at y = 0.000)
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.395, 0);
    kneePivot.add(anklePivot);

    const { footGroup, toePivot, tie } = createBootFoot(
      bootsMat,
      bootTrimMat,
      soleMat,
      brassMat,
      stitchMat,
      1.0,
    );
    anklePivot.add(footGroup);

    return { legPivot, kneePivot, anklePivot, toePivot, tie };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvisGroup.add(leftLeg.legPivot, rightLeg.legPivot);

  // 2. Tailored Elliptical Denim Pelvis, Saddle Belt & Hip Gear (pelvisGroup)
  const pelvis = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.855, rx: 0.168, rz: 0.114, oz: -0.006, backBulge: 0.12 },
        { y: 0.935, rx: 0.170, rz: 0.116, oz: -0.004, backBulge: 0.10 },
        { y: 1.005, rx: 0.156, rz: 0.108, oz: 0 },
        { y: 1.055, rx: 0.146, rz: 0.103, oz: 0 },
      ],
      28,
      true,
      true,
    ),
    denimMat,
  );
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  pelvisGroup.add(pelvis);

  const belt = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.992, rx: 0.160, rz: 0.112 },
        { y: 1.032, rx: 0.156, rz: 0.110 },
      ],
      26,
      false,
      false,
    ),
    bootTrimMat,
  );
  belt.castShadow = true;
  const beltBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 8, 16), brassMat);
  beltBuckle.position.set(0, 1.012, 0.113);
  beltBuckle.scale.set(1.25, 0.9, 1);
  const beltKeeper = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.044, 0.014), bootTrimMat);
  beltKeeper.position.set(0.045, 1.012, 0.109);
  pelvisGroup.add(belt, beltBuckle, beltKeeper);

  // Botanist Field Satchel slung naturally at left hip
  const satchel = new THREE.Group();
  satchel.position.set(-0.205, 0.90, -0.065);
  satchel.rotation.set(0.05, -0.22, 0.08);
  const satchelBody = new THREE.Mesh(panel(0.078, 0.185, 0.175), satchelMat);
  satchelBody.castShadow = true;
  const satchelFlap = new THREE.Mesh(panel(0.086, 0.105, 0.182), bootTrimMat);
  satchelFlap.position.set(-0.006, 0.052, 0);
  const satchelClasp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.028, 0.026), brassMat);
  satchelClasp.position.set(-0.048, 0.002, 0);
  const mapScroll = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.215, 12), linenMat);
  mapScroll.rotation.x = Math.PI / 2;
  mapScroll.position.set(-0.018, 0.108, 0.01);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.205, 14), bedrollMat);
  bedroll.rotation.x = Math.PI / 2;
  bedroll.position.set(-0.006, -0.118, 0);
  satchel.add(satchelBody, satchelFlap, satchelClasp, mapScroll, bedroll);
  pelvisGroup.add(satchel);

  // Right-hip garden trowel in denim loop
  const trowelGroup = new THREE.Group();
  trowelGroup.position.set(0.168, 0.965, -0.078);
  trowelGroup.rotation.set(0.16, -0.32, -0.12);
  const trowelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.095, 8), bootTrimMat);
  trowelHandle.position.y = 0.032;
  const trowelFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 8), brassMat);
  trowelFerrule.position.y = -0.020;
  const trowelBlade = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.105, 6), steelMat);
  trowelBlade.scale.set(1.0, 1.0, 0.25);
  trowelBlade.rotation.z = Math.PI;
  trowelBlade.position.y = -0.078;
  trowelGroup.add(trowelHandle, trowelFerrule, trowelBlade);
  pelvisGroup.add(trowelGroup);

  // Hip-Sheathed Brass Shepherd Fencing Cane
  const hipCaneGroup = new THREE.Group();
  hipCaneGroup.position.set(-0.155, 0.97, -0.098);
  hipCaneGroup.rotation.set(0.26, 0.14, -0.14);
  const caneSheathRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.006, 0.62, 8), bootTrimMat);
  caneSheathRod.position.y = -0.25;
  caneSheathRod.castShadow = true;
  const caneCrook = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0085, 6, 12, Math.PI), brassMat);
  caneCrook.position.set(0, 0.06, 0.026);
  caneCrook.rotation.y = Math.PI / 2;
  hipCaneGroup.add(caneSheathRod, caneCrook);
  pelvisGroup.add(hipCaneGroup);

  // 3. Sculpted Anatomical Torso & Aran Cable-Knit Sweater (torsoPivot @ y = 1.04)
  const sweaterGeo = sculptOrganicTube(
    [
      { y: -0.03, rx: 0.150, rz: 0.106, oz: 0 },
      { y: 0.03, rx: 0.145, rz: 0.104, oz: 0.002, foldAmp: 0.015, foldFreq: 8 }, // natural waist taper
      { y: 0.14, rx: 0.160, rz: 0.114, oz: 0.008, foldAmp: 0.012, foldFreq: 6 },
      { y: 0.27, rx: 0.184, rz: 0.125, oz: 0.010, frontBulge: 0.09, backBulge: 0.04 }, // athletic ribcage/pectorals
      { y: 0.355, rx: 0.172, rz: 0.110, oz: 0.002 }, // upper chest / deltoid transition
      { y: 0.398, rx: 0.092, rz: 0.080, oz: -0.002 }, // trapezius neck base
    ],
    32,
    true,
    true,
  );
  const sweaterMesh = new THREE.Mesh(sweaterGeo, sweaterMat);
  sweaterMesh.castShadow = true;
  sweaterMesh.receiveShadow = true;
  torsoPivot.add(sweaterMesh);

  // Ribbed sweater waist hem & folded linen shirt collar
  const waistRib = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.02, rx: 0.154, rz: 0.109 },
        { y: 0.035, rx: 0.150, rz: 0.107 },
      ],
      26,
      false,
      false,
    ),
    sweaterRibMat,
  );
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.018, 10, 24), sweaterRibMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 0.398, -0.002);
  for (const sx of [-0.032, 0.032]) {
    const collarPoint = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.045, 4), linenMat);
    collarPoint.position.set(sx, 0.410, 0.070);
    collarPoint.rotation.set(-0.42, sx < 0 ? 0.25 : -0.25, Math.PI + (sx < 0 ? 0.2 : -0.2));
    torsoPivot.add(collarPoint);
  }
  torsoPivot.add(waistRib, neckCollar);

  // Fitted Indigo Denim Overalls Bib & Cross-Back Straps
  const bib = new THREE.Mesh(panel(0.228, 0.235, 0.036), denimMat);
  bib.position.set(0, 0.145, 0.118);
  bib.rotation.x = -0.08;
  bib.castShadow = true;
  const bibPocket = new THREE.Mesh(panel(0.132, 0.105, 0.018), denimCuffMat);
  bibPocket.position.set(0, 0.14, 0.136);
  bibPocket.rotation.x = -0.08;
  const notebookCover = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.064, 0.008), notebookCoverMat);
  notebookCover.position.set(-0.02, 0.195, 0.132);
  notebookCover.rotation.set(-0.08, 0, 0.1);
  const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.062, 0.010), linenMat);
  notebook.position.set(-0.018, 0.197, 0.136);
  notebook.rotation.set(-0.08, 0, 0.1);
  const pocketPen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0038, 0.082, 8), brassMat);
  pocketPen.position.set(0.030, 0.20, 0.138);
  pocketPen.rotation.z = -0.14;
  torsoPivot.add(bib, bibPocket, notebookCover, notebook, pocketPen);

  for (const sx of [-0.082, 0.082]) {
    const frontStrap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.15, 0.016), denimMat);
    frontStrap.position.set(sx, 0.305, 0.118);
    frontStrap.rotation.x = -0.22;
    const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.225), denimMat);
    shoulderStrap.position.set(sx, 0.382, 0.004);
    const backCrossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.38, 0.016), denimMat);
    backCrossStrap.position.set(sx * 0.45, 0.185, -0.118);
    backCrossStrap.rotation.set(0.05, 0, sx < 0 ? -0.36 : 0.36);
    const buckleLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), brassMat);
    buckleLoop.scale.set(1.2, 0.72, 1);
    buckleLoop.position.set(sx, 0.242, 0.133);
    const domeBtn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), brassMat);
    domeBtn.position.set(sx, 0.222, 0.134);
    torsoPivot.add(frontStrap, shoulderStrap, backCrossStrap, buckleLoop, domeBtn);
  }

  // Draped Knitted Scarf & Articulated Tail
  const scarfMain = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.024, 12, 28), scarfMat);
  scarfMain.rotation.x = Math.PI / 2;
  scarfMain.scale.set(1.12, 0.92, 0.95);
  scarfMain.position.set(0, 0.398, 0.005);
  scarfMain.castShadow = true;
  const scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.019, 10, 24), scarfMat);
  scarfWrap.rotation.set(Math.PI / 2 + 0.12, 0.08, 0);
  scarfWrap.position.set(0, 0.415, 0.008);
  torsoPivot.add(scarfMain, scarfWrap);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.068, 0.382, 0.096);
  const tailBody = new THREE.Mesh(panel(0.066, 0.21, 0.016), scarfMat);
  tailBody.position.set(0.004, -0.095, 0.028);
  tailBody.rotation.set(-0.22, -0.06, -0.08);
  tailBody.castShadow = true;
  for (let t = -1; t <= 1; t++) {
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.036, 6), scarfMat);
    tassel.position.set(0.008 + t * 0.018, -0.205, 0.052);
    scarfTailPivot.add(tassel);
  }
  scarfTailPivot.add(tailBody);
  torsoPivot.add(scarfTailPivot);

  // Coat Tail Hem Flaps
  const coatTailPivot = new THREE.Group();
  coatTailPivot.position.set(0, 0.025, -0.115);
  for (let cp = -1; cp <= 1; cp++) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.016), sweaterRibMat);
    flap.position.set(cp * 0.072, -0.045, Math.abs(cp) * 0.018);
    flap.rotation.set(0.10, -cp * 0.22, 0);
    coatTailPivot.add(flap);
  }
  torsoPivot.add(coatTailPivot);

  // Verlet Physics Traveler Cape anchored accurately at Garr's real metric shoulders (y = 0.375 inside torsoPivot)
  const cloakSolver = new VerletClothSolver({
    cols: 28,
    rows: 16,
    widthTop: 0.44,
    widthBottom: 0.68,
    length: 0.84,
    anchorY: 0.378,
    anchorZ: -0.132,
    backBarrierZ: -0.160,
    floorY: -0.94,
  });
  const cloakGeo = cloakSolver.createGeometry();
  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.castShadow = true;
  cloakMesh.receiveShadow = true;
  torsoPivot.add(cloakMesh);

  // Sculpted Pleated Storm Mantle tailored tightly over shoulders + Leather Harness + Twin Brass Clasps
  const mantleGeo = sculptOrganicTube(
    [
      { y: 0.295, rx: 0.194, rz: 0.136, foldAmp: 0.022, foldFreq: 11 },
      { y: 0.348, rx: 0.186, rz: 0.126, foldAmp: 0.016, foldFreq: 11 },
      { y: 0.388, rx: 0.138, rz: 0.098, foldAmp: 0.010, foldFreq: 11 },
      { y: 0.404, rx: 0.088, rz: 0.078 },
    ],
    40,
    false,
    false,
  );
  const mantle = new THREE.Mesh(mantleGeo, cloakMat);
  mantle.castShadow = true;
  mantle.receiveShadow = true;
  torsoPivot.add(mantle);

  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.142, 0.365, 0.105),
    new THREE.Vector3(-0.155, 0.382, -0.025),
    new THREE.Vector3(-0.125, 0.325, -0.142),
    new THREE.Vector3(0.025, 0.18, -0.150),
    new THREE.Vector3(0.155, 0.05, -0.125),
    new THREE.Vector3(0.168, 0.01, -0.03),
  ]);
  const harnessMesh = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 28, 0.013, 8, false), satchelMat);
  harnessMesh.castShadow = true;
  torsoPivot.add(harnessMesh);

  for (const cx of [-0.118, 0.118]) {
    const claspBase = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 12), brassMat);
    claspBase.rotation.x = Math.PI / 2;
    claspBase.position.set(cx, 0.345, 0.126);
    const claspGem = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), scarfMat);
    claspGem.position.set(cx, 0.345, 0.131);
    torsoPivot.add(claspBase, claspGem);
  }
  const cloakChain = new THREE.Mesh(
    taper(
      [
        [-0.118, 0.345, 0.130, 0.0032],
        [-0.055, 0.315, 0.152, 0.0032],
        [0, 0.305, 0.158, 0.0032],
        [0.055, 0.315, 0.152, 0.0032],
        [0.118, 0.345, 0.130, 0.0032],
      ],
      16,
      6,
    ),
    brassMat,
  );
  torsoPivot.add(cloakChain);

  // 4. Multi-Segment Thoracic Spine, Articulated Clavicles & Natural 3-Joint Arms + 5-Finger Living Hands
  const spineUpperPivot = new THREE.Group();
  spineUpperPivot.position.set(0, 0.22, 0); // world y = 1.26
  torsoPivot.add(spineUpperPivot);

  const makeArm = (side: -1 | 1) => {
    const claviclePivot = new THREE.Group();
    claviclePivot.position.set(side * 0.044, 0.148, 0.002); // world y = 1.408

    // Sloped trapezius/shoulder yoke blending chest seamlessly into deltoid
    const clavBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.105, 8, 12), sweaterMat);
    clavBridge.rotation.z = side * (Math.PI / 2 - 0.28);
    clavBridge.position.set(side * 0.066, -0.006, -0.002);
    claviclePivot.add(clavBridge);

    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.132, -0.026, -0.004); // natural downward anatomical shoulder slope!
    armPivot.rotation.z = side * 0.05;

    // Sculpted deltoid & upper arm sleeve (length 0.305m -> elbow at natural waist)
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.049, 18, 14), sweaterMat);
    shoulderCap.scale.set(0.95, 1.08, 0.94);
    shoulderCap.castShadow = true;

    const upperSleeve = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.012, rx: 0.049, rz: 0.051 },
          { y: -0.095, rx: 0.048, rz: 0.050, foldAmp: 0.014, foldFreq: 5 },
          { y: -0.215, rx: 0.044, rz: 0.046, foldAmp: 0.018, foldFreq: 6 },
          { y: -0.312, rx: 0.042, rz: 0.044 },
        ],
        20,
        true,
        true,
      ),
      sweaterMat,
    );
    upperSleeve.castShadow = true;
    upperSleeve.receiveShadow = true;

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.043, 14, 10), sweaterMat);
    elbowJoint.position.set(0, -0.305, 0);
    const elbowPatch = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), sweaterRibMat);
    elbowPatch.scale.set(0.80, 1.32, 0.35);
    elbowPatch.position.set(0, -0.305, -0.034);
    armPivot.add(shoulderCap, upperSleeve, elbowJoint, elbowPatch);

    // Articulated Forearm Pivot (supports flexion X, outward roll Z, AND pronation/supination Y)
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.305, 0);
    forearmPivot.rotation.set(-0.18, 0, -side * 0.04);

    // Knit sleeve down to wrist + ribbed cuff + subtle recessed linen cuff + bare human wrist
    const lowerSleeve = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.012, rx: 0.043, rz: 0.045 },
          { y: -0.075, rx: 0.044, rz: 0.045, foldAmp: 0.016, foldFreq: 6 },
          { y: -0.175, rx: 0.038, rz: 0.038, foldAmp: 0.020, foldFreq: 7 },
          { y: -0.215, rx: 0.035, rz: 0.033 },
        ],
        20,
        true,
        true,
      ),
      sweaterMat,
    );
    lowerSleeve.castShadow = true;
    lowerSleeve.receiveShadow = true;

    const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0085, 10, 18), sweaterRibMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.set(0, -0.212, 0);
    const shirtCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.028, 0.014, 16), linenMat);
    shirtCuff.position.set(0, -0.222, 0);

    // Anatomical bare wrist bridging sleeve to hand seamlessly
    const bareWrist = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: -0.220, rx: 0.026, rz: 0.023 },
          { y: -0.268, rx: 0.021, rz: 0.026 },
        ],
        16,
        false,
        false,
      ),
      skinMat,
    );
    bareWrist.castShadow = true;

    // 5-Finger Articulated Anatomical Human Hand
    const handRig = createHumanHand(side, skinMat, nailMat, 0.96);
    handRig.handPivot.position.set(0, -0.265, 0.002);

    forearmPivot.add(lowerSleeve, wristCuff, shirtCuff, bareWrist, handRig.handPivot);
    armPivot.add(forearmPivot);
    claviclePivot.add(armPivot);
    return { claviclePivot, armPivot, forearmPivot, ...handRig };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  spineUpperPivot.add(leftArm.claviclePivot, rightArm.claviclePivot);

  // Brass & Patina Copper Storm Lantern carried naturally in right hand
  const weatheredCapMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc8e50,
    metalness: 0.88,
    roughness: 0.30,
    roughnessMap: tex.copperPatinaRoughness,
    anisotropy: 0.75,
  });
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(-0.016, -0.098, 0.006);
  lanternPivot.rotation.y = Math.PI / 2;

  const gripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.088, 12), bootTrimMat);
  gripBar.rotation.z = Math.PI / 2;
  gripBar.position.y = 0.006;
  const clipRing = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0045, 6, 14), brassMat);
  clipRing.position.y = -0.012;
  const bailHandle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0042, 6, 18, Math.PI), wroughtIronMat);
  bailHandle.position.y = -0.068;
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.042, 16), wroughtIronMat);
  lanternBase.position.y = -0.184;
  lanternBase.castShadow = true;
  const baseBrassRim = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.0055, 6, 16), brassMat);
  baseBrassRim.rotation.x = Math.PI / 2;
  baseBrassRim.position.y = -0.163;
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.094, 16), lanternGlassMat);
  lanternGlass.position.y = -0.118;
  const lanternFilament = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), filamentMat);
  lanternFilament.position.y = -0.122;
  const lanternFlameHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.030, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd178, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  lanternFlameHalo.position.y = -0.116;
  const lanternChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.050, 0.028, 14), wroughtIronMat);
  lanternChimney.position.y = -0.066;
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.040, 16), weatheredCapMat);
  lanternCap.position.y = -0.050;
  lanternCap.castShadow = true;
  lanternPivot.add(
    gripBar,
    clipRing,
    bailHandle,
    lanternBase,
    baseBrassRim,
    lanternGlass,
    lanternFilament,
    lanternFlameHalo,
    lanternChimney,
    lanternCap,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.122, 6), wroughtIronMat);
    wire.position.set(Math.cos(a) * 0.054, -0.118, Math.sin(a) * 0.054);
    lanternPivot.add(wire);
  }

  // Held Shepherd Fencing Cane (visible during Fence Lunge)
  const caneGripGroup = new THREE.Group();
  caneGripGroup.visible = false;
  caneGripGroup.position.set(-0.016, -0.088, 0.012);
  caneGripGroup.rotation.x = Math.PI * 0.46;
  const caneHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.105, 10), bootTrimMat);
  const guardBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.046, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    brassMat,
  );
  guardBowl.rotation.x = Math.PI;
  const foilBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.010, 0.72, 8), steelMat);
  foilBlade.position.y = -0.37;
  foilBlade.castShadow = true;
  const foilTip = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 6, 6), brassMat);
  foilTip.position.y = -0.73;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), brassMat);
  pommel.position.y = 0.062;
  caneGripGroup.add(caneHandle, guardBowl, foilBlade, foilTip, pommel);
  rightArm.handPivot.add(caneGripGroup, lanternPivot);

  // Held Botanical Seed Slingshot Fork (visible during Aim/Shoot)
  const slingshotGroup = new THREE.Group();
  slingshotGroup.visible = false;
  slingshotGroup.position.set(0.016, -0.088, 0.012);
  slingshotGroup.rotation.x = Math.PI * 0.48;
  const forkStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.108, 10), bootTrimMat);
  const forkLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.010, 0.092, 8), bootTrimMat);
  forkLeft.position.set(-0.032, 0.078, 0);
  forkLeft.rotation.z = 0.46;
  const forkRight = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.010, 0.092, 8), bootTrimMat);
  forkRight.position.set(0.032, 0.078, 0);
  forkRight.rotation.z = -0.46;
  const slingshotBand = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.0044, 6, 16, Math.PI), brassMat);
  slingshotBand.position.set(0, 0.115, 0.008);
  slingshotBand.rotation.x = Math.PI / 2;
  const seedPouch = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.012, 0.024), bootTrimMat);
  seedPouch.position.set(0, 0.115, 0.054);
  slingshotGroup.add(forkStem, forkLeft, forkRight, slingshotBand, seedPouch);
  leftArm.handPivot.add(slingshotGroup);

  // 5. Anatomical Human Neck & Metric Sculpted Head (1:1 scale, eye center y = 1.63m, crown y = 1.745m!)
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.175, 0.002); // world y = 1.435m
  spineUpperPivot.add(neckPivot);

  const neck = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.028, rx: 0.056, rz: 0.054, oz: -0.008 }, // trapezius & clavicular base
        { y: 0.036, rx: 0.043, rz: 0.044, oz: -0.003 }, // trimmed athletic neck
        { y: 0.105, rx: 0.042, rz: 0.044, oz: 0.001 }, // tucked cleanly under jaw
      ],
      20,
      false,
      true,
    ),
    skinMat,
  );
  neck.castShadow = true;
  neckPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.195, 0.012); // world y = 1.630m — strict 1:1 metric scale!
  neckPivot.add(headPivot);

  const face = portrait(headPivot, 'garr', tex, skinMat, hairMat, lipMat);

  // Layered Windswept Textured Chestnut Hair (high anatomical hairline — zero brow occlusion!)
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.086, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.50),
    hairMat,
  );
  hairBase.scale.set(0.95, 1.16, 1.13);
  hairBase.rotation.x = -0.74;
  hairBase.position.set(0, 0.016, -0.014);
  hairBase.castShadow = true;
  headPivot.add(hairBase);

  // Dynamic tousled swept forelock strands across brow & temples
  const forelock = new THREE.Group();
  headPivot.add(forelock);
  for (let i = -6; i <= 6; i++) {
    const u = i * 0.0122;
    const wave = Math.sin(i * 1.15) * 0.005;
    const sweep = 0.010 + i * 0.0025;
    const lockMat = i % 2 === 0 ? hairMat : hairHighlightMat;
    const strand = new THREE.Mesh(
      taper(
        [
          [u - 0.006, 0.100 - Math.abs(u) * 0.22, 0.040 - u * u * 3.4, 0.0115],
          [u + sweep * 0.4, 0.072 - Math.abs(u) * 0.20, 0.082 - u * u * 4.4, 0.0145],
          [u + sweep, 0.046 + wave, 0.087 - u * u * 4.8, 0.0090],
          [u + sweep * 1.2, 0.032 + wave, 0.084 - u * u * 5.0, 0.0018],
        ],
        14,
        7,
      ),
      lockMat,
    );
    strand.castShadow = true;
    forelock.add(strand);
  }

  // Layered side sweeps, temple locks & shaggy nape locks around ears and collar
  for (const s of [-1, 1] as const) {
    for (let k = 0; k < 4; k++) {
      const sideLock = new THREE.Mesh(
        taper(
          [
            [s * (0.048 + k * 0.006), 0.092 - k * 0.012, 0.028 - k * 0.024, 0.013],
            [s * (0.074 + k * 0.002), 0.042 - k * 0.010, 0.022 - k * 0.026, 0.015],
            [s * (0.076 - k * 0.002), -0.018 - k * 0.010, 0.014 - k * 0.026, 0.010],
            [s * (0.068 - k * 0.004), -0.056 - k * 0.010, 0.006 - k * 0.024, 0.0025],
          ],
          14,
          7,
        ),
        k % 2 === 0 ? hairMat : hairHighlightMat,
      );
      sideLock.castShadow = true;
      headPivot.add(sideLock);
    }
  }
  for (let n = -4; n <= 4; n++) {
    const nx = n * 0.0165;
    const napeLock = new THREE.Mesh(
      taper(
        [
          [nx, 0.055 - Math.abs(nx) * 0.15, -0.088 + nx * nx * 2.2, 0.015],
          [nx * 1.04, -0.015, -0.098 + nx * nx * 2.4, 0.016],
          [nx * 0.96, -0.082, -0.084 + nx * nx * 2.2, 0.009],
          [nx * 0.90, -0.115, -0.068 + nx * nx * 2.0, 0.0025],
        ],
        14,
        7,
      ),
      n % 2 === 0 ? hairMat : hairHighlightMat,
    );
    napeLock.castShadow = true;
    headPivot.add(napeLock);
  }

  // Authentic Woven Straw Traveler Hat proportioned precisely to metric human head
  const hatProfile = [
    new THREE.Vector2(0.0, 0.132),
    new THREE.Vector2(0.052, 0.125),
    new THREE.Vector2(0.078, 0.138),
    new THREE.Vector2(0.090, 0.124),
    new THREE.Vector2(0.096, 0.076),
    new THREE.Vector2(0.192, 0.062),
    new THREE.Vector2(0.208, 0.067),
    new THREE.Vector2(0.202, 0.059),
    new THREE.Vector2(0.092, 0.070),
  ];
  const hatGeo = new THREE.LatheGeometry(hatProfile, 48);
  const hatPos = hatGeo.attributes.position;
  for (let vi = 0; vi < hatPos.count; vi++) {
    const vx = hatPos.getX(vi);
    const vy = hatPos.getY(vi);
    const vz = hatPos.getZ(vi);
    const rad = Math.hypot(vx, vz);
    if (rad > 0.10) {
      const ang = Math.atan2(vz, vx);
      const brimF = (rad - 0.10) / 0.108;
      const wave = (Math.sin(ang * 2 + 0.5) * 0.011 + Math.cos(ang * 3) * 0.004) * brimF;
      hatPos.setY(vi, vy + wave);
    }
  }
  hatGeo.computeVertexNormals();
  const hatPivot = new THREE.Group();
  hatPivot.position.set(0, 0.008, -0.006);
  const hatMesh = new THREE.Mesh(hatGeo, hatMat);
  hatMesh.rotation.x = -0.09;
  hatMesh.castShadow = true;
  hatMesh.receiveShadow = true;

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.022, 36), scarfMat);
  ribbon.position.set(0, 0.088, -0.006);
  ribbon.rotation.x = -0.09;
  const sprigStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0028, 0.075, 6), bootTrimMat);
  sprigStem.position.set(-0.098, 0.098, 0.012);
  sprigStem.rotation.z = 0.42;
  const lavMat = new THREE.MeshStandardMaterial({ color: 0x957ab6, roughness: 0.72 });
  for (let fb = 0; fb < 3; fb++) {
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.008 - fb * 0.001, 8, 6), lavMat);
    bud.scale.set(0.85, 1.35, 0.85);
    bud.position.set(-0.108 - fb * 0.006, 0.118 + fb * 0.009, 0.012);
    hatPivot.add(bud);
  }
  hatPivot.add(hatMesh, ribbon, sprigStem);
  headPivot.add(hatPivot);

  // Expansion 3: Playable Mila Costume Overlay (scaled precisely to metric 1:1 adult frame)
  const milaCostumeGroup = new THREE.Group();
  milaCostumeGroup.visible = false;
  const apronMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4e6de,
    map: tex.woolColor,
    normalMap: tex.woolNormal,
    roughness: 0.84,
    sheen: 0.52,
    sheenColor: new THREE.Color(0xfff4ef),
    side: THREE.DoubleSide,
  });
  const apronSkirt = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.36, rx: 0.285, rz: 0.265, foldAmp: 0.042, foldFreq: 12 },
        { y: 0.62, rx: 0.232, rz: 0.195, foldAmp: 0.032, foldFreq: 12 },
        { y: 0.86, rx: 0.185, rz: 0.138, foldAmp: 0.018, foldFreq: 12 },
        { y: 1.03, rx: 0.154, rz: 0.112 },
      ],
      36,
      false,
      false,
    ),
    apronMat,
  );
  apronSkirt.castShadow = true;
  const sashBand = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 1.005, rx: 0.158, rz: 0.116 },
        { y: 1.045, rx: 0.155, rz: 0.114 },
      ],
      28,
      false,
      false,
    ),
    scarfMat,
  );
  milaCostumeGroup.add(apronSkirt, sashBand);
  pelvisGroup.add(milaCostumeGroup);

  const hairBowGroup = new THREE.Group();
  hairBowGroup.visible = false;
  const bowLoopShape = new THREE.Shape();
  bowLoopShape.moveTo(0, 0);
  bowLoopShape.bezierCurveTo(0.022, 0.026, 0.056, 0.030, 0.060, 0);
  bowLoopShape.bezierCurveTo(0.056, -0.030, 0.022, -0.026, 0, 0);
  const bowLoopGeo = new THREE.ExtrudeGeometry(bowLoopShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  bowLoopGeo.center();
  const bowL = new THREE.Mesh(bowLoopGeo, scarfMat);
  bowL.position.set(-0.034, 0.095, -0.055);
  bowL.rotation.set(0.24, 0.25, Math.PI - 0.16);
  const bowR = new THREE.Mesh(bowLoopGeo, scarfMat);
  bowR.position.set(0.034, 0.095, -0.055);
  bowR.rotation.set(0.24, -0.25, 0.16);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), scarfMat);
  bowKnot.position.set(0, 0.095, -0.055);
  hairBowGroup.add(bowL, bowR, bowKnot);
  headPivot.add(hairBowGroup);

  return {
    group,
    bodyPivot,
    pelvisGroup,
    torsoPivot,
    spineUpperPivot,
    leftClaviclePivot: leftArm.claviclePivot,
    rightClaviclePivot: rightArm.claviclePivot,
    neckPivot,
    headPivot,
    leftEyeGroup: face.left.eyeGroup,
    rightEyeGroup: face.right.eyeGroup,
    leftPupil: face.left.pupil,
    rightPupil: face.right.pupil,
    leftUpperLid: face.left.upperLid,
    rightUpperLid: face.right.upperLid,
    leftLowerLid: face.left.lowerLid,
    rightLowerLid: face.right.lowerLid,
    leftBrow: face.left.brow,
    rightBrow: face.right.brow,
    jawPivot: face.jaw,
    forelock,
    leftTie: leftLeg.tie,
    rightTie: rightLeg.tie,
    lipSeam: face.seam,
    upperLip: face.upper,
    lowerLip: face.lower,
    leftArmPivot: leftArm.armPivot,
    rightArmPivot: rightArm.armPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftHandPivot: leftArm.handPivot,
    rightHandPivot: rightArm.handPivot,
    leftFingers: leftArm.fingers,
    rightFingers: rightArm.fingers,
    leftDistalFingers: leftArm.distalFingers,
    rightDistalFingers: rightArm.distalFingers,
    leftThumb: leftArm.thumbPivot,
    rightThumb: rightArm.thumbPivot,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftAnklePivot: leftLeg.anklePivot,
    rightAnklePivot: rightLeg.anklePivot,
    leftToePivot: leftLeg.toePivot,
    rightToePivot: rightLeg.toePivot,
    scarfTailPivot,
    coatTailPivot,
    hatPivot,
    lanternPivot,
    hipCaneGroup,
    caneGripGroup,
    slingshotGroup,
    slingshotBand,
    sweaterMesh,
    cloakMesh,
    cloakGeo,
    cloakSolver,
    milaCostumeGroup,
    hairBowGroup,
  };
}

/**
 * Cinematic 1:1 Metric Adult Woman Rig — Mila (1.66m graceful human silhouette):
 * Natural 7.6-head proportions, contoured gingham bodice & pleated midi-skirt showing realistic calves
 * and vintage leather shoes, bare sculpted arms with slender 5-finger articulated hands carrying a
 * hammered-copper watering can, warm living sculpted face beneath her thin artisan porcelain mask,
 * layered swept walnut hair & braided chignon bun with silk ribbon tails.
 */
export function createMilaModel(
  tex: ProceduralTextureSet,
  addContactShadow: ContactShadowFn,
): MilaRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.52).position.y = 0.016;

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const dressMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tex.milaGinghamColor,
    normalMap: tex.woolNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.85,
    sheen: 0.62,
    sheenColor: new THREE.Color(0xffdde8),
    side: THREE.DoubleSide,
  });
  const bodiceTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xa65e76,
    normalMap: tex.woolNormal,
    roughness: 0.80,
    sheen: 0.48,
  });
  const apronMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4ebe2,
    normalMap: tex.woolNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.88,
    sheen: 0.42,
    side: THREE.DoubleSide,
  });
  const stockingMat = new THREE.MeshStandardMaterial({
    color: 0xebe0d2,
    normalMap: tex.woolNormal,
    roughness: 0.90,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0x351e1b,
    map: tex.leatherColor,
    normalMap: tex.leatherNormal,
    roughness: 0.40,
    clearcoat: 0.36,
  });
  const skinMat = createLivingSkinMaterial(tex, 'mila', false);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: 0xb96270,
    roughness: 0.40,
    clearcoat: 0.28,
  });
  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4dcd3,
    roughness: 0.32,
    clearcoat: 0.46,
  });
  const hairMat = createAnisotropicHairMaterial(tex, 0x3b2219, 0x94624a, 0.46);
  const hairHighlightMat = createAnisotropicHairMaterial(tex, 0x4c2d21, 0xa8765c, 0.42);
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xa84058,
    roughness: 0.44,
    sheen: 0.68,
    sheenColor: new THREE.Color(0xffb5c4),
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a448,
    metalness: 0.92,
    roughness: 0.24,
    roughnessMap: tex.metalScratchRoughness,
    anisotropy: 0.72,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x9c4c2a,
    metalness: 0.56,
    roughness: 0.44,
    envMapIntensity: 0.55,
  });
  const maskMat = new THREE.MeshPhysicalMaterial({
    color: 0xfaf1e6,
    normalMap: tex.porcelainNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.20,
    roughnessMap: tex.metalScratchRoughness,
    clearcoat: 0.94,
    clearcoatRoughness: 0.09,
    side: THREE.DoubleSide,
  });
  clothFinish(tex, dressMat, apronMat, shoeMat);

  // 1. Slender Articulated Legs & Vintage Leather Mary-Janes (Hip y = 0.86 -> Knee y = 0.47 -> Ankle y = 0.085 -> Sole y = 0)
  const makeMilaLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.086, 0.86, 0);

    const upperLeg = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.04, rx: 0.068, rz: 0.072 },
          { y: -0.18, rx: 0.058, rz: 0.062 },
          { y: -0.39, rx: 0.048, rz: 0.050 },
        ],
        18,
        false,
        true,
      ),
      stockingMat,
    );
    upperLeg.castShadow = true;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.39, 0); // world y = 0.47
    const calf = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.01, rx: 0.048, rz: 0.050 },
          { y: -0.11, rx: 0.050, rz: 0.055, oz: -0.008 }, // natural gastrocnemius calf curve
          { y: -0.26, rx: 0.036, rz: 0.040, oz: -0.004 },
          { y: -0.385, rx: 0.031, rz: 0.035 },
        ],
        20,
        false,
        true,
      ),
      stockingMat,
    );
    calf.castShadow = true;
    kneePivot.add(calf);

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.385, 0); // world y = 0.085 -> sole flush at y = 0

    const soleY = -0.085;
    const shoeSole = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: soleY, rx: 0.040, rz: 0.105, oz: 0.036 },
          { y: soleY + 0.010, rx: 0.041, rz: 0.106, oz: 0.036 },
        ],
        16,
        true,
        true,
      ),
      shoeMat,
    );
    const shoeHeel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.024, 12), shoeMat);
    shoeHeel.position.set(0, soleY + 0.012, -0.044);
    const shoeUpper = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: soleY + 0.010, rx: 0.040, rz: 0.102, oz: 0.036 },
          { y: soleY + 0.044, rx: 0.036, rz: 0.072, oz: 0.018 },
          { y: soleY + 0.068, rx: 0.034, rz: 0.042, oz: -0.008 },
        ],
        18,
        false,
        true,
      ),
      shoeMat,
    );
    shoeUpper.castShadow = true;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 16, Math.PI), shoeMat);
    strap.position.set(0, soleY + 0.045, 0.028);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.006), brassMat);
    buckle.position.set(side * 0.038, soleY + 0.048, 0.028);
    anklePivot.add(shoeSole, shoeHeel, shoeUpper, strap, buckle);

    kneePivot.add(anklePivot);
    legPivot.add(upperLeg, kneePivot);
    bodyPivot.add(legPivot);
    return { legPivot, kneePivot, anklePivot };
  };

  const leftMLeg = makeMilaLeg(-1);
  const rightMLeg = makeMilaLeg(1);

  // 2. Flowing Pleated Midi-Skirt & Embroidered Linen Apron (skirtPivot @ waist y = 1.01)
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 1.01, 0);
  bodyPivot.add(skirtPivot);

  const skirtMesh = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.68, rx: 0.305, rz: 0.285, foldAmp: 0.048, foldFreq: 14 }, // flowing pleated midi hem @ y = 0.33m
        { y: -0.45, rx: 0.258, rz: 0.228, foldAmp: 0.038, foldFreq: 14 },
        { y: -0.22, rx: 0.205, rz: 0.162, foldAmp: 0.025, foldFreq: 14, backBulge: 0.08 },
        { y: -0.08, rx: 0.162, rz: 0.122, foldAmp: 0.014, foldFreq: 14 },
        { y: 0.02, rx: 0.124, rz: 0.094 },
      ],
      48,
      false,
      true,
    ),
    dressMat,
  );
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;

  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.011, 8, 40), bodiceTrimMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.scale.set(1.03, 0.96, 1);
  hemTrim.position.y = -0.675;
  skirtPivot.add(skirtMesh, hemTrim);

  // Front linen apron panel following skirt flare naturally
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.295, 0.62, 28, 8, true, -0.82, 1.64),
    apronMat,
  );
  apron.scale.set(1.0, 1.0, 0.92);
  apron.position.set(0, -0.31, 0.022);
  apron.castShadow = true;
  const apronPocket = new THREE.Mesh(panel(0.105, 0.095, 0.014), apronMat);
  apronPocket.position.set(-0.068, -0.24, 0.192);
  apronPocket.rotation.set(-0.24, -0.30, 0);
  const pocketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.011, 0.016), bodiceTrimMat);
  pocketTrim.position.set(-0.068, -0.195, 0.181);
  pocketTrim.rotation.set(-0.24, -0.30, 0);
  const lavMat = new THREE.MeshStandardMaterial({ color: 0x9b7bb8, roughness: 0.72 });
  const pocketLav = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 5, 6), lavMat);
  pocketLav.position.set(-0.048, -0.18, 0.172);
  pocketLav.rotation.set(-0.22, 0, -0.28);
  skirtPivot.add(apron, apronPocket, pocketTrim, pocketLav);

  // 3. Sculpted Feminine Bodice, Waist Sash & Collarbone Décolletage (torsoPivot @ waist y = 1.01)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.01, 0);
  bodyPivot.add(torsoPivot);

  const bodice = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.01, rx: 0.124, rz: 0.094 },
        { y: 0.06, rx: 0.122, rz: 0.094, oz: 0.004 }, // slender waist
        { y: 0.15, rx: 0.144, rz: 0.108, oz: 0.010, frontBulge: 0.12 },
        { y: 0.22, rx: 0.156, rz: 0.118, oz: 0.014, frontBulge: 0.18 }, // natural bust contour
        { y: 0.30, rx: 0.146, rz: 0.098, oz: 0.004 }, // upper chest
        { y: 0.355, rx: 0.088, rz: 0.068, oz: -0.004 }, // collar & shoulder slope
      ],
      32,
      true,
      true,
    ),
    dressMat,
  );
  bodice.castShadow = true;
  bodice.receiveShadow = true;

  // Bare collarbone/upper throat skin panel peeking softly inside linen collar
  const decolletage = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.295, rx: 0.092, rz: 0.078, oz: 0.016 },
        { y: 0.358, rx: 0.068, rz: 0.062, oz: 0.004 },
      ],
      22,
      false,
      true,
    ),
    skinMat,
  );

  const waistSash = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.015, rx: 0.130, rz: 0.099 },
        { y: 0.042, rx: 0.127, rz: 0.098 },
      ],
      28,
      false,
      false,
    ),
    apronMat,
  );
  for (const bs of [-1, 1] as const) {
    const bowLoop = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 14), apronMat);
    bowLoop.scale.set(1.25, 0.82, 0.55);
    bowLoop.position.set(bs * 0.042, 0.014, -0.112);
    bowLoop.rotation.z = bs * 0.24;
    const bowTail = new THREE.Mesh(panel(0.034, 0.19, 0.010), apronMat);
    bowTail.position.set(bs * 0.028, -0.085, -0.124);
    bowTail.rotation.set(0.14, 0, -bs * 0.14);
    torsoPivot.add(bowLoop, bowTail);
  }
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), apronMat);
  bowKnot.position.set(0, 0.014, -0.106);

  // Subtle corset lacing, cream apron straps & vintage rose cameo brooch
  for (let lc = 0; lc < 3; lc++) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.068, 6), bodiceTrimMat);
    cord.rotation.z = Math.PI / 2;
    cord.rotation.x = lc % 2 === 0 ? 0.16 : -0.16;
    cord.position.set(0, 0.085 + lc * 0.044, 0.126);
    torsoPivot.add(cord);
  }
  for (const sx of [-0.066, 0.066]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.29, 0.014), apronMat);
    strap.position.set(sx, 0.185, 0.118);
    strap.rotation.x = -0.06;
    const collarLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 8), apronMat);
    collarLeaf.scale.set(1.22, 0.18, 0.92);
    collarLeaf.position.set(sx * 0.85, 0.305, 0.098);
    collarLeaf.rotation.z = sx < 0 ? 0.22 : -0.22;
    torsoPivot.add(strap, collarLeaf);
  }
  const broochFrame = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0036, 6, 14), brassMat);
  broochFrame.position.set(0, 0.285, 0.112);
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), ribbonMat);
  brooch.scale.set(1, 1, 0.5);
  brooch.position.set(0, 0.285, 0.115);
  torsoPivot.add(bodice, decolletage, waistSash, bowKnot, broochFrame, brooch);

  const spineUpperPivot = new THREE.Group();
  spineUpperPivot.position.set(0, 0.19, 0); // world y = 1.20
  torsoPivot.add(spineUpperPivot);

  // 4. Graceful Bare Feminine Arms (Clavicle -> Shoulder -> Forearm -> Wrist -> 5-Finger Slender Hand)
  const makeMilaArm = (side: -1 | 1, holdsCan: boolean) => {
    const claviclePivot = new THREE.Group();
    claviclePivot.position.set(side * 0.036, 0.142, 0.004); // world y = 1.342

    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.116, -0.008, -0.004); // net shoulder X = ±0.152m — graceful feminine fit!
    armGroup.rotation.z = holdsCan ? side * 0.17 : side * 0.07;

    // Soft tailored cap sleeve + lace cuff
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), dressMat);
    puff.scale.set(0.92, 1.05, 0.92);
    puff.castShadow = true;
    const puffTrim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 16), apronMat);
    puffTrim.rotation.x = Math.PI / 2;
    puffTrim.position.set(0, -0.058, 0);

    // Sculpted slender bare upper arm (length 0.285m -> elbow at y = 1.054m)
    const upperSkin = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: -0.03, rx: 0.036, rz: 0.038 },
          { y: -0.16, rx: 0.033, rz: 0.035 },
          { y: -0.288, rx: 0.029, rz: 0.030 },
        ],
        18,
        true,
        true,
      ),
      skinMat,
    );
    upperSkin.castShadow = true;
    armGroup.add(puff, puffTrim, upperSkin);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.285, 0);
    forearmPivot.rotation.set(holdsCan ? -0.52 : -0.18, 0, -side * 0.04);

    // Tapered slender bare forearm (length 0.250m -> wrist at y = 0.804m)
    const forearmMesh = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.008, rx: 0.031, rz: 0.032 },
          { y: -0.065, rx: 0.034, rz: 0.033 },
          { y: -0.165, rx: 0.026, rz: 0.024 },
          { y: -0.252, rx: 0.022, rz: 0.024 },
        ],
        18,
        true,
        true,
      ),
      skinMat,
    );
    forearmMesh.castShadow = true;
    forearmPivot.add(forearmMesh);

    const handRig = createHumanHand(side, skinMat, nailMat, 0.86);
    handRig.handPivot.position.set(0, -0.250, 0.002);
    forearmPivot.add(handRig.handPivot);
    armGroup.add(forearmPivot);
    claviclePivot.add(armGroup);

    return { claviclePivot, armGroup, forearmPivot, ...handRig };
  };

  const leftMArm = makeMilaArm(-1, false);
  const rightMArm = makeMilaArm(1, true);
  spineUpperPivot.add(leftMArm.claviclePivot, rightMArm.claviclePivot);

  // Hammered-Copper Vintage Watering Can carried cleanly outside skirt silhouette
  const canGroup = new THREE.Group();
  canGroup.position.set(0.035, -0.175, 0.055);
  canGroup.rotation.set(0.32, 0.15, -0.12);
  const canBody = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, -0.095],
        [0.095, -0.095],
        [0.102, -0.085],
        [0.086, 0.085],
        [0.086, 0.095],
        [0, 0.095],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      28,
    ),
    copperMat,
  );
  canBody.castShadow = true;
  const canTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 18), brassMat);
  canTopRim.rotation.x = Math.PI / 2;
  canTopRim.position.y = 0.095;
  const canHandle = new THREE.Mesh(
    taper(
      [
        [0, 0.065, -0.084, 0.0085],
        [0, 0.125, -0.078, 0.009],
        [0, 0.136, -0.018, 0.0095],
        [0, 0.126, 0.044, 0.009],
        [0, 0.082, 0.075, 0.008],
      ],
      16,
      8,
    ),
    copperMat,
  );
  const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.025, 0.21, 10), copperMat);
  canSpout.position.set(0, 0.028, 0.150);
  canSpout.rotation.x = 0.92;
  canSpout.castShadow = true;
  const canBrace = new THREE.Mesh(
    taper(
      [
        [0, 0.074, 0.084, 0.0055],
        [0, 0.072, 0.132, 0.005],
        [0, 0.054, 0.180, 0.0055],
      ],
      10,
      6,
    ),
    brassMat,
  );
  const canRoseHead = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.014, 0.044, 20), brassMat);
  canRoseHead.position.set(0, 0.092, 0.240);
  canRoseHead.rotation.x = 0.92;
  const canRoseSpoutTip = new THREE.Object3D();
  canRoseSpoutTip.position.set(0, 0.118, 0.276);
  canGroup.add(canBody, canTopRim, canHandle, canSpout, canBrace, canRoseHead, canRoseSpoutTip);
  rightMArm.handPivot.add(canGroup);

  // 5. Graceful Neck, Metric Living Face, Layered Swept Hair & Thin Artisan Porcelain Mask
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.165, 0.002); // world y = 1.365m
  spineUpperPivot.add(neckPivot);

  const neck = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.022, rx: 0.046, rz: 0.045, oz: -0.008 },
        { y: 0.036, rx: 0.037, rz: 0.038, oz: -0.003 },
        { y: 0.096, rx: 0.037, rz: 0.038, oz: 0.001 },
      ],
      20,
      false,
      true,
    ),
    skinMat,
  );
  neck.castShadow = true;
  neckPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.182, 0.010); // world y = 1.547m eye center -> crown 1.655m!
  neckPivot.add(headPivot);

  const face = portrait(headPivot, 'mila', tex, skinMat, hairMat, lipMat);

  // Layered Chestnut-Walnut Swept Hair, Seamless Crown Part, Loose Framing Tendrils & Braided Chignon Bun
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.083, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  hairCrown.scale.set(0.95, 1.15, 1.14);
  hairCrown.rotation.x = -0.72;
  hairCrown.position.set(0, 0.016, -0.014);
  hairCrown.castShadow = true;
  headPivot.add(hairCrown);

  for (const s of [-1, 1] as const) {
    // Swept parted waves starting cleanly across center crown (zero V-notch gap!)
    for (let k = 0; k < 4; k++) {
      const wave = new THREE.Mesh(
        taper(
          [
            [s * (0.001 + k * 0.008), 0.106 - k * 0.005, 0.032 - k * 0.016, 0.0155],
            [s * (0.044 + k * 0.007), 0.072 - k * 0.007, 0.062 - k * 0.018, 0.017],
            [s * (0.073 + k * 0.002), 0.018 - k * 0.010, 0.022 - k * 0.022, 0.015],
            [s * (0.062 - k * 0.005), -0.036 - k * 0.006, -0.056 - k * 0.010, 0.011],
            [s * 0.018, -0.018, -0.105, 0.006],
          ],
          20,
          9,
        ),
        k % 2 === 0 ? hairMat : hairHighlightMat,
      );
      wave.castShadow = true;
      headPivot.add(wave);
    }
    // Delicate loose cheekbone framing tendril
    const tendril = new THREE.Mesh(
      taper(
        [
          [s * 0.062, 0.038, 0.045, 0.0065],
          [s * 0.071, -0.012, 0.046, 0.0058],
          [s * 0.062, -0.064, 0.036, 0.0038],
          [s * 0.054, -0.095, 0.026, 0.0014],
        ],
        14,
        6,
      ),
      hairHighlightMat,
    );
    headPivot.add(tendril);
  }

  // Low twisted chignon bun at occiput + crimson silk ribbon & flowing tails + pearl hairpins
  const bunCore = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), hairMat);
  bunCore.scale.set(1.06, 0.94, 0.85);
  bunCore.position.set(0, -0.004, -0.112);
  bunCore.castShadow = true;
  const bunBraid = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.017, 10, 22), hairHighlightMat);
  bunBraid.position.set(0, -0.004, -0.108);
  const hairRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 8, 22), ribbonMat);
  hairRibbon.position.set(0, -0.004, -0.098);

  const ribbonTailPivot = new THREE.Group();
  ribbonTailPivot.position.set(0, -0.035, -0.116);
  for (const rx of [-0.015, 0.015]) {
    const rTail = new THREE.Mesh(panel(0.015, 0.145, 0.005), ribbonMat);
    rTail.position.set(rx, -0.072, -0.006);
    rTail.rotation.z = rx < 0 ? 0.15 : -0.15;
    ribbonTailPivot.add(rTail);
  }
  for (const px of [-0.022, 0.022]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.068, 6), brassMat);
    pin.position.set(px, 0.022, -0.112);
    pin.rotation.z = px < 0 ? 0.36 : -0.36;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), apronMat);
    pearl.position.set(px + (px < 0 ? -0.012 : 0.012), 0.054, -0.112);
    headPivot.add(pin, pearl);
  }
  headPivot.add(bunCore, bunBraid, hairRibbon, ribbonTailPivot);

  // Subtle dread eye glow & unmasked inner smile
  const eyeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xd99640,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), eyeGlowMat);
  glowDisc.position.set(0, 0.008, 0.088);
  headPivot.add(glowDisc);

  const innerSmileMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.018, 0.0028, 8, 18, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x9e3545 }),
  );
  innerSmileMesh.rotation.z = Math.PI;
  innerSmileMesh.position.set(0, -0.052, 0.083);
  innerSmileMesh.visible = false;
  headPivot.add(innerSmileMesh);

  // Thin Metric Artisan Porcelain Mask (fits organically over living face!)
  const { group: maskGroup, smile: smileMesh } = porcelain(maskMat, brassMat);
  const stringMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.88 });
  const stringTie = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0036, 8, 32), stringMat);
  stringTie.rotation.x = Math.PI / 2;
  stringTie.scale.set(0.92, 1.15, 1);
  stringTie.position.set(0, 0.006, -0.012);
  stringTie.visible = false;
  const stringKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.009, 0.0028, 16, 6, 2, 3), stringMat);
  stringKnot.position.set(0, 0.006, -0.112);
  stringKnot.visible = false;
  maskGroup.add(stringTie, stringKnot);
  headPivot.add(maskGroup);

  return {
    group,
    bodyPivot,
    skirtPivot,
    torsoPivot,
    spineUpperPivot,
    leftClaviclePivot: leftMArm.claviclePivot,
    rightClaviclePivot: rightMArm.claviclePivot,
    neckPivot,
    headPivot,
    ribbonTailPivot,
    maskGroup,
    smileMesh,
    innerSmileMesh,
    stringTie,
    stringKnot,
    leftLowerLid: face.left.lowerLid,
    rightLowerLid: face.right.lowerLid,
    leftEyeGroup: face.left.eyeGroup,
    rightEyeGroup: face.right.eyeGroup,
    leftUpperLid: face.left.upperLid,
    rightUpperLid: face.right.upperLid,
    leftPupil: face.left.pupil,
    rightPupil: face.right.pupil,
    mouthJawPivot: face.jaw,
    leftLegPivot: leftMLeg.legPivot,
    rightLegPivot: rightMLeg.legPivot,
    leftKneePivot: leftMLeg.kneePivot,
    rightKneePivot: rightMLeg.kneePivot,
    leftAnklePivot: leftMLeg.anklePivot,
    rightAnklePivot: rightMLeg.anklePivot,
    leftArmGroup: leftMArm.armGroup,
    leftForearmPivot: leftMArm.forearmPivot,
    leftHandPivot: leftMArm.handPivot,
    leftFingers: leftMArm.fingersGroup,
    leftFingerJoints: leftMArm.fingers,
    leftDistalFingers: leftMArm.distalFingers,
    armGroup: rightMArm.armGroup,
    rightForearmPivot: rightMArm.forearmPivot,
    rightHandPivot: rightMArm.handPivot,
    rightFingers: rightMArm.fingersGroup,
    rightFingerJoints: rightMArm.fingers,
    rightDistalFingers: rightMArm.distalFingers,
    eyeGlowMat,
    canRoseSpoutTip,
  };
}

/**
 * Cinematic 1:1 Metric Elder Apiculturist Rig — Elder Pukhlya (1.72m sturdy mature frame):
 * Real adult elder build with tailored canvas field coat, waxed saddle-leather apron, buckled gaiter boots,
 * broad shoulders with articulated sleeves & 5-finger leather apiculturist gauntlets, weathered SSS elder face,
 * multi-lock organic silver beard & flowing mustache, brass spectacles, honeycomb frame & brass bee smoker.
 */
export function createPukhlyaModel(
  tex: ProceduralTextureSet,
  addContactShadow: ContactShadowFn,
): PukhlyaRig {
  const group = new THREE.Group();
  addContactShadow(group, tex.contactShadow, 0.58).position.y = 0.018;

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const coatMat = new THREE.MeshPhysicalMaterial({
    color: 0xa68358,
    normalMap: tex.woolNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
    sheen: 0.42,
    sheenColor: new THREE.Color(0xdcc7a4),
    side: THREE.DoubleSide,
  });
  const trouserMat = new THREE.MeshPhysicalMaterial({
    color: 0x4f4338,
    normalMap: tex.woolNormal,
    roughness: 0.90,
    sheen: 0.34,
  });
  const fleeceMat = new THREE.MeshPhysicalMaterial({
    color: 0xdccdb4,
    normalMap: tex.woolNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.94,
    sheen: 0.54,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9c7b6,
    map: tex.leatherColor,
    normalMap: tex.leatherNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.54,
    clearcoat: 0.22,
  });
  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3d6c4,
    normalMap: tex.leatherNormal,
    roughness: 0.72,
    sheen: 0.38,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1b1511, roughness: 0.92 });
  const skinMat = createLivingSkinMaterial(tex, 'pukhlya', false);
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xa86455, roughness: 0.48 });
  const beardMat = createAnisotropicHairMaterial(tex, 0xe2dcd2, 0xffffff, 0.76);
  const beardShadowMat = createAnisotropicHairMaterial(tex, 0xc8c1b5, 0xeae4da, 0.82);
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xd0af72,
    map: tex.strawColor,
    normalMap: tex.strawNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const veilMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4eee6,
    alphaMap: tex.beekeeperVeilAlpha,
    transparent: true,
    opacity: 0.32,
    roughness: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c46,
    metalness: 0.92,
    roughness: 0.24,
    roughnessMap: tex.copperPatinaRoughness,
    anisotropy: 0.78,
  });
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0xb88b4f, roughness: 0.68 });
  clothFinish(tex, coatMat, leatherMat, gloveMat);

  // 1. Sturdy Articulated Legs & Buckled Leather Gaiter Boots (Hip y = 0.87 -> Knee y = 0.48 -> Ankle y = 0.095 -> Sole y = 0)
  const makePLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.106, 0.87, 0);

    const upperTrouser = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.04, rx: 0.095, rz: 0.100 },
          { y: -0.20, rx: 0.084, rz: 0.088, foldAmp: 0.018, foldFreq: 6 },
          { y: -0.39, rx: 0.072, rz: 0.076 },
        ],
        20,
        false,
        true,
      ),
      trouserMat,
    );
    upperTrouser.castShadow = true;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.39, 0); // world y = 0.48
    const gaiter = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.01, rx: 0.072, rz: 0.076 },
          { y: -0.14, rx: 0.068, rz: 0.072, oz: -0.006 },
          { y: -0.385, rx: 0.052, rz: 0.056 },
        ],
        18,
        false,
        true,
      ),
      leatherMat,
    );
    gaiter.castShadow = true;
    for (let b = 0; b < 2; b++) {
      const gBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.014), brassMat);
      gBuckle.position.set(side * 0.068, -0.08 - b * 0.14, 0.012);
      kneePivot.add(gBuckle);
    }
    kneePivot.add(gaiter);

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.385, 0); // world y = 0.095
    const { footGroup } = createBootFoot(leatherMat, leatherMat, soleMat, brassMat, stitchMat, 1.04);
    anklePivot.add(footGroup);

    kneePivot.add(anklePivot);
    legPivot.add(upperTrouser, kneePivot);
    bodyPivot.add(legPivot);
    return { legPivot, kneePivot, anklePivot };
  };

  const leftPLeg = makePLeg(-1);
  const rightPLeg = makePLeg(1);

  // 2. Tailored Lower Coat Hem, Utility Belt & Waxed Apiculturist Apron Skirt
  const coatHemPivot = new THREE.Group();
  coatHemPivot.position.set(0, 1.00, 0);
  bodyPivot.add(coatHemPivot);

  const lowerCoat = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.44, rx: 0.248, rz: 0.198, foldAmp: 0.032, foldFreq: 10 }, // coat hem at mid-thigh y = 0.56m
        { y: -0.22, rx: 0.228, rz: 0.178, foldAmp: 0.020, foldFreq: 10 },
        { y: 0.01, rx: 0.205, rz: 0.158 },
      ],
      32,
      false,
      true,
    ),
    coatMat,
  );
  lowerCoat.castShadow = true;
  lowerCoat.receiveShadow = true;
  coatHemPivot.add(lowerCoat);

  const apronSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.236, 0.42, 20, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    leatherMat,
  );
  apronSkirt.scale.set(1.04, 1, 0.85);
  apronSkirt.position.set(0, -0.21, 0.018);
  apronSkirt.castShadow = true;
  const apronPocketCenter = new THREE.Mesh(panel(0.118, 0.088, 0.016), leatherMat);
  apronPocketCenter.position.set(0, -0.20, 0.196);
  coatHemPivot.add(apronSkirt, apronPocketCenter);

  // Saddle-leather utility belt, hexagonal honeycomb buckle & left-hip hive tools
  const belt = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.965, rx: 0.212, rz: 0.164 },
        { y: 1.015, rx: 0.208, rz: 0.162 },
      ],
      28,
      false,
      false,
    ),
    leatherMat,
  );
  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.016, 6), brassMat);
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 0.99, 0.168);
  const steelToolMat = new THREE.MeshPhysicalMaterial({ color: 0xbac3cc, metalness: 0.9, roughness: 0.28 });
  const hiveTool = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.20, 0.008), steelToolMat);
  hiveTool.position.set(-0.218, 0.92, 0.042);
  hiveTool.rotation.z = -0.15;
  const beeBrushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.20, 8), leatherMat);
  beeBrushHandle.position.set(-0.208, 0.91, -0.042);
  beeBrushHandle.rotation.z = -0.10;
  const beeBrushBristles = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.095, 0.044), fleeceMat);
  beeBrushBristles.position.set(-0.216, 0.81, -0.042);
  bodyPivot.add(belt, buckle, hiveTool, beeBrushHandle, beeBrushBristles);

  // 3. Broad-Shouldered Mature Elder Torso (`torsoPivot` @ y = 1.00)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.00, 0);
  bodyPivot.add(torsoPivot);

  const upperCoat = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.02, rx: 0.198, rz: 0.154, oz: 0.004 },
        { y: 0.12, rx: 0.206, rz: 0.158, oz: 0.010, frontBulge: 0.06 },
        { y: 0.26, rx: 0.205, rz: 0.148, oz: 0.014, backBulge: 0.08 }, // natural sloping elder shoulders
        { y: 0.35, rx: 0.168, rz: 0.122, oz: 0.008 },
        { y: 0.405, rx: 0.100, rz: 0.090, oz: 0.008 },
      ],
      32,
      true,
      true,
    ),
    coatMat,
  );
  upperCoat.castShadow = true;
  upperCoat.receiveShadow = true;
  torsoPivot.add(upperCoat);

  // Curved conforming leather apron chest bib, brass straps & soft shearling shawl collar
  const apronBib = new THREE.Mesh(
    new THREE.CylinderGeometry(0.186, 0.206, 0.24, 20, 1, true, -Math.PI * 0.26, Math.PI * 0.52),
    leatherMat,
  );
  apronBib.scale.set(1.0, 1.0, 0.80);
  apronBib.position.set(0, 0.155, 0.012);
  for (const ax of [-0.080, 0.080]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.17, 0.014), leatherMat);
    strap.position.set(ax, 0.305, 0.128);
    strap.rotation.x = -0.38;
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.016, 0.016), brassMat);
    sb.position.set(ax, 0.258, 0.154);
    torsoPivot.add(strap, sb);
  }
  const shearlingCollar = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.026, 12, 26), fleeceMat);
  shearlingCollar.rotation.x = Math.PI / 2 + 0.08;
  shearlingCollar.scale.set(1.08, 0.90, 0.90);
  shearlingCollar.position.set(0, 0.398, 0.010);
  shearlingCollar.castShadow = true;
  torsoPivot.add(apronBib, shearlingCollar);

  const spineUpperPivot = new THREE.Group();
  spineUpperPivot.position.set(0, 0.21, 0); // world y = 1.21
  torsoPivot.add(spineUpperPivot);

  // 4. Broad Articulated Elder Arms & 5-Finger Leather Apiculturist Gauntlets (natural 20° sloping shoulders!)
  const makePArm = (side: -1 | 1) => {
    const claviclePivot = new THREE.Group();
    claviclePivot.position.set(side * 0.046, 0.132, 0.010); // sloping cleanly from collar!

    const clavYoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.040, 0.11, 8, 12), coatMat);
    clavYoke.rotation.z = side * (Math.PI / 2 - 0.32);
    clavYoke.position.set(side * 0.068, -0.010, 0);
    claviclePivot.add(clavYoke);

    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.140, -0.028, 0); // net shoulder X = ±0.186m, natural sloped elder silhouette
    armPivot.rotation.z = side * 0.05;

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 12), coatMat);
    shoulder.scale.set(0.95, 1.05, 0.95);
    shoulder.castShadow = true;
    const upperSleeve = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.010, rx: 0.054, rz: 0.056 },
          { y: -0.14, rx: 0.054, rz: 0.056, foldAmp: 0.020, foldFreq: 6 },
          { y: -0.305, rx: 0.050, rz: 0.052 },
        ],
        20,
        true,
        true,
      ),
      coatMat,
    );
    upperSleeve.castShadow = true;
    const elbowPatch = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), leatherMat);
    elbowPatch.scale.set(0.85, 1.3, 0.45);
    elbowPatch.position.set(0, -0.30, -0.042);
    armPivot.add(shoulder, upperSleeve, elbowPatch);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.305, 0);
    forearmPivot.rotation.set(-0.26, 0, -side * 0.05);

    // Flared leather apiculturist gauntlet cuff tapering to wrist
    const cuff = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.02, rx: 0.064, rz: 0.064 },
          { y: -0.06, rx: 0.056, rz: 0.056, foldAmp: 0.018, foldFreq: 6 },
          { y: -0.18, rx: 0.045, rz: 0.044 },
          { y: -0.265, rx: 0.036, rz: 0.034 },
        ],
        18,
        true,
        true,
      ),
      gloveMat,
    );
    cuff.castShadow = true;
    forearmPivot.add(cuff);

    const handRig = createHumanHand(side, gloveMat, null, 1.06);
    handRig.handPivot.position.set(0, -0.265, 0.004);
    forearmPivot.add(handRig.handPivot);
    armPivot.add(forearmPivot);
    claviclePivot.add(armPivot);
    return { claviclePivot, armPivot, forearmPivot, ...handRig };
  };

  const leftArm = makePArm(-1);
  const rightArm = makePArm(1);
  spineUpperPivot.add(leftArm.claviclePivot, rightArm.claviclePivot);

  // Wooden Honeycomb Frame held in left gauntlet hand
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0.015, -0.095, 0.045);
  frameGroup.rotation.set(0.28, 0.32, 0.10);
  const woodFrameMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.8,
  });
  const combMat = new THREE.MeshPhysicalMaterial({ color: 0xe3a83b, roughness: 0.36, clearcoat: 0.45 });
  const cappedWaxMat = new THREE.MeshPhysicalMaterial({ color: 0xf7dca2, roughness: 0.28, clearcoat: 0.65 });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.022, 0.26), woodFrameMat);
  topBar.position.y = 0.075;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.22), woodFrameMat);
  botBar.position.y = -0.070;
  for (const sz of [-0.105, 0.105]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.15, 0.020), woodFrameMat);
    stile.position.set(0, 0.002, sz);
    frameGroup.add(stile);
  }
  const waxCore = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.13, 0.195), combMat);
  waxCore.castShadow = true;
  const honeyPatch = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.070, 0.13), cappedWaxMat);
  honeyPatch.position.set(0, 0.022, 0.012);
  frameGroup.add(topBar, botBar, waxCore, honeyPatch);
  leftArm.handPivot.add(frameGroup);

  // Brass & Leather Bellows Bee Smoker held naturally in right gauntlet hand
  const smokerGroup = new THREE.Group();
  smokerGroup.position.set(-0.018, -0.085, 0.115);
  smokerGroup.rotation.set(0.28, 0, -0.06);
  const smokerCan = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.19, 18), brassMat);
  smokerCan.castShadow = true;
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.125, 16), brassMat);
  spout.position.set(0, 0.145, 0.018);
  spout.rotation.x = 0.30;
  const emberGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xe66e1a }),
  );
  emberGlow.position.set(0, 0.185, 0.042);
  const smokerSpoutTip = new THREE.Object3D();
  smokerSpoutTip.position.set(0, 0.21, 0.056);

  const smokerBellowsPivot = new THREE.Group();
  smokerBellowsPivot.position.set(0.022, -0.058, -0.055);
  const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.145, 0.085), leatherMat);
  bellows.position.set(0.008, 0.068, -0.018);
  bellows.castShadow = true;
  const bellowsPleat = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.012, 0.088), brassMat);
  bellowsPleat.position.set(0.008, 0.068, -0.018);
  smokerBellowsPivot.add(bellows, bellowsPleat);

  const smokerGrip = new THREE.Mesh(
    taper(
      [
        [0.012, 0.052, -0.078, 0.008],
        [0.002, 0.020, -0.140, 0.010],
        [0, -0.048, -0.142, 0.010],
        [0.012, -0.068, -0.074, 0.008],
      ],
      12,
      7,
    ),
    leatherMat,
  );
  smokerGroup.add(smokerCan, spout, emberGlow, smokerSpoutTip, smokerBellowsPivot, smokerGrip);
  rightArm.handPivot.add(smokerGroup);

  // 5. Weathered Elder Neck, Metric Sculpted Head, Organic Layered Silver Beard, Spectacles & Veil Hat
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.175, 0.016); // world y = 1.385m (gentle elder forward head carriage)
  spineUpperPivot.add(neckPivot);

  const neck = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: -0.026, rx: 0.068, rz: 0.064 },
        { y: 0.036, rx: 0.056, rz: 0.056, oz: 0.006 },
        { y: 0.095, rx: 0.054, rz: 0.056, oz: 0.010 },
      ],
      20,
      false,
      true,
    ),
    skinMat,
  );
  neck.castShadow = true;
  neckPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.190, 0.015); // world y = 1.575m eye center -> crown 1.69m!
  neckPivot.add(headPivot);

  const face = portrait(headPivot, 'pukhlya', tex, skinMat, beardMat, lipMat);

  // Silver elder sideburns & nape hair beneath straw hat (high hairline cleanly under brim)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.50),
    beardShadowMat,
  );
  hairCap.scale.set(0.96, 1.14, 1.10);
  hairCap.rotation.x = -0.76;
  hairCap.position.set(0, 0.012, -0.016);
  headPivot.add(hairCap);

  for (let n = -3; n <= 3; n++) {
    const nx = n * 0.018;
    const lock = new THREE.Mesh(
      taper(
        [
          [nx, 0.035, -0.094 + nx * nx * 2.0, 0.014],
          [nx * 1.05, -0.035, -0.098 + nx * nx * 2.2, 0.015],
          [nx * 0.95, -0.098, -0.082 + nx * nx * 2.0, 0.005],
        ],
        12,
        6,
      ),
      n % 2 === 0 ? beardMat : beardShadowMat,
    );
    headPivot.add(lock);
  }

  // Organic Layered Elder Mustache (curved tapered multi-strand sweeps, NOT white sausages!)
  const mustachePivot = new THREE.Group();
  mustachePivot.position.set(0, -0.044, 0.086);
  for (const s of [-1, 1] as const) {
    for (let mIdx = 0; mIdx < 3; mIdx++) {
      const mStrand = new THREE.Mesh(
        taper(
          [
            [s * 0.003, 0.003 - mIdx * 0.002, 0.004, 0.0065],
            [s * (0.018 + mIdx * 0.004), 0.001 - mIdx * 0.004, 0.001 - mIdx * 0.002, 0.0085],
            [s * (0.036 + mIdx * 0.005), -0.012 - mIdx * 0.005, -0.010 - mIdx * 0.003, 0.0065],
            [s * (0.048 + mIdx * 0.004), -0.028 - mIdx * 0.005, -0.022 - mIdx * 0.004, 0.0018],
          ],
          12,
          6,
        ),
        mIdx === 1 ? beardShadowMat : beardMat,
      );
      mustachePivot.add(mStrand);
    }
  }
  headPivot.add(mustachePivot);

  // Full Organic Multi-Layered Silver Elder Beard (curved flowing locks wrapping cheeks & jaw!)
  const beardPivot = new THREE.Group();
  beardPivot.position.set(0, -0.068, 0.072);
  for (let i = -6; i <= 6; i++) {
    const u = i / 6; // -1..1
    const bx = u * 0.068;
    const bz = -u * u * 0.056;
    const len = 0.142 * (1 - Math.abs(u) * 0.48) + Math.sin(i * 1.9) * 0.010;
    const waveX = Math.sin(i * 2.4) * 0.006;
    const lock = new THREE.Mesh(
      taper(
        [
          [bx, 0.038 * Math.abs(u) + 0.010, bz - 0.008, 0.0135],
          [bx * 0.96 + waveX * 0.4, -len * 0.34, bz + 0.008, 0.0165],
          [bx * 0.84 + waveX, -len * 0.72, bz + 0.012, 0.0125],
          [bx * 0.68 + waveX * 1.2, -len, bz + 0.006, 0.0022],
        ],
        14,
        7,
      ),
      i % 2 === 0 ? beardMat : beardShadowMat,
    );
    lock.castShadow = true;
    beardPivot.add(lock);
  }
  headPivot.add(beardPivot);

  // Delicate Round Brass Spectacles seated accurately over metric eye orbits & nasal bridge
  const specLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6efe8,
    roughness: 0.06,
    transparent: true,
    opacity: 0.20,
    clearcoat: 1.0,
  });
  for (const sx of [-0.032, 0.032]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0018, 6, 24), brassMat);
    rim.position.set(sx, 0.006, 0.088);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), specLensMat);
    lens.position.set(sx, 0.006, 0.088);
    // Temple wire back toward ear
    const temple = new THREE.Mesh(
      taper(
        [
          [sx + (sx < 0 ? -0.018 : 0.018), 0.007, 0.086, 0.0012],
          [sx < 0 ? -0.072 : 0.072, 0.006, 0.015, 0.0012],
          [sx < 0 ? -0.074 : 0.074, 0.002, -0.010, 0.0010],
        ],
        8,
        5,
      ),
      brassMat,
    );
    headPivot.add(rim, lens, temple);
  }
  const specBridge = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0016, 6, 12, Math.PI), brassMat);
  specBridge.position.set(0, 0.008, 0.091);
  headPivot.add(specBridge);

  // Woven Straw Apiculturist Sun Hat & Translucent Hexagonal Mesh Veil
  const helmetGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.132),
      new THREE.Vector2(0.062, 0.128),
      new THREE.Vector2(0.092, 0.104),
      new THREE.Vector2(0.100, 0.056),
      new THREE.Vector2(0.184, 0.042),
      new THREE.Vector2(0.188, 0.036),
      new THREE.Vector2(0.098, 0.050),
    ],
    36,
  );
  const helmet = new THREE.Mesh(helmetGeo, hatMat);
  helmet.position.set(0, 0.012, -0.004);
  helmet.castShadow = true;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.101, 0.104, 0.018, 32), leatherMat);
  hatBand.position.set(0, 0.075, -0.004);
  const beePin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), brassMat);
  beePin.scale.set(1.3, 0.85, 0.85);
  beePin.position.set(0.088, 0.077, 0.054);

  const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.142, 0.20, 28, 1, true), veilMat);
  veil.position.set(0, -0.052, -0.002);
  const veilHem = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.0035, 6, 28), leatherMat);
  veilHem.rotation.x = Math.PI / 2;
  veilHem.position.set(0, -0.152, -0.002);
  headPivot.add(helmet, hatBand, beePin, veil, veilHem);

  return {
    group,
    bodyPivot,
    torsoPivot,
    spineUpperPivot,
    leftClaviclePivot: leftArm.claviclePivot,
    rightClaviclePivot: rightArm.claviclePivot,
    neckPivot,
    headPivot,
    leftLegPivot: leftPLeg.legPivot,
    rightLegPivot: rightPLeg.legPivot,
    leftKneePivot: leftPLeg.kneePivot,
    rightKneePivot: rightPLeg.kneePivot,
    leftAnklePivot: leftPLeg.anklePivot,
    rightAnklePivot: rightPLeg.anklePivot,
    coatHemPivot,
    leftArmPivot: leftArm.armPivot,
    leftForearmPivot: leftArm.forearmPivot,
    leftHandPivot: leftArm.handPivot,
    leftFingers: leftArm.fingersGroup,
    leftFingerJoints: leftArm.fingers,
    leftDistalFingers: leftArm.distalFingers,
    rightArmPivot: rightArm.armPivot,
    rightForearmPivot: rightArm.forearmPivot,
    rightHandPivot: rightArm.handPivot,
    rightFingers: rightArm.fingersGroup,
    rightFingerJoints: rightArm.fingers,
    rightDistalFingers: rightArm.distalFingers,
    leftLowerLid: face.left.lowerLid,
    rightLowerLid: face.right.lowerLid,
    leftEyeGroup: face.left.eyeGroup,
    rightEyeGroup: face.right.eyeGroup,
    leftLid: face.left.lid,
    rightLid: face.right.lid,
    leftBrow: face.left.brow,
    rightBrow: face.right.brow,
    mustachePivot,
    mouthJawPivot: face.jaw,
    beardPivot,
    smokerGroup,
    smokerBellowsPivot,
    smokerSpoutTip,
    leftPupil: face.left.pupil,
    rightPupil: face.right.pupil,
  };
}

/**
 * Uncanny Tall Gaunt Human Watcher Silhouette (1.98m tall) at the field edge (Days 5–21):
 * Tailored long dark wool greatcoat with layered storm capelet, upturned lapels, sculpted
 * shadowed human head & jaw beneath a shaped wide-brim fedora, faint amber eye glints,
 * and hanging articulated sleeves ending in long gloved 5-fingered human hands.
 */
export function createEdgeSilhouetteGroup(): EdgeSilhouetteRig {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d0a13,
    roughness: 0.94,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x2d243b),
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: 0x171220,
    roughness: 0.88,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x3a2e4d),
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.62 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({
    color: 0xd9a24e,
    transparent: true,
    opacity: 0.46,
  });

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Tailored full-length greatcoat (grounded cleanly with dark boots visible at hem)
  const greatcoat = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 0.14, rx: 0.34, rz: 0.25, foldAmp: 0.045, foldFreq: 9 },
        { y: 0.62, rx: 0.25, rz: 0.18, foldAmp: 0.030, foldFreq: 9 },
        { y: 1.12, rx: 0.175, rz: 0.125, foldAmp: 0.015, foldFreq: 9 }, // gaunt waist taper
        { y: 1.44, rx: 0.228, rz: 0.142, oz: 0.012 }, // broad gaunt shoulders
        { y: 1.62, rx: 0.195, rz: 0.122, oz: 0.008 },
        { y: 1.68, rx: 0.088, rz: 0.078, oz: 0.004 },
      ],
      32,
      false,
      true,
    ),
    coatMat,
  );
  greatcoat.castShadow = true;

  // Dark tailored trousers & grounded boots beneath greatcoat hem
  for (const bx of [-0.092, 0.092]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.044, 0.24, 12), coatMat);
    leg.position.set(bx, 0.16, 0.0);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.11, 6, 10), gloveMat);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(0.95, 1.0, 0.68);
    boot.position.set(bx, 0.031, 0.038);
    bodyPivot.add(leg, boot);
  }

  // Layered storm capelet & upturned coat collar
  const capelet = new THREE.Mesh(
    sculptOrganicTube(
      [
        { y: 1.32, rx: 0.285, rz: 0.195, foldAmp: 0.035, foldFreq: 10 },
        { y: 1.54, rx: 0.242, rz: 0.155, foldAmp: 0.022, foldFreq: 10 },
        { y: 1.66, rx: 0.115, rz: 0.095 },
      ],
      28,
      false,
      false,
    ),
    trimMat,
  );
  const highCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.118, 0.135, 18, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    trimMat,
  );
  highCollar.position.set(0, 1.72, -0.008);

  // Hanging gaunt tailored arms ending in slender 5-finger gloved human hands
  const makeWatcherArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.225, 1.58, 0.004);
    const sleeve = new THREE.Mesh(
      sculptOrganicTube(
        [
          { y: 0.02, rx: 0.062, rz: 0.062 },
          { y: -0.34, rx: 0.050, rz: 0.052, foldAmp: 0.022, foldFreq: 6 },
          { y: -0.66, rx: 0.042, rz: 0.044 },
        ],
        16,
        true,
        true,
      ),
      coatMat,
    );
    sleeve.castShadow = true;
    const hand = createHumanHand(side, gloveMat, null, 1.05);
    hand.handPivot.position.set(0, -0.66, 0.008);
    for (let fi = 0; fi < hand.fingers.length; fi++) {
      hand.fingers[fi].rotation.x = 0.22 + fi * 0.07;
      hand.distalFingers[fi].rotation.x = 0.25 + fi * 0.05;
    }
    pivot.add(sleeve, hand.handPivot);
    return pivot;
  };
  const leftArmPivot = makeWatcherArm(-1);
  const rightArmPivot = makeWatcherArm(1);

  // Sculpted gaunt shadowed human head beneath wide-brimmed felt hat
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.81, 0.015);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.055, 0.11, 14), coatMat);
  neck.position.set(0, -0.105, -0.005);

  // Sculpted gaunt cranium + jaw silhouette (not a featureless sphere)
  const headGeo = new THREE.SphereGeometry(1, 28, 22);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const nx = hp.getX(i);
    const ny = hp.getY(i);
    const nz = hp.getZ(i);
    const jaw = THREE.MathUtils.smoothstep(-ny, 0.05, 0.95);
    const x = nx * 0.072 * (1 - jaw * 0.30);
    const y = ny * 0.116;
    const z = nz >= 0 ? nz * 0.088 : nz * 0.102;
    const nose = Math.max(0, nz) * Math.exp(-((x / 0.010) ** 2 + ((y + 0.015) / 0.022) ** 2)) * 0.016;
    hp.setXYZ(i, x, y, z + nose);
  }
  headGeo.computeVertexNormals();
  const shadowHead = new THREE.Mesh(headGeo, coatMat);

  // Shaped wide-brim felt fedora with creased crown
  const hatGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.148),
      new THREE.Vector2(0.048, 0.138),
      new THREE.Vector2(0.084, 0.152),
      new THREE.Vector2(0.098, 0.082),
      new THREE.Vector2(0.245, 0.062),
      new THREE.Vector2(0.252, 0.056),
      new THREE.Vector2(0.095, 0.074),
    ],
    32,
  );
  const hat = new THREE.Mesh(hatGeo, trimMat);
  hat.position.set(0, 0.015, -0.006);
  hat.rotation.x = 0.08; // tilted ominously forward casting shadow over eyes

  for (const ex of [-0.030, 0.030]) {
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), eyeGlintMat);
    glint.position.set(ex, 0.010, 0.078);
    headPivot.add(glint);
  }
  headPivot.add(neck, shadowHead, hat);

  bodyPivot.add(greatcoat, capelet, highCollar, leftArmPivot, rightArmPivot, headPivot);
  return { group, bodyPivot, headPivot, leftArmPivot, rightArmPivot };
}
