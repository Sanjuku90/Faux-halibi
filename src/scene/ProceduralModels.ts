import * as THREE from 'three';
import { EvidencePiece } from '../engine/types';
import {
  createAsphaltRainTexture,
  createDashboardTexture,
  createDossierTexture,
  createEvidenceTexture,
  createGalleryWallTexture,
  createNightWindowTexture,
  createPaintingTexture,
  createParquetTexture,
  createPoliceTapeTexture,
  createReserveFloorTexture,
  createReserveWallTexture,
  createTableTopTexture,
  createWoodTableTexture,
} from './ProceduralTextures';

export interface InspectorRig {
  root: THREE.Group;
  chairGroup: THREE.Group;
  legsGroup: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  browGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  mouthGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  penMesh: THREE.Mesh | null;
  coatMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  tieMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  trouserMat: THREE.MeshStandardMaterial;
  glassesGroup: THREE.Group;
  longHairBack: THREE.Group;
}

export interface TapeRecorderRig {
  root: THREE.Group;
  leftReel: THREE.Group;
  rightReel: THREE.Group;
  recLedMaterial: THREE.MeshStandardMaterial;
}

export interface DeskLampRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  spotLight: THREE.SpotLight;
}

export interface SmartphonePropRig {
  root: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
}

export interface StreetCarRig {
  root: THREE.Group;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  wheelGroup: THREE.Group;
  passingLight: THREE.PointLight;
}

export interface ArtGalleryRig {
  root: THREE.Group;
  policeBlueLight: THREE.PointLight;
  policeRedLight: THREE.PointLight;
  cordonTape: THREE.Mesh;
  spotlightCenter: THREE.SpotLight;
}

export interface GalleryReserveRig {
  root: THREE.Group;
  uvSpotLight: THREE.SpotLight;
  uvTubeMat: THREE.MeshStandardMaterial;
  uvPaintingMat: THREE.MeshStandardMaterial;
  keypadLedMat: THREE.MeshStandardMaterial;
  ceilingFan: THREE.Group;
}

export const TABLE_TOP_Y = 0.76;

export function createInterrogationTable(anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'InterrogationTable';

  const topTex = createTableTopTexture(anisotropy);
  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.68,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x525b66,
    roughness: 0.34,
    metalness: 0.84,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.24,
    metalness: 0.9,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    roughness: 0.92,
    metalness: 0.05,
  });

  const topMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.048, 1.12), topMat);
  topMesh.position.y = TABLE_TOP_Y - 0.024;
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  const rimMesh = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.04, 1.15), trimMat);
  rimMesh.position.y = TABLE_TOP_Y - 0.027;
  group.add(rimMesh);

  const apronMesh = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.058, 0.88), trimMat);
  apronMesh.position.y = TABLE_TOP_Y - 0.078;
  group.add(apronMesh);

  const legPositions: [number, number][] = [
    [-0.94, -0.44],
    [0.94, -0.44],
    [-0.94, 0.44],
    [0.94, 0.44],
  ];
  const legGeo = new THREE.CylinderGeometry(0.026, 0.024, TABLE_TOP_Y - 0.06, 16);
  const padGeo = new THREE.CylinderGeometry(0.034, 0.036, 0.02, 16);

  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, (TABLE_TOP_Y - 0.06) / 2 + 0.01, lz);
    leg.castShadow = true;
    group.add(leg);

    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lx, 0.01, lz);
    group.add(pad);
  }

  return group;
}

export function createWoodDesk(anisotropy: number, darkWalnut: boolean): THREE.Group {
  const group = new THREE.Group();
  const woodTex = createWoodTableTexture(anisotropy, darkWalnut);
  const woodMat = new THREE.MeshPhysicalMaterial({
    map: woodTex,
    roughness: darkWalnut ? 0.34 : 0.48,
    metalness: 0.04,
    clearcoat: darkWalnut ? 0.45 : 0.18,
    clearcoatRoughness: 0.32,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0x9c7b42,
    roughness: 0.3,
    metalness: 0.85,
  });

  const topMesh = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.052, 1.08), woodMat);
  topMesh.position.y = TABLE_TOP_Y - 0.026;
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.075, 0.9), woodMat);
  apron.position.y = TABLE_TOP_Y - 0.088;
  group.add(apron);

  const legPositions: [number, number][] = [
    [-0.92, -0.42],
    [0.92, -0.42],
    [-0.92, 0.42],
    [0.92, 0.42],
  ];
  const legGeo = new THREE.BoxGeometry(0.055, TABLE_TOP_Y - 0.06, 0.055);
  const footGeo = new THREE.BoxGeometry(0.062, 0.04, 0.062);

  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, (TABLE_TOP_Y - 0.06) / 2 + 0.01, lz);
    leg.castShadow = true;
    group.add(leg);

    const foot = new THREE.Mesh(footGeo, brassMat);
    foot.position.set(lx, 0.02, lz);
    group.add(foot);
  }

  return group;
}

