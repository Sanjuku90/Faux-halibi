import {
  AlibiFact,
  AnswerSuggestion,
  CampaignOutcome,
  CharacterId,
  ExpressionMood,
  FactCondition,
  GameState,
  LevelNumber,
  PendingExtraction,
  PlayerAttitude,
  PlayerPromptSpec,
  SceneBeat,
  StoryId,
  StoryLevel,
  StoryScene,
} from './types';
import {
  getStoryLevel,
  getStoryLevels,
  getStoryMetadata,
} from './story/chapters';
import { getStoryCharacters } from './story/characters';
import { getEvidenceById, getStoryEvidenceList } from './story/evidence';

const SAVE_STORAGE_KEY = 'le_faux_alibi_v3_save';
const ACTIVE_STORY_KEY = 'le_faux_alibi_active_story';

function getSaveKeyForStory(storyId: StoryId): string {
  return storyId === 'heures_silencieuses'
    ? SAVE_STORAGE_KEY
    : `${SAVE_STORAGE_KEY}_${storyId}`;
}

export function getSavedActiveStoryId(): StoryId {
  if (typeof window === 'undefined') return 'heures_silencieuses';
  try {
    const val = window.localStorage.getItem(ACTIVE_STORY_KEY);
    if (val === 'dernier_vernissage' || val === 'heures_silencieuses') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'heures_silencieuses';
}

export function setSavedActiveStoryId(storyId: StoryId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_STORY_KEY, storyId);
  } catch {
    // ignore
  }
}

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, ' ')
    .trim();
}

export function getDominantAttitude(
  counts: Record<PlayerAttitude, number>,
): PlayerAttitude {
  if (counts.contradictory >= 2) return 'contradictory';
  if (counts.defiant >= 2 && counts.defiant > counts.cooperative) return 'defiant';
  if (counts.silent >= 2 && counts.silent >= counts.cooperative) return 'silent';
  if (counts.evasive >= 2 && counts.evasive > counts.cooperative) return 'evasive';
  return 'cooperative';
}

export function evaluateCondition(
  condition: FactCondition | undefined,
  facts: AlibiFact[],
): boolean {
  if (!condition) return false;
  const fact = facts.find((f) => f.key === condition.factKey);
  if (!fact) return false;
  const norm = normalizeText(fact.value);

  if (condition.expectedIncludes && condition.expectedIncludes.length > 0) {
    const matched = condition.expectedIncludes.some((kw) =>
      norm.includes(normalizeText(kw)),
    );
    if (!matched) return false;
  }

  if (condition.forbiddenIncludes && condition.forbiddenIncludes.length > 0) {
    const forbidden = condition.forbiddenIncludes.some((kw) =>
      norm.includes(normalizeText(kw)),
    );
    if (forbidden) return false;
  }

  return true;
}

export function resolveBeatPresentation(
  beat: SceneBeat,
  state: Pick<GameState, 'facts' | 'attitudeCounts'>,
): {
  text: string;
  stageDirection: string;
  mood: ExpressionMood;
} {
  let text = beat.text;
  let stageDirection = beat.stageDirection ?? '';
  let mood: ExpressionMood = beat.mood ?? 'neutral';

  if (beat.conditionalTexts) {
    for (const variant of beat.conditionalTexts) {
      if (evaluateCondition(variant.condition, state.facts)) {
        text = variant.text;
        if (variant.stageDirection) stageDirection = variant.stageDirection;
        if (variant.mood) mood = variant.mood;
        break;
      }
    }
  }

  if (beat.attitudeTexts) {
    const dom = getDominantAttitude(state.attitudeCounts);
    if (beat.attitudeTexts[dom]) {
      text = beat.attitudeTexts[dom]!;
    }
  }

  return { text, stageDirection, mood };
}

export function getActiveLevel(state: GameState): StoryLevel {
  return getStoryLevel(state.level, state.storyId);
}

export function getActiveScene(state: GameState): StoryScene {
  const level = getActiveLevel(state);
  return level.scenes[state.sceneIndex] ?? level.scenes[0];
}

