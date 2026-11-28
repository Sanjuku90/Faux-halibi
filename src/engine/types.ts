export type StoryId = 'heures_silencieuses' | 'dernier_vernissage';

export type ChapterId = 1 | 2 | 3;

export type LevelNumber =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15;

export type LevelCategory =
  | 'narratif'
  | 'interrogatoire'
  | 'confrontation'
  | 'decouverte'
  | 'memoire'
  | 'psychologique'
  | 'revelation'
  | 'final';

export type SceneLocation =
  | 'apartment'
  | 'street_car'
  | 'police_lobby'
  | 'interrogation_room'
  | 'confrontation_room'
  | 'vasseur_apartment'
  | 'art_gallery'
  | 'gallery_reserve';

export type SceneType =
  | 'cinematic'
  | 'dialogue'
  | 'interrogation'
  | 'discovery'
  | 'confrontation'
  | 'revelation'
  | 'transition';

export type CharacterId =
  | 'delcourt'
  | 'sophie'
  | 'marc'
  | 'agent'
  | 'player'
  | 'narrator'
  | 'phone';

export type ExpressionMood =
  | 'neutral'
  | 'skeptical'
  | 'accusatory'
  | 'guarded'
  | 'empathetic';

export type PlayerAttitude =
  | 'cooperative'
  | 'defiant'
  | 'contradictory'
  | 'silent'
  | 'evasive';

export type InterrogationTactic =
  | 'standard'
  | 'repetition'
  | 'order_shift'
  | 'confrontation'
  | 'time_trap'
  | 'false_assurance'
  | 'silence';

export type AlibiElementStatus =
  | 'verite'
  | 'mensonge'
  | 'omission'
  | 'incertitude';

export type InvestigatorFactStatus =
  | 'non_verifie'
  | 'confirme'
  | 'conteste'
  | 'inconnu';

export type FactPrecision = 'exact' | 'approximatif' | 'inconnu';

export type FactCategory =
  | 'relation'
  | 'lieu'
  | 'horaire'
  | 'compagnon'
  | 'transport'
  | 'paiement'
  | 'appel'
  | 'detail';

export type FactStatus = 'coherent' | 'fragile' | 'contradictoire';

export interface FactCorrectionRecord {
  previousValue: string;
  newValue: string;
  level: number;
}

export interface AlibiFact {
  id: string;
  key: string;
  label: string;
  category: FactCategory;
  value: string;
  levelAdded: LevelNumber;
  declaredStatus: AlibiElementStatus;
  investigatorStatus: InvestigatorFactStatus;
  precision: FactPrecision;
  status: FactStatus;
  discoveredByInvestigator: boolean;
  contradictionReason?: string;
  editable?: boolean;
  version: number;
  correctionHistory: FactCorrectionRecord[];
}

export type EvidenceCategory =
  | 'Physique'
  | 'Numérique'
  | 'Visuelle'
  | 'Humaine'
  | 'Temporelle'
  | 'Scientifique';

export type EvidenceReliability = 'Élevée' | 'Moyenne' | 'Incertaine';

export interface EvidencePiece {
  id: string;
  code: string;
  title: string;
  evidenceCategory: EvidenceCategory;
  reliability: EvidenceReliability;
  unlockedAtLevel: LevelNumber;
  timestampLabel: string;
  summary: string;
  demonstrates: string;
  uncertaintyZone: string;
  inspectorNote: string;
  propType: 'ticket' | 'photo' | 'document';
  tablePosition: [number, number];
  tableRotationY: number;
}

export interface CharacterProfile {
  id: 'delcourt' | 'sophie' | 'marc' | 'vasseur' | 'agent';
  name: string;
  age: number;
  role: string;
  shortTitle: string;
  personality: string;
  speakingStyle: string;
  personalHistory: string;
  knows: string[];
  ignores: string[];
  hides: string[];
  relations: string;
  revealThreshold: string;
}

export interface FactCondition {
  factKey: string;
  expectedIncludes?: string[];
  forbiddenIncludes?: string[];
}

export interface AnswerSuggestion {
  id: string;
  label: string;
  attitude: PlayerAttitude;
  factValue: string;
  declaredIntent: AlibiElementStatus;
  precision: FactPrecision;
  keywords: string[];
  pressureDelta: number;
  coherenceDelta: number;
  credibilityDelta: number;
  standingDelta?: Partial<Record<'delcourt' | 'sophie' | 'marc', number>>;
  reactionLine: string;
  reactionSpeaker?: CharacterId;
  reactionMood: ExpressionMood;
  triggersSilenceBeat?: boolean;
  contradictionCheck?: {
    againstFactKey: string;
    forbiddenIncludes: string[];
    reason: string;
    extraPressure: number;
    extraCoherenceLoss: number;
    extraCredibilityLoss: number;
  };
}

export interface PlayerPromptSpec {
  fieldKey: string;
  fieldLabel: string;
  category: FactCategory;
  placeholder: string;
  tactic: InterrogationTactic;
  citesEvidenceId?: string;
  timerSeconds?: number;
  allowSilence?: boolean;
  isBluff?: boolean;
  suggestions: AnswerSuggestion[];
  fallbackReaction: {
    reactionLine: string;
    reactionSpeaker?: CharacterId;
    reactionMood: ExpressionMood;
    pressureDelta: number;
    coherenceDelta: number;
    credibilityDelta: number;
  };
  conditionalFollowUp?: {
    condition: FactCondition;
    speaker: CharacterId;
    speakerLabel: string;
    mood: ExpressionMood;
    text: string;
  };
}