export function createArticulatedLamp(allowShadows: boolean): DeskLampRig {
  const root = new THREE.Group();
  root.position.set(-0.78, TABLE_TOP_Y, -0.26);

  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.78,
    metalness: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb89552,
    roughness: 0.28,
    metalness: 0.88,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x1b3a2f,
    roughness: 0.32,
    metalness: 0.45,
    side: THREE.DoubleSide,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffc66b,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.032, 24), castIronMat);
  base.position.y = 0.016;
  base.castShadow = true;
  root.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 16), brassMat);
  collar.position.y = 0.052;
  root.add(collar);

  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 12), brassMat);
  arm1.position.set(-0.04, 0.21, 0.02);
  arm1.rotation.z = 0.22;
  arm1.rotation.x = 0.1;
  arm1.castShadow = true;
  root.add(arm1);

  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 14), brassMat);
  elbow.position.set(-0.08, 0.37, 0.04);
  root.add(elbow);

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 12), brassMat);
  arm2.position.set(0.04, 0.45, 0.09);
  arm2.rotation.z = -0.92;
  arm2.rotation.x = 0.24;
  arm2.castShadow = true;
  root.add(arm2);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.17, 0.51, 0.14);
  headGroup.rotation.set(0.32, 0.42, -0.32);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.115, 0.14, 24, 1, true),
    shadeMat,
  );
  shade.castShadow = true;
  headGroup.add(shade);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.04, 16), brassMat);
  cap.position.y = 0.075;
  headGroup.add(cap);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), bulbMat);
  bulb.position.y = -0.025;
  headGroup.add(bulb);

  const spotLight = new THREE.SpotLight(0xffdfb0, 5.2, 6.8, Math.PI / 4.0, 0.65, 1.35);
  spotLight.position.set(0, -0.02, 0);
  spotLight.target.position.set(0.35, -0.58, 0.12);
  if (allowShadows) {
    spotLight.castShadow = true;
    spotLight.shadow.mapSize.set(1024, 1024);
    spotLight.shadow.bias = -0.0005;
    spotLight.shadow.normalBias = 0.02;
  }
  headGroup.add(spotLight);
  headGroup.add(spotLight.target);

  root.add(headGroup);
  return { root, headGroup, bulbMat, spotLight };
}

