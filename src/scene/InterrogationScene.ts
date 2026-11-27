import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CameraPreset,
  CharacterId,
  EvidencePiece,
  ExpressionMood,
  LevelNumber,
  SceneLocation,
} from '../engine/types';
import { InspectorExpressionAnimator } from './InspectorExpressionAnimator';
import {
  createApartmentEnvironment,
  createArticulatedLamp,
  createCoffeeMugAndFolder,
  createEvidenceProp,
  createInspectorMoreau,
  createInterrogationTable,
  createPoliceLobbyEnvironment,
  createSmartphoneProp,
  createStreetCarEnvironment,
  createTapeRecorder,
  createVasseurApartmentEnvironment,
  DeskLampRig,
  InspectorRig,
  SmartphonePropRig,
  TABLE_TOP_Y,
  TapeRecorderRig,
} from './ProceduralModels';
import {
  createClockDialTexture,
  createContactShadowTexture,
  createFloorTexture,
  createParticleSpriteTexture,
  createWallTexture,
} from './ProceduralTextures';

// Pre-allocated math helpers outside render loop (zero GC)
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _mouseVec = new THREE.Vector2();

const PARTICLE_COUNT = 180;

export interface SceneUpdatePayload {
  suspicion: number;
  level: LevelNumber;
  location: SceneLocation;
  presentCharacters: CharacterId[];
  activeSpeaker: CharacterId;
  activeMood: ExpressionMood;
  isTalking: boolean;
  isRecording: boolean;
  hasNotification: boolean;
  revealedEvidence: EvidencePiece[];
  focusedEvidenceId: string | null;
  cameraFocus?: CameraPreset;
}