export function getActiveBeat(state: GameState): SceneBeat {
  const scene = getActiveScene(state);
  return scene.beats[state.beatIndex] ?? scene.beats[0];
}

export function computeSuspicion(
  pressure: number,
  coherence: number,
  credibility: number,
): number {
  const raw = pressure * 0.56 + (100 - coherence) * 0.24 + (100 - credibility) * 0.2;
  return clamp(raw, 5, 98);
}

export function saveCampaignState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: GameState = {
      ...state,
      isProcessing: false,
      lastSavedAt: Date.now(),
    };
    window.localStorage.setItem(getSaveKeyForStory(state.storyId), JSON.stringify(payload));
    setSavedActiveStoryId(state.storyId);
  } catch {
    // ignore storage errors
  }
}

export function loadSavedCampaignState(storyId?: StoryId): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const targetStory = storyId ?? getSavedActiveStoryId();
    const raw = window.localStorage.getItem(getSaveKeyForStory(targetStory));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.level !== 'number' || !Array.isArray(parsed.facts)) {
      return null;
    }
    const resolvedStory = parsed.storyId ?? targetStory;
    if (
      resolvedStory === 'dernier_vernissage' &&
      parsed.level === 1 &&
      parsed.facts.length === 0 &&
      (parsed.activeSpeaker === 'phone' || Boolean(parsed.activeNotification))
    ) {
      const fresh = createInitialCampaignState(parsed.aiAvailable ?? null, 'dernier_vernissage');
      const migrated: GameState = {
        ...fresh,
        started: Boolean(parsed.started),
      };
      saveCampaignState(migrated);
      return migrated;
    }
    return {
      ...parsed,
      storyId: resolvedStory,
      isProcessing: false,
    };
  } catch {
    return null;
  }
}

export function clearCampaignSave(storyId: StoryId = 'heures_silencieuses'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getSaveKeyForStory(storyId));
  } catch {
    // ignore
  }
}

function hydrateBeatFields(
  base: GameState,
  levelNumber: LevelNumber,
  sceneIndex: number,
  beatIndex: number,
): GameState {
  const level = getStoryLevel(levelNumber, base.storyId);
  const scene = level.scenes[sceneIndex] ?? level.scenes[0];
  const beat = scene.beats[beatIndex] ?? scene.beats[0];
  const resolved = resolveBeatPresentation(beat, base);

  const unlockedEvidenceIds = new Set(base.discoveredEvidenceIds);
  if (beat.unlocksEvidenceId) {
    unlockedEvidenceIds.add(beat.unlocksEvidenceId);
  }

  const nextTimeline = [...base.timelineEvents];
  if (beat.incomingNotification) {
    const eventId = `tl_${beat.id}`;
    if (!nextTimeline.some((t) => t.id === eventId)) {
      nextTimeline.push({
        id: eventId,
        level: levelNumber,
        timeLabel: scene.timeLabel,
        title: `Message · ${beat.incomingNotification.sender}`,
        detail: beat.incomingNotification.text,
      });
    }
  }

  return {
    ...base,
    chapter: level.chapter,
    level: levelNumber,
    sceneIndex,
    beatIndex,
    subStage: beat.prompt ? 'waiting_player' : 'beat_active',
    discoveredEvidenceIds: Array.from(unlockedEvidenceIds),
    timelineEvents: nextTimeline,
    activeLineText: resolved.text,
    activeStageDirection: resolved.stageDirection,
    activeSpeaker: beat.speaker,
    activeSpeakerLabel: beat.speakerLabel,
    activeMood: resolved.mood,
    activeCameraFocus: beat.cameraFocus ?? (beat.speaker === 'sophie' ? 'secondary' : 'inspector'),
    activeNotification: beat.incomingNotification ?? null,
    pendingReactionBeat: null,
    queuedFollowUpBeat: null,
  };
}