export function createInspectorMoreau(): InspectorRig {
  const root = new THREE.Group();
  root.position.set(0, 0, -0.82);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    roughness: 0.78,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xdbe0e8,
    roughness: 0.6,
    metalness: 0.02,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0x6b1d28,
    roughness: 0.45,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc99c80,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.84,
    metalness: 0.06,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.22,
    metalness: 0.9,
  });
  const chairMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.56,
    metalness: 0.22,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f13,
    roughness: 0.42,
    metalness: 0.15,
  });

  // Chair group (hidden when character is standing in gallery / reserve)
  const chairGroup = new THREE.Group();
  const chairSeat = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.21, 0.14, 8, 16),
    chairMat,
  );
  chairSeat.rotation.z = Math.PI / 2;
  chairSeat.scale.set(0.28, 1.0, 1.08);
  chairSeat.position.set(0, 0.45, 0.02);
  chairGroup.add(chairSeat);

  const chairBack = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.2, 0.36, 8, 16),
    chairMat,
  );
  chairBack.scale.set(1.08, 1.0, 0.24);
  chairBack.position.set(0, 0.82, -0.22);
  chairBack.rotation.x = -0.06;
  chairBack.castShadow = true;
  chairGroup.add(chairBack);

  const chairStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.032, 0.43, 14),
    metalMat,
  );
  chairStem.position.set(0, 0.225, 0);
  chairGroup.add(chairStem);

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const starArm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.26), metalMat);
    starArm.position.set(Math.sin(ang) * 0.12, 0.03, Math.cos(ang) * 0.12);
    starArm.rotation.y = ang;
    chairGroup.add(starArm);
  }
  root.add(chairGroup);

  // Standing legs group (enabled when chairGroup is hidden)
  const legsGroup = new THREE.Group();
  legsGroup.visible = false;
  const buildLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0, 0.02);
    const thighAndCalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.056, 0.84, 14),
      trouserMat,
    );
    thighAndCalf.position.y = 0.44;
    thighAndCalf.castShadow = true;
    leg.add(thighAndCalf);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.055, 0.19), shoeMat);
    shoe.position.set(0, 0.028, 0.035);
    shoe.castShadow = true;
    leg.add(shoe);
    legsGroup.add(leg);
  };
  buildLeg(-0.095);
  buildLeg(0.095);
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.14, 18), trouserMat);
  pelvis.scale.set(1.15, 1, 0.72);
  pelvis.position.set(0, 0.85, 0.02);
  legsGroup.add(pelvis);
  root.add(legsGroup);

  // Upper body assembly
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.51, 0.02);

  // Tapered tailored jacket torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.185, 0.52, 24),
    coatMat,
  );
  torso.scale.set(1.22, 1, 0.72);
  torso.position.y = 0.26;
  torso.castShadow = true;
  upperBody.add(torso);

  const shoulders = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.108, 0.33, 10, 18),
    coatMat,
  );
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(0.92, 1.0, 0.88);
  shoulders.position.y = 0.465;
  shoulders.castShadow = true;
  upperBody.add(shoulders);

  // Shirt front & crisp collar
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.24, 0.04), shirtMat);
  shirt.position.set(0, 0.415, 0.128);
  upperBody.add(shirt);

  const collarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.03), shirtMat);
  collarLeft.position.set(-0.042, 0.53, 0.088);
  collarLeft.rotation.set(0.2, 0.25, -0.35);
  upperBody.add(collarLeft);

  const collarRight = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.03), shirtMat);
  collarRight.position.set(0.042, 0.53, 0.088);
  collarRight.rotation.set(0.2, -0.25, 0.35);
  upperBody.add(collarRight);

  // Jacket V-lapels
  const lapelGeo = new THREE.BoxGeometry(0.062, 0.25, 0.026);
  const lapelLeft = new THREE.Mesh(lapelGeo, coatMat);
  lapelLeft.position.set(-0.072, 0.415, 0.138);
  lapelLeft.rotation.set(-0.05, 0.18, -0.26);
  upperBody.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, coatMat);
  lapelRight.position.set(0.072, 0.415, 0.138);
  lapelRight.rotation.set(-0.05, -0.18, 0.26);
  upperBody.add(lapelRight);

  // Tie + tie knot + metallic clip
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.23, 8), tieMat);
  tie.scale.set(1, 1, 0.45);
  tie.position.set(0, 0.36, 0.149);
  upperBody.add(tie);

  const tieKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.03, 8), tieMat);
  tieKnot.position.set(0, 0.485, 0.148);
  upperBody.add(tieKnot);

  const tieClip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.008), metalMat);
  tieClip.position.set(0.004, 0.365, 0.158);
  upperBody.add(tieClip);

  // Sculpted neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.11, 18), skinMat);
  neck.position.set(0, 0.56, 0.022);
  upperBody.add(neck);

  // Head assembly
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.695, 0.032);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.123, 28, 22), skinMat);
  cranium.scale.set(0.91, 1.12, 1.0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Tapered jaw / chin contour
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), skinMat);
  jaw.scale.set(0.92, 0.85, 0.96);
  jaw.position.set(0, -0.056, 0.026);
  headGroup.add(jaw);

  // Sculpted ears
  const earGeo = new THREE.SphereGeometry(0.024, 12, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.45, 1.15, 0.72);
  leftEar.position.set(-0.114, -0.004, -0.005);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.scale.set(0.45, 1.15, 0.72);
  rightEar.position.set(0.114, -0.004, -0.005);
  headGroup.add(leftEar, rightEar);

  // Fitted hair crown
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.127, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.57),
    hairMat,
  );
  hair.scale.set(0.94, 1.1, 1.03);
  hair.position.set(0, 0.024, -0.012);
  hair.rotation.x = -0.24;
  headGroup.add(hair);

  // Curved multi-part layered hair for Sophie Laurent (replaces boxy cube!)
  const longHairBack = new THREE.Group();
  const hairCascade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.145, 0.27, 22, 1, false, Math.PI * 0.52, Math.PI * 0.96),
    hairMat,
  );
  hairCascade.scale.set(0.95, 1, 1.04);
  hairCascade.position.set(0, -0.08, -0.015);
  longHairBack.add(hairCascade);

  const leftSideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.17, 8, 12), hairMat);
  leftSideWave.position.set(-0.105, -0.065, -0.012);
  leftSideWave.rotation.z = -0.1;
  longHairBack.add(leftSideWave);

  const rightSideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.17, 8, 12), hairMat);
  rightSideWave.position.set(0.105, -0.065, -0.012);
  rightSideWave.rotation.z = 0.1;
  longHairBack.add(rightSideWave);

  const chignon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 14), hairMat);
  chignon.scale.set(1.15, 0.9, 0.85);
  chignon.position.set(0, -0.075, -0.115);
  longHairBack.add(chignon);

  longHairBack.visible = false;
  headGroup.add(longHairBack);

  // Sculpted nose bridge + tip
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.015, 0.048, 10),
    skinMat,
  );
  noseBridge.position.set(0, -0.004, 0.121);
  noseBridge.rotation.x = -0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), skinMat);
  noseTip.scale.set(1.05, 0.78, 1.0);
  noseTip.position.set(0, -0.025, 0.13);
  headGroup.add(noseTip);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe8e4dc,
    roughness: 0.3,
    metalness: 0.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.2,
    metalness: 0.12,
  });

  const buildEye = (x: number) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(x, 0.02, 0.101);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 14, 12), eyeWhiteMat);
    sclera.scale.set(1.05, 0.82, 0.65);
    eyePivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 12, 10), irisMat);
    iris.position.set(0, 0, 0.009);
    iris.scale.set(1, 1, 0.5);
    eyePivot.add(iris);

    const eyelid = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.022, 6, 10), skinMat);
    eyelid.rotation.z = Math.PI / 2;
    eyelid.position.set(0, 0.015, 0.006);
    eyePivot.add(eyelid);

    headGroup.add(eyePivot);
    return eyelid;
  };

  const leftEyelid = buildEye(-0.04);
  const rightEyelid = buildEye(0.04);

  // Glasses with temple arms
  const glassesGroup = new THREE.Group();
  const rimGeo = new THREE.TorusGeometry(0.026, 0.003, 8, 24);
  const leftRim = new THREE.Mesh(rimGeo, metalMat);
  leftRim.position.set(-0.04, 0.02, 0.118);
  glassesGroup.add(leftRim);

  const rightRim = new THREE.Mesh(rimGeo, metalMat);
  rightRim.position.set(0.04, 0.02, 0.118);
  glassesGroup.add(rightRim);

  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.026, 8), metalMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.024, 0.12);
  glassesGroup.add(bridge);

  const templeGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 0.12, 8);
  const leftTemple = new THREE.Mesh(templeGeo, metalMat);
  leftTemple.rotation.x = Math.PI / 2;
  leftTemple.position.set(-0.068, 0.024, 0.06);
  const rightTemple = new THREE.Mesh(templeGeo, metalMat);
  rightTemple.rotation.x = Math.PI / 2;
  rightTemple.position.set(0.068, 0.024, 0.06);
  glassesGroup.add(leftTemple, rightTemple);

  headGroup.add(glassesGroup);

  const browGroup = new THREE.Group();
  browGroup.position.set(0, 0.052, 0.116);
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.032, 6, 10), hairMat);
  leftBrow.rotation.z = Math.PI / 2;
  leftBrow.position.x = -0.042;
  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.032, 6, 10), hairMat);
  rightBrow.rotation.z = Math.PI / 2;
  rightBrow.position.x = 0.042;
  browGroup.add(leftBrow, rightBrow);
  headGroup.add(browGroup);

  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x6f4338,
    roughness: 0.68,
    metalness: 0.02,
  });
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.057, 0.114);
  const mouthCenter = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.032, 6, 10), mouthMat);
  mouthCenter.rotation.z = Math.PI / 2;
  const mouthLeftCorner = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.011), mouthMat);
  mouthLeftCorner.position.set(-0.023, 0, -0.003);
  const mouthRightCorner = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.011), mouthMat);
  mouthRightCorner.position.set(0.023, 0, -0.003);
  mouthGroup.add(mouthCenter, mouthLeftCorner, mouthRightCorner);
  headGroup.add(mouthGroup);

  upperBody.add(headGroup);

  // Articulated arms with shirt cuffs & wristwatch
  const buildArm = (side: -1 | 1, withPen: boolean) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.24, 0.43, 0.05);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.28, 14), coatMat);
    upper.position.set(0, -0.1, 0.08);
    upper.rotation.x = -0.75;
    upper.castShadow = true;
    arm.add(upper);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.27, 14), coatMat);
    fore.position.set(-side * 0.05, -0.17, 0.285);
    fore.rotation.x = Math.PI / 2 - 0.1;
    fore.rotation.z = side * 0.25;
    fore.castShadow = true;
    arm.add(fore);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.035, 0.022, 12), shirtMat);
    cuff.position.set(-side * 0.08, -0.18, 0.395);
    cuff.rotation.x = Math.PI / 2 - 0.1;
    cuff.rotation.z = side * 0.25;
    arm.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.033, 14, 12), skinMat);
    hand.scale.set(0.95, 0.62, 1.32);
    hand.position.set(-side * 0.09, -0.182, 0.435);
    arm.add(hand);

    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.014, 14), metalMat);
      watch.position.set(-side * 0.082, -0.181, 0.408);
      watch.rotation.x = Math.PI / 2 - 0.1;
      watch.rotation.z = side * 0.25;
      arm.add(watch);
    }

    let penMeshRef: THREE.Mesh | null = null;
    if (withPen) {
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0038, 0.14, 10), metalMat);
      pen.rotation.x = Math.PI / 2.2;
      pen.rotation.z = 0.35;
      pen.position.set(-0.1, -0.165, 0.47);
      arm.add(pen);
      penMeshRef = pen;
    }

    upperBody.add(arm);
    return { arm, penMeshRef };
  };

  const leftBuilt = buildArm(-1, false);
  const rightBuilt = buildArm(1, true);
  const leftArm = leftBuilt.arm;
  const rightArm = rightBuilt.arm;
  const penMesh = rightBuilt.penMeshRef;

  root.add(upperBody);

  return {
    root,
    chairGroup,
    legsGroup,
    upperBody,
    headGroup,
    browGroup,
    leftBrow,
    rightBrow,
    leftEyelid,
    rightEyelid,
    mouthGroup,
    leftArm,
    rightArm,
    penMesh,
    coatMat,
    shirtMat,
    tieMat,
    hairMat,
    trouserMat,
    glassesGroup,
    longHairBack,
  };
}