export interface DiscoveryClue {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  evidenceId?: string;
}

export interface SceneBeat {
  id: string;
  speaker: CharacterId;
  speakerLabel: string;
  stageDirection?: string;
  text: string;
  /** Variantes selon un fait déjà enregistré dans la mémoire permanente */
  conditionalTexts?: {
    condition: FactCondition;
    text: string;
    stageDirection?: string;
    mood?: ExpressionMood;
  }[];
  /** Variante selon le profil dominant du joueur (coopératif / méfiant / contradictoire) */
  attitudeTexts?: Partial<Record<PlayerAttitude, string>>;
  mood?: ExpressionMood;
  cameraFocus?: CameraPreset;
  silenceAfterMs?: number;
  unlocksEvidenceId?: string;
  incomingNotification?: {
    sender: string;
    text: string;
  };
  discoveryClues?: DiscoveryClue[];
  prompt?: PlayerPromptSpec;
}

export interface StoryScene {
  id: string;
  type: SceneType;
  location: SceneLocation;
  timeLabel: string;
  locationLabel: string;
  presentCharacters: CharacterId[];
  transitionTitle?: string;
  transitionSubtitle?: string;
  beats: SceneBeat[];
}

export interface StoryLevel {
  levelNumber: LevelNumber;
  chapter: ChapterId;
  chapterTitle: string;
  title: string;
  category: LevelCategory;
  categoryLabel: string;
  synopsis: string;
  locationSummary: string;
  objectiveHint: string;
  cliffhangerNote: string;
  scenes: StoryScene[];
}

export interface StoryChapter {
  id: ChapterId;
  title: string;
  subtitle: string;
  description: string;
  levelNumbers: LevelNumber[];
}

export interface DialogueEntry {
  id: string;
  level: LevelNumber;
  sceneId: string;
  speaker: CharacterId;
  speakerLabel: string;
  text: string;
  stageDirection?: string;
  tactic?: InterrogationTactic;
  detectedFactId?: string;
  contradictionDiscovered?: string;
}

export interface TimelineEvent {
  id: string;
  level: LevelNumber;
  timeLabel: string;
  title: string;
  detail: string;
}

export interface PendingExtraction {
  fieldKey: string;
  fieldLabel: string;
  category: FactCategory;
  rawAnswer: string;
  factValue: string;
  matchedOptionId: string;
  attitude: PlayerAttitude;
  evasive: boolean;
  confidence: number;
  detectedNote: string;
  npcReaction?: string;
  source: 'gemini' | 'local';
}

export type CameraPreset = 'inspector' | 'secondary' | 'table' | 'overview' | 'evidence';

export type SubStage =
  | 'beat_active'
  | 'waiting_player'
  | 'player_echo'
  | 'npc_reacting'
  | 'level_complete';

export type CampaignOutcome =
  | 'innocence_eclatee'
  | 'secret_protege'
  | 'surveillance_prolongee'
  | 'alibi_effondre';

export interface GameState {
  storyId: StoryId;
  started: boolean;
  chapter: ChapterId;
  level: LevelNumber;
  unlockedLevel: LevelNumber;
  completedLevels: LevelNumber[];
  sceneIndex: number;
  beatIndex: number;
  subStage: SubStage;

  // Indicateurs psychologiques & enquête
  pressure: number;
  coherence: number;
  credibility: number;
  suspicion: number;

  // Relations avec les personnages récurrents (-100..+100)
  characterStanding: Record<'delcourt' | 'sophie' | 'marc', number>;
  attitudeCounts: Record<PlayerAttitude, number>;

  // Mémoire permanente
  facts: AlibiFact[];
  discoveredEvidenceIds: string[];
  discoveredClueIds: string[];
  dialogue: DialogueEntry[];
  timelineEvents: TimelineEvent[];
  inspectorNotes: string[];

  // État d'échange en cours
  activeLineText: string;
  activeStageDirection: string;
  activeSpeaker: CharacterId;
  activeSpeakerLabel: string;
  activeMood: ExpressionMood;
  activeCameraFocus: CameraPreset;
  activeNotification: { sender: string; text: string } | null;
  pendingReactionBeat: {
    speaker: CharacterId;
    speakerLabel: string;
    mood: ExpressionMood;
    text: string;
    stageDirection?: string;
    followUp?: {
      speaker: CharacterId;
      speakerLabel: string;
      mood: ExpressionMood;
      text: string;
    };
  } | null;
  queuedFollowUpBeat: {
    speaker: CharacterId;
    speakerLabel: string;
    mood: ExpressionMood;
    text: string;
  } | null;
  lastCorrectedFactId: string | null;

  // Fin de campagne (Niveau 15)
  campaignOutcome: CampaignOutcome | null;
  campaignVerdictSummary: string;

  aiAvailable: boolean | null;
  isProcessing: boolean;
  lastSavedAt: number;
}
