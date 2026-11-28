import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChapterMapModal } from './components/ChapterMapModal';
import { DialogueDock } from './components/DialogueDock';
import { InspectionOverlayCard } from './components/InspectionOverlayCard';
import { SuspectNotebookDrawer } from './components/SuspectNotebookDrawer';
import { TitleOverlay } from './components/TitleOverlay';
import { TopHudBar } from './components/TopHudBar';
import {
  advanceNarrativeBeat,
  clearCampaignSave,
  correctFactInMemory,
  createInitialCampaignState,
  extractNarrativeReplyLocally,
  getActiveBeat,
  getActiveLevel,
  getActiveScene,
  getCurrentEvidenceById,
  getDominantAttitude,
  getUnlockedEvidenceList,
  inspectDiscoveryClue,
  loadSavedCampaignState,
  saveCampaignState,
  setSavedActiveStoryId,
  startOrSwitchLevel,
  submitPlayerReply,
} from './engine/narrativeEngine';
import { getStoryCharacters } from './engine/story/characters';
import {
  getStoryLevel,
  getStoryLevels,
  getStoryMetadata,
  STORY_LIST,
} from './engine/story/chapters';
import {
  AnswerSuggestion,
  CameraPreset,
  EvidencePiece,
  GameState,
  LevelNumber,
  PendingExtraction,
  StoryId,
} from './engine/types';
import { DecorId, InterrogationScene } from './scene/InterrogationScene';
import { proceduralAudio } from './scene/ProceduralAudio';
import { voiceDialoguePlayer } from './scene/VoiceDialoguePlayer';

interface NarrativeTransitionState {
  phase: 'fading_out' | 'holding' | 'fading_in';
  title: string;
  subtitle: string;
}

const MOOD_LABELS: Record<GameState['activeMood'], string> = {
  neutral: 'Calme',
  skeptical: 'Sceptique',
  accusatory: 'Pressant',
  guarded: 'Sur ses gardes',
  empathetic: 'Attentif',
};

const OUTCOME_LABELS: Record<NonNullable<GameState['campaignOutcome']>, string> = {
  secret_protege: 'Blanchi · Secret préservé',
  innocence_eclatee: 'Innocence établie',
  surveillance_prolongee: 'Hors de cause criminelle · Sous surveillance',
  alibi_effondre: 'Inculpation écartée · Alibi effondré',
};