export function createSmartphoneProp(): SmartphonePropRig {
  const root = new THREE.Group();
  root.position.set(0.14, TABLE_TOP_Y + 0.008, 0.34);
  root.rotation.y = -0.22;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.28,
    metalness: 0.85,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x101826,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.75,
    roughness: 0.12,
    metalness: 0.15,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.01, 0.21), frameMat);
  body.castShadow = true;
  root.add(body);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.186), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.0056;
  root.add(screen);

  return { root, screenMat };
}

export function createApartmentEnvironment(anisotropy: number): THREE.Group {
  const group = new THREE.Group();

  // Dedicated warm parquet floor & dark plaster walls (no grey police shell!)
  const aptFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({
      map: createParquetTexture(anisotropy, false),
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  aptFloor.rotation.x = -Math.PI / 2;
  aptFloor.receiveShadow = true;
  group.add(aptFloor);

  const aptWallMat = new THREE.MeshStandardMaterial({
    color: 0x201d26,
    roughness: 0.88,
    metalness: 0.03,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), aptWallMat);
  backWall.position.set(0, 2.2, -2.45);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), aptWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.4, 2.2, 0);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), aptWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.4, 2.2, 0);
  group.add(backWall, leftWall, rightWall);

  // Warm living-room walnut coffee table (replaces metal interrogation desk here)
  group.add(createWoodDesk(anisotropy, false));

  // Woven charcoal living-room rug (clear Y separation above floor to avoid Z-fighting)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.014, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1d212b, roughness: 0.95, metalness: 0.02 }),
  );
  rug.position.set(0, 0.009, -0.25);
  rug.receiveShadow = true;
  group.add(rug);

  // Rainy night Parisian window behind sofa
  const windowFrameMat = new THREE.MeshStandardMaterial({
    color: 0x14171f,
    roughness: 0.55,
    metalness: 0.35,
  });
  const windowBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.5),
    new THREE.MeshStandardMaterial({
      map: createNightWindowTexture(anisotropy),
      emissive: 0x1e293b,
      emissiveMap: createNightWindowTexture(anisotropy),
      emissiveIntensity: 0.65,
      roughness: 0.18,
    }),
  );
  windowBack.position.set(-0.35, 1.75, -2.4);
  group.add(windowBack);

  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.54, 0.06), windowFrameMat);
  mullion.position.set(-0.35, 1.75, -2.37);
  group.add(mullion);

  // TV screen on right-back wall
  const tvFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.84, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.4, metalness: 0.6 }),
  );
  tvFrame.position.set(1.55, 1.55, -2.35);
  tvFrame.rotation.y = -0.28;
  group.add(tvFrame);

  const tvGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.75),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    }),
  );
  tvGlow.position.set(1.54, 1.55, -2.32);
  tvGlow.rotation.y = -0.28;
  group.add(tvGlow);

  // Dark sofa silhouette behind table
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.9 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.36, 0.78), sofaMat);
  sofaBase.position.set(0, 0.2, -1.06);
  group.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.44, 0.22), sofaMat);
  sofaBack.position.set(0, 0.55, -1.35);
  group.add(sofaBack);

  // Warm standing floor lamp on left
  const brass = new THREE.MeshStandardMaterial({ color: 0x9c7a44, roughness: 0.35, metalness: 0.82 });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.55, 12), brass);
  stand.position.set(-1.38, 0.775, -1.1);
  group.add(stand);

  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.28, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8d2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  shade.position.set(-1.38, 1.58, -1.1);
  group.add(shade);

  return group;
}