export function createInitialCampaignState(
  aiAvailable: boolean | null = null,
  storyId: StoryId = 'heures_silencieuses',
): GameState {
  const meta = getStoryMetadata(storyId);
  const level = getStoryLevel(1, storyId);
  const initial: GameState = {
    storyId,
    started: false,
    chapter: 1,
    level: 1,
    unlockedLevel: 1,
    completedLevels: [],
    sceneIndex: 0,
    beatIndex: 0,
    subStage: 'beat_active',
    pressure: 14,
    coherence: 92,
    credibility: 78,
    suspicion: 16,
    characterStanding: {
      delcourt: 0,
      sophie: 0,
      marc: 20,
    },
    attitudeCounts: {
      cooperative: 0,
      defiant: 0,
      contradictory: 0,
      silent: 0,
      evasive: 0,
    },
    facts: [],
    discoveredEvidenceIds: [],
    discoveredClueIds: [],
    dialogue: [],
    timelineEvents: [
      {
        id: 'tl_start',
        level: 1,
        timeLabel: meta.openingTimeLabel,
        title: level.title,
        detail: meta.openingDetail,
      },
    ],
    inspectorNotes: [],
    activeLineText: '',
    activeStageDirection: '',
    activeSpeaker: 'narrator',
    activeSpeakerLabel: '',
    activeMood: 'neutral',
    activeCameraFocus: 'table',
    activeNotification: null,
    pendingReactionBeat: null,
    queuedFollowUpBeat: null,
    lastCorrectedFactId: null,
    campaignOutcome: null,
    campaignVerdictSummary: '',
    aiAvailable,
    isProcessing: false,
    lastSavedAt: Date.now(),
  };

  return hydrateBeatFields(initial, 1, 0, 0);
}

export function startOrSwitchLevel(
  state: GameState,
  targetLevel: LevelNumber,
): GameState {
  if (targetLevel > state.unlockedLevel) {
    return state;
  }
  const level = getStoryLevel(targetLevel, state.storyId);
  const nextTimeline = [...state.timelineEvents];
  const levelStartId = `tl_lvl_${targetLevel}`;
  const hasOpeningEvent = targetLevel === 1 && nextTimeline.some((t) => t.id === 'tl_start');
  if (!hasOpeningEvent && !nextTimeline.some((t) => t.id === levelStartId)) {
    nextTimeline.push({
      id: levelStartId,
      level: targetLevel,
      timeLabel: level.scenes[0]?.timeLabel ?? '',
      title: `Niveau ${targetLevel} — ${level.title}`,
      detail: level.synopsis,
    });
  }

  const next = hydrateBeatFields(
    {
      ...state,
      started: true,
      timelineEvents: nextTimeline,
      campaignOutcome: null,
      campaignVerdictSummary: '',
    },
    targetLevel,
    0,
    0,
  );
  saveCampaignState(next);
  return next;
}

export function inspectDiscoveryClue(state: GameState, clueId: string, evidenceId?: string): GameState {
  const clueSet = new Set(state.discoveredClueIds);
  clueSet.add(clueId);
  const evSet = new Set(state.discoveredEvidenceIds);
  if (evidenceId) evSet.add(evidenceId);

  const next: GameState = {
    ...state,
    discoveredClueIds: Array.from(clueSet),
    discoveredEvidenceIds: Array.from(evSet),
  };
  saveCampaignState(next);
  return next;
}

