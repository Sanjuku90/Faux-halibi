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
  seatedLegsGroup: THREE.Group;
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
  tieGroup: THREE.Group;
  scarfGroup: THREE.Group;
  badgeGroup: THREE.Group;
  tousledHairGroup: THREE.Group;
  notepadGroup: THREE.Group;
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
  screenLight: THREE.PointLight;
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
  forensicFlashLight: THREE.PointLight;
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
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.154, 0.146, 0.14, 18), trouserMat);
  pelvis.scale.set(1.1, 1, 0.68);
  pelvis.position.set(0, 0.87, 0.02);
  legsGroup.add(pelvis);
  root.add(legsGroup);

  // Seated hips + thighs + calves (shown when seated on chair or car seat)
  const seatedLegsGroup = new THREE.Group();
  const seatedPelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.165, 0.14, 18),
    trouserMat,
  );
  seatedPelvis.scale.set(1.18, 1, 0.76);
  seatedPelvis.position.set(0, 0.5, 0.02);
  seatedLegsGroup.add(seatedPelvis);

  for (const sx of [-0.095, 0.095]) {
    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.28, 8, 12),
      trouserMat,
    );
    thigh.rotation.x = Math.PI / 2 - 0.08;
    thigh.position.set(sx, 0.485, 0.19);
    thigh.castShadow = true;
    seatedLegsGroup.add(thigh);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.048, 0.38, 12),
      trouserMat,
    );
    calf.position.set(sx, 0.27, 0.34);
    seatedLegsGroup.add(calf);

    const seatedShoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.052, 0.17),
      shoeMat,
    );
    seatedShoe.position.set(sx, 0.05, 0.38);
    seatedLegsGroup.add(seatedShoe);
  }
  root.add(seatedLegsGroup);

  // Upper body assembly
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.51, 0.02);

  // Tapered tailored jacket torso (coat hem extends cleanly over pelvis, smooth shoulder taper)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.178, 0.17, 0.55, 24),
    coatMat,
  );
  torso.scale.set(1.16, 1, 0.7);
  torso.position.y = 0.24;
  torso.castShadow = true;
  upperBody.add(torso);

  const shoulders = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.102, 0.29, 10, 18),
    coatMat,
  );
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(0.95, 1.0, 0.92);
  shoulders.position.y = 0.455;
  shoulders.castShadow = true;
  upperBody.add(shoulders);

  // Subtle jacket breast-pocket welt & coat buttons for crisp tailored silhouette
  const welt = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.01, 0.01), coatMat);
  welt.position.set(0.105, 0.405, 0.145);
  welt.rotation.y = 0.12;
  upperBody.add(welt);

  for (const by of [0.26, 0.17]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), trouserMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.132);
    upperBody.add(btn);
  }

  // Crisp shirt front & collar band matched to torso taper (zero Z-fighting or jagged lapel twist)
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.22, 0.018), shirtMat);
  shirt.position.set(0, 0.415, 0.138);
  shirt.rotation.x = -0.042;
  upperBody.add(shirt);

  const collarBand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.042, 18), shirtMat);
  collarBand.position.set(0, 0.525, 0.024);
  upperBody.add(collarBand);

  const collarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.016), shirtMat);
  collarLeft.position.set(-0.03, 0.522, 0.105);
  collarLeft.rotation.set(0.24, 0, -0.34);
  upperBody.add(collarLeft);

  const collarRight = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.016), shirtMat);
  collarRight.position.set(0.03, 0.522, 0.105);
  collarRight.rotation.set(0.24, 0, 0.34);
  upperBody.add(collarRight);

  // Tailored jacket V-lapels lying cleanly flush over shirt edges
  const lapelGeo = new THREE.BoxGeometry(0.052, 0.23, 0.016);
  const lapelLeft = new THREE.Mesh(lapelGeo, coatMat);
  lapelLeft.position.set(-0.064, 0.415, 0.149);
  lapelLeft.rotation.set(-0.042, 0, -0.24);
  upperBody.add(lapelLeft);

  const lapelRight = new THREE.Mesh(lapelGeo, coatMat);
  lapelRight.position.set(0.064, 0.415, 0.149);
  lapelRight.rotation.set(-0.042, 0, 0.24);
  upperBody.add(lapelRight);

  // Tie + tie knot + metallic clip (hidden when scarfGroup or casual collar is active)
  const tieGroup = new THREE.Group();
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.22, 8), tieMat);
  tie.scale.set(1, 1, 0.45);
  tie.position.set(0, 0.365, 0.163);
  tieGroup.add(tie);

  const tieKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.03, 8), tieMat);
  tieKnot.position.set(0, 0.485, 0.162);
  tieGroup.add(tieKnot);

  const tieClip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.008), metalMat);
  tieClip.position.set(0.004, 0.37, 0.172);
  tieGroup.add(tieClip);
  upperBody.add(tieGroup);

  // Draped silk scarf for Sophie Laurent / Claire Beaumont
  const scarfGroup = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.02, 10, 22), tieMat);
  scarfRing.rotation.x = Math.PI / 2 - 0.08;
  scarfRing.position.set(0, 0.528, 0.026);
  scarfGroup.add(scarfRing);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.175, 0.018), tieMat);
  scarfTail.position.set(0.024, 0.405, 0.165);
  scarfTail.rotation.set(-0.04, 0, -0.1);
  scarfGroup.add(scarfTail);
  scarfGroup.visible = false;
  upperBody.add(scarfGroup);

  // Police chest badge + metallic epaulette accents (for Delcourt on crime scene & Police Agent)
  const badgeGroup = new THREE.Group();
  const brassBadgeMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.24,
    metalness: 0.9,
  });
  const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.004, 6, 20), trouserMat);
  lanyard.rotation.x = Math.PI / 2 - 0.15;
  lanyard.position.set(0, 0.51, 0.024);
  badgeGroup.add(lanyard);
  const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.058, 0.008), brassBadgeMat);
  badgePlate.position.set(-0.105, 0.37, 0.162);
  badgeGroup.add(badgePlate);
  badgeGroup.visible = false;
  upperBody.add(badgeGroup);

  // Compact investigator notepad (attached to leftArm below so it follows the hand)
  const notepadGroup = new THREE.Group();
  const padCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.008, 0.145),
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.72 }),
  );
  notepadGroup.add(padCover);
  const padPaper = new THREE.Mesh(
    new THREE.BoxGeometry(0.098, 0.004, 0.132),
    new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.9 }),
  );
  padPaper.position.y = 0.005;
  notepadGroup.add(padPaper);
  notepadGroup.position.set(0.09, -0.165, 0.45);
  notepadGroup.rotation.set(0.18, 0.18, 0.04);
  notepadGroup.visible = false;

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

  const leftSideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 8, 12), hairMat);
  leftSideWave.position.set(-0.092, -0.068, -0.044);
  leftSideWave.rotation.set(0.06, 0, -0.08);
  longHairBack.add(leftSideWave);

  const rightSideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 8, 12), hairMat);
  rightSideWave.position.set(0.092, -0.068, -0.044);
  rightSideWave.rotation.set(0.06, 0, 0.08);
  longHairBack.add(rightSideWave);

  const chignon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 14), hairMat);
  chignon.scale.set(1.15, 0.9, 0.85);
  chignon.position.set(0, -0.075, -0.115);
  longHairBack.add(chignon);

  longHairBack.visible = false;
  headGroup.add(longHairBack);

  // Clean sculpted swept crown wave + neat side-temple locks (keeps forehead clear of blobs)
  const tousledHairGroup = new THREE.Group();
  const sweepWave = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), hairMat);
  sweepWave.scale.set(1.52, 0.44, 1.04);
  sweepWave.position.set(0.008, 0.118, 0.026);
  sweepWave.rotation.set(0.2, 0.1, -0.14);
  tousledHairGroup.add(sweepWave);

  const leftTempleLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.042, 6, 10), hairMat);
  leftTempleLock.position.set(-0.095, 0.032, 0.008);
  leftTempleLock.rotation.z = -0.1;
  tousledHairGroup.add(leftTempleLock);

  const rightTempleLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.042, 6, 10), hairMat);
  rightTempleLock.position.set(0.095, 0.032, 0.008);
  rightTempleLock.rotation.z = 0.1;
  tousledHairGroup.add(rightTempleLock);

  tousledHairGroup.visible = false;
  headGroup.add(tousledHairGroup);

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

  // Seamlessly jointed articulated arms with rounded shoulder caps, elbows & desk-cleared wrists
  const upVec = new THREE.Vector3(0, 1, 0);
  const buildLimbSegment = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material,
  ) => {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat);
    mesh.position.copy(from).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
    mesh.castShadow = true;
    return mesh;
  };

  const buildArm = (side: -1 | 1, withPen: boolean) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.215, 0.445, 0.03);

    const shoulderPos = new THREE.Vector3(0, 0, 0);
    const elbowPos = new THREE.Vector3(side * 0.015, -0.165, 0.165);
    const wristPos = new THREE.Vector3(-side * 0.075, -0.155, 0.39);
    const wristDir = new THREE.Vector3().subVectors(wristPos, elbowPos).normalize();

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), coatMat);
    shoulderCap.position.copy(shoulderPos);
    shoulderCap.castShadow = true;
    arm.add(shoulderCap);

    arm.add(buildLimbSegment(shoulderPos, elbowPos, 0.056, 0.047, coatMat));

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.047, 14, 12), coatMat);
    elbowCap.position.copy(elbowPos);
    elbowCap.castShadow = true;
    arm.add(elbowCap);

    arm.add(buildLimbSegment(elbowPos, wristPos, 0.045, 0.036, coatMat));

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.035, 0.022, 12), shirtMat);
    cuff.position.copy(wristPos).addScaledVector(wristDir, 0.008);
    cuff.quaternion.setFromUnitVectors(upVec, wristDir);
    arm.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.033, 14, 12), skinMat);
    hand.scale.set(0.95, 0.62, 1.32);
    hand.position.copy(wristPos).addScaledVector(wristDir, 0.046);
    arm.add(hand);

    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.014, 14), metalMat);
      watch.position.copy(wristPos).addScaledVector(wristDir, 0.018);
      watch.quaternion.setFromUnitVectors(upVec, wristDir);
      arm.add(watch);
    }

    let penMeshRef: THREE.Mesh | null = null;
    if (withPen) {
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0038, 0.14, 10), metalMat);
      pen.rotation.x = Math.PI / 2.2;
      pen.rotation.z = 0.35;
      pen.position.set(-0.085, -0.14, 0.455);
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
  leftArm.add(notepadGroup);

  root.add(upperBody);

  return {
    root,
    chairGroup,
    legsGroup,
    seatedLegsGroup,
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
    tieGroup,
    scarfGroup,
    badgeGroup,
    tousledHairGroup,
    notepadGroup,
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

  // Soft blue screen glow illuminating nearby desk surface on incoming messages
  const screenLight = new THREE.PointLight(0x60a5fa, 0.35, 0.85, 1.8);
  screenLight.position.set(0, 0.09, 0);
  root.add(screenLight);

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
      child.userData.decorId = 'smartphone';
    }
  });

  return { root, screenMat, screenLight };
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

  // Subtle venetian blind slats near the upper window pane for nocturnal noir light breaks
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.014, 0.025), windowFrameMat);
    slat.position.set(-0.35, 2.38 - i * 0.07, -2.36);
    slat.rotation.x = 0.22;
    group.add(slat);
  }

  // TV screen on right-back wall
  const tvFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.84, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.4, metalness: 0.6 }),
  );
  tvFrame.position.set(1.55, 1.55, -2.35);
  tvFrame.rotation.y = -0.28;
  const tvGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.75),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    }),
  );
  tvGlow.position.set(0, 0, 0.028);
  tvFrame.add(tvGlow);
  group.add(tvFrame);

  // Sculpted sofa with cushions, armrests & accent pillow well clear of seating area
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.9 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x282d3a, roughness: 0.86 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 0.72), sofaMat);
  sofaBase.position.set(0, 0.18, -1.48);
  group.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.44, 0.22), sofaMat);
  sofaBack.position.set(0, 0.55, -1.75);
  group.add(sofaBack);
  for (const ax of [-0.98, 0.98]) {
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.74), sofaMat);
    armrest.position.set(ax, 0.34, -1.48);
    group.add(armrest);
  }
  for (const cx of [-0.56, 0, 0.56]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.54), cushionMat);
    cushion.position.set(cx, 0.385, -1.43);
    group.add(cushion);
  }
  const throwPillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.26, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.85 }),
  );
  throwPillow.position.set(-0.74, 0.54, -1.56);
  throwPillow.rotation.set(-0.2, 0.22, 0.14);
  group.add(throwPillow);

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

  const floorLampLight = new THREE.PointLight(0xf59e0b, 1.9, 6.0, 1.5);
  floorLampLight.position.set(-1.38, 1.55, -1.0);
  group.add(floorLampLight);

  const tvBounceLight = new THREE.PointLight(0x60a5fa, 0.85, 4.5, 1.6);
  tvBounceLight.position.set(1.45, 1.5, -1.9);
  group.add(tvBounceLight);

  return group;
}