export function createStreetCarEnvironment(anisotropy: number): StreetCarRig {
  const root = new THREE.Group();

  // Wet nocturnal asphalt road extending ahead
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 16),
    new THREE.MeshPhysicalMaterial({
      map: createAsphaltRainTexture(anisotropy),
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.012, -3.5);
  root.add(road);

  // Dark sidewalk curb + distant Parisian facades
  const buildingMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.92 });
  const leftFacade = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 10), buildingMat);
  leftFacade.position.set(-4.2, 2.6, -4.5);
  root.add(leftFacade);

  const rightFacade = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 10), buildingMat);
  rightFacade.position.set(4.2, 2.6, -4.5);
  root.add(rightFacade);

  // Car hood silhouette outside windshield
  const carPaint = new THREE.MeshPhysicalMaterial({
    color: 0x151922,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 1.35), carPaint);
  hood.position.set(0, 0.72, -1.35);
  hood.rotation.x = 0.06;
  root.add(hood);

  // Animated windshield wipers at base of windshield
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.45, metalness: 0.6 });
  const buildWiper = (pivotX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(pivotX, 0.92, -0.76);
    pivot.rotation.x = -0.35;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.46, 0.014), wiperMat);
    arm.position.set(0, 0.23, 0);
    pivot.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.34, 0.022), wiperMat);
    blade.position.set(0.03, 0.34, 0.01);
    blade.rotation.z = -0.15;
    pivot.add(blade);
    root.add(pivot);
    return pivot;
  };
  const wiperLeft = buildWiper(-0.55);
  const wiperRight = buildWiper(0.08);

  // Soft-touch cabin dashboard & center console
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.62, metalness: 0.2 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 0.56), dashMat);
  dash.position.set(0, 0.78, -0.52);
  root.add(dash);

  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.24), dashMat);
  dashHood.position.set(-0.42, 0.92, -0.58);
  root.add(dashHood);

  // Illuminated gauge cluster screen
  const gaugeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.16),
    new THREE.MeshStandardMaterial({
      map: createDashboardTexture(anisotropy),
      emissive: 0x93c5fd,
      emissiveMap: createDashboardTexture(anisotropy),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  gaugeScreen.position.set(-0.42, 0.9, -0.455);
  root.add(gaugeScreen);

  // Center console infotainment glow
  const centerScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    }),
  );
  centerScreen.position.set(0.06, 0.89, -0.42);
  centerScreen.rotation.x = -0.15;
  root.add(centerScreen);

  // Steering wheel group
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-0.42, 0.92, -0.25);
  wheelGroup.rotation.x = 0.35;
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.42, metalness: 0.35 });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 12, 28), wheelMat);
  wheelGroup.add(wheel);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 16), wheelMat);
  wheelHub.rotation.x = Math.PI / 2;
  wheelGroup.add(wheelHub);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.02), wheelMat);
  wheelGroup.add(spoke);
  root.add(wheelGroup);

  // Windshield A-pillars + roof header + rearview mirror
  const pillarGeo = new THREE.CylinderGeometry(0.036, 0.042, 1.08, 10);
  const leftPillar = new THREE.Mesh(pillarGeo, dashMat);
  leftPillar.position.set(-0.96, 1.32, -0.48);
  leftPillar.rotation.set(-0.48, 0, -0.12);
  const rightPillar = new THREE.Mesh(pillarGeo, dashMat);
  rightPillar.position.set(0.96, 1.32, -0.48);
  rightPillar.rotation.set(-0.48, 0, 0.12);
  root.add(leftPillar, rightPillar);

  const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 0.25), dashMat);
  roofHeader.position.set(0, 1.72, -0.18);
  root.add(roofHeader);

  const rearview = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.03), dashMat);
  rearview.position.set(0, 1.56, -0.28);
  root.add(rearview);

  // Passenger-seat leather tray / surface so smartphone & evidence sit grounded in car
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.04, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.72 }),
  );
  tray.position.set(0.16, TABLE_TOP_Y - 0.02, 0.12);
  root.add(tray);

  // Sodium streetlamp outside casting warm amber glow
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.055, 3.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.72 }),
  );
  pole.position.set(1.45, 1.8, -3.2);
  root.add(pole);

  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.72 }),
  );
  arm.rotation.z = Math.PI / 2;
  arm.position.set(1.18, 3.45, -3.2);
  root.add(arm);

  const lampHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
    }),
  );
  lampHead.position.set(0.9, 3.41, -3.2);
  root.add(lampHead);

  const passingLight = new THREE.PointLight(0xf59e0b, 1.6, 7.5, 1.5);
  passingLight.position.set(-2.0, 2.2, -2.5);
  root.add(passingLight);

  return { root, wiperLeft, wiperRight, wheelGroup, passingLight };
}

export function createPoliceLobbyEnvironment(): THREE.Group {
  const group = new THREE.Group();

  // Tempered glass security divider on reception counter
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.62, 0.03),
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.15,
    }),
  );
  glass.position.set(0, TABLE_TOP_Y + 0.34, -0.34);
  group.add(glass);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.8 });
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.66, 0.05), frameMat);
  leftPost.position.set(-1.02, TABLE_TOP_Y + 0.34, -0.34);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.66, 0.05), frameMat);
  rightPost.position.set(1.02, TABLE_TOP_Y + 0.34, -0.34);
  group.add(leftPost, rightPost);

  // Wall notice board with pinned notes
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.88, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x3f4b5b, roughness: 0.85 }),
  );
  board.position.set(-1.42, 1.85, -2.38);
  group.add(board);

  const noteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
  const note1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), noteMat);
  note1.position.set(-1.75, 1.92, -2.35);
  const note2 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.22), noteMat);
  note2.position.set(-1.32, 1.82, -2.35);
  note2.rotation.z = 0.08;
  group.add(note1, note2);

  return group;
}