export class InterrogationScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private primaryRig: InspectorRig;
  private primaryAnimator: InspectorExpressionAnimator;
  private secondaryRig: InspectorRig;
  private secondaryAnimator: InspectorExpressionAnimator;

  private roomShellGroup = new THREE.Group();
  private policeTable: THREE.Group;
  private ceilingFixture!: THREE.Mesh;
  private tapeRig: TapeRecorderRig;
  private lampRig: DeskLampRig;
  private phoneRig: SmartphonePropRig;
  private dossierAndMug: THREE.Group;
  private clockGroup!: THREE.Group;
  private mirrorGroup!: THREE.Group;
  private minuteHandGroup!: THREE.Group;
  private hourHandGroup!: THREE.Group;
  private overheadLight!: THREE.PointLight;
  private hemiLight!: THREE.HemisphereLight;
  private softboxLight: THREE.RectAreaLight | null = null;

  // Atmospheric dust / rain particle system (in-place typed buffer, zero GC)
  private atmospherePoints!: THREE.Points;
  private atmospherePositions!: Float32Array;
  private atmosphereSpeeds!: Float32Array;
  private atmosphereMat!: THREE.PointsMaterial;

  // Location set groups
  private apartmentSet: THREE.Group;
  private streetCarSet: THREE.Group;
  private lobbySet: THREE.Group;
  private vasseurSet: THREE.Group;

  private evidenceGroup = new THREE.Group();
  private evidenceMeshes = new Map<string, THREE.Group>();
  private anisotropy = 4;

  private raycaster = new THREE.Raycaster();
  private lastHoverRaycast = 0;
  private hoveredEvidenceId: string | null = null;
  private onEvidenceClick: (evidenceId: string) => void;
  private onContextLostChange?: (lost: boolean) => void;

  // Dynamic state driven by React HUD
  private suspicion = 16;
  private activeLocation: SceneLocation = 'apartment';
  private activeSpeaker: CharacterId = 'narrator';
  private activeMood: ExpressionMood = 'neutral';
  private isTalking = false;
  private isRecording = false;
  private hasNotification = false;
  private cameraTransitionActive = false;
  private activePreset: CameraPreset = 'inspector';
  private focusedEvidencePos = new THREE.Vector3(0, TABLE_TOP_Y, 0.26);
  private viewportAspect = 1.6;
  private impactJolt = 0;

  constructor(
    container: HTMLElement,
    callbacks: {
      onEvidenceClick: (evidenceId: string) => void;
      onContextLostChange?: (lost: boolean) => void;
    },
  ) {
    this.container = container;
    this.onEvidenceClick = callbacks.onEvidenceClick;
    this.onContextLostChange = callbacks.onContextLostChange;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.viewportAspect = width / Math.max(1, height);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0f14);
    this.scene.fog = new THREE.FogExp2(0x0c0f14, 0.088);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(this.viewportAspect),
      this.viewportAspect,
      0.1,
      45,
    );

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.82;
    this.controls.maxDistance = 4.2;
    this.controls.minPolarAngle = 0.42;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minAzimuthAngle = -Math.PI / 2.2;
    this.controls.maxAzimuthAngle = Math.PI / 2.2;

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    this.buildRoomArchitecture();
    this.buildLighting();
    this.buildAtmosphereParticles();

    this.policeTable = createInterrogationTable(this.anisotropy);
    this.scene.add(this.policeTable);

    const shadowTex = createContactShadowTexture();
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.004;
    this.scene.add(contactPlane);

    this.lampRig = createArticulatedLamp(!this.isSoftwareGl);
    this.scene.add(this.lampRig.root);

    this.primaryRig = createInspectorMoreau();
    this.scene.add(this.primaryRig.root);
    this.primaryAnimator = new InspectorExpressionAnimator(this.primaryRig);

    // Secondary character rig (Sophie Laurent in confrontation scenes)
    this.secondaryRig = createInspectorMoreau();
    this.secondaryRig.root.position.set(0.68, 0, -0.78);
    this.secondaryRig.root.rotation.y = -0.26;
    this.secondaryRig.coatMat.color.setHex(0x3a2433);
    this.secondaryRig.tieMat.color.setHex(0x7c2d45);
    this.secondaryRig.hairMat.color.setHex(0x2a1c17);
    this.secondaryRig.glassesGroup.visible = false;
    this.secondaryRig.longHairBack.visible = true;
    this.secondaryRig.root.visible = false;
    this.scene.add(this.secondaryRig.root);
    this.secondaryAnimator = new InspectorExpressionAnimator(this.secondaryRig);

    this.tapeRig = createTapeRecorder();
    this.scene.add(this.tapeRig.root);

    this.phoneRig = createSmartphoneProp();
    this.scene.add(this.phoneRig.root);

    this.dossierAndMug = createCoffeeMugAndFolder(this.anisotropy);
    this.scene.add(this.dossierAndMug);

    // Distinct location-specific sets
    this.apartmentSet = createApartmentEnvironment(this.anisotropy);
    this.streetCarSet = createStreetCarEnvironment(this.anisotropy);
    this.lobbySet = createPoliceLobbyEnvironment();
    this.vasseurSet = createVasseurApartmentEnvironment(this.anisotropy);
    this.scene.add(this.apartmentSet, this.streetCarSet, this.lobbySet, this.vasseurSet);

    this.scene.add(this.evidenceGroup);
    this.raycaster.layers.set(1);

    // Initialize camera at responsive preset right away
    const { pos, look } = this.getPresetVectors();
    this.camera.position.copy(pos);
    this.controls.target.copy(look);
    this.controls.update();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect >= 1.0) return 42;
    const t = THREE.MathUtils.clamp((1.0 - aspect) / 0.55, 0, 1);
    return THREE.MathUtils.lerp(42, 54, t);
  }

  private buildRoomArchitecture() {
    this.scene.add(this.roomShellGroup);

    const floorTex = createFloorTexture(this.anisotropy);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.82,
        metalness: 0.08,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.roomShellGroup.add(floor);

    const wallTex = createWallTexture(this.anisotropy);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.9,
      metalness: 0.04,
    });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
    backWall.position.set(0, 2.2, -2.45);
    backWall.receiveShadow = true;
    this.roomShellGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.4, 2.2, 0);
    this.roomShellGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.4), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.4, 2.2, 0);
    this.roomShellGroup.add(rightWall);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x101318,
      roughness: 0.6,
      metalness: 0.25,
    });
    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 0.04), trimMat);
    backTrim.position.set(0, 0.07, -2.43);
    this.roomShellGroup.add(backTrim);

    this.mirrorGroup = new THREE.Group();
    const mirrorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.35, 2.25),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.35, metalness: 0.85 }),
    );
    mirrorFrame.position.set(-3.36, 1.75, -0.35);
    this.mirrorGroup.add(mirrorFrame);

    const mirrorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 1.24, 2.14),
      new THREE.MeshPhysicalMaterial({
        color: 0x0b131e,
        roughness: 0.06,
        metalness: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
    );
    mirrorGlass.position.set(-3.34, 1.75, -0.35);
    this.mirrorGroup.add(mirrorGlass);
    this.roomShellGroup.add(this.mirrorGroup);

    this.clockGroup = new THREE.Group();
    this.clockGroup.position.set(1.55, 2.08, -2.41);

    const clockRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.022, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.4, metalness: 0.75 }),
    );
    this.clockGroup.add(clockRim);

    const dialTex = createClockDialTexture(this.anisotropy);
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 32),
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.7 }),
    );
    dial.position.z = 0.004;
    this.clockGroup.add(dial);

    const handMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
    this.hourHandGroup = new THREE.Group();
    this.hourHandGroup.position.z = 0.012;
    const hourBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.1, 0.005), handMat);
    hourBar.position.y = 0.045;
    this.hourHandGroup.add(hourBar);
    this.clockGroup.add(this.hourHandGroup);

    this.minuteHandGroup = new THREE.Group();
    this.minuteHandGroup.position.z = 0.016;
    const minBar = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.15, 0.005), handMat);
    minBar.position.y = 0.068;
    this.minuteHandGroup.add(minBar);
    this.clockGroup.add(this.minuteHandGroup);

    this.roomShellGroup.add(this.clockGroup);

    this.ceilingFixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.06, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0x93c5fd,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      }),
    );
    this.ceilingFixture.position.set(0, 3.2, -0.35);
    this.roomShellGroup.add(this.ceilingFixture);
  }

  private buildLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x8aa8cc, 0x16181f, 0.68);
    this.scene.add(this.hemiLight);

    const rimLight = new THREE.DirectionalLight(0x9bc0e8, 0.98);
    rimLight.position.set(-2.4, 2.8, 1.4);
    this.scene.add(rimLight);

    const backRim = new THREE.DirectionalLight(0x7ca2cf, 0.68);
    backRim.position.set(1.8, 2.4, -2.0);
    this.scene.add(backRim);

    this.overheadLight = new THREE.PointLight(0xd7e6f7, 1.4, 7.5, 1.6);
    this.overheadLight.position.set(0, 2.85, -0.35);
    this.scene.add(this.overheadLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.softboxLight = new THREE.RectAreaLight(0xdbeafe, 1.8, 1.9, 0.7);
      this.softboxLight.position.set(0, 2.95, -0.32);
      this.softboxLight.lookAt(0, 0.85, -0.45);
      this.scene.add(this.softboxLight);
    }
  }

  private buildAtmosphereParticles() {
    this.atmospherePositions = new Float32Array(PARTICLE_COUNT * 3);
    this.atmosphereSpeeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.atmospherePositions[i * 3] = (Math.random() - 0.5) * 4.4;
      this.atmospherePositions[i * 3 + 1] = 0.2 + Math.random() * 2.8;
      this.atmospherePositions[i * 3 + 2] = -3.4 + Math.random() * 4.2;
      this.atmosphereSpeeds[i] = 0.4 + Math.random() * 0.9;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.atmospherePositions, 3));

    this.atmosphereMat = new THREE.PointsMaterial({
      map: createParticleSpriteTexture(),
      color: 0xfde68a,
      size: 0.022,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.atmospherePoints = new THREE.Points(geo, this.atmosphereMat);
    this.scene.add(this.atmospherePoints);
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostChange?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLostChange?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.viewportAspect = width / Math.max(1, height);
    this.camera.aspect = this.viewportAspect;
    this.camera.fov = this.computeResponsiveFov(this.viewportAspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.cameraTransitionActive = true;
  };

  private updateMouseFromEvent(event: MouseEvent | PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouseVec.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseVec.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (event: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updateMouseFromEvent(event);
    this.raycaster.setFromCamera(_mouseVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.evidenceGroup.children, true);

    const hitId = hits.length > 0 ? (hits[0].object.userData.evidenceId as string) : null;
    if (hitId !== this.hoveredEvidenceId) {
      this.hoveredEvidenceId = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    }
  };

  private handleClick = (event: MouseEvent) => {
    this.updateMouseFromEvent(event);
    this.raycaster.setFromCamera(_mouseVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.evidenceGroup.children, true);

    if (hits.length > 0) {
      const evidenceId = hits[0].object.userData.evidenceId as string | undefined;
      if (evidenceId) {
        this.onEvidenceClick(evidenceId);
      }
    }
  };

  public setCameraPreset(preset: CameraPreset, evidencePos?: [number, number]) {
    this.activePreset = preset;
    if (evidencePos) {
      this.focusedEvidencePos.set(evidencePos[0], TABLE_TOP_Y + 0.02, evidencePos[1]);
    }
    this.cameraTransitionActive = true;
  }

  public triggerImpactJolt(intensity = 1) {
    this.impactJolt = Math.min(1.35, Math.max(this.impactJolt, intensity));
  }

  private configureCharactersAndEnvironment(
    location: SceneLocation,
    presentCharacters: CharacterId[],
  ) {
    this.apartmentSet.visible = location === 'apartment';
    this.streetCarSet.visible = location === 'street_car';
    this.lobbySet.visible = location === 'police_lobby';
    this.vasseurSet.visible = location === 'vasseur_apartment';

    const isPoliceRoom =
      location === 'interrogation_room' || location === 'confrontation_room';

    // Hide indoor walls/floor/ceiling when inside street car
    this.roomShellGroup.visible = location !== 'street_car';
    // Metal interrogation desk only in police rooms & lobby
    this.policeTable.visible = isPoliceRoom || location === 'police_lobby';
    this.ceilingFixture.visible = isPoliceRoom || location === 'police_lobby';
    this.clockGroup.visible = isPoliceRoom || location === 'police_lobby';
    this.mirrorGroup.visible = isPoliceRoom;
    this.tapeRig.root.visible = isPoliceRoom;
    this.dossierAndMug.visible = isPoliceRoom || location === 'police_lobby';
    this.lampRig.root.visible =
      isPoliceRoom || location === 'apartment' || location === 'vasseur_apartment';
    this.phoneRig.root.visible =
      location === 'apartment' || location === 'street_car' || this.hasNotification;

    // Atmosphere lighting & particle mode per location
    if (location === 'apartment') {
      this.scene.background = new THREE.Color(0x0b0a10);
      this.scene.fog = new THREE.FogExp2(0x0b0a10, 0.075);
      this.lampRig.spotLight.color.setHex(0xffc97e);
      this.overheadLight.intensity = 0.58;
      this.hemiLight.intensity = 0.56;
      if (this.softboxLight) this.softboxLight.intensity = 0.7;
      this.atmosphereMat.color.setHex(0xfde68a);
      this.atmosphereMat.size = 0.02;
      this.atmosphereMat.opacity = 0.28;
    } else if (location === 'street_car') {
      this.scene.background = new THREE.Color(0x06080e);
      this.scene.fog = new THREE.FogExp2(0x06080e, 0.068);
      this.overheadLight.intensity = 0.48;
      this.hemiLight.intensity = 0.42;
      if (this.softboxLight) this.softboxLight.intensity = 0.35;
      this.atmosphereMat.color.setHex(0xbae6fd);
      this.atmosphereMat.size = 0.032;
      this.atmosphereMat.opacity = 0.52;
    } else if (location === 'police_lobby') {
      this.scene.background = new THREE.Color(0x10151d);
      this.scene.fog = new THREE.FogExp2(0x10151d, 0.08);
      this.overheadLight.intensity = 1.65;
      this.hemiLight.intensity = 0.85;
      if (this.softboxLight) this.softboxLight.intensity = 2.0;
      this.atmosphereMat.color.setHex(0xdbeafe);
      this.atmosphereMat.size = 0.018;
      this.atmosphereMat.opacity = 0.18;
    } else if (location === 'vasseur_apartment') {
      this.scene.background = new THREE.Color(0x090d16);
      this.scene.fog = new THREE.FogExp2(0x090d16, 0.082);
      this.lampRig.spotLight.color.setHex(0xc4dbff);
      this.overheadLight.intensity = 1.05;
      this.hemiLight.intensity = 0.6;
      if (this.softboxLight) this.softboxLight.intensity = 1.1;
      this.atmosphereMat.color.setHex(0x93c5fd);
      this.atmosphereMat.size = 0.022;
      this.atmosphereMat.opacity = 0.3;
    } else {
      this.scene.background = new THREE.Color(0x0c0f14);
      this.scene.fog = new THREE.FogExp2(0x0c0f14, 0.088);
      this.lampRig.spotLight.color.setHex(0xffdfb0);
      this.overheadLight.intensity = 1.35;
      this.hemiLight.intensity = 0.68;
      if (this.softboxLight) this.softboxLight.intensity = 1.6;
      this.atmosphereMat.color.setHex(0xfde68a);
      this.atmosphereMat.size = 0.022;
      this.atmosphereMat.opacity = 0.34;
    }

    // Configure primary character visibility & identity (Delcourt / Marc / Agent)
    const hasDelcourt = presentCharacters.includes('delcourt') && location !== 'apartment';
    const hasMarc = presentCharacters.includes('marc');
    const hasAgent = presentCharacters.includes('agent');
    const hasSophie = presentCharacters.includes('sophie');

    if (hasDelcourt) {
      this.primaryRig.root.visible = true;
      this.primaryRig.root.position.set(hasSophie ? -0.44 : 0, 0, -0.82);
      this.primaryRig.root.rotation.y = hasSophie ? 0.16 : 0;
      this.primaryRig.coatMat.color.setHex(0x262c36);
      this.primaryRig.tieMat.color.setHex(0x6b1d28);
      this.primaryRig.hairMat.color.setHex(0x3b3d42);
      this.primaryRig.glassesGroup.visible = true;
      this.primaryRig.longHairBack.visible = false;
    } else if (hasMarc) {
      this.primaryRig.root.visible = true;
      this.primaryRig.root.position.set(0, 0, -0.82);
      this.primaryRig.root.rotation.y = 0;
      this.primaryRig.coatMat.color.setHex(0x2c332d);
      this.primaryRig.tieMat.color.setHex(0x2c332d);
      this.primaryRig.hairMat.color.setHex(0x3b2a1e);
      this.primaryRig.glassesGroup.visible = false;
      this.primaryRig.longHairBack.visible = false;
    } else if (hasAgent) {
      this.primaryRig.root.visible = true;
      this.primaryRig.root.position.set(0, 0, -0.86);
      this.primaryRig.root.rotation.y = 0;
      this.primaryRig.coatMat.color.setHex(0x16243a);
      this.primaryRig.tieMat.color.setHex(0x1d4ed8);
      this.primaryRig.hairMat.color.setHex(0x27272a);
      this.primaryRig.glassesGroup.visible = false;
      this.primaryRig.longHairBack.visible = false;
    } else {
      this.primaryRig.root.visible = false;
    }

    // Secondary character (Sophie Laurent in confrontation scenes)
    this.secondaryRig.root.visible = hasSophie;
  }

  public syncState(payload: SceneUpdatePayload) {
    const prevSuspicion = this.suspicion;
    this.suspicion = payload.suspicion;
    this.activeLocation = payload.location;
    this.activeSpeaker = payload.activeSpeaker;
    this.activeMood = payload.activeMood;
    this.isTalking = payload.isTalking;
    this.isRecording = payload.isRecording;
    this.hasNotification = payload.hasNotification;

    this.configureCharactersAndEnvironment(payload.location, payload.presentCharacters);

    this.primaryAnimator.onSuspicionChanged(
      prevSuspicion,
      payload.suspicion,
      payload.activeSpeaker === 'sophie' ? 'neutral' : payload.activeMood,
    );
    if (this.secondaryRig.root.visible) {
      this.secondaryAnimator.onSuspicionChanged(
        prevSuspicion,
        payload.suspicion,
        payload.activeSpeaker === 'sophie' ? payload.activeMood : 'guarded',
      );
    }

    // Clock advances across levels
    const minutesTotal = 15 + ((payload.level - 1) * 19) % 120;
    const hours = 9 + Math.floor(minutesTotal / 60);
    const mins = minutesTotal % 60;
    this.hourHandGroup.rotation.z = -(((hours + mins / 60) / 12) * Math.PI * 2);
    this.minuteHandGroup.rotation.z = -((mins / 60) * Math.PI * 2);

    // Sync evidence props on the table
    const activeIds = new Set(payload.revealedEvidence.map((e) => e.id));
    for (const [id, meshGroup] of this.evidenceMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.evidenceGroup.remove(meshGroup);
        this.evidenceMeshes.delete(id);
      }
    }
    for (const piece of payload.revealedEvidence) {
      if (!this.evidenceMeshes.has(piece.id)) {
        const prop = createEvidenceProp(piece, this.anisotropy);
        prop.userData.targetX = piece.tablePosition[0];
        prop.userData.targetZ = piece.tablePosition[1];
        prop.position.z = -0.35;
        this.evidenceGroup.add(prop);
        this.evidenceMeshes.set(piece.id, prop);
      }
    }

    if (payload.focusedEvidenceId) {
      const targetPiece = payload.revealedEvidence.find(
        (p) => p.id === payload.focusedEvidenceId,
      );
      if (targetPiece) {
        this.setCameraPreset('evidence', targetPiece.tablePosition);
      }
    } else if (payload.cameraFocus && payload.cameraFocus !== this.activePreset) {
      this.setCameraPreset(payload.cameraFocus);
    }
  }

  private getPresetVectors(): { pos: THREE.Vector3; look: THREE.Vector3 } {
    // On portrait mobile screens, pull back slightly & lower look target Y
    // so characters & desk appear comfortably in the upper half above the bottom dock.
    const portraitWeight =
      this.viewportAspect < 0.95
        ? THREE.MathUtils.clamp((0.95 - this.viewportAspect) / 0.5, 0, 1)
        : 0;
    const mobileZPad = portraitWeight * 0.34;
    const mobileLookDrop = portraitWeight * 0.24;

    switch (this.activePreset) {
      case 'secondary':
        _camPosTarget.set(0.32, 1.44, 1.65 + mobileZPad);
        _camLookTarget.set(0.58, 1.06 - mobileLookDrop, -0.58);
        break;
      case 'table':
        _camPosTarget.set(0.0, 1.48 + portraitWeight * 0.14, 0.96 + mobileZPad * 0.8);
        _camLookTarget.set(0.05, TABLE_TOP_Y - mobileLookDrop * 0.7, 0.14);
        break;
      case 'overview':
        _camPosTarget.set(1.55, 1.92, 2.25 + mobileZPad);
        _camLookTarget.set(0.0, 0.92 - mobileLookDrop * 0.85, -0.35);
        break;
      case 'evidence':
        _camPosTarget.set(
          this.focusedEvidencePos.x * 0.65,
          1.34 + portraitWeight * 0.1,
          this.focusedEvidencePos.z + 0.56 + mobileZPad * 0.55,
        );
        _camLookTarget.set(
          this.focusedEvidencePos.x,
          this.focusedEvidencePos.y - mobileLookDrop * 0.5,
          this.focusedEvidencePos.z,
        );
        break;
      case 'inspector':
      default: {
        const focusX = this.secondaryRig.root.visible ? -0.35 : 0;
        _camPosTarget.set(
          this.primaryRig.root.visible ? 0.16 : 0.0,
          1.46,
          1.86 + mobileZPad,
        );
        _camLookTarget.set(focusX, 1.05 - mobileLookDrop, -0.32);
        break;
      }
    }
    return { pos: _camPosTarget, look: _camLookTarget };
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateAtmosphere(delta: number, elapsed: number) {
    const isRain = this.activeLocation === 'street_car';
    const posAttr = this.atmospherePoints.geometry.getAttribute('position') as THREE.BufferAttribute;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      const spd = this.atmosphereSpeeds[i];
      if (isRain) {
        this.atmospherePositions[idx + 1] -= delta * (2.6 + spd * 1.4);
        this.atmospherePositions[idx] -= delta * 0.25;
        if (this.atmospherePositions[idx + 1] < 0.2) {
          this.atmospherePositions[idx + 1] = 3.2;
          this.atmospherePositions[idx] = (Math.random() - 0.5) * 4.4;
        }
      } else {
        this.atmospherePositions[idx + 1] += Math.sin(elapsed * 0.4 + i) * delta * 0.03 * spd;
        this.atmospherePositions[idx] += Math.cos(elapsed * 0.3 + i * 0.5) * delta * 0.02;
      }
    }
    posAttr.needsUpdate = true;
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(0.1, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();
    const tension = this.suspicion / 100;

    if (this.cameraTransitionActive) {
      const { pos, look } = this.getPresetVectors();
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, pos.x, 4.8, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, pos.y, 4.8, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, pos.z, 4.8, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, look.x, 5.4, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, look.y, 5.4, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, look.z, 5.4, delta);

      if (
        this.camera.position.distanceToSquared(pos) < 0.0004 &&
        this.controls.target.distanceToSquared(look) < 0.0004
      ) {
        this.cameraTransitionActive = false;
      }
    }

    const lookSideOverride =
      this.activePreset === 'evidence'
        ? this.focusedEvidencePos.x > 0
          ? 0.16
          : -0.16
        : null;

    if (this.primaryRig.root.visible) {
      const primaryTalking =
        this.isTalking &&
        (this.activeSpeaker === 'delcourt' ||
          this.activeSpeaker === 'marc' ||
          this.activeSpeaker === 'agent');
      this.primaryAnimator.update(
        delta,
        elapsed,
        this.suspicion,
        lookSideOverride,
        this.activeSpeaker === 'sophie' ? 'neutral' : this.activeMood,
        primaryTalking,
      );
    }

    if (this.secondaryRig.root.visible) {
      const sophieTalking = this.isTalking && this.activeSpeaker === 'sophie';
      this.secondaryAnimator.update(
        delta,
        elapsed + 1.1,
        this.suspicion,
        -0.14,
        this.activeSpeaker === 'sophie' ? this.activeMood : 'guarded',
        sophieTalking,
      );
    }

    const reelSpeed = this.isRecording ? 3.4 : 0.45;
    this.tapeRig.leftReel.rotation.y -= delta * reelSpeed;
    this.tapeRig.rightReel.rotation.y -= delta * reelSpeed * 1.08;
    this.tapeRig.recLedMaterial.emissiveIntensity =
      (this.isRecording ? 1.8 : 0.45) + this.impactJolt * 2.4;

    this.phoneRig.screenMat.emissiveIntensity = this.hasNotification
      ? 1.35 + Math.sin(elapsed * 4.5) * 0.35
      : this.activeLocation === 'apartment' || this.activeLocation === 'street_car'
      ? 0.55
      : 0.2;

    this.impactJolt = THREE.MathUtils.damp(this.impactJolt, 0, 8.5, delta);
    this.lampRig.spotLight.intensity = 4.9 + tension * 1.6 + this.impactJolt * 2.2;
    this.updateAtmosphere(delta, elapsed);

    for (const [id, prop] of this.evidenceMeshes.entries()) {
      const tx = (prop.userData.targetX as number) ?? prop.position.x;
      const tz = (prop.userData.targetZ as number) ?? prop.position.z;
      const ty = TABLE_TOP_Y + 0.006 + (this.hoveredEvidenceId === id ? 0.014 : 0);

      prop.position.x = THREE.MathUtils.damp(prop.position.x, tx, 6.0, delta);
      prop.position.z = THREE.MathUtils.damp(prop.position.z, tz, 6.0, delta);
      prop.position.y = THREE.MathUtils.damp(prop.position.y, ty, 10.0, delta);
    }

    this.controls.update();

    if (this.impactJolt > 0.004) {
      const jx = Math.sin(elapsed * 58) * 0.018 * this.impactJolt;
      const jy = Math.cos(elapsed * 47) * 0.014 * this.impactJolt;
      this.camera.position.x += jx;
      this.camera.position.y += jy;
      this.renderer.render(this.scene, this.camera);
      this.camera.position.x -= jx;
      this.camera.position.y -= jy;
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