export function extractNarrativeReplyLocally(
  prompt: PlayerPromptSpec,
  rawAnswer: string,
): PendingExtraction {
  const norm = normalizeText(rawAnswer);

  if (
    norm === '' ||
    norm.includes('silence') ||
    norm.includes('rien a dire') ||
    norm.includes('aucun commentaire') ||
    norm.includes('pas repondre')
  ) {
    return {
      fieldKey: prompt.fieldKey,
      fieldLabel: prompt.fieldLabel,
      category: prompt.category,
      rawAnswer: rawAnswer.trim() || 'Garde le silence.',
      factValue: 'A gardé le silence sur ce point',
      matchedOptionId: 'silence',
      attitude: 'silent',
      evasive: true,
      confidence: 0.9,
      detectedNote: 'Le suspect choisit le silence ou refuse de répondre.',
      source: 'local',
    };
  }

  let bestOption: AnswerSuggestion | null = null;
  let bestScore = 0;

  for (const opt of prompt.suggestions) {
    let score = 0;
    for (const kw of opt.keywords) {
      const nkw = normalizeText(kw);
      if (nkw && norm.includes(nkw)) {
        // Avoid double-counting substrings of another matched keyword (e.g. 'quoi' inside 'pourquoi')
        const dominated = opt.keywords.some((other) => {
          const no = normalizeText(other);
          return no.length > nkw.length && no.includes(nkw) && norm.includes(no);
        });
        if (!dominated) {
          score += 1;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestOption = opt;
    }
  }

  const strongDefiant =
    norm.includes('avocat') ||
    norm.includes('accusez') ||
    norm.includes('regarde pas');

  if (bestOption && bestScore > 0 && !(strongDefiant && bestScore <= 1 && bestOption.attitude !== 'defiant')) {
    return {
      fieldKey: prompt.fieldKey,
      fieldLabel: prompt.fieldLabel,
      category: prompt.category,
      rawAnswer: rawAnswer.trim(),
      factValue: bestOption.factValue,
      matchedOptionId: bestOption.id,
      attitude: bestOption.attitude,
      evasive: bestOption.attitude === 'evasive',
      confidence: Math.min(0.95, 0.58 + bestScore * 0.14),
      detectedNote: `Intention détectée : ${bestOption.factValue}`,
      source: 'local',
    };
  }

  // Fallback attitude detection from French linguistic markers
  const isDefiant =
    norm.includes('pourquoi') ||
    norm.includes('regarde pas') ||
    norm.includes('accusez') ||
    norm.includes('faux') ||
    norm.includes('avocat');

  const isVague =
    norm.includes('peut etre') ||
    norm.includes('sais plus') ||
    norm.includes('oublie') ||
    norm.includes('vague') ||
    rawAnswer.trim().length < 14;

  const cleanText = rawAnswer.trim().replace(/\s+/g, ' ');
  const shortened = cleanText.length > 84 ? `${cleanText.slice(0, 81)}…` : cleanText;

  return {
    fieldKey: prompt.fieldKey,
    fieldLabel: prompt.fieldLabel,
    category: prompt.category,
    rawAnswer: cleanText,
    factValue: shortened,
    matchedOptionId: 'custom',
    attitude: isDefiant ? 'defiant' : isVague ? 'evasive' : 'cooperative',
    evasive: isVague,
    confidence: 0.65,
    detectedNote: isDefiant
      ? 'Réponse sur la défensive ou contre-question.'
      : isVague
      ? 'Formulation imprécise enregistrée.'
      : 'Déclaration libre enregistrée dans votre mémoire.',
    source: 'local',
  };
}

export function submitPlayerReply(
  state: GameState,
  extraction: PendingExtraction,
): GameState {
  const scene = getActiveScene(state);
  const beat = getActiveBeat(state);
  const prompt = beat.prompt;
  if (!prompt) return state;

  const matched =
    prompt.suggestions.find((s) => s.id === extraction.matchedOptionId) ?? null;

  let pressureDelta = matched ? matched.pressureDelta : prompt.fallbackReaction.pressureDelta;
  let coherenceDelta = matched ? matched.coherenceDelta : prompt.fallbackReaction.coherenceDelta;
  let credibilityDelta = matched
    ? matched.credibilityDelta
    : prompt.fallbackReaction.credibilityDelta;

  let contradictionReason: string | undefined;
  let attitude: PlayerAttitude = matched?.attitude ?? extraction.attitude;

  if (extraction.matchedOptionId === 'silence') {
    pressureDelta = 5;
    coherenceDelta = 0;
    credibilityDelta = -2;
    attitude = 'silent';
  }

  // Check explicit contradiction against permanent memory
  if (matched?.contradictionCheck) {
    const prevFact = state.facts.find(
      (f) => f.key === matched.contradictionCheck!.againstFactKey,
    );
    if (prevFact) {
      const prevNorm = normalizeText(prevFact.value);
      const hitForbidden = matched.contradictionCheck.forbiddenIncludes.some((kw) =>
        prevNorm.includes(normalizeText(kw)),
      );
      if (hitForbidden) {
        contradictionReason = matched.contradictionCheck.reason;
        pressureDelta += matched.contradictionCheck.extraPressure;
        coherenceDelta -= matched.contradictionCheck.extraCoherenceLoss;
        credibilityDelta -= matched.contradictionCheck.extraCredibilityLoss;
        attitude = 'contradictory';
      }
    }
  }

  // Upsert permanent AlibiFact
  const existingIdx = state.facts.findIndex((f) => f.key === prompt.fieldKey);
  const nextFacts = [...state.facts];
  let factId = `fact_${prompt.fieldKey}_${state.level}`;

  if (existingIdx >= 0) {
    const existing = nextFacts[existingIdx];
    factId = existing.id;
    nextFacts[existingIdx] = {
      ...existing,
      value: extraction.factValue,
      levelAdded: state.level,
      declaredStatus: matched?.declaredIntent ?? existing.declaredStatus,
      precision: matched?.precision ?? (extraction.evasive ? 'approximatif' : 'exact'),
      status: contradictionReason
        ? 'contradictoire'
        : extraction.evasive
        ? 'fragile'
        : 'coherent',
      discoveredByInvestigator: Boolean(contradictionReason),
      investigatorStatus: contradictionReason ? 'conteste' : 'non_verifie',
      contradictionReason: contradictionReason ?? existing.contradictionReason,
      version: existing.version + 1,
      correctionHistory: [
        ...existing.correctionHistory,
        {
          previousValue: existing.value,
          newValue: extraction.factValue,
          level: state.level,
        },
      ],
    };
  } else {
    nextFacts.push({
      id: factId,
      key: prompt.fieldKey,
      label: prompt.fieldLabel,
      category: prompt.category,
      value: extraction.factValue,
      levelAdded: state.level,
      declaredStatus: matched?.declaredIntent ?? (extraction.evasive ? 'omission' : 'verite'),
      investigatorStatus: contradictionReason ? 'conteste' : 'non_verifie',
      precision: matched?.precision ?? (extraction.evasive ? 'approximatif' : 'exact'),
      status: contradictionReason
        ? 'contradictoire'
        : extraction.evasive
        ? 'fragile'
        : 'coherent',
      discoveredByInvestigator: Boolean(contradictionReason),
      contradictionReason,
      editable: true,
      version: 1,
      correctionHistory: [],
    });
  }

  const nextPressure = clamp(state.pressure + pressureDelta, 0, 100);
  const nextCoherence = clamp(state.coherence + coherenceDelta, 0, 100);
  const nextCredibility = clamp(state.credibility + credibilityDelta, 0, 100);
  const nextSuspicion = computeSuspicion(nextPressure, nextCoherence, nextCredibility);

  const nextStanding = { ...state.characterStanding };
  if (matched?.standingDelta) {
    if (matched.standingDelta.delcourt) {
      nextStanding.delcourt = clamp(
        nextStanding.delcourt + matched.standingDelta.delcourt,
        -100,
        100,
      );
    }
    if (matched.standingDelta.sophie) {
      nextStanding.sophie = clamp(
        nextStanding.sophie + matched.standingDelta.sophie,
        -100,
        100,
      );
    }
    if (matched.standingDelta.marc) {
      nextStanding.marc = clamp(
        nextStanding.marc + matched.standingDelta.marc,
        -100,
        100,
      );
    }
  } else {
    if (attitude === 'cooperative') nextStanding.delcourt = clamp(nextStanding.delcourt + 2, -100, 100);
    if (attitude === 'defiant') nextStanding.delcourt = clamp(nextStanding.delcourt - 4, -100, 100);
    if (attitude === 'contradictory') nextStanding.delcourt = clamp(nextStanding.delcourt - 10, -100, 100);
  }

  const nextAttitudes = {
    ...state.attitudeCounts,
    [attitude]: (state.attitudeCounts[attitude] ?? 0) + 1,
  };

  // Determine reaction speaker, mood, and text
  const storyChars = getStoryCharacters(state.storyId);
  const reactionSpeaker: CharacterId =
    matched?.reactionSpeaker ??
    prompt.fallbackReaction.reactionSpeaker ??
    (beat.speaker === 'phone' ? 'delcourt' : beat.speaker);
  const reactionSpeakerLabel =
    reactionSpeaker === 'sophie'
      ? storyChars.sophie.name
      : reactionSpeaker === 'marc'
      ? storyChars.marc.name
      : reactionSpeaker === 'agent'
      ? storyChars.agent.name
      : storyChars.delcourt.name;

  let reactionText =
    extraction.npcReaction?.trim() ||
    matched?.reactionLine ||
    prompt.fallbackReaction.reactionLine;

  if (extraction.matchedOptionId === 'silence') {
    reactionText =
      '« Votre silence en dit parfois plus long qu’une explication maladroite. Mais soit, continuons. »';
  } else if (contradictionReason) {
    reactionText = `« Arrêtez-vous là. ${contradictionReason} Vous êtes en train de vous contredire. »`;
  }

  const reactionMood: ExpressionMood = contradictionReason
    ? 'accusatory'
    : matched?.reactionMood ?? prompt.fallbackReaction.reactionMood;

  let followUp: {
    speaker: CharacterId;
    speakerLabel: string;
    mood: ExpressionMood;
    text: string;
  } | undefined;

  if (prompt.conditionalFollowUp && evaluateCondition(prompt.conditionalFollowUp.condition, nextFacts)) {
    followUp = {
      speaker: prompt.conditionalFollowUp.speaker,
      speakerLabel: prompt.conditionalFollowUp.speakerLabel,
      mood: prompt.conditionalFollowUp.mood,
      text: prompt.conditionalFollowUp.text,
    };
  }

  const playerLine =
    extraction.matchedOptionId === 'silence'
      ? '… (Tu soutiens son regard sans ajouter un mot.)'
      : `« ${extraction.rawAnswer} »`;

  const baseDlgId = `dlg_${Date.now()}_${state.dialogue.length}_${beat.id}`;
  const nextDialogue = [
    ...state.dialogue,
    {
      id: `${baseDlgId}_beat`,
      level: state.level,
      sceneId: scene.id,
      speaker: beat.speaker,
      speakerLabel: beat.speakerLabel,
      text: state.activeLineText,
      stageDirection: state.activeStageDirection,
      tactic: prompt.tactic,
    },
    {
      id: `${baseDlgId}_player`,
      level: state.level,
      sceneId: scene.id,
      speaker: 'player' as const,
      speakerLabel: 'Toi',
      text: playerLine,
      detectedFactId: factId,
      contradictionDiscovered: contradictionReason,
    },
    {
      id: `${baseDlgId}_react`,
      level: state.level,
      sceneId: scene.id,
      speaker: reactionSpeaker,
      speakerLabel: reactionSpeakerLabel,
      text: reactionText,
    },
  ];

  const nextNotes = [...state.inspectorNotes];
  if (contradictionReason) {
    nextNotes.push(`Niveau ${state.level} : Contradiction relevée — ${contradictionReason}`);
  } else if (attitude === 'defiant') {
    nextNotes.push(`Niveau ${state.level} : Attitude défensive face à ${reactionSpeakerLabel}.`);
  }

  const nextState: GameState = {
    ...state,
    pressure: nextPressure,
    coherence: nextCoherence,
    credibility: nextCredibility,
    suspicion: nextSuspicion,
    characterStanding: nextStanding,
    attitudeCounts: nextAttitudes,
    facts: nextFacts,
    dialogue: nextDialogue,
    inspectorNotes: nextNotes,
    subStage: 'npc_reacting',
    activeSpeaker: reactionSpeaker,
    activeSpeakerLabel: reactionSpeakerLabel,
    activeMood: reactionMood,
    activeLineText: reactionText,
    activeStageDirection: matched?.triggersSilenceBeat
      ? 'Un bref silence suit sa remarque.'
      : '',
    activeCameraFocus: reactionSpeaker === 'sophie' ? 'secondary' : 'inspector',
    pendingReactionBeat: null,
    queuedFollowUpBeat: followUp ?? null,
    isProcessing: false,
  };

  saveCampaignState(nextState);
  return nextState;
}

function computeCampaignVerdict(state: GameState): {
  outcome: CampaignOutcome;
  summary: string;
} {
  const contradictions = state.facts.filter((f) => f.status === 'contradictoire').length;
  const score = Math.round(
    state.coherence * 0.45 + state.credibility * 0.35 + (100 - state.pressure) * 0.2,
  );

  if (state.storyId === 'dernier_vernissage') {
    if (contradictions === 0 && score >= 74 && state.characterStanding.marc >= 10) {
      return {
        outcome: 'secret_protege',
        summary:
          'Blanchi dans la mort d’Henri Monnier et pacte avec Julien Vidal préservé. Claire Beaumont reste seule mise en cause pour l’intrusion de 23 h 05 dans la réserve.',
      };
    }
    if (contradictions <= 1 && score >= 62) {
      return {
        outcome: 'innocence_eclatee',
        summary:
          'Tu es officiellement mis hors de cause dans la mort d’Henri Monnier. L’horodatage de 22 h 34 au vestiaire et l’alarme #03 à 23 h 05 confirment ton innocence.',
      };
    }
    if (score >= 44) {
      return {
        outcome: 'surveillance_prolongee',
        summary:
          'Innocent du geste fatal, mais fragilisé par tes hésitations. Le parquet écarte le volet criminel tout en ouvrant une vérification sur la caisse de châssis.',
      };
    }
    return {
      outcome: 'alibi_effondre',
      summary:
        'Ton alibi a cédé sous les contradictions, même si l’effraction de Claire à 23 h 05 t’évite toute inculpation pour homicide.',
    };
  }

  if (contradictions === 0 && score >= 74 && state.characterStanding.marc >= 10) {
    return {
      outcome: 'secret_protege',
      summary:
        'Blanchi pour le décès d’Alexandre Vasseur et secret financier préservé. Sophie Laurent reste seule mise en cause pour l’accès de 22 h 18, tandis que ton sang-froid a tenu jusqu’au bout.',
    };
  }
  if (contradictions <= 1 && score >= 62) {
    return {
      outcome: 'innocence_eclatee',
      summary:
        'Tu es officiellement mis hors de cause dans la mort d’Alexandre Vasseur. Delcourt a relevé quelques zones d’ombre dans tes horaires, mais les preuves matérielles confirment ton innocence.',
    };
  }
  if (score >= 44) {
    return {
      outcome: 'surveillance_prolongee',
      summary:
        'Innocent du geste fatal, mais fragilisé par plusieurs écarts de version. Le parquet classe le volet criminel tout en ouvrant une enquête complémentaire sur l’accord financier.',
    };
  }
  return {
    outcome: 'alibi_effondre',
    summary:
      'Ton alibi s’est fissuré sous le poids des contradictions. Bien que la présence de Sophie à 22 h 18 t’évite l’inculpation pour homicide, ta crédibilité et ton pacte avec Marc sont détruits.',
  };
}

export function advanceNarrativeBeat(state: GameState): GameState {
  // 1. After player's echo, move to NPC reaction beat
  if (state.subStage === 'player_echo' && state.pendingReactionBeat) {
    const react = state.pendingReactionBeat;
    const next: GameState = {
      ...state,
      subStage: 'npc_reacting',
      activeSpeaker: react.speaker,
      activeSpeakerLabel: react.speakerLabel,
      activeMood: react.mood,
      activeLineText: react.text,
      activeStageDirection: react.stageDirection ?? '',
      activeCameraFocus: react.speaker === 'sophie' ? 'secondary' : 'inspector',
      pendingReactionBeat: null,
      queuedFollowUpBeat: react.followUp ?? null,
    };
    saveCampaignState(next);
    return next;
  }

  // 2. If there's a conditional follow-up beat queued after NPC reaction
  if (state.subStage === 'npc_reacting' && state.queuedFollowUpBeat) {
    const fu = state.queuedFollowUpBeat;
    const scene = getActiveScene(state);
    const next: GameState = {
      ...state,
      subStage: 'npc_reacting',
      activeSpeaker: fu.speaker,
      activeSpeakerLabel: fu.speakerLabel,
      activeMood: fu.mood,
      activeLineText: fu.text,
      activeStageDirection: '',
      activeCameraFocus: fu.speaker === 'sophie' ? 'secondary' : 'inspector',
      queuedFollowUpBeat: null,
      dialogue: [
        ...state.dialogue,
        {
          id: `dlg_${Date.now()}_${state.dialogue.length}_followup`,
          level: state.level,
          sceneId: scene.id,
          speaker: fu.speaker,
          speakerLabel: fu.speakerLabel,
          text: fu.text,
        },
      ],
    };
    saveCampaignState(next);
    return next;
  }

  const level = getActiveLevel(state);
  const scene = getActiveScene(state);
  const currentBeat = getActiveBeat(state);

  // Record beat in history log if not already recorded via prompt
  let nextDialogue = state.dialogue;
  if (!currentBeat.prompt && state.subStage === 'beat_active') {
    nextDialogue = [
      ...state.dialogue,
      {
        id: `dlg_${Date.now()}_${currentBeat.id}`,
        level: state.level,
        sceneId: scene.id,
        speaker: currentBeat.speaker,
        speakerLabel: currentBeat.speakerLabel,
        text: state.activeLineText,
        stageDirection: state.activeStageDirection,
      },
    ];
  }

  // 3. Advance to next beat in same scene
  if (state.beatIndex + 1 < scene.beats.length) {
    const next = hydrateBeatFields(
      {
        ...state,
        dialogue: nextDialogue,
      },
      state.level,
      state.sceneIndex,
      state.beatIndex + 1,
    );
    saveCampaignState(next);
    return next;
  }

  // 4. Advance to next scene in same level
  if (state.sceneIndex + 1 < level.scenes.length) {
    const next = hydrateBeatFields(
      {
        ...state,
        dialogue: nextDialogue,
      },
      state.level,
      state.sceneIndex + 1,
      0,
    );
    saveCampaignState(next);
    return next;
  }

  // 5. Level complete -> unlock next level sequentially (never skip!)
  const storyLevels = getStoryLevels(state.storyId);
  const totalLevels = storyLevels.length;
  const completedSet = new Set<LevelNumber>(state.completedLevels);
  completedSet.add(state.level);

  const nextUnlocked =
    state.level < totalLevels && state.level >= state.unlockedLevel
      ? ((state.level + 1) as LevelNumber)
      : state.unlockedLevel;

  let campaignOutcome = state.campaignOutcome;
  let campaignVerdictSummary = state.campaignVerdictSummary;

  if (state.level === totalLevels) {
    const verdict = computeCampaignVerdict(state);
    campaignOutcome = verdict.outcome;
    campaignVerdictSummary = verdict.summary;
  }

  const completedState: GameState = {
    ...state,
    dialogue: nextDialogue,
    subStage: 'level_complete',
    completedLevels: Array.from(completedSet).sort((a, b) => a - b) as LevelNumber[],
    unlockedLevel: nextUnlocked,
    activeNotification: null,
    campaignOutcome,
    campaignVerdictSummary,
  };

  saveCampaignState(completedState);
  return completedState;
}

export function correctFactInMemory(
  state: GameState,
  factId: string,
  newValue: string,
): GameState {
  const clean = newValue.trim();
  if (!clean) return state;

  const nextFacts = state.facts.map((fact) => {
    if (fact.id !== factId) return fact;
    return {
      ...fact,
      value: clean,
      status: fact.discoveredByInvestigator ? ('contradictoire' as const) : ('coherent' as const),
      precision: 'exact' as const,
      version: fact.version + 1,
      correctionHistory: [
        ...fact.correctionHistory,
        {
          previousValue: fact.value,
          newValue: clean,
          level: state.level,
        },
      ],
    };
  });

  const next: GameState = {
    ...state,
    facts: nextFacts,
    lastCorrectedFactId: factId,
  };
  saveCampaignState(next);
  return next;
}

export function getUnlockedEvidenceList(state: GameState) {
  return getStoryEvidenceList(state.storyId).filter((e) =>
    state.discoveredEvidenceIds.includes(e.id),
  );
}

export function getCurrentEvidenceById(id: string | undefined, storyId?: StoryId) {
  return id ? getEvidenceById(id, storyId) : undefined;
}