export function createVasseurApartmentEnvironment(anisotropy: number): THREE.Group {
  const group = new THREE.Group();

  // Dark walnut parquet & executive library walls
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({
      map: createParquetTexture(anisotropy, true),
      roughness: 0.5,
      metalness: 0.05,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createGalleryWallTexture(anisotropy),
    roughness: 0.82,
    metalness: 0.05,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
  backWall.position.set(0, 2.2, -2.45);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.4, 2.2, 0);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.4, 2.2, 0);
  group.add(backWall, leftWall, rightWall);

  // Dark executive walnut desk (replaces institutional interrogation desk here)
  group.add(createWoodDesk(anisotropy, true));

  // Two beveled crystal whiskey glasses with amber liquid
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.44,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });

  const buildGlass = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, TABLE_TOP_Y, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.09, 18), glassMat);
    body.position.y = 0.045;
    g.add(body);
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.029, 0.03, 16), amberMat);
    liquid.position.y = 0.022;
    g.add(liquid);
    group.add(g);
  };
  buildGlass(-0.24, 0.18);
  buildGlass(-0.11, 0.24);

  // Wall safe ajar behind with indicator LED
  const safeBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.5, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.42, metalness: 0.78 }),
  );
  safeBody.position.set(-1.12, 1.68, -2.35);
  group.add(safeBody);

  const safeDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.42, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.3, metalness: 0.88 }),
  );
  safeDoor.position.set(-0.85, 1.68, -2.18);
  safeDoor.rotation.y = -0.62;
  group.add(safeDoor);

  const safeDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.92 }),
  );
  safeDial.rotation.x = Math.PI / 2;
  safeDial.position.set(-0.79, 1.68, -2.12);
  safeDial.rotation.z = 0.62;
  group.add(safeDial);

  return group;
}

export function createArtGalleryEnvironment(
  anisotropy: number,
  allowShadows: boolean,
): ArtGalleryRig {
  const root = new THREE.Group();

  // Warm French parquet gallery floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshPhysicalMaterial({
      map: createParquetTexture(anisotropy, false),
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Gallery wainscoting walls (deep plum-charcoal + gold dado)
  const galleryWallMat = new THREE.MeshStandardMaterial({
    map: createGalleryWallTexture(anisotropy),
    roughness: 0.8,
    metalness: 0.06,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.6), galleryWallMat);
  backWall.position.set(0, 2.3, -2.65);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.6), galleryWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.55, 2.3, 0);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.6), galleryWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.55, 2.3, 0);
  root.add(backWall, leftWall, rightWall);

  // Double glass gallery doors at back right with rainy night skyline & flashing police lights outside
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb68d40, roughness: 0.28, metalness: 0.88 });
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.09), brassMat);
  doorFrame.position.set(1.55, 1.25, -2.61);
  root.add(doorFrame);

  const glassNight = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 2.28),
    new THREE.MeshStandardMaterial({
      map: createNightWindowTexture(anisotropy),
      emissive: 0x1e293b,
      emissiveMap: createNightWindowTexture(anisotropy),
      emissiveIntensity: 0.72,
      roughness: 0.14,
    }),
  );
  glassNight.position.set(1.55, 1.25, -2.55);
  root.add(glassNight);

  const doorMullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.3, 0.05), brassMat);
  doorMullion.position.set(1.55, 1.25, -2.53);
  root.add(doorMullion);

  // Exterior police cruiser strobes flashing through gallery door glass
  const policeBlueLight = new THREE.PointLight(0x3b82f6, 2.4, 7.5, 1.4);
  policeBlueLight.position.set(1.2, 1.65, -2.1);
  const policeRedLight = new THREE.PointLight(0xef4444, 1.8, 7.5, 1.4);
  policeRedLight.position.set(1.9, 1.55, -2.1);
  root.add(policeBlueLight, policeRedLight);

  // Framed oil paintings along the back wall (center one slightly askew!)
  const buildPainting = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotZ: number,
    variant: 'atelier_octobre' | 'nocturne_seine' | 'portrait_rouge',
  ) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(x, y, z);
    pGroup.rotation.z = rotZ;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), brassMat);
    frame.castShadow = true;
    pGroup.add(frame);

    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: createPaintingTexture(variant, anisotropy),
        roughness: 0.45,
        metalness: 0.04,
      }),
    );
    canvas.position.z = 0.034;
    pGroup.add(canvas);

    // Brass museum plaque beneath frame
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.02), brassMat);
    plaque.position.set(0, -h / 2 - 0.16, 0.01);
    pGroup.add(plaque);

    root.add(pGroup);
  };

  buildPainting(-1.85, 1.72, -2.6, 1.05, 0.78, 0, 'nocturne_seine');
  buildPainting(-0.18, 1.78, -2.6, 1.24, 0.92, -0.055, 'atelier_octobre'); // noticeably askew

  // Track lighting rail + warm spotlight onto the askew masterpiece
  const trackBar = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.045, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.4, metalness: 0.8 }),
  );
  trackBar.position.set(-0.6, 3.05, -1.65);
  root.add(trackBar);

  const spotlightCenter = new THREE.SpotLight(0xffdfb0, 6.2, 8.5, Math.PI / 4.2, 0.58, 1.2);
  spotlightCenter.position.set(-0.2, 2.98, -1.55);
  spotlightCenter.target.position.set(-0.18, 1.45, -2.6);
  if (allowShadows) {
    spotlightCenter.castShadow = true;
    spotlightCenter.shadow.mapSize.set(1024, 1024);
    spotlightCenter.shadow.bias = -0.0005;
  }
  root.add(spotlightCenter, spotlightCenter.target);

  // Foreground-left gallery sculpture pedestal with glass display cloche
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.04, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.35, metalness: 0.2 }),
  );
  pedestal.position.set(-1.18, 0.52, -0.55);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const sculpture = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.085, 0.026, 48, 12),
    brassMat,
  );
  sculpture.position.set(-1.18, 1.2, -0.55);
  sculpture.castShadow = true;
  root.add(sculpture);

  const cloche = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.34, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.2,
      roughness: 0.06,
      clearcoat: 1.0,
    }),
  );
  cloche.position.set(-1.18, 1.21, -0.55);
  root.add(cloche);

  // Chrome stanchions + animated yellow/black POLICE perimeter tape
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.92 });
  for (const sx of [-1.05, 1.05]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.03, 20), chromeMat);
    base.position.set(sx, 0.015, -0.18);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 16), chromeMat);
    post.position.set(sx, 0.47, -0.18);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), brassMat);
    cap.position.set(sx, 0.94, -0.18);
    root.add(base, post, cap);
  }

  const cordonTape = new THREE.Mesh(
    new THREE.PlaneGeometry(2.12, 0.082, 12, 1),
    new THREE.MeshStandardMaterial({
      map: createPoliceTapeTexture(anisotropy),
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  cordonTape.position.set(0, 0.82, -0.18);
  root.add(cordonTape);

  // Low dark-marble champagne plinth at TABLE_TOP_Y on the right for phone/evidence grounding
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, TABLE_TOP_Y, 0.56),
    new THREE.MeshPhysicalMaterial({
      color: 0x161920,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.7,
    }),
  );
  plinth.position.set(0.62, TABLE_TOP_Y / 2, 0.18);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const fluteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.4,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  for (const [fx, fz] of [[0.78, 0.06], [0.89, 0.14]]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.022, 0.11, 12), fluteMat);
    stem.position.set(fx, TABLE_TOP_Y + 0.055, fz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.012, 0.11, 14), fluteMat);
    bowl.position.set(fx, TABLE_TOP_Y + 0.15, fz);
    root.add(stem, bowl);
  }

  return { root, policeBlueLight, policeRedLight, cordonTape, spotlightCenter };
}

