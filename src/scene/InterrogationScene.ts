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
  StoryId,
} from '../engine/types';
import {
  CharacterPoseMode,
  InspectorExpressionAnimator,
} from './InspectorExpressionAnimator';
import {
  ArtGalleryRig,
  createApartmentEnvironment,
  createArtGalleryEnvironment,
  createArticulatedLamp,
  createCoffeeMugAndFolder,
  createEvidenceProp,
  createGalleryReserveEnvironment,
  createInspectorMoreau,
  createInterrogationTable,
  createPoliceLobbyEnvironment,
  createSmartphoneProp,
  createStreetCarEnvironment,
  createTapeRecorder,
  createVasseurApartmentEnvironment,
  DeskLampRig,
  GalleryReserveRig,
  InspectorRig,
  SmartphonePropRig,
  StreetCarRig,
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

export type DecorId =
  | 'tape_recorder'
  | 'dossier_mug'
  | 'smartphone'
  | 'gallery_painting'
  | 'uv_easel'
  | 'vault_keypad'
  | 'car_dashboard'
  | 'wall_mirror';

export interface SceneUpdatePayload {
  storyId?: StoryId;
  sceneId?: string;
  subStage?: 'beat_active' | 'waiting_player' | 'player_echo' | 'npc_reacting' | 'level_complete';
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
  focusedDecorId?: DecorId | null;
  cameraFocus?: CameraPreset;
}

const STEAM_COUNT = 26;

export class InterrogationScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private startTimeMs = performance.now();
  private lastTickMs = performance.now();
  private frameId = 0;
  private disposed = false;

  private primaryRig: InspectorRig;
  private primaryAnimator: InspectorExpressionAnimator;
  private secondaryRig: InspectorRig;
  private secondaryAnimator: InspectorExpressionAnimator;

  private roomShellGroup = new THREE.Group();
  private policeTable: THREE.Group;
  private contactPlane!: THREE.Mesh;
  private primaryShadow!: THREE.Mesh;
  private secondaryShadow!: THREE.Mesh;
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
  private windowSweepLight!: THREE.PointLight;
  private softboxLight: THREE.RectAreaLight | null = null;

  // Atmospheric dust particle system (in-place typed buffer, zero GC)
  private atmospherePoints!: THREE.Points;
  private atmospherePositions!: Float32Array;
  private atmosphereSpeeds!: Float32Array;
  private atmosphereMat!: THREE.PointsMaterial;

  // Exterior diagonal rain streaks for street_car (placed outside windshield)
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private rainSpeeds!: Float32Array;

  // Coffee steam wisps rising from the mug
  private steamPoints!: THREE.Points;
  private steamPositions!: Float32Array;
  private steamSeeds!: Float32Array;

  // Distinct location set groups / animated rigs
  private apartmentSet: THREE.Group;
  private streetCarRig: StreetCarRig;
  private lobbySet: THREE.Group;
  private vasseurSet: THREE.Group;
  private artGalleryRig: ArtGalleryRig;
  private galleryReserveRig: GalleryReserveRig;

  private evidenceGroup = new THREE.Group();
  private evidenceMeshes = new Map<string, THREE.Group>();
  private anisotropy = 4;

  private raycaster = new THREE.Raycaster();
  private lastHoverRaycast = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredEvidenceId: string | null = null;
  private hoveredDecorId: DecorId | null = null;
  private onEvidenceClick: (evidenceId: string) => void;
  private onDecorClick?: (decorId: DecorId) => void;
  private onContextLostChange?: (lost: boolean) => void;

  // Dynamic state driven by React HUD
  private storyId: StoryId = 'heures_silencieuses';
  private activeSceneId = '';
  private subStage: NonNullable<SceneUpdatePayload['subStage']> = 'beat_active';
  private suspicion = 16;
  private activeLocation: SceneLocation = 'apartment';
  private activeSpeaker: CharacterId = 'narrator';
  private activeMood: ExpressionMood = 'neutral';
  private isTalking = false;
  private isRecording = false;
  private hasNotification = false;
  private cameraTransitionActive = false;
  private manualHoldUntil = 0;
  private activePreset: CameraPreset = 'inspector';
  private lastSyncedCameraFocus?: CameraPreset;
  private focusedEvidencePos = new THREE.Vector3(0, TABLE_TOP_Y, 0.26);
  private focusedDecorId: DecorId | null = null;
  private viewportAspect = 1.6;
  private impactJolt = 0;
  private prevIsTalking = false;

  constructor(
    container: HTMLElement,
    callbacks: {
      onEvidenceClick: (evidenceId: string) => void;
      onDecorClick?: (decorId: DecorId) => void;
      onContextLostChange?: (lost: boolean) => void;
    },
  ) {
    this.container = container;
    this.onEvidenceClick = callbacks.onEvidenceClick;
    this.onDecorClick = callbacks.onDecorClick;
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
      preserveDrawingBuffer: this.isSoftwareGl,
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
    this.controls.minDistance = 0.48;
    this.controls.maxDistance = 4.4;
    this.controls.minPolarAngle = 0.42;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minAzimuthAngle = -Math.PI / 2.15;
    this.controls.maxAzimuthAngle = Math.PI / 2.15;

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      this.manualHoldUntil = performance.now() + 4200;
    });

    this.buildRoomArchitecture();
    this.buildLighting();
    this.buildAtmosphereParticles();

    this.policeTable = createInterrogationTable(this.anisotropy);
    this.scene.add(this.policeTable);

    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.0),
      shadowMat,
    );
    this.contactPlane.rotation.x = -Math.PI / 2;
    this.contactPlane.position.y = 0.004;
    this.scene.add(this.contactPlane);

    const actorShadowGeo = new THREE.CircleGeometry(0.46, 24);
    this.primaryShadow = new THREE.Mesh(actorShadowGeo, shadowMat);
    this.primaryShadow.rotation.x = -Math.PI / 2;
    this.primaryShadow.position.y = 0.006;
    this.primaryShadow.visible = false;
    this.scene.add(this.primaryShadow);

    this.secondaryShadow = new THREE.Mesh(actorShadowGeo, shadowMat);
    this.secondaryShadow.rotation.x = -Math.PI / 2;
    this.secondaryShadow.position.y = 0.006;
    this.secondaryShadow.visible = false;
    this.scene.add(this.secondaryShadow);

    this.lampRig = createArticulatedLamp(!this.isSoftwareGl);
    this.scene.add(this.lampRig.root);

    this.primaryRig = createInspectorMoreau();
    this.scene.add(this.primaryRig.root);
    this.primaryAnimator = new InspectorExpressionAnimator(this.primaryRig);

    // Secondary character rig (Sophie Laurent / Claire Beaumont in confrontation scenes)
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

    // Distinct location-specific sets & animated environments
    this.apartmentSet = createApartmentEnvironment(this.anisotropy);
    this.streetCarRig = createStreetCarEnvironment(this.anisotropy);
    this.lobbySet = createPoliceLobbyEnvironment();
    this.vasseurSet = createVasseurApartmentEnvironment(this.anisotropy);
    this.artGalleryRig = createArtGalleryEnvironment(this.anisotropy, !this.isSoftwareGl);
    this.galleryReserveRig = createGalleryReserveEnvironment(this.anisotropy, !this.isSoftwareGl);
    this.scene.add(
      this.apartmentSet,
      this.streetCarRig.root,
      this.lobbySet,
      this.vasseurSet,
      this.artGalleryRig.root,
      this.galleryReserveRig.root,
    );

    this.scene.add(this.evidenceGroup);
    this.raycaster.layers.set(1);

    // Configure initial active set BEFORE compiling shaders so hidden locations/lights don't overload WebGL
    this.configureCharactersAndEnvironment('apartment', ['narrator']);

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
    mirrorGlass.layers.enable(1);
    mirrorGlass.userData.decorId = 'wall_mirror';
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

    // Occasional exterior headlight/patrol sweep light across blinds & walls
    this.windowSweepLight = new THREE.PointLight(0xfde68a, 0, 7.2, 1.5);
    this.windowSweepLight.position.set(-2.2, 1.65, -2.0);
    this.scene.add(this.windowSweepLight);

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

    // Exterior nocturnal rain streaks outside the car windshield (never inside the cabin)
    const rainCount = 115;
    this.rainPositions = new Float32Array(rainCount * 6);
    this.rainSpeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 6.4;
      const ry = 0.5 + Math.random() * 3.2;
      const rz = -1.65 - Math.random() * 5.6;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.055;
      this.rainPositions[idx + 4] = ry + 0.42;
      this.rainPositions[idx + 5] = rz;
      this.rainSpeeds[i] = 4.6 + Math.random() * 2.4;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.2,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Subtle rising steam particles above the coffee mug
    this.steamPositions = new Float32Array(STEAM_COUNT * 3);
    this.steamSeeds = new Float32Array(STEAM_COUNT);
    for (let i = 0; i < STEAM_COUNT; i++) {
      this.steamSeeds[i] = i / STEAM_COUNT;
      this.steamPositions[i * 3] = 0.36;
      this.steamPositions[i * 3 + 1] = TABLE_TOP_Y + 0.1 + (i / STEAM_COUNT) * 0.22;
      this.steamPositions[i * 3 + 2] = -0.22;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(this.steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({
      map: createParticleSpriteTexture(),
      color: 0xe2e8f0,
      size: 0.036,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.steamPoints = new THREE.Points(steamGeo, steamMat);
    this.scene.add(this.steamPoints);
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handlePointerDown = (event: PointerEvent) => {
    this.pointerDownPos.x = event.clientX;
    this.pointerDownPos.y = event.clientY;
  };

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
    this.renderer.render(this.scene, this.camera);
  };

  private updateMouseFromEvent(event: MouseEvent | PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouseVec.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseVec.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private isObjectEffectivelyVisible(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  private handlePointerMove = (event: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updateMouseFromEvent(event);
    this.raycaster.setFromCamera(_mouseVec, this.camera);
    const evHits = this.raycaster
      .intersectObjects(this.evidenceGroup.children, true)
      .filter((h) => this.isObjectEffectivelyVisible(h.object));
    const evId = evHits.length > 0 ? (evHits[0].object.userData.evidenceId as string) : null;

    let decorId: DecorId | null = null;
    if (!evId) {
      const decorHits = this.raycaster.intersectObjects(this.scene.children, true);
      const hitWithDecor = decorHits.find(
        (h) => Boolean(h.object.userData.decorId) && this.isObjectEffectivelyVisible(h.object),
      );
      decorId = hitWithDecor ? (hitWithDecor.object.userData.decorId as DecorId) : null;
    }

    if (evId !== this.hoveredEvidenceId || decorId !== this.hoveredDecorId) {
      this.hoveredEvidenceId = evId;
      this.hoveredDecorId = decorId;
      this.renderer.domElement.style.cursor = evId || decorId ? 'pointer' : 'grab';
    }
  };

  private handleClick = (event: MouseEvent) => {
    // Ignore OrbitControls camera drag gestures
    const dragDist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y,
    );
    if (dragDist > 6) return;

    this.updateMouseFromEvent(event);
    this.raycaster.setFromCamera(_mouseVec, this.camera);
    const evHits = this.raycaster
      .intersectObjects(this.evidenceGroup.children, true)
      .filter((h) => this.isObjectEffectivelyVisible(h.object));

    if (evHits.length > 0) {
      const evidenceId = evHits[0].object.userData.evidenceId as string | undefined;
      if (evidenceId) {
        this.onEvidenceClick(evidenceId);
        return;
      }
    }

    const decorHits = this.raycaster.intersectObjects(this.scene.children, true);
    const hitWithDecor = decorHits.find(
      (h) => Boolean(h.object.userData.decorId) && this.isObjectEffectivelyVisible(h.object),
    );
    const decorId = hitWithDecor?.object.userData.decorId as DecorId | undefined;
    if (decorId) {
      this.onDecorClick?.(decorId);
    }
  };

  public setCameraPreset(preset: CameraPreset, evidencePos?: [number, number]) {
    this.activePreset = preset;
    this.focusedDecorId = null;
    this.manualHoldUntil = 0;
    if (evidencePos) {
      this.focusedEvidencePos.set(evidencePos[0], TABLE_TOP_Y + 0.02, evidencePos[1]);
    }
    this.cameraTransitionActive = true;
  }

  public focusDecorProp(decorId: DecorId | null) {
    this.focusedDecorId = decorId;
    this.manualHoldUntil = 0;
    this.cameraTransitionActive = true;
  }

  public triggerImpactJolt(intensity = 1) {
    this.impactJolt = Math.min(1.35, Math.max(this.impactJolt, intensity));
    if (this.primaryRig.root.visible) {
      this.primaryAnimator.triggerReaction('contradiction_shock');
    }
    if (this.secondaryRig.root.visible) {
      this.secondaryAnimator.triggerReaction('contradiction_shock');
    }
  }

  private configureCharactersAndEnvironment(
    location: SceneLocation,
    presentCharacters: CharacterId[],
  ) {
    const isStory2 = this.storyId === 'dernier_vernissage';

    this.apartmentSet.visible = location === 'apartment';
    this.streetCarRig.root.visible = location === 'street_car';
    this.lobbySet.visible = location === 'police_lobby';
    this.vasseurSet.visible = location === 'vasseur_apartment';
    this.artGalleryRig.root.visible = location === 'art_gallery';
    this.galleryReserveRig.root.visible = location === 'gallery_reserve';

    const isPoliceRoom =
      location === 'interrogation_room' || location === 'confrontation_room';

    // Only show concrete police room shell in interrogation, confrontation & lobby!
    this.roomShellGroup.visible = isPoliceRoom || location === 'police_lobby';
    this.policeTable.visible = isPoliceRoom || location === 'police_lobby';
    this.ceilingFixture.visible = isPoliceRoom || location === 'police_lobby';
    this.clockGroup.visible = isPoliceRoom || location === 'police_lobby';
    this.mirrorGroup.visible = isPoliceRoom;
    this.tapeRig.root.visible = isPoliceRoom;
    this.dossierAndMug.visible = isPoliceRoom || location === 'police_lobby';
    this.contactPlane.visible =
      location !== 'street_car' && location !== 'art_gallery' && location !== 'gallery_reserve';
    this.lampRig.root.visible =
      isPoliceRoom || location === 'apartment' || location === 'vasseur_apartment';

    this.phoneRig.root.visible =
      location === 'apartment' ||
      location === 'street_car' ||
      (location === 'art_gallery' && this.hasNotification) ||
      (isPoliceRoom && this.hasNotification);

    if (location === 'art_gallery') {
      this.phoneRig.root.position.set(0.28, TABLE_TOP_Y + 0.008, 0.32);
    } else if (location === 'street_car') {
      this.phoneRig.root.position.set(0.3, 0.708, 0.22);
    } else {
      this.phoneRig.root.position.set(0.14, TABLE_TOP_Y + 0.008, 0.34);
    }

    if (location === 'street_car') {
      this.controls.minDistance = 0.44;
      this.controls.maxDistance = 1.48;
      this.controls.minPolarAngle = 0.84;
      this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
      this.controls.minAzimuthAngle = -0.74;
      this.controls.maxAzimuthAngle = 0.62;
    } else {
      this.controls.minDistance = 0.48;
      this.controls.maxDistance = 4.4;
      this.controls.minPolarAngle = 0.42;
      this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
      this.controls.minAzimuthAngle = -Math.PI / 2.15;
      this.controls.maxAzimuthAngle = Math.PI / 2.15;
    }

    this.atmospherePoints.visible = location !== 'street_car';
    this.rainLines.visible = location === 'street_car';

    // Atmosphere lighting & particle mode per location
    if (location === 'apartment') {
      this.scene.background = new THREE.Color(0x0b0a10);
      this.scene.fog = new THREE.FogExp2(0x0b0a10, 0.068);
      this.lampRig.spotLight.color.setHex(0xffc97e);
      this.overheadLight.intensity = 0.92;
      this.hemiLight.intensity = 0.72;
      if (this.softboxLight) this.softboxLight.intensity = 1.0;
      this.atmosphereMat.color.setHex(0xfde68a);
      this.atmosphereMat.size = 0.02;
      this.atmosphereMat.opacity = 0.28;
    } else if (location === 'street_car') {
      this.scene.background = new THREE.Color(0x06080e);
      this.scene.fog = new THREE.FogExp2(0x06080e, 0.068);
      this.overheadLight.intensity = 0.62;
      this.hemiLight.intensity = 0.54;
      if (this.softboxLight) this.softboxLight.intensity = 0.45;
    } else if (location === 'art_gallery') {
      this.scene.background = new THREE.Color(0x100d15);
      this.scene.fog = new THREE.FogExp2(0x100d15, 0.065);
      this.overheadLight.color.setHex(0xfde68a);
      this.overheadLight.intensity = 0.92;
      this.hemiLight.intensity = 0.68;
      if (this.softboxLight) this.softboxLight.intensity = 0.65;
      this.atmosphereMat.color.setHex(0xfef3c7);
      this.atmosphereMat.size = 0.02;
      this.atmosphereMat.opacity = 0.26;
    } else if (location === 'gallery_reserve') {
      this.scene.background = new THREE.Color(0x090812);
      this.scene.fog = new THREE.FogExp2(0x090812, 0.088);
      this.overheadLight.color.setHex(0xc4b5fd);
      this.overheadLight.intensity = 0.45;
      this.hemiLight.intensity = 0.42;
      if (this.softboxLight) this.softboxLight.intensity = 0.32;
      this.atmosphereMat.color.setHex(0xd8b4fe);
      this.atmosphereMat.size = 0.024;
      this.atmosphereMat.opacity = 0.42;
    } else if (location === 'police_lobby') {
      this.scene.background = new THREE.Color(0x10151d);
      this.scene.fog = new THREE.FogExp2(0x10151d, 0.08);
      this.overheadLight.color.setHex(0xd7e6f7);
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
      this.overheadLight.color.setHex(0xd7e6f7);
      this.overheadLight.intensity = 1.05;
      this.hemiLight.intensity = 0.6;
      if (this.softboxLight) this.softboxLight.intensity = 1.1;
      this.atmosphereMat.color.setHex(0x93c5fd);
      this.atmosphereMat.size = 0.022;
      this.atmosphereMat.opacity = 0.3;
    } else {
      // Interrogation / Confrontation room (distinct cooler/warmer grading for Story 2 vs Story 1)
      this.scene.background = new THREE.Color(isStory2 ? 0x0d1018 : 0x0c0f14);
      this.scene.fog = new THREE.FogExp2(isStory2 ? 0x0d1018 : 0x0c0f14, 0.088);
      this.lampRig.spotLight.color.setHex(isStory2 ? 0xffd08a : 0xffdfb0);
      this.overheadLight.color.setHex(isStory2 ? 0xc7d2fe : 0xd7e6f7);
      this.overheadLight.intensity = isStory2 ? 1.15 : 1.35;
      this.hemiLight.intensity = isStory2 ? 0.62 : 0.68;
      if (this.softboxLight) this.softboxLight.intensity = isStory2 ? 1.35 : 1.6;
      this.atmosphereMat.color.setHex(isStory2 ? 0xbfdbfe : 0xfde68a);
      this.atmosphereMat.size = 0.022;
      this.atmosphereMat.opacity = 0.34;
    }

    // Configure primary character visibility, pose mode & styling
    const hasDelcourt = presentCharacters.includes('delcourt') && location !== 'apartment';
    const hasMarc = presentCharacters.includes('marc');
    const hasAgent = presentCharacters.includes('agent');
    const hasSophie = presentCharacters.includes('sophie');

    let primaryPose: CharacterPoseMode = 'seated_interrogation';
    if (location === 'art_gallery') {
      primaryPose = 'standing_gallery';
    } else if (location === 'gallery_reserve') {
      primaryPose = 'standing_reserve';
    } else if (location === 'street_car') {
      primaryPose = 'car_driver';
    } else if (location === 'confrontation_room') {
      primaryPose = 'confrontation_tense';
    }
    this.primaryAnimator.setPoseMode(primaryPose);

    if (hasDelcourt) {
      this.primaryRig.root.visible = true;
      if (location === 'art_gallery') {
        this.primaryRig.root.position.set(-0.18, 0, -0.58);
        this.primaryRig.root.rotation.y = 0.18;
      } else if (location === 'gallery_reserve') {
        this.primaryRig.root.position.set(0.62, 0, -0.72);
        this.primaryRig.root.rotation.y = -0.34;
      } else {
        this.primaryRig.root.position.set(hasSophie ? -0.44 : 0, 0, -0.82);
        this.primaryRig.root.rotation.y = hasSophie ? 0.16 : 0;
      }
      this.primaryRig.coatMat.color.setHex(isStory2 ? 0x1e2430 : 0x262c36);
      this.primaryRig.tieMat.color.setHex(isStory2 ? 0x1d4ed8 : 0x6b1d28);
      this.primaryRig.hairMat.color.setHex(0x3b3d42);
      this.primaryRig.trouserMat.color.setHex(0x181c24);
      this.primaryRig.glassesGroup.visible = true;
      this.primaryRig.longHairBack.visible = false;
      this.primaryRig.tieGroup.visible = true;
      this.primaryRig.scarfGroup.visible = false;
      this.primaryRig.tousledHairGroup.visible = false;
      this.primaryRig.badgeGroup.visible =
        location === 'art_gallery' || location === 'gallery_reserve' || location === 'police_lobby';
    } else if (hasMarc) {
      this.primaryRig.root.visible = true;
      if (location === 'street_car') {
        this.primaryRig.root.position.set(-0.42, 0, 0.08);
        this.primaryRig.root.rotation.y = 0.14;
      } else {
        this.primaryRig.root.position.set(0, 0, -0.82);
        this.primaryRig.root.rotation.y = 0;
      }
      // Julien Vidal (Story 2 art restorer) vs Marc Delmas (Story 1) — casual collar, no tie, tousled hair
      this.primaryRig.coatMat.color.setHex(isStory2 ? 0x4b3b2b : 0x2c332d);
      this.primaryRig.tieMat.color.setHex(isStory2 ? 0x27313d : 0x2c332d);
      this.primaryRig.hairMat.color.setHex(isStory2 ? 0x231b16 : 0x3b2a1e);
      this.primaryRig.glassesGroup.visible = false;
      this.primaryRig.longHairBack.visible = false;
      this.primaryRig.tieGroup.visible = false;
      this.primaryRig.scarfGroup.visible = false;
      this.primaryRig.badgeGroup.visible = false;
      this.primaryRig.tousledHairGroup.visible = true;
    } else if (hasAgent) {
      this.primaryRig.root.visible = true;
      this.primaryRig.root.position.set(0, 0, -0.86);
      this.primaryRig.root.rotation.y = 0;
      this.primaryRig.coatMat.color.setHex(0x16243a);
      this.primaryRig.tieMat.color.setHex(0x1d4ed8);
      this.primaryRig.hairMat.color.setHex(0x27272a);
      this.primaryRig.glassesGroup.visible = false;
      this.primaryRig.longHairBack.visible = false;
      this.primaryRig.tieGroup.visible = true;
      this.primaryRig.scarfGroup.visible = false;
      this.primaryRig.badgeGroup.visible = true;
      this.primaryRig.tousledHairGroup.visible = false;
    } else {
      this.primaryRig.root.visible = false;
    }

    // Secondary character: Sophie Laurent (Story 1) vs Claire Beaumont (Story 2)
    this.secondaryRig.root.visible = hasSophie;
    this.secondaryAnimator.setPoseMode('confrontation_tense');
    this.secondaryRig.tieGroup.visible = false;
    this.secondaryRig.scarfGroup.visible = true;
    this.secondaryRig.badgeGroup.visible = false;
    this.secondaryRig.tousledHairGroup.visible = false;
    if (isStory2) {
      this.secondaryRig.coatMat.color.setHex(0x1b3b36); // Emerald gallery blazer
      this.secondaryRig.tieMat.color.setHex(0xd6cfc2); // Ivory silk scarf
      this.secondaryRig.hairMat.color.setHex(0x5b2a1f); // Chestnut-auburn
      this.secondaryRig.glassesGroup.visible = true;
      this.secondaryRig.longHairBack.visible = true;
    } else {
      this.secondaryRig.coatMat.color.setHex(0x3a2433);
      this.secondaryRig.tieMat.color.setHex(0x7c2d45);
      this.secondaryRig.hairMat.color.setHex(0x2a1c17);
      this.secondaryRig.glassesGroup.visible = false;
      this.secondaryRig.longHairBack.visible = true;
    }

    // Grounded per-actor contact shadow discs (kept hidden inside car cabin floor)
    this.primaryShadow.visible = this.primaryRig.root.visible && location !== 'street_car';
    if (this.primaryShadow.visible) {
      this.primaryShadow.position.set(
        this.primaryRig.root.position.x,
        0.007,
        this.primaryRig.root.position.z + 0.04,
      );
    }
    this.secondaryShadow.visible = this.secondaryRig.root.visible && location !== 'street_car';
    if (this.secondaryShadow.visible) {
      this.secondaryShadow.position.set(
        this.secondaryRig.root.position.x,
        0.007,
        this.secondaryRig.root.position.z + 0.04,
      );
    }
  }

  public syncState(payload: SceneUpdatePayload) {
    const prevSuspicion = this.suspicion;
    const prevLocation = this.activeLocation;
    const prevSceneId = this.activeSceneId;
    const prevSpeaker = this.activeSpeaker;
    const prevSubStage = this.subStage;

    this.storyId = payload.storyId ?? 'heures_silencieuses';
    this.activeSceneId = payload.sceneId ?? '';
    this.subStage = payload.subStage ?? 'beat_active';
    this.suspicion = payload.suspicion;
    this.activeLocation = payload.location;
    this.activeSpeaker = payload.activeSpeaker;
    this.activeMood = payload.activeMood;
    this.isTalking = payload.isTalking;
    this.isRecording = payload.isRecording;
    this.hasNotification = payload.hasNotification;
    if (payload.focusedDecorId !== undefined) {
      this.focusedDecorId = payload.focusedDecorId;
    }

    this.configureCharactersAndEnvironment(payload.location, payload.presentCharacters);

    const locationChanged = prevLocation !== payload.location;
    const sceneChanged = Boolean(payload.sceneId && payload.sceneId !== prevSceneId);
    const speakerChanged = prevSpeaker !== payload.activeSpeaker;

    if (locationChanged || sceneChanged) {
      this.manualHoldUntil = 0;
      this.focusedDecorId = null;
      // Sweeping cinematic camera arc upon entering a new scene or location (kept inside car cabin for street_car)
      const { pos } = this.getPresetVectors();
      if (payload.location === 'street_car') {
        this.camera.position.set(pos.x + 0.1, pos.y + 0.06, pos.z + 0.12);
      } else {
        this.camera.position.set(
          pos.x + (payload.location === 'art_gallery' ? -0.65 : 0.45),
          pos.y + 0.24,
          pos.z + 0.55,
        );
      }
      this.cameraTransitionActive = true;
    } else if (
      (speakerChanged || prevSubStage !== this.subStage) &&
      this.activePreset === 'inspector' &&
      !this.focusedDecorId &&
      performance.now() > this.manualHoldUntil
    ) {
      // Automatic shot / reverse-shot reframing when speaker or turn tension shifts
      this.cameraTransitionActive = true;
    }

    // Trigger natural note-taking animation when player records a statement
    if (
      this.subStage === 'player_echo' &&
      prevSubStage !== 'player_echo' &&
      this.primaryRig.root.visible
    ) {
      this.primaryAnimator.triggerReaction('note_taking');
    }

    if (this.isTalking && !this.prevIsTalking && this.primaryRig.root.visible) {
      if (this.activeSpeaker === 'sophie' && this.secondaryRig.root.visible) {
        this.secondaryAnimator.triggerReaction('gesture_emphasize');
      } else if (
        this.activeSpeaker === 'delcourt' ||
        this.activeSpeaker === 'marc' ||
        this.activeSpeaker === 'agent'
      ) {
        this.primaryAnimator.triggerReaction('gesture_emphasize');
      }
    }
    this.prevIsTalking = this.isTalking;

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
        prop.userData.baseX = piece.tablePosition[0];
        prop.userData.baseZ = piece.tablePosition[1];
        prop.userData.targetX = piece.tablePosition[0];
        prop.userData.targetZ = piece.tablePosition[1];
        prop.position.z = -0.35;
        this.evidenceGroup.add(prop);
        this.evidenceMeshes.set(piece.id, prop);
      }
    }

    // Reposition evidence cleanly onto the plinth in art_gallery, passenger tray in street_car, or central table elsewhere
    for (const prop of this.evidenceMeshes.values()) {
      const bx = (prop.userData.baseX as number) ?? 0;
      const bz = (prop.userData.baseZ as number) ?? 0.2;
      if (payload.location === 'art_gallery') {
        prop.userData.targetX = 0.56 + bx * 0.32;
        prop.userData.targetZ = 0.26 + (bz - 0.2) * 0.32;
      } else if (payload.location === 'street_car') {
        prop.userData.targetX = 0.24 + bx * 0.24;
        prop.userData.targetZ = -0.02 + (bz - 0.2) * 0.35;
      } else {
        prop.userData.targetX = bx;
        prop.userData.targetZ = bz;
      }
    }

    const scriptFocusChanged =
      payload.cameraFocus !== undefined && payload.cameraFocus !== this.lastSyncedCameraFocus;
    if (payload.cameraFocus !== undefined) {
      this.lastSyncedCameraFocus = payload.cameraFocus;
    }

    if (payload.focusedEvidenceId) {
      const targetPiece = payload.revealedEvidence.find(
        (p) => p.id === payload.focusedEvidenceId,
      );
      if (targetPiece) {
        this.setCameraPreset('evidence', targetPiece.tablePosition);
      }
    } else if (payload.focusedDecorId) {
      this.focusDecorProp(payload.focusedDecorId);
    } else if (scriptFocusChanged && payload.cameraFocus) {
      this.setCameraPreset(payload.cameraFocus);
    } else if (locationChanged || sceneChanged) {
      this.cameraTransitionActive = true;
    }
  }

  private getPresetVectors(): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const portraitWeight =
      this.viewportAspect < 0.95
        ? THREE.MathUtils.clamp((0.95 - this.viewportAspect) / 0.5, 0, 1)
        : 0;
    const mobileZPad = portraitWeight * 0.34;
    const mobileLookDrop = portraitWeight * 0.24;
    const isStory2 = this.storyId === 'dernier_vernissage';

    // Close-up inspection framing when clicking a 3D decor object (every camera strictly satisfies OrbitControls bounds)
    if (this.focusedDecorId) {
      switch (this.focusedDecorId) {
        case 'tape_recorder':
          _camPosTarget.set(0.45, 1.24, 0.72 + mobileZPad * 0.5);
          _camLookTarget.set(0.72, TABLE_TOP_Y + 0.04 - mobileLookDrop * 0.5, 0.05);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'dossier_mug':
          _camPosTarget.set(0.14, 1.32, 0.56 + mobileZPad * 0.5);
          _camLookTarget.set(0.12, TABLE_TOP_Y + 0.04 - mobileLookDrop * 0.5, -0.18);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'smartphone': {
          const sx =
            this.activeLocation === 'art_gallery'
              ? 0.28
              : this.activeLocation === 'street_car'
              ? 0.3
              : 0.14;
          const sy = this.activeLocation === 'street_car' ? 0.702 : TABLE_TOP_Y + 0.02;
          const sz =
            this.activeLocation === 'art_gallery'
              ? 0.32
              : this.activeLocation === 'street_car'
              ? 0.22
              : 0.34;
          _camPosTarget.set(
            sx - (this.activeLocation === 'street_car' ? 0.06 : 0.12),
            sy + (this.activeLocation === 'street_car' ? 0.42 : 0.48),
            sz + (this.activeLocation === 'street_car' ? 0.34 + portraitWeight * 0.08 : 0.44 + mobileZPad * 0.35),
          );
          _camLookTarget.set(sx, sy - mobileLookDrop * 0.35, sz);
          return { pos: _camPosTarget, look: _camLookTarget };
        }
        case 'gallery_painting':
          _camPosTarget.set(0.28, 1.92, -0.82 + mobileZPad * 0.5);
          _camLookTarget.set(-0.18, 1.76 - mobileLookDrop * 0.3, -2.56);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'uv_easel':
          _camPosTarget.set(-0.24, 1.24, 0.64 + mobileZPad * 0.5);
          _camLookTarget.set(-0.34, TABLE_TOP_Y + 0.15 - mobileLookDrop * 0.5, -0.16);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'vault_keypad':
          _camPosTarget.set(0.62, 1.56, -1.12 + mobileZPad * 0.6);
          _camLookTarget.set(0.8, 1.4 - mobileLookDrop * 0.4, -2.48);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'wall_mirror':
          _camPosTarget.set(-1.18, 1.92, 0.28 + mobileZPad * 0.5);
          _camLookTarget.set(-3.32, 1.72 - mobileLookDrop * 0.3, -0.35);
          return { pos: _camPosTarget, look: _camLookTarget };
        case 'car_dashboard':
          _camPosTarget.set(0.22, 1.14, 0.28 + portraitWeight * 0.1);
          _camLookTarget.set(-0.42, 0.9 - mobileLookDrop * 0.25, -0.44);
          return { pos: _camPosTarget, look: _camLookTarget };
      }
    }

    if (this.activePreset === 'evidence') {
      const evX =
        this.activeLocation === 'art_gallery'
          ? 0.56 + this.focusedEvidencePos.x * 0.32
          : this.activeLocation === 'street_car'
          ? 0.24 + this.focusedEvidencePos.x * 0.24
          : this.focusedEvidencePos.x;
      const evY =
        this.activeLocation === 'street_car' ? 0.706 : this.focusedEvidencePos.y;
      const evZ =
        this.activeLocation === 'art_gallery'
          ? 0.26 + (this.focusedEvidencePos.z - 0.2) * 0.32
          : this.activeLocation === 'street_car'
          ? -0.02 + (this.focusedEvidencePos.z - 0.2) * 0.35
          : this.focusedEvidencePos.z;
      _camPosTarget.set(
        this.activeLocation === 'street_car' ? 0.56 : evX * 0.65,
        this.activeLocation === 'street_car' ? 1.23 : 1.32 + portraitWeight * 0.08,
        this.activeLocation === 'street_car'
          ? 0.88 + portraitWeight * 0.12
          : evZ + 0.54 + mobileZPad * 0.45,
      );
      _camLookTarget.set(
        this.activeLocation === 'street_car' ? -0.3 : evX,
        this.activeLocation === 'street_car' ? 0.98 - mobileLookDrop * 0.35 : evY - mobileLookDrop * 0.45,
        this.activeLocation === 'street_car' ? -0.05 : evZ,
      );
      return { pos: _camPosTarget, look: _camLookTarget };
    }

    if (this.activePreset === 'secondary') {
      _camPosTarget.set(0.32, 1.44, 1.65 + mobileZPad);
      _camLookTarget.set(0.58, 1.06 - mobileLookDrop, -0.58);
      return { pos: _camPosTarget, look: _camLookTarget };
    }

    if (this.activePreset === 'table') {
      if (this.activeLocation === 'street_car') {
        _camPosTarget.set(0.56, 1.23, 0.88 + portraitWeight * 0.1);
        _camLookTarget.set(-0.28, 0.98 - mobileLookDrop * 0.4, -0.05);
      } else if (this.activeLocation === 'gallery_reserve') {
        _camPosTarget.set(-0.54, 1.48, 1.58 + mobileZPad * 0.65);
        _camLookTarget.set(0.04, 0.98 - mobileLookDrop * 0.6, -0.24);
      } else {
        _camPosTarget.set(0.0, 1.48 + portraitWeight * 0.14, 0.96 + mobileZPad * 0.8);
        _camLookTarget.set(0.05, TABLE_TOP_Y - mobileLookDrop * 0.7, 0.14);
      }
      return { pos: _camPosTarget, look: _camLookTarget };
    }

    if (this.activePreset === 'overview') {
      if (this.activeLocation === 'art_gallery') {
        _camPosTarget.set(1.38, 1.88, 2.55 + mobileZPad);
        _camLookTarget.set(-0.22, 1.18 - mobileLookDrop * 0.8, -0.85);
      } else if (this.activeLocation === 'gallery_reserve') {
        _camPosTarget.set(-1.32, 1.72, 2.25 + mobileZPad);
        _camLookTarget.set(0.08, 1.08 - mobileLookDrop * 0.8, -0.65);
      } else if (this.activeLocation === 'street_car') {
        _camPosTarget.set(0.56, 1.24, 0.84 + portraitWeight * 0.1);
        _camLookTarget.set(-0.22, 0.96 - mobileLookDrop * 0.45, -0.22);
      } else {
        _camPosTarget.set(1.55, 1.92, 2.25 + mobileZPad);
        _camLookTarget.set(0.0, 0.92 - mobileLookDrop * 0.85, -0.35);
      }
      return { pos: _camPosTarget, look: _camLookTarget };
    }

    // 'inspector' mode: automatic shot / reverse-shot + subtle tension push-in
    const tensionPush =
      (this.suspicion / 100) * 0.16 + (this.subStage === 'waiting_player' ? 0.08 : 0);

    if (this.activeLocation === 'art_gallery') {
      _camPosTarget.set(0.54, 1.56, 2.38 - tensionPush + mobileZPad);
      _camLookTarget.set(-0.2, 1.24 - mobileLookDrop, -0.78);
    } else if (this.activeLocation === 'gallery_reserve') {
      _camPosTarget.set(-0.74, 1.48, 2.28 - tensionPush * 0.4 + mobileZPad);
      _camLookTarget.set(0.06, 1.18 - mobileLookDrop * 0.8, -0.48);
    } else if (this.activeLocation === 'street_car') {
      // Strictly inside passenger cabin framing Julien Vidal clearly in center-left third
      _camPosTarget.set(0.52, 1.24, 0.86 - tensionPush * 0.1 + portraitWeight * 0.16);
      _camLookTarget.set(-0.34, 1.05 - mobileLookDrop * 0.4, -0.04);
    } else if (this.secondaryRig.root.visible) {
      // Automatic Shot / Reverse-Shot in confrontation scenes!
      if (this.activeSpeaker === 'sophie') {
        _camPosTarget.set(0.28, 1.44, 1.58 - tensionPush * 0.6 + mobileZPad);
        _camLookTarget.set(0.58, 1.08 - mobileLookDrop, -0.58);
      } else if (this.activeSpeaker === 'delcourt') {
        _camPosTarget.set(-0.06, 1.45, 1.58 - tensionPush * 0.6 + mobileZPad);
        _camLookTarget.set(-0.38, 1.08 - mobileLookDrop, -0.68);
      } else {
        _camPosTarget.set(0.12, 1.48, 1.88 - tensionPush * 0.5 + mobileZPad);
        _camLookTarget.set(0.08, 1.04 - mobileLookDrop, -0.52);
      }
    } else if (this.activeLocation === 'apartment') {
      _camPosTarget.set(-0.46, 1.44 - tensionPush * 0.12, 1.92 - tensionPush + mobileZPad);
      _camLookTarget.set(0.14, 1.06 - mobileLookDrop, -0.55);
    } else {
      const camX = this.primaryRig.root.visible
        ? isStory2
          ? -0.24
          : 0.15
        : 0.0;
      _camPosTarget.set(camX, 1.46 - tensionPush * 0.15, 1.86 - tensionPush + mobileZPad);
      _camLookTarget.set(0, 1.05 - mobileLookDrop, -0.32);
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
        this.frameId = window.setTimeout(cb, 33);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateAtmosphere(delta: number, elapsed: number) {
    if (this.activeLocation === 'street_car') {
      const rainAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const count = this.rainSpeeds.length;
      for (let i = 0; i < count; i++) {
        const idx = i * 6;
        const dy = delta * this.rainSpeeds[i];
        const dx = delta * 0.35;
        this.rainPositions[idx] -= dx;
        this.rainPositions[idx + 1] -= dy;
        this.rainPositions[idx + 3] -= dx;
        this.rainPositions[idx + 4] -= dy;
        if (this.rainPositions[idx + 1] < 0.3) {
          const rx = (Math.random() - 0.5) * 6.4;
          const ry = 3.2 + Math.random() * 0.9;
          const rz = -1.65 - Math.random() * 5.6;
          this.rainPositions[idx] = rx;
          this.rainPositions[idx + 1] = ry;
          this.rainPositions[idx + 2] = rz;
          this.rainPositions[idx + 3] = rx - 0.055;
          this.rainPositions[idx + 4] = ry + 0.42;
          this.rainPositions[idx + 5] = rz;
        }
      }
      rainAttr.needsUpdate = true;
      return;
    }

    const posAttr = this.atmospherePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      const spd = this.atmosphereSpeeds[i];
      this.atmospherePositions[idx + 1] += Math.sin(elapsed * 0.4 + i) * delta * 0.03 * spd;
      this.atmospherePositions[idx] += Math.cos(elapsed * 0.3 + i * 0.5) * delta * 0.02;
    }
    posAttr.needsUpdate = true;
  }

  private updateEnvironmentAnimations(delta: number, elapsed: number) {
    // Rising coffee steam simulation when mug is on the interrogation desk
    this.steamPoints.visible = this.dossierAndMug.visible;
    if (this.steamPoints.visible) {
      const steamAttr = this.steamPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < STEAM_COUNT; i++) {
        const idx = i * 3;
        const cycle = (elapsed * 0.36 + this.steamSeeds[i]) % 1;
        this.steamPositions[idx] = 0.36 + Math.sin(elapsed * 1.9 + i * 0.9) * 0.018 * (0.3 + cycle);
        this.steamPositions[idx + 1] = TABLE_TOP_Y + 0.095 + cycle * 0.24;
        this.steamPositions[idx + 2] = -0.22 + Math.cos(elapsed * 1.5 + i) * 0.014 * (0.3 + cycle);
      }
      steamAttr.needsUpdate = true;
    }

    // Passing exterior car/patrol sweep light across blinds & walls in indoor rooms
    if (
      this.activeLocation === 'interrogation_room' ||
      this.activeLocation === 'confrontation_room' ||
      this.activeLocation === 'apartment' ||
      this.activeLocation === 'vasseur_apartment'
    ) {
      const sweepCycle = elapsed % 11.5;
      if (sweepCycle < 2.4) {
        const p = sweepCycle / 2.4;
        const arc = Math.sin(p * Math.PI);
        this.windowSweepLight.position.x = THREE.MathUtils.lerp(-2.9, 2.9, p);
        this.windowSweepLight.intensity = arc * 1.45;
      } else {
        this.windowSweepLight.intensity = 0;
      }
    } else {
      this.windowSweepLight.intensity = 0;
    }

    if (this.activeLocation === 'street_car') {
      // Rhythmic sweeping windshield wipers + passing streetlamps
      const sweep = -0.35 + (Math.sin(elapsed * 2.7) * 0.5 + 0.5) * 1.05;
      this.streetCarRig.wiperLeft.rotation.z = sweep;
      this.streetCarRig.wiperRight.rotation.z = sweep;
      this.streetCarRig.wheelGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.06;

      const passZ = ((elapsed * 1.8) % 9) - 6.5;
      this.streetCarRig.passingLight.position.z = passZ;
      this.streetCarRig.passingLight.intensity = 1.1 + Math.max(0, Math.cos(passZ * 0.7)) * 1.2;
    } else if (this.activeLocation === 'art_gallery') {
      // Dual-pulse police cruiser beacons flashing outside gallery glass doors
      const pulsePhase = (elapsed * 2.2) % 2;
      const blueOn = pulsePhase < 0.85 ? Math.abs(Math.sin(pulsePhase * Math.PI * 2.4)) : 0;
      const redOn = pulsePhase >= 0.9 ? Math.abs(Math.sin((pulsePhase - 0.9) * Math.PI * 2.2)) : 0;
      this.artGalleryRig.policeBlueLight.intensity = 0.35 + blueOn * 3.4;
      this.artGalleryRig.policeRedLight.intensity = 0.25 + redOn * 2.6;

      // Occasional forensic double camera flash inside/outside crime scene
      const flashCycle = elapsed % 7.2;
      const isDoubleFlash =
        (flashCycle > 1.2 && flashCycle < 1.32) || (flashCycle > 1.44 && flashCycle < 1.56);
      this.artGalleryRig.forensicFlashLight.intensity = isDoubleFlash ? 4.8 : 0;

      // Gentle draft sway on yellow/black police cordon tape
      this.artGalleryRig.cordonTape.rotation.x = Math.sin(elapsed * 1.7) * 0.08;
      this.artGalleryRig.cordonTape.position.z = -0.18 + Math.sin(elapsed * 1.2) * 0.012;
    } else if (this.activeLocation === 'gallery_reserve') {
      // Overhead ceiling fan rotation + subtle UV tube ballast shimmer + UV inspection sweep + #03 keypad LED pulse
      this.galleryReserveRig.ceilingFan.rotation.y += delta * 1.45;
      const uvFlicker = 1 + Math.sin(elapsed * 19) * 0.03 + Math.sin(elapsed * 3.1) * 0.05;
      this.galleryReserveRig.uvSpotLight.intensity = 6.8 * uvFlicker;
      this.galleryReserveRig.uvSpotLight.target.position.x = -0.25 + Math.sin(elapsed * 0.65) * 0.14;
      this.galleryReserveRig.uvTubeMat.emissiveIntensity = 2.4 * uvFlicker;
      this.galleryReserveRig.keypadLedMat.emissiveIntensity =
        1.0 + (Math.sin(elapsed * 3.4) * 0.5 + 0.5) * 1.4;
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const delta = Math.min(0.1, Math.max(0.001, (nowMs - this.lastTickMs) / 1000));
    this.lastTickMs = nowMs;
    const elapsed = (nowMs - this.startTimeMs) / 1000;
    const tension = this.suspicion / 100;

    if (this.cameraTransitionActive) {
      const { pos, look } = this.getPresetVectors();
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, pos.x, 4.8, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, pos.y, 4.8, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, pos.z, 4.8, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, look.x, 5.6, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, look.y, 5.6, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, look.z, 5.6, delta);

      if (
        this.camera.position.distanceToSquared(pos) < 0.0004 &&
        this.controls.target.distanceToSquared(look) < 0.0004
      ) {
        this.camera.position.copy(pos);
        this.controls.target.copy(look);
        this.cameraTransitionActive = false;
      }
    }

    const lookSideOverride =
      this.activePreset === 'evidence'
        ? this.focusedEvidencePos.x > 0
          ? 0.16
          : -0.16
        : this.secondaryRig.root.visible && this.activeSpeaker === 'sophie'
        ? 0.24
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
      const secondaryLook = this.activeSpeaker === 'delcourt' ? -0.26 : -0.1;
      this.secondaryAnimator.update(
        delta,
        elapsed + 1.1,
        this.suspicion,
        secondaryLook,
        this.activeSpeaker === 'sophie' ? this.activeMood : 'guarded',
        sophieTalking,
      );
    }

    const reelSpeed = this.isRecording ? (this.isTalking ? 4.4 : 3.0) : 0.45;
    this.tapeRig.leftReel.rotation.y -= delta * reelSpeed;
    this.tapeRig.rightReel.rotation.y -= delta * reelSpeed * 1.08;
    this.tapeRig.recLedMaterial.emissiveIntensity =
      (this.isRecording ? 1.7 + Math.sin(elapsed * 5.2) * 0.25 : 0.45) + this.impactJolt * 2.4;

    const phoneGlow = this.hasNotification
      ? 1.45 + Math.sin(elapsed * 4.5) * 0.4
      : this.activeLocation === 'apartment' || this.activeLocation === 'street_car'
      ? 0.58
      : 0.22;
    this.phoneRig.screenMat.emissiveIntensity = phoneGlow;
    this.phoneRig.screenLight.intensity = this.phoneRig.root.visible ? phoneGlow * 0.55 : 0;

    // Subtle desk lamp flicker during contradiction jolt or intense tension
    this.impactJolt = THREE.MathUtils.damp(this.impactJolt, 0, 8.5, delta);
    const flicker =
      this.impactJolt > 0.08
        ? 0.72 + Math.abs(Math.sin(elapsed * 44)) * 0.45
        : this.suspicion >= 75
        ? 0.94 + Math.sin(elapsed * 31) * 0.06
        : 1.0;
    this.lampRig.spotLight.intensity = (4.9 + tension * 1.6 + this.impactJolt * 2.2) * flicker;
    this.lampRig.bulbMat.emissiveIntensity = 2.2 * flicker;
    this.updateAtmosphere(delta, elapsed);
    this.updateEnvironmentAnimations(delta, elapsed);

    for (const [id, prop] of this.evidenceMeshes.entries()) {
      const tx = (prop.userData.targetX as number) ?? prop.position.x;
      const tz = (prop.userData.targetZ as number) ?? prop.position.z;
      const baseSurfaceY = this.activeLocation === 'street_car' ? 0.706 : TABLE_TOP_Y + 0.006;
      const ty = baseSurfaceY + (this.hoveredEvidenceId === id ? 0.014 : 0);

      prop.position.x = THREE.MathUtils.damp(prop.position.x, tx, 6.0, delta);
      prop.position.z = THREE.MathUtils.damp(prop.position.z, tz, 6.0, delta);
      prop.position.y = THREE.MathUtils.damp(prop.position.y, ty, 10.0, delta);
    }

    this.controls.update();

    // Organic handheld breathing micro-drift + impact jolt (non-intrusive, zero GC)
    const driftX = !this.isSoftwareGl ? Math.sin(elapsed * 0.72) * 0.008 : 0;
    const driftY = !this.isSoftwareGl ? Math.cos(elapsed * 0.56) * 0.006 : 0;
    const jx =
      this.impactJolt > 0.004 ? Math.sin(elapsed * 58) * 0.018 * this.impactJolt : 0;
    const jy =
      this.impactJolt > 0.004 ? Math.cos(elapsed * 47) * 0.014 * this.impactJolt : 0;

    this.camera.position.x += driftX + jx;
    this.camera.position.y += driftY + jy;
    this.renderer.render(this.scene, this.camera);
    this.camera.position.x -= driftX + jx;
    this.camera.position.y -= driftY + jy;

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
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          if (std.emissiveMap) std.emissiveMap.dispose();
          m.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