function getInitialStoryFromUrlOrSave(): { storyId?: StoryId; autostart: boolean } {
  if (typeof window === 'undefined') return { autostart: false };
  const params = new URLSearchParams(window.location.search);
  const storyParam = params.get('story');
  const storyId: StoryId | undefined =
    storyParam === 'dernier_vernissage' || storyParam === 'heures_silencieuses'
      ? storyParam
      : undefined;
  return {
    storyId,
    autostart: params.get('autostart') === '1',
  };
}

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const boot = getInitialStoryFromUrlOrSave();
    if (boot.storyId) {
      setSavedActiveStoryId(boot.storyId);
    }
    const saved = loadSavedCampaignState(boot.storyId);
    const base = saved ?? createInitialCampaignState(null, boot.storyId ?? 'heures_silencieuses');
    if (boot.autostart) {
      return base.dialogue.length > 0 ? { ...base, started: true } : startOrSwitchLevel(base, 1);
    }
    return base;
  });

  const [freeInput, setFreeInput] = useState('');
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [chapterMapOpen, setChapterMapOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(() => proceduralAudio.isEnabled());
  const [voiceEnabled, setVoiceEnabled] = useState(() => voiceDialoguePlayer.isEnabled());
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('inspector');
  const [focusedEvidenceId, setFocusedEvidenceId] = useState<string | null>(null);
  const [selectedEvidenceOverlay, setSelectedEvidenceOverlay] = useState<EvidencePiece | null>(null);
  const [selectedDecorId, setSelectedDecorId] = useState<DecorId | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [typedChars, setTypedChars] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [transition, setTransition] = useState<NarrativeTransitionState | null>(null);
  const [showMobileSuggestions, setShowMobileSuggestions] = useState(false);
  const [contradictionActive, setContradictionActive] = useState(false);
  const [contradictionImpactKey, setContradictionImpactKey] = useState(0);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<InterrogationScene | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const transitionTimersRef = useRef<number[]>([]);
  const impactTimerRef = useRef<number | null>(null);

  const activeStoryMeta = useMemo(() => getStoryMetadata(state.storyId), [state.storyId]);
  const totalLevels = useMemo(() => getStoryLevels(state.storyId).length, [state.storyId]);
  const activeLevel = useMemo(() => getActiveLevel(state), [state]);
  const activeScene = useMemo(() => getActiveScene(state), [state]);
  const activeBeat = useMemo(() => getActiveBeat(state), [state]);
  const unlockedEvidence = useMemo(() => getUnlockedEvidenceList(state), [state]);

  // Expose game lifecycle phase for accessibility & test automation
  useEffect(() => {
    const phase = !state.started
      ? 'title'
      : state.subStage === 'level_complete' && state.level === totalLevels
      ? 'gameover'
      : 'playing';
    document.body.dataset.state = phase;
  }, [state.started, state.subStage, state.level, totalLevels]);

  const triggerContradictionImpact = useCallback(() => {
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playContradictionSting();
    proceduralAudio.playEvidenceSlap();
    sceneRef.current?.triggerImpactJolt(1.0);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([35, 25, 65]);
    }
    if (impactTimerRef.current !== null) {
      window.clearTimeout(impactTimerRef.current);
    }
    setContradictionActive(false);
    window.requestAnimationFrame(() => {
      setContradictionImpactKey((k) => k + 1);
      setContradictionActive(true);
      impactTimerRef.current = window.setTimeout(() => {
        setContradictionActive(false);
        impactTimerRef.current = null;
      }, 600);
    });
  }, []);

  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  }, []);

  const runFadeTransition = useCallback(
    (title: string, subtitle: string, onMidpoint: () => void) => {
      clearTransitionTimers();
      setTransition({ phase: 'fading_out', title, subtitle });

      const t1 = window.setTimeout(() => {
        onMidpoint();
        setTransition({ phase: 'holding', title, subtitle });
      }, 240);

      const t2 = window.setTimeout(() => {
        setTransition((prev) => (prev ? { ...prev, phase: 'fading_in' } : null));
      }, 660);

      const t3 = window.setTimeout(() => {
        setTransition(null);
      }, 980);

      transitionTimersRef.current = [t1, t2, t3];
    },
    [clearTransitionTimers],
  );

  useEffect(
    () => () => {
      clearTransitionTimers();
      if (impactTimerRef.current !== null) {
        window.clearTimeout(impactTimerRef.current);
      }
    },
    [clearTransitionTimers],
  );

  // Check Gemini API availability
  useEffect(() => {
    fetch('/api/ai/status')
      .then((res) => res.json())
      .then((data: { available?: boolean }) => {
        setState((prev) => ({ ...prev, aiAvailable: Boolean(data.available) }));
      })
      .catch(() => {
        setState((prev) => ({ ...prev, aiAvailable: false }));
      });
  }, []);

  // Mount Three.js 3D Scene once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const sceneController = new InterrogationScene(mountEl, {
      onEvidenceClick: (evidenceId) => {
        const currentEvidence = getUnlockedEvidenceList(stateRef.current);
        const found = currentEvidence.find((e) => e.id === evidenceId);
        if (found) {
          setSelectedDecorId(null);
          setSelectedEvidenceOverlay(found);
          setFocusedEvidenceId(found.id);
          proceduralAudio.playTapeClick();
        }
      },
      onDecorClick: (decorId) => {
        if (!stateRef.current.started) return;
        proceduralAudio.unlockIfEnabled();
        voiceDialoguePlayer.unlock();
        proceduralAudio.playTapeClick();
        setSelectedEvidenceOverlay(null);
        setFocusedEvidenceId(null);
        setSelectedDecorId(decorId);
      },
      onContextLostChange: (lost) => setWebglLost(lost),
    });

    sceneRef.current = sceneController;

    const unlockAudioOnGesture = () => {
      proceduralAudio.unlockIfEnabled();
      voiceDialoguePlayer.unlock();
    };
    window.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
    window.addEventListener('keydown', unlockAudioOnGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockAudioOnGesture);
      window.removeEventListener('keydown', unlockAudioOnGesture);
      sceneController.dispose();
      sceneRef.current = null;
      proceduralAudio.dispose();
      voiceDialoguePlayer.dispose();
    };
  }, []);

  // Typewriter pacing for the single active line
  const fullLine = state.activeLineText;
  const isTyping =
    state.started &&
    state.subStage !== 'level_complete' &&
    !transition &&
    typedChars < fullLine.length;

  useEffect(() => {
    setTypedChars(0);
    setShowMobileSuggestions(false);
    if (!state.started || state.subStage === 'level_complete') return;
    if (!fullLine) return;

    const interval = window.setInterval(() => {
      if (transition) return;
      setTypedChars((prev) => {
        if (prev >= fullLine.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 4;
      });
    }, 16);

    return () => window.clearInterval(interval);
  }, [fullLine, state.started, state.subStage, state.sceneIndex, state.beatIndex, transition]);

  const visibleLine =
    state.subStage === 'waiting_player'
      ? fullLine
      : fullLine.slice(0, typedChars);

  // Spoken dialogue playback synced with character lip-sync
  useEffect(() => {
    if (
      !state.started ||
      state.subStage === 'level_complete' ||
      Boolean(transition) ||
      !voiceEnabled ||
      !fullLine ||
      state.activeSpeaker === 'player'
    ) {
      voiceDialoguePlayer.stop();
      setIsVoiceSpeaking(false);
      return;
    }

    void voiceDialoguePlayer.speak({
      text: fullLine,
      speaker: state.activeSpeaker,
      mood: state.activeMood,
      aiAvailable: Boolean(state.aiAvailable),
      onSpeakingChange: setIsVoiceSpeaking,
    });
  }, [
    state.started,
    state.subStage,
    state.sceneIndex,
    state.beatIndex,
    state.activeSpeaker,
    state.activeMood,
    state.aiAvailable,
    fullLine,
    voiceEnabled,
    transition,
  ]);

  // Sync 3D Scene state
  useEffect(() => {
    const controller = sceneRef.current;
    if (!controller) return;

    controller.syncState({
      storyId: state.storyId,
      sceneId: activeScene.id,
      subStage: state.subStage,
      suspicion: state.suspicion,
      level: state.level,
      location: activeScene.location,
      presentCharacters: activeScene.presentCharacters,
      activeSpeaker: state.activeSpeaker,
      activeMood: state.activeMood,
      isTalking:
        (isTyping || isVoiceSpeaking) &&
        state.activeSpeaker !== 'player' &&
        state.activeSpeaker !== 'narrator',
      isRecording:
        activeScene.location === 'interrogation_room' ||
        activeScene.location === 'confrontation_room',
      hasNotification: Boolean(state.activeNotification),
      revealedEvidence: unlockedEvidence,
      focusedEvidenceId,
      focusedDecorId: selectedDecorId,
      cameraFocus: state.activeCameraFocus,
    });
  }, [
    state.storyId,
    state.subStage,
    state.suspicion,
    state.level,
    state.activeSpeaker,
    state.activeMood,
    state.activeCameraFocus,
    state.activeNotification,
    activeScene,
    unlockedEvidence,
    focusedEvidenceId,
    selectedDecorId,
    isTyping,
    isVoiceSpeaking,
  ]);

  useEffect(() => {
    setCameraPreset(state.activeCameraFocus ?? 'inspector');
  }, [state.activeCameraFocus, state.sceneIndex, state.level, state.storyId]);

  useEffect(() => {
    if (!state.started) return;
    proceduralAudio.setLocationAmbience(activeScene.location);
  }, [state.started, activeScene.location]);

  // Discreet countdown timer during timed turns
  const activePrompt = state.subStage === 'waiting_player' ? activeBeat.prompt : undefined;
  useEffect(() => {
    if (
      !state.started ||
      state.subStage !== 'waiting_player' ||
      !activePrompt?.timerSeconds ||
      state.isProcessing ||
      Boolean(transition)
    ) {
      setSecondsLeft(null);
      return;
    }

    setSecondsLeft(activePrompt.timerSeconds);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [state.started, state.subStage, state.sceneIndex, state.beatIndex, activePrompt?.timerSeconds, state.isProcessing, transition]);

  const handleSelectStory = useCallback(
    (targetStoryId: StoryId, autoStart = false) => {
      setSavedActiveStoryId(targetStoryId);
      setFocusedEvidenceId(null);
      setSelectedEvidenceOverlay(null);
      setSelectedDecorId(null);
      setFreeInput('');
      const saved = loadSavedCampaignState(targetStoryId);
      const nextBase = saved ?? createInitialCampaignState(state.aiAvailable, targetStoryId);
      const nextWithAi: GameState = {
        ...nextBase,
        aiAvailable: state.aiAvailable,
      };

      if (!autoStart) {
        setState(nextWithAi);
        return;
      }

      const lvl = getStoryLevel(nextWithAi.level, targetStoryId);
      const firstScene = lvl.scenes[nextWithAi.sceneIndex] ?? lvl.scenes[0];
      proceduralAudio.unlockIfEnabled();
      voiceDialoguePlayer.unlock();
      proceduralAudio.playTransitionSfx(firstScene?.location ?? 'apartment');
      runFadeTransition(
        firstScene?.transitionTitle ?? lvl.chapterTitle,
        firstScene?.transitionSubtitle ?? lvl.locationSummary,
        () => {
          const startedState: GameState = { ...nextWithAi, started: true };
          saveCampaignState(startedState);
          setState(startedState);
        },
      );
    },
    [state.aiAvailable, runFadeTransition],
  );

  const handleBeginOrResumeStory = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
    if (state.dialogue.length > 0 && state.level >= 1) {
      proceduralAudio.playTransitionSfx(activeScene.location);
      runFadeTransition(activeLevel.chapterTitle, `${activeLevel.title} · Reprise`, () => {
        setState((prev) => {
          const next = { ...prev, started: true };
          saveCampaignState(next);
          return next;
        });
      });
      return;
    }

    const firstLevel = getStoryLevel(1, state.storyId);
    const firstScene = firstLevel.scenes[0];
    proceduralAudio.playTransitionSfx(firstScene?.location ?? 'apartment');
    runFadeTransition(
      firstScene?.transitionTitle ?? firstLevel.chapterTitle,
      firstScene?.transitionSubtitle ?? firstLevel.locationSummary,
      () => {
        setState((prev) => startOrSwitchLevel(prev, 1));
      },
    );
  }, [state.dialogue.length, state.level, state.storyId, activeScene.location, activeLevel, runFadeTransition]);

  const handleToggleAudio = useCallback(() => {
    const on = proceduralAudio.toggle();
    setAudioEnabled(on);
    if (!on) {
      voiceDialoguePlayer.stop();
      setIsVoiceSpeaking(false);
    } else {
      voiceDialoguePlayer.unlock();
      proceduralAudio.playTapeClick();
    }
  }, []);

  const handleToggleVoice = useCallback(() => {
    voiceDialoguePlayer.unlock();
    const next = voiceDialoguePlayer.toggle();
    setVoiceEnabled(next);
    if (!next) {
      setIsVoiceSpeaking(false);
    } else if (state.started && state.subStage !== 'level_complete' && fullLine) {
      void voiceDialoguePlayer.speak({
        text: fullLine,
        speaker: state.activeSpeaker,
        mood: state.activeMood,
        aiAvailable: Boolean(state.aiAvailable),
        onSpeakingChange: setIsVoiceSpeaking,
      });
    }
  }, [state.started, state.subStage, state.activeSpeaker, state.activeMood, state.aiAvailable, fullLine]);

  const handleReplayVoice = useCallback(() => {
    if (!fullLine || state.activeSpeaker === 'player') return;
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    if (!voiceEnabled) {
      voiceDialoguePlayer.setEnabled(true);
      setVoiceEnabled(true);
    }
    void voiceDialoguePlayer.speak({
      text: fullLine,
      speaker: state.activeSpeaker,
      mood: state.activeMood,
      aiAvailable: Boolean(state.aiAvailable),
      onSpeakingChange: setIsVoiceSpeaking,
    });
  }, [fullLine, state.activeSpeaker, state.activeMood, state.aiAvailable, voiceEnabled]);

  const handleCycleCamera = useCallback(() => {
    const presets: CameraPreset[] = activeScene.presentCharacters.includes('sophie')
      ? ['inspector', 'secondary', 'table', 'overview']
      : ['inspector', 'table', 'overview'];
    const idx = presets.indexOf(cameraPreset);
    const next = presets[(idx + 1) % presets.length];
    setCameraPreset(next);
    setFocusedEvidenceId(null);
    setSelectedEvidenceOverlay(null);
    setSelectedDecorId(null);
    sceneRef.current?.setCameraPreset(next);
    proceduralAudio.playTapeClick();
  }, [activeScene.presentCharacters, cameraPreset]);

  const handleFocusEvidence = useCallback((piece: EvidencePiece) => {
    setSelectedDecorId(null);
    setFocusedEvidenceId(piece.id);
    setSelectedEvidenceOverlay(piece);
    sceneRef.current?.setCameraPreset('evidence', piece.tablePosition);
    proceduralAudio.playEvidenceSlap();
  }, []);

  const handleAdvanceBeat = useCallback(() => {
    if (transition) return;

    if (typedChars < fullLine.length && state.subStage !== 'waiting_player') {
      setTypedChars(fullLine.length);
      return;
    }

    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
    setSelectedDecorId(null);
    const prevSceneIndex = state.sceneIndex;
    const prevLevel = state.level;
    const nextState = advanceNarrativeBeat(state);

    if (nextState.level === prevLevel && nextState.sceneIndex !== prevSceneIndex) {
      const nextScene = getActiveScene(nextState);
      proceduralAudio.playTransitionSfx(nextScene.location);
      runFadeTransition(
        nextScene.transitionTitle ?? nextScene.locationLabel,
        nextScene.transitionSubtitle ?? `${nextScene.timeLabel} · ${nextScene.locationLabel}`,
        () => {
          setFocusedEvidenceId(null);
          setSelectedEvidenceOverlay(null);
          setSelectedDecorId(null);
          setState(nextState);
        },
      );
      return;
    }

    const nextBeat = getActiveBeat(nextState);
    const revealedIncriminatingContradiction =
      nextState.subStage === 'beat_active' &&
      nextState.activeMood === 'accusatory' &&
      Boolean(nextBeat.unlocksEvidenceId);

    if (revealedIncriminatingContradiction) {
      triggerContradictionImpact();
    }

    setState(nextState);
  }, [transition, typedChars, fullLine.length, state, runFadeTransition, triggerContradictionImpact]);

  const handleSubmitSuggestion = (suggestion: AnswerSuggestion) => {
    if (!activePrompt || state.isProcessing) return;
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
    const extraction: PendingExtraction = {
      fieldKey: activePrompt.fieldKey,
      fieldLabel: activePrompt.fieldLabel,
      category: activePrompt.category,
      rawAnswer: suggestion.label.replace(/^[«"]|[»"]$/g, ''),
      factValue: suggestion.factValue,
      matchedOptionId: suggestion.id,
      attitude: suggestion.attitude,
      evasive: suggestion.attitude === 'evasive',
      confidence: 1,
      detectedNote: `Déclaration enregistrée : ${suggestion.factValue}`,
      source: 'local',
    };
    const next = submitPlayerReply(state, extraction);
    const contradictionDetected =
      next.attitudeCounts.contradictory > state.attitudeCounts.contradictory ||
      (next.inspectorNotes.length > state.inspectorNotes.length &&
        /Contradiction/i.test(next.inspectorNotes[next.inspectorNotes.length - 1] ?? ''));
    if (contradictionDetected) {
      triggerContradictionImpact();
    }
    setFreeInput('');
    setState(next);
  };

  const handleSubmitSilence = () => {
    if (!activePrompt || state.isProcessing) return;
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
    const extraction = extractNarrativeReplyLocally(activePrompt, 'silence');
    const next = submitPlayerReply(state, extraction);
    setFreeInput('');
    setState(next);
  };

  const handleSubmitFreeText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePrompt || !freeInput.trim() || state.isProcessing) return;

    const raw = freeInput.trim();
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
    setState((prev) => ({ ...prev, isProcessing: true }));

    let extraction = extractNarrativeReplyLocally(activePrompt, raw);

    if (state.aiAvailable) {
      try {
        const speakerId =
          state.activeSpeaker === 'sophie' ||
          state.activeSpeaker === 'marc' ||
          state.activeSpeaker === 'agent'
            ? state.activeSpeaker
            : 'delcourt';
        const storyChars = getStoryCharacters(state.storyId);
        const profile = storyChars[speakerId];
        const dossierSummary = `${profile.personality} Sait : ${profile.knows.join('; ')}. Ignore : ${profile.ignores.join('; ')}. Style : ${profile.speakingStyle}`;

        const resp = await fetch('/api/ai/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionText: state.activeLineText,
            fieldKey: activePrompt.fieldKey,
            fieldLabel: activePrompt.fieldLabel,
            candidateOptions: activePrompt.suggestions.map((s) => ({
              id: s.id,
              label: s.label,
              factValue: s.factValue,
              attitude: s.attitude,
            })),
            userAnswer: raw,
            knownFacts: state.facts.map((f) => ({ label: f.label, value: f.value })),
            speakerName: profile.name,
            speakerDossier: dossierSummary,
            levelTitle: `${activeLevel.title} — ${activeScene.locationLabel}`,
          }),
        });

        if (resp.ok) {
          const data = (await resp.json()) as Partial<PendingExtraction>;
          if (data.factValue) {
            extraction = {
              fieldKey: activePrompt.fieldKey,
              fieldLabel: activePrompt.fieldLabel,
              category: activePrompt.category,
              rawAnswer: raw,
              factValue: data.factValue,
              matchedOptionId: data.matchedOptionId || extraction.matchedOptionId,
              attitude:
                data.attitude === 'cooperative' ||
                data.attitude === 'defiant' ||
                data.attitude === 'evasive' ||
                data.attitude === 'silent'
                  ? data.attitude
                  : extraction.attitude,
              evasive: Boolean(data.evasive),
              confidence: typeof data.confidence === 'number' ? data.confidence : 0.85,
              detectedNote: data.detectedNote || extraction.detectedNote,
              npcReaction: data.npcReaction,
              source: 'gemini',
            };
          }
        }
      } catch {
        // Fallback to local engine seamlessly
      }
    }

    const prevState = stateRef.current;
    const next = submitPlayerReply(prevState, extraction);
    const contradictionDetected =
      next.attitudeCounts.contradictory > prevState.attitudeCounts.contradictory ||
      (next.inspectorNotes.length > prevState.inspectorNotes.length &&
        /Contradiction/i.test(next.inspectorNotes[next.inspectorNotes.length - 1] ?? ''));
    if (contradictionDetected) {
      triggerContradictionImpact();
    }
    setFreeInput('');
    setState(next);
  };

  // Auto-advance calmly if timer reaches 0 (suspect hesitates/stays silent)
  useEffect(() => {
    if (secondsLeft === 0 && state.subStage === 'waiting_player' && activePrompt) {
      proceduralAudio.playTapeClick();
      const extraction = extractNarrativeReplyLocally(activePrompt, 'silence');
      setFreeInput('');
      setState((prev) => submitPlayerReply(prev, extraction));
    }
  }, [secondsLeft, state.subStage, activePrompt]);

  const handleLaunchLevel = (targetLevel: LevelNumber) => {
    const lvl = getStoryLevel(targetLevel, state.storyId);
    const firstScene = lvl.scenes[0];
    setFocusedEvidenceId(null);
    setSelectedEvidenceOverlay(null);
    setSelectedDecorId(null);
    setFreeInput('');
    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTransitionSfx(firstScene?.location ?? 'interrogation_room');
    runFadeTransition(
      firstScene?.transitionTitle ?? `Niveau ${lvl.levelNumber} · ${lvl.title}`,
      firstScene?.transitionSubtitle ?? lvl.locationSummary,
      () => {
        setState((prev) => startOrSwitchLevel(prev, targetLevel));
      },
    );
  };

  const handleResetCampaign = () => {
    clearCampaignSave(state.storyId);
    setFocusedEvidenceId(null);
    setSelectedEvidenceOverlay(null);
    setSelectedDecorId(null);
    setFreeInput('');
    const fresh = createInitialCampaignState(state.aiAvailable, state.storyId);
    setState(fresh);
  };

  // Keyboard support (Enter/Space to start or advance, N/C/V/M quick toggles, Escape closes overlays)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotebookOpen(false);
        setChapterMapOpen(false);
        setSelectedEvidenceOverlay(null);
        setSelectedDecorId(null);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (!stateRef.current.started) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBeginOrResumeStory();
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'n') {
        e.preventDefault();
        setNotebookOpen((v) => !v);
        setChapterMapOpen(false);
        return;
      }
      if (lower === 'c') {
        e.preventDefault();
        setChapterMapOpen((v) => !v);
        setNotebookOpen(false);
        return;
      }
      if (lower === 'v') {
        e.preventDefault();
        handleCycleCamera();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        handleToggleAudio();
        return;
      }

      if (
        stateRef.current.subStage === 'waiting_player' ||
        stateRef.current.subStage === 'level_complete'
      ) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceBeat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvanceBeat, handleBeginOrResumeStory, handleCycleCamera, handleToggleAudio]);

  const nextLevelObj =
    state.level < totalLevels
      ? getStoryLevel((state.level + 1) as LevelNumber, state.storyId)
      : null;
  const activeEvidenceCitation = getCurrentEvidenceById(
    activePrompt?.citesEvidenceId,
    state.storyId,
  );
  const dominantAttitude = getDominantAttitude(state.attitudeCounts);

  const tensionLabel =
    state.suspicion >= 65
      ? 'Tension élevée'
      : state.suspicion >= 38
      ? 'Méfiance'
      : 'Sous contrôle';

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#0b0d11] text-slate-100 select-none ${
        contradictionActive ? 'animate-contradiction-shake' : ''
      }`}
    >
      {/* 1. Fullscreen 3D WebGL Canvas */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Scène narrative 3D"
      />

      {webglLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0b0d11]/95 text-sm text-slate-300">
          Rendu 3D momentanément interrompu. Restauration en cours…
        </div>
      )}

      {/* Visceral Contradiction Impact & Noir Tape-Glitch Overlay */}
      {contradictionActive && (
        <div
          key={contradictionImpactKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          <div
            className="absolute inset-0 animate-contradiction-flash"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(220, 38, 38, 0.08) 0%, rgba(185, 28, 28, 0.42) 85%, rgba(127, 29, 29, 0.65) 100%)',
              boxShadow: 'inset 0 0 85px rgba(239, 68, 68, 0.48)',
            }}
          />
          <div
            className="absolute inset-0 animate-contradiction-tear opacity-65"
            style={{
              background:
                'repeating-linear-gradient(0deg, rgba(248, 113, 113, 0.16) 0px, rgba(248, 113, 113, 0.16) 2px, transparent 2px, transparent 9px)',
              borderTop: '1px solid rgba(252, 165, 165, 0.45)',
              borderBottom: '1px solid rgba(56, 189, 248, 0.35)',
            }}
          />
        </div>
      )}

      {/* Subtle top & bottom gradient scrims for crisp legibility without obstructing the 3D scene */}
      {state.started && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent z-10" />
          <div className="pointer-events-none fixed inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/70 via-black/25 to-transparent z-10" />
        </>
      )}

      {/* 2. Floating Perimeter HUD Bar */}
      <TopHudBar
        started={state.started}
        chapter={state.chapter}
        level={state.level}
        levelTitle={activeLevel.title}
        factsCount={state.facts.length}
        notebookOpen={notebookOpen}
        voiceEnabled={voiceEnabled}
        audioEnabled={audioEnabled}
        onToggleNotebook={() => {
          setNotebookOpen((v) => !v);
          setChapterMapOpen(false);
        }}
        onOpenChapters={() => {
          setChapterMapOpen(true);
          setNotebookOpen(false);
        }}
        onCycleCamera={handleCycleCamera}
        onToggleVoice={handleToggleVoice}
        onToggleAudio={handleToggleAudio}
      />

      {/* 3. Unobstructed Noir Title Screen */}
      {!state.started && (
        <TitleOverlay
          stories={STORY_LIST}
          activeStory={activeStoryMeta}
          currentLevel={state.level}
          hasSavedProgress={state.dialogue.length > 0}
          onSelectStory={(storyId) => handleSelectStory(storyId, false)}
          onStartOrResume={handleBeginOrResumeStory}
          onResetCampaign={handleResetCampaign}
        />
      )}

      {/* 4. Focused Evidence / 3D Decor Inspection Card */}
      <InspectionOverlayCard
        evidence={selectedEvidenceOverlay}
        decorId={!selectedEvidenceOverlay ? selectedDecorId : null}
        onCloseEvidence={() => {
          setSelectedEvidenceOverlay(null);
          setFocusedEvidenceId(null);
          sceneRef.current?.setCameraPreset(cameraPreset);
        }}
        onCloseDecor={() => {
          setSelectedDecorId(null);
          sceneRef.current?.setCameraPreset(cameraPreset);
        }}
      />

      {/* 5. Streamlined Single-Beat Bottom Dialogue Dock */}
      {state.started && (
        <DialogueDock
          state={state}
          activeLevel={activeLevel}
          activeScene={activeScene}
          activeBeat={activeBeat}
          activePrompt={activePrompt}
          activeEvidenceCitation={activeEvidenceCitation}
          nextLevelObj={nextLevelObj}
          totalLevels={totalLevels}
          visibleLine={visibleLine}
          fullLine={fullLine}
          typedChars={typedChars}
          secondsLeft={secondsLeft}
          tensionLabel={tensionLabel}
          moodLabel={MOOD_LABELS[state.activeMood]}
          outcomeLabel={OUTCOME_LABELS[state.campaignOutcome ?? 'innocence_eclatee']}
          dominantAttitude={dominantAttitude}
          freeInput={freeInput}
          showMobileSuggestions={showMobileSuggestions}
          onFreeInputChange={setFreeInput}
          onToggleMobileSuggestions={() => setShowMobileSuggestions((v) => !v)}
          onAdvanceBeat={handleAdvanceBeat}
          onReplayVoice={handleReplayVoice}
          onSubmitSuggestion={handleSubmitSuggestion}
          onSubmitSilence={handleSubmitSilence}
          onSubmitFreeText={handleSubmitFreeText}
          onInspectClue={(clueId, evidenceId) => {
            proceduralAudio.playTapeClick();
            setState((prev) => inspectDiscoveryClue(prev, clueId, evidenceId));
            if (evidenceId) {
              const ev = getCurrentEvidenceById(evidenceId, state.storyId);
              if (ev) handleFocusEvidence(ev);
            }
          }}
          onFocusEvidence={handleFocusEvidence}
          onLaunchLevel={handleLaunchLevel}
          onResetCampaign={handleResetCampaign}
          onOpenChapters={() => setChapterMapOpen(true)}
        />
      )}

      {/* 6. Suspect Notebook Drawer */}
      <SuspectNotebookDrawer
        storyId={state.storyId}
        isOpen={notebookOpen}
        onClose={() => setNotebookOpen(false)}
        facts={state.facts}
        evidence={unlockedEvidence}
        timelineEvents={state.timelineEvents}
        dialogue={state.dialogue}
        characterStanding={state.characterStanding}
        attitudeCounts={state.attitudeCounts}
        onCorrectFact={(factId, newValue) =>
          setState((prev) => correctFactInMemory(prev, factId, newValue))
        }
        onFocusEvidence={handleFocusEvidence}
      />

      {/* 7. Chapter & Story Switcher Modal */}
      <ChapterMapModal
        isOpen={chapterMapOpen}
        onClose={() => setChapterMapOpen(false)}
        storyId={state.storyId}
        currentLevel={state.level}
        unlockedLevel={state.unlockedLevel}
        completedLevels={state.completedLevels}
        onSelectStory={(targetStoryId) => handleSelectStory(targetStoryId, true)}
        onSelectLevel={handleLaunchLevel}
        onResetCampaign={handleResetCampaign}
      />

      {/* 8. Fade-to-Black Narrative Transition Overlay */}
      {transition && (
        <div
          onClick={() => {
            clearTransitionTimers();
            setTransition(null);
          }}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-center cursor-pointer transition-opacity duration-[380ms] ${
            transition.phase === 'fading_in' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <p className="font-display text-xl sm:text-2xl font-medium text-slate-100 tracking-tight">
            {transition.title}
          </p>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            {transition.subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