export function createGalleryReserveEnvironment(
  anisotropy: number,
  allowShadows: boolean,
): GalleryReserveRig {
  const root = new THREE.Group();

  // Industrial concrete floor & riveted vault steel walls
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({
      map: createReserveFloorTexture(anisotropy),
      roughness: 0.78,
      metalness: 0.12,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const vaultWallMat = new THREE.MeshStandardMaterial({
    map: createReserveWallTexture(anisotropy),
    roughness: 0.65,
    metalness: 0.35,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), vaultWallMat);
  backWall.position.set(0, 2.2, -2.55);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), vaultWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.4, 2.2, 0);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), vaultWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.4, 2.2, 0);
  root.add(backWall, leftWall, rightWall);

  // Armored steel reserve door + blinking #03 keypad on back-right wall
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.36, metalness: 0.85 });
  const vaultDoor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.24, 0.08), steelMat);
  vaultDoor.position.set(1.55, 1.12, -2.51);
  root.add(vaultDoor);

  const keypadBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.05), steelMat);
  keypadBox.position.set(0.8, 1.38, -2.51);
  root.add(keypadBox);

  const keypadLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const keypadLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.02), keypadLedMat);
  keypadLed.position.set(0.8, 1.44, -2.478);
  root.add(keypadLed);

  // Metal art-storage racks on left with stacked canvases
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.42, metalness: 0.78 });
  for (const rx of [-2.1, -1.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.05), rackMat);
    post.position.set(rx, 1.05, -1.95);
    root.add(post);
  }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.04, 0.65), rackMat);
  shelf.position.set(-1.65, 1.05, -2.05);
  root.add(shelf);

  const crateMat = new THREE.MeshStandardMaterial({
    map: createWoodTableTexture(anisotropy, false),
    roughness: 0.72,
  });
  for (let i = 0; i < 3; i++) {
    const canvasFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.82, 0.62), crateMat);
    canvasFrame.position.set(-1.9 + i * 0.14, 0.42, -2.05);
    canvasFrame.rotation.z = 0.08;
    root.add(canvasFrame);
  }

  // Central forensic UV inspection table (top at TABLE_TOP_Y so evidence props sit cleanly on it)
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x1b222d, roughness: 0.55, metalness: 0.5 });
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.96), tableMat);
  tableTop.position.set(0, TABLE_TOP_Y - 0.025, 0.04);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  root.add(tableTop);
  for (const [lx, lz] of [[-0.78, -0.34], [0.78, -0.34], [-0.78, 0.42], [0.78, 0.42]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, TABLE_TOP_Y - 0.04, 12), rackMat);
    leg.position.set(lx, (TABLE_TOP_Y - 0.04) / 2, lz);
    root.add(leg);
  }

  // Tilted easel/painting under UV inspection lamp on left-rear of table
  const easelStand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.36), crateMat);
  easelStand.position.set(-0.34, TABLE_TOP_Y + 0.14, -0.18);
  easelStand.rotation.x = -0.58;
  root.add(easelStand);

  const uvPaintingMat = new THREE.MeshStandardMaterial({
    map: createPaintingTexture('uv_forged', anisotropy),
    emissive: 0x9333ea,
    emissiveMap: createPaintingTexture('uv_forged', anisotropy),
    emissiveIntensity: 0.72,
    roughness: 0.38,
  });
  const forgedCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), uvPaintingMat);
  forgedCanvas.position.set(-0.34, TABLE_TOP_Y + 0.16, -0.155);
  forgedCanvas.rotation.x = -0.58;
  root.add(forgedCanvas);

  // Suspended UV blacklight tube & violet spotlight over the table
  const uvBarHousing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.12), steelMat);
  uvBarHousing.position.set(-0.22, 1.56, -0.05);
  root.add(uvBarHousing);

  const uvTubeMat = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    emissive: 0xa855f7,
    emissiveIntensity: 2.6,
    roughness: 0.15,
  });
  const uvTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 14), uvTubeMat);
  uvTube.rotation.z = Math.PI / 2;
  uvTube.position.set(-0.22, 1.525, -0.05);
  root.add(uvTube);

  const uvSpotLight = new THREE.SpotLight(0xa855f7, 6.8, 5.5, Math.PI / 3.2, 0.65, 1.2);
  uvSpotLight.position.set(-0.22, 1.5, -0.05);
  uvSpotLight.target.position.set(-0.25, TABLE_TOP_Y, -0.06);
  if (allowShadows) {
    uvSpotLight.castShadow = true;
    uvSpotLight.shadow.mapSize.set(1024, 1024);
    uvSpotLight.shadow.bias = -0.0005;
  }
  root.add(uvSpotLight, uvSpotLight.target);

  // Rotating ceiling ventilation fan
  const ceilingFan = new THREE.Group();
  ceilingFan.position.set(0.35, 2.75, -0.8);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), steelMat);
  ceilingFan.add(fanHub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.014, 0.11), rackMat);
    blade.rotation.y = (i / 4) * Math.PI * 2;
    blade.position.set(
      Math.cos((i / 4) * Math.PI * 2) * 0.36,
      0,
      Math.sin((i / 4) * Math.PI * 2) * 0.36,
    );
    ceilingFan.add(blade);
  }
  root.add(ceilingFan);

  return { root, uvSpotLight, uvTubeMat, uvPaintingMat, keypadLedMat, ceilingFan };
}