export function createStreetCarEnvironment(anisotropy: number): StreetCarRig {
  const root = new THREE.Group();

  // Wet nocturnal asphalt road extending ahead
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 18),
    new THREE.MeshPhysicalMaterial({
      map: createAsphaltRainTexture(anisotropy),
      roughness: 0.26,
      metalness: 0.08,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.012, -4.5);
  root.add(road);

  // Parisian riverfront / street facades with warm lit nocturnal apartment windows
  const buildingMat = new THREE.MeshStandardMaterial({ color: 0x0f131b, roughness: 0.92 });
  const leftFacade = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.4, 11), buildingMat);
  leftFacade.position.set(-4.3, 2.7, -5.0);
  root.add(leftFacade);

  const rightFacade = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.4, 11), buildingMat);
  rightFacade.position.set(4.3, 2.7, -5.0);
  root.add(rightFacade);

  const litWinWarm = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    roughness: 0.3,
  });
  const litWinCool = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  for (let i = 0; i < 6; i++) {
    const wz = -2.2 - i * 1.4;
    const wy = 1.6 + (i % 3) * 0.85;
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.46), i % 2 === 0 ? litWinWarm : litWinCool);
    lw.rotation.y = Math.PI / 2;
    lw.position.set(-2.88, wy, wz);
    root.add(lw);

    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.46), i % 3 === 0 ? litWinCool : litWinWarm);
    rw.rotation.y = -Math.PI / 2;
    rw.position.set(2.88, wy + 0.3, wz - 0.5);
    root.add(rw);
  }

  // Car hood silhouette outside windshield
  const carPaint = new THREE.MeshPhysicalMaterial({
    color: 0x151922,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 1.18), carPaint);
  hood.position.set(0, 0.72, -1.48);
  hood.rotation.x = 0.05;
  root.add(hood);

  // Windshield slope angle (+0.507 rad tilts top toward +Z from cowl at z=-0.88,y=0.88 to roofHeader at z=-0.38,y=1.78)
  const WINDSHIELD_SLOPE = 0.507;

  // Animated windshield wipers lying flush along the windshield cowl
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.45, metalness: 0.6 });
  const buildWiper = (pivotX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(pivotX, 0.89, -0.87);
    pivot.rotation.x = WINDSHIELD_SLOPE;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.44, 0.012), wiperMat);
    arm.position.set(0, 0.22, 0);
    pivot.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.34, 0.018), wiperMat);
    blade.position.set(0.024, 0.32, 0.006);
    blade.rotation.z = -0.14;
    pivot.add(blade);
    root.add(pivot);
    return pivot;
  };
  const wiperLeft = buildWiper(-0.55);
  const wiperRight = buildWiper(0.08);

  // Full enclosed car floor pan, doors, B-pillars, rear bulkhead & roof headliner
  const cabinCarpetMat = new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.92 });
  const doorTrimMat = new THREE.MeshStandardMaterial({ color: 0x171b24, roughness: 0.68, metalness: 0.15 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.62, metalness: 0.2 });

  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 2.45), cabinCarpetMat);
  floorPan.position.set(0, 0.12, 0.25);
  root.add(floorPan);

  // Left driver door panel + padded armrest + B-pillar + roof rail
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 2.35), doorTrimMat);
  leftDoor.position.set(-0.98, 0.54, 0.22);
  root.add(leftDoor);

  const leftArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.88), dashMat);
  leftArmrest.position.set(-0.89, 0.68, 0.02);
  root.add(leftArmrest);

  const leftBPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.18), doorTrimMat);
  leftBPillar.position.set(-0.98, 1.38, 0.56);
  root.add(leftBPillar);

  const leftRoofRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.95), doorTrimMat);
  leftRoofRail.position.set(-0.98, 1.8, 0.58);
  root.add(leftRoofRail);

  const sideWindowMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.09,
    roughness: 0.08,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  const sideWindowGlassL = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.82), sideWindowMat);
  sideWindowGlassL.rotation.y = Math.PI / 2;
  sideWindowGlassL.position.set(-0.98, 1.34, 0.12);
  root.add(sideWindowGlassL);

  // Right passenger door + B-pillar + roof rail + side glass
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 2.35), doorTrimMat);
  rightDoor.position.set(0.98, 0.54, 0.22);
  root.add(rightDoor);

  const rightBPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.18), doorTrimMat);
  rightBPillar.position.set(0.98, 1.38, 0.56);
  root.add(rightBPillar);

  const rightRoofRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.95), doorTrimMat);
  rightRoofRail.position.set(0.98, 1.8, 0.58);
  root.add(rightRoofRail);

  const sideWindowGlassR = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.82), sideWindowMat);
  sideWindowGlassR.rotation.y = Math.PI / 2;
  sideWindowGlassR.position.set(0.98, 1.34, 0.12);
  root.add(sideWindowGlassR);

  // Rear bench bulkhead & roof headliner sealing the cabin behind the seats
  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.86, 0.16), cabinCarpetMat);
  rearBulkhead.position.set(0, 0.58, 1.38);
  root.add(rearBulkhead);

  const roofHeadliner = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 1.96), cabinCarpetMat);
  roofHeadliner.position.set(0, 1.84, 0.58);
  root.add(roofHeadliner);

  // Soft-touch cabin dashboard & instrument cluster
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.36, 0.48), dashMat);
  dash.position.set(0, 0.7, -0.68);
  root.add(dash);

  const lowerDash = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.42, 0.3), cabinCarpetMat);
  lowerDash.position.set(0, 0.36, -0.74);
  root.add(lowerDash);

  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), dashMat);
  dashHood.position.set(-0.42, 0.91, -0.68);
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
  gaugeScreen.position.set(-0.42, 0.9, -0.435);
  gaugeScreen.layers.enable(1);
  gaugeScreen.userData.decorId = 'car_dashboard';
  root.add(gaugeScreen);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.42, metalness: 0.35 });

  // Center console infotainment bezel + muted night-mode navigation display
  const centerScreenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.024), wheelMat);
  centerScreenBezel.position.set(0.06, 0.89, -0.44);
  centerScreenBezel.rotation.x = -0.15;
  root.add(centerScreenBezel);

  const centerScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.25, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.24,
      roughness: 0.18,
    }),
  );
  centerScreen.position.set(0.06, 0.892, -0.427);
  centerScreen.rotation.x = -0.15;
  root.add(centerScreen);

  // Steering column & steering wheel group
  const steeringColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.26, 12), wheelMat);
  steeringColumn.rotation.x = Math.PI / 2 - 0.35;
  steeringColumn.position.set(-0.42, 0.85, -0.43);
  root.add(steeringColumn);

  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-0.42, 0.88, -0.31);
  wheelGroup.rotation.x = 0.35;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 12, 28), wheelMat);
  wheelGroup.add(wheel);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 16), wheelMat);
  wheelHub.rotation.x = Math.PI / 2;
  wheelGroup.add(wheelHub);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.02), wheelMat);
  wheelGroup.add(spoke);
  root.add(wheelGroup);

  // Sculpted bucket driver car seat with side bolsters facing steering wheel
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.72, metalness: 0.08 });
  const bolsterMat = new THREE.MeshStandardMaterial({ color: 0x222733, roughness: 0.65, metalness: 0.1 });
  const carSeat = new THREE.Group();
  carSeat.position.set(-0.42, 0, 0.08);
  carSeat.rotation.y = 0.14;
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.44), cabinCarpetMat);
  seatBase.position.set(0, 0.28, 0.04);
  carSeat.add(seatBase);
  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), seatMat);
  seatCushion.position.set(0, 0.44, 0.06);
  carSeat.add(seatCushion);
  const seatBackrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.34, 8, 16), seatMat);
  seatBackrest.scale.set(1.24, 1.0, 0.36);
  seatBackrest.position.set(0, 0.78, -0.18);
  seatBackrest.rotation.x = -0.14;
  carSeat.add(seatBackrest);
  for (const bx of [-0.21, 0.21]) {
    const bolster = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 6, 10), bolsterMat);
    bolster.position.set(bx, 0.78, -0.14);
    bolster.rotation.x = -0.14;
    carSeat.add(bolster);
  }
  const headrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.08, 6, 12), seatMat);
  headrest.scale.set(1.25, 0.85, 0.56);
  headrest.rotation.z = Math.PI / 2;
  headrest.position.set(0, 1.13, -0.22);
  carSeat.add(headrest);
  root.add(carSeat);

  // Grounded center console tunnel between driver & passenger seats (clear of Julien at x=-0.42)
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.92), cabinCarpetMat);
  consoleBase.position.set(0.24, 0.42, -0.02);
  root.add(consoleBase);

  const consoleTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.88),
    new THREE.MeshStandardMaterial({ color: 0x1c212b, roughness: 0.55, metalness: 0.2 }),
  );
  consoleTop.position.set(0.24, 0.68, -0.02);
  root.add(consoleTop);

  const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.1, 10), wheelMat);
  shifter.position.set(0.12, 0.74, -0.32);
  shifter.rotation.x = -0.12;
  root.add(shifter);

  // Windshield A-pillars + tilted windshield glass + roof header + anchored rearview mirror
  const pillarGeo = new THREE.CylinderGeometry(0.036, 0.044, 1.04, 12);
  const leftPillar = new THREE.Mesh(pillarGeo, dashMat);
  leftPillar.position.set(-0.96, 1.33, -0.63);
  leftPillar.rotation.set(WINDSHIELD_SLOPE, 0, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, dashMat);
  rightPillar.position.set(0.96, 1.33, -0.63);
  rightPillar.rotation.set(WINDSHIELD_SLOPE, 0, 0);
  root.add(leftPillar, rightPillar);

  const windshieldGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 1.02),
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.08,
      roughness: 0.06,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    }),
  );
  windshieldGlass.position.set(0, 1.33, -0.63);
  windshieldGlass.rotation.x = WINDSHIELD_SLOPE;
  root.add(windshieldGlass);

  const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 0.22), dashMat);
  roofHeader.position.set(0, 1.8, -0.38);
  root.add(roofHeader);

  const mirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 8), dashMat);
  mirrorStalk.position.set(0, 1.7, -0.4);
  mirrorStalk.rotation.x = 0.24;
  root.add(mirrorStalk);

  const rearview = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.03), dashMat);
  rearview.position.set(0, 1.62, -0.42);
  root.add(rearview);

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
      emissiveIntensity: 2.2,
    }),
  );
  lampHead.position.set(0.9, 3.41, -3.2);
  root.add(lampHead);

  const passingLight = new THREE.PointLight(0xf59e0b, 1.8, 8.5, 1.4);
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

  // Wall safe ajar behind with indicator LED (framed cleanly within desk camera)
  const safeBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.5, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.42, metalness: 0.78 }),
  );
  safeBody.position.set(-1.12, 1.46, -2.35);
  group.add(safeBody);

  const safeDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.42, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.3, metalness: 0.88 }),
  );
  safeDoor.position.set(-0.85, 1.46, -2.18);
  safeDoor.rotation.y = -0.62;
  group.add(safeDoor);

  const safeDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.92 }),
  );
  safeDial.rotation.x = Math.PI / 2;
  safeDial.position.set(0.11, 0, 0.03);
  safeDoor.add(safeDial);

  // Executive walnut library bookcase on right-back wall balancing the ajar wall safe
  const woodShelfMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.62, metalness: 0.08 });
  const bookcase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.28), woodShelfMat);
  bookcase.position.set(1.48, 1.04, -2.28);
  group.add(bookcase);
  const spineColors = [0x475569, 0x7c2d12, 0x1e3a5f, 0x3f2e26, 0x334155];
  for (let row = 0; row < 3; row++) {
    const sy = 0.68 + row * 0.44;
    for (let b = 0; b < 6; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.26 + ((b + row) % 3) * 0.03, 0.2),
        new THREE.MeshStandardMaterial({ color: spineColors[(b + row) % spineColors.length], roughness: 0.78 }),
      );
      book.position.set(1.08 + b * 0.14, sy, -2.2);
      group.add(book);
    }
  }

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

  // Exterior police cruiser strobes + forensic camera flash behind gallery glass
  const policeBlueLight = new THREE.PointLight(0x3b82f6, 2.4, 7.5, 1.4);
  policeBlueLight.position.set(1.2, 1.65, -2.1);
  const policeRedLight = new THREE.PointLight(0xef4444, 1.8, 7.5, 1.4);
  policeRedLight.position.set(1.9, 1.55, -2.1);
  const forensicFlashLight = new THREE.PointLight(0xf8fafc, 0, 8.0, 1.3);
  forensicFlashLight.position.set(-0.8, 1.7, -1.6);
  root.add(policeBlueLight, policeRedLight, forensicFlashLight);

  // Framed oil paintings along the back wall (center one slightly askew!)
  const buildPainting = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotZ: number,
    variant: 'atelier_octobre' | 'nocturne_seine' | 'portrait_rouge',
    decorId?: string,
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

    if (decorId) {
      pGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.layers.enable(1);
          child.userData.decorId = decorId;
        }
      });
    }

    root.add(pGroup);
  };

  buildPainting(-1.85, 1.72, -2.6, 1.05, 0.78, 0, 'nocturne_seine');
  buildPainting(-0.18, 1.78, -2.6, 1.24, 0.92, -0.055, 'atelier_octobre', 'gallery_painting'); // noticeably askew & clickable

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
  for (const [fx, fz] of [[0.9, 0.04], [0.97, 0.14]]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.022, 0.11, 12), fluteMat);
    stem.position.set(fx, TABLE_TOP_Y + 0.055, fz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.012, 0.11, 14), fluteMat);
    bowl.position.set(fx, TABLE_TOP_Y + 0.15, fz);
    root.add(stem, bowl);
  }

  return { root, policeBlueLight, policeRedLight, forensicFlashLight, cordonTape, spotlightCenter };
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
  keypadBox.layers.enable(1);
  keypadBox.userData.decorId = 'vault_keypad';
  root.add(keypadBox);

  const keypadLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const keypadLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.02), keypadLedMat);
  keypadLed.position.set(0.8, 1.44, -2.478);
  keypadLed.layers.enable(1);
  keypadLed.userData.decorId = 'vault_keypad';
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

  // Tilted tabletop easel & forged canvas under UV inspection lamp on left-rear of table
  const easelGroup = new THREE.Group();
  easelGroup.position.set(-0.34, TABLE_TOP_Y + 0.175, -0.18);
  easelGroup.rotation.x = -0.36;

  const easelBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.39, 0.024), crateMat);
  easelGroup.add(easelBack);

  const easelLedge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.055), crateMat);
  easelLedge.position.set(0, -0.19, 0.022);
  easelGroup.add(easelLedge);

  const easelKickstand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.024), crateMat);
  easelKickstand.position.set(0, -0.02, -0.09);
  easelKickstand.rotation.x = 0.52;
  easelGroup.add(easelKickstand);

  const uvPaintingMat = new THREE.MeshStandardMaterial({
    map: createPaintingTexture('uv_forged', anisotropy),
    emissive: 0x9333ea,
    emissiveMap: createPaintingTexture('uv_forged', anisotropy),
    emissiveIntensity: 0.72,
    roughness: 0.38,
  });
  const forgedCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), uvPaintingMat);
  forgedCanvas.position.set(0, 0.005, 0.015);
  easelGroup.add(forgedCanvas);

  easelGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
      child.userData.decorId = 'uv_easel';
    }
  });
  root.add(easelGroup);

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

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
      child.userData.decorId = 'tape_recorder';
    }
  });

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

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
      child.userData.decorId = 'dossier_mug';
    }
  });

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