export function createTapeRecorder(): TapeRecorderRig {
  const root = new THREE.Group();
  root.position.set(0.72, TABLE_TOP_Y, 0.05);
  root.rotation.y = -0.28;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f38,
    roughness: 0.36,
    metalness: 0.74,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.55,
    metalness: 0.4,
  });
  const reelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.24,
    metalness: 0.85,
  });
  const recLedMaterial = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.052, 0.16), bodyMat);
  chassis.position.y = 0.026;
  chassis.castShadow = true;
  root.add(chassis);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.1), plateMat);
  deck.position.set(0, 0.054, -0.015);
  root.add(deck);

  const buildReel = (x: number) => {
    const reel = new THREE.Group();
    reel.position.set(x, 0.06, -0.015);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 18), reelMat);
    reel.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 12), plateMat);
    reel.add(hub);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.01, 0.006), plateMat);
    reel.add(spoke);
    root.add(reel);
    return reel;
  };

  const leftReel = buildReel(-0.048);
  const rightReel = buildReel(0.048);

  const recBtn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.024), recLedMaterial);
  recBtn.position.set(-0.075, 0.055, 0.058);
  root.add(recBtn);

  const playBtn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.024), reelMat);
  playBtn.position.set(-0.035, 0.055, 0.058);
  root.add(playBtn);

  return { root, leftReel, rightReel, recLedMaterial };
}

export function createCoffeeMugAndFolder(anisotropy: number): THREE.Group {
  const group = new THREE.Group();

  const folderMat = new THREE.MeshStandardMaterial({
    color: 0x9c8258,
    roughness: 0.85,
    metalness: 0.02,
  });
  const folderCover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.008, 0.4), folderMat);
  folderCover.position.set(-0.02, TABLE_TOP_Y + 0.004, -0.18);
  folderCover.rotation.y = 0.08;
  folderCover.receiveShadow = true;
  group.add(folderCover);

  const sheetTex = createDossierTexture(anisotropy);
  const sheetMat = new THREE.MeshStandardMaterial({
    map: sheetTex,
    roughness: 0.9,
    metalness: 0.0,
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.005, 0.36), sheetMat);
  sheet.position.set(-0.01, TABLE_TOP_Y + 0.011, -0.175);
  sheet.rotation.y = 0.03;
  group.add(sheet);

  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cb,
    roughness: 0.22,
    metalness: 0.05,
  });
  const coffeeMat = new THREE.MeshStandardMaterial({
    color: 0x1a110b,
    roughness: 0.08,
    metalness: 0.1,
  });

  const mugGroup = new THREE.Group();
  mugGroup.position.set(0.36, TABLE_TOP_Y, -0.22);

  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.1, 20), ceramicMat);
  mugBody.position.y = 0.05;
  mugBody.castShadow = true;
  mugGroup.add(mugBody);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.007, 10, 18, Math.PI),
    ceramicMat,
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.042, 0.052, 0);
  mugGroup.add(handle);

  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.004, 18), coffeeMat);
  liquid.position.y = 0.091;
  mugGroup.add(liquid);

  group.add(mugGroup);
  return group;
}

export function createEvidenceProp(piece: EvidencePiece, anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(piece.tablePosition[0], TABLE_TOP_Y + 0.006, piece.tablePosition[1]);
  group.rotation.y = piece.tableRotationY;
  group.userData.evidenceId = piece.id;

  const tex = createEvidenceTexture(piece, anisotropy);

  if (piece.propType === 'photo') {
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.005, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }),
    );
    backing.castShadow = true;
    group.add(backing);

    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.22),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.05 }),
    );
    print.rotation.x = -Math.PI / 2;
    print.position.y = 0.0032;
    group.add(print);

    const markerMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.4,
      metalness: 0.1,
    });
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.03), markerMat);
    marker.position.set(-0.11, 0.02, -0.09);
    marker.rotation.y = 0.3;
    marker.castShadow = true;
    group.add(marker);
  } else if (piece.propType === 'ticket') {
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.006, 0.28),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }),
    );
    card.castShadow = true;
    group.add(card);

    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.01, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.25, metalness: 0.9 }),
    );
    clip.position.set(0.08, 0.006, -0.11);
    group.add(clip);
  } else {
    const envelope = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.008, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x8d6e46, roughness: 0.85 }),
    );
    envelope.position.set(0.02, 0, -0.02);
    envelope.rotation.y = -0.1;
    envelope.castShadow = true;
    group.add(envelope);

    const doc = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.005, 0.28),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
    );
    doc.position.set(-0.01, 0.007, 0.02);
    doc.castShadow = true;
    group.add(doc);
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
      child.userData.evidenceId = piece.id;
    }
  });

  return group;
}
