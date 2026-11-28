import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  MessageSquare,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChapterMapModal } from './components/ChapterMapModal';
import { SuspectNotebookDrawer } from './components/SuspectNotebookDrawer';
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
import { InterrogationScene } from './scene/InterrogationScene';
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

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const saved = loadSavedCampaignState();
    return saved ?? createInitialCampaignState(null);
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
      }, 260);

      const t2 = window.setTimeout(() => {
        setTransition((prev) => (prev ? { ...prev, phase: 'fading_in' } : null));
      }, 720);

      const t3 = window.setTimeout(() => {
        setTransition(null);
      }, 1050);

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

  const activeStoryMeta = useMemo(() => getStoryMetadata(state.storyId), [state.storyId]);
  const totalLevels = useMemo(() => getStoryLevels(state.storyId).length, [state.storyId]);
  const activeLevel = useMemo(() => getActiveLevel(state), [state]);
  const activeScene = useMemo(() => getActiveScene(state), [state]);
  const activeBeat = useMemo(() => getActiveBeat(state), [state]);
  const unlockedEvidence = useMemo(() => getUnlockedEvidenceList(state), [state]);

  // Mount Three.js 3D Scene once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const sceneController = new InterrogationScene(mountEl, {
      onEvidenceClick: (evidenceId) => {
        const currentEvidence = getUnlockedEvidenceList(stateRef.current);
        const found = currentEvidence.find((e) => e.id === evidenceId);
        if (found) {
          setSelectedEvidenceOverlay(found);
          setFocusedEvidenceId(found.id);
          proceduralAudio.playTapeClick();
        }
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
      cameraFocus: state.activeCameraFocus,
    });
  }, [
    state.storyId,
    state.suspicion,
    state.level,
    state.activeSpeaker,
    state.activeMood,
    state.activeCameraFocus,
    state.activeNotification,
    activeScene,
    unlockedEvidence,
    focusedEvidenceId,
    isTyping,
    isVoiceSpeaking,
  ]);

  // Sync subtle ambient audio with active scene location
  useEffect(() => {
    if (!state.started) return;
    proceduralAudio.setLocationAmbience(activeScene.location);
  }, [state.started, activeScene.location]);

  // Discreet countdown timer during timed interrogation/psychological turns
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

  const handleSelectStory = (targetStoryId: StoryId, autoStart = false) => {
    setSavedActiveStoryId(targetStoryId);
    setFocusedEvidenceId(null);
    setSelectedEvidenceOverlay(null);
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
  };

  const handleBeginOrResumeStory = () => {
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
  };

  const handleToggleAudio = () => {
    const on = proceduralAudio.toggle();
    setAudioEnabled(on);
    if (!on) {
      voiceDialoguePlayer.stop();
      setIsVoiceSpeaking(false);
    } else {
      voiceDialoguePlayer.unlock();
      proceduralAudio.playTapeClick();
    }
  };

  const handleToggleVoice = () => {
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
  };

  const handleReplayVoice = () => {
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
  };

  const handleCycleCamera = () => {
    const presets: CameraPreset[] = activeScene.presentCharacters.includes('sophie')
      ? ['inspector', 'secondary', 'table', 'overview']
      : ['inspector', 'table', 'overview'];
    const idx = presets.indexOf(cameraPreset);
    const next = presets[(idx + 1) % presets.length];
    setCameraPreset(next);
    setFocusedEvidenceId(null);
    sceneRef.current?.setCameraPreset(next);
    proceduralAudio.playTapeClick();
  };

  const handleFocusEvidence = (piece: EvidencePiece) => {
    setFocusedEvidenceId(piece.id);
    setSelectedEvidenceOverlay(piece);
    sceneRef.current?.setCameraPreset('evidence', piece.tablePosition);
    proceduralAudio.playEvidenceSlap();
  };

  const handleAdvanceBeat = useCallback(() => {
    if (transition) return;

    // If still typing, finish typing cleanly on first click
    if (typedChars < fullLine.length && state.subStage !== 'waiting_player') {
      setTypedChars(fullLine.length);
      return;
    }

    proceduralAudio.unlockIfEnabled();
    voiceDialoguePlayer.unlock();
    proceduralAudio.playTapeClick();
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
          setState(nextState);
        },
      );
      return;
    }

    const nextBeat = getActiveBeat(nextState);
    const enteredContradictionReaction =
      state.subStage === 'player_echo' &&
      nextState.subStage === 'npc_reacting' &&
      nextState.activeMood === 'accusatory' &&
      /contredire|contradiction/i.test(nextState.activeLineText);
    const revealedIncriminatingContradiction =
      nextState.subStage === 'beat_active' &&
      nextState.activeMood === 'accusatory' &&
      Boolean(nextBeat.unlocksEvidenceId);

    if (enteredContradictionReaction || revealedIncriminatingContradiction) {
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
      const extraction = extractNarrativeReplyLocally(activePrompt, 'silence');
      setState((prev) => submitPlayerReply(prev, extraction));
    }
  }, [secondsLeft, state.subStage, activePrompt]);

  const handleLaunchLevel = (targetLevel: LevelNumber) => {
    const lvl = getStoryLevel(targetLevel, state.storyId);
    const firstScene = lvl.scenes[0];
    setFocusedEvidenceId(null);
    setSelectedEvidenceOverlay(null);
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
    setFreeInput('');
    const fresh = createInitialCampaignState(state.aiAvailable, state.storyId);
    setState(fresh);
  };

  // Keyboard support (Enter/Space to advance non-input beats, Escape closes drawers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotebookOpen(false);
        setChapterMapOpen(false);
        setSelectedEvidenceOverlay(null);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!stateRef.current.started) return;
      if (stateRef.current.subStage === 'waiting_player' || stateRef.current.subStage === 'level_complete') {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceBeat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvanceBeat]);

  const cluesForBeat = activeBeat.discoveryClues ?? [];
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

      {/* Subtle top & bottom gradient scrims for crisp text legibility without hiding the 3D scene */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 to-transparent z-10" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/80 via-black/35 to-transparent z-10" />

      {/* 2. Slim 3-Zone Top Bar (safe-area aware, accessible camera on mobile & PC) */}
      <header className="fixed top-0 inset-x-0 z-20 pt-[env(safe-area-inset-top)] border-b border-white/8 bg-[#0b0e14]/90">
        <div className="h-12 sm:h-11 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-display text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
              Le Faux Alibi
            </span>
            <span className="sm:hidden text-[11px] font-mono-tabular text-amber-300/90 whitespace-nowrap shrink-0">
              Niv. {state.level}
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs text-slate-400 truncate">
              Chapitre {state.chapter} · Niveau {state.level} — {activeLevel.title}
            </span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0 text-xs">
            <button
              type="button"
              onClick={() => {
                setNotebookOpen((v) => !v);
                setChapterMapOpen(false);
              }}
              aria-label={`Ouvrir le carnet (${state.facts.length} déclarations)`}
              className={`min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                notebookOpen
                  ? 'bg-amber-400/18 text-amber-200'
                  : 'text-slate-300 hover:text-white hover:bg-white/6'
              }`}
            >
              <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Carnet</span>
              <span className="font-mono-tabular text-[11px] text-amber-300 sm:text-inherit">
                ({state.facts.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setChapterMapOpen(true);
                setNotebookOpen(false);
              }}
              aria-label="Chapitres et niveaux"
              className="min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Chapitres</span>
            </button>

            <button
              type="button"
              onClick={handleCycleCamera}
              title="Changer l'angle de caméra"
              aria-label="Changer l'angle de caméra"
              className="min-h-[40px] sm:min-h-[34px] min-w-[40px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden md:inline">Caméra</span>
            </button>

            <button
              type="button"
              onClick={handleToggleVoice}
              title={voiceEnabled ? 'Couper les voix' : 'Activer les voix parlées'}
              aria-label={voiceEnabled ? 'Couper les voix des personnages' : 'Activer les voix parlées'}
              className={`min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                voiceEnabled
                  ? 'bg-emerald-400/14 text-emerald-200'
                  : 'text-slate-400 hover:text-white hover:bg-white/6'
              }`}
            >
              <AudioLines className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden md:inline">Voix</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={audioEnabled ? 'Couper le son' : 'Activer ambiance sonore'}
              className="min-h-[40px] sm:min-h-[34px] min-w-[40px] sm:min-w-0 inline-flex items-center justify-center p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/6 transition-colors shrink-0"
            >
              {audioEnabled ? (
                <Volume2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              ) : (
                <VolumeX className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* 3. Opening Narrative Title Overlay (before game starts) */}
      {!state.started && (
        <main className="fixed inset-0 z-20 flex items-end sm:items-center justify-center p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 bg-black/45">
          <div className="w-[min(560px,95vw)] bg-[#0c1016]/94 border border-white/10 rounded-xl p-4 sm:p-7 shadow-2xl space-y-3.5 sm:space-y-5">
            {/* Story / Affair Switcher */}
            <div className="grid grid-cols-2 gap-2">
              {STORY_LIST.map((story) => {
                const selected = story.id === state.storyId;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => handleSelectStory(story.id, false)}
                    className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                      selected
                        ? 'bg-amber-400/14 border-amber-400/55 text-slate-100'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span className={`block text-[10px] font-medium ${selected ? 'text-amber-300' : 'text-slate-400'}`}>
                      {story.badge}
                    </span>
                    <span className="block text-xs font-semibold text-slate-100 truncate mt-0.5">
                      {story.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="text-[11px] sm:text-xs text-amber-300/90">
                {activeStoryMeta.tagline} · {activeStoryMeta.chapters.length} chapitres
              </p>
              <h1 className="font-display text-xl sm:text-3xl font-semibold text-slate-50 tracking-tight">
                {activeStoryMeta.title}
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {activeStoryMeta.summary}
            </p>

            <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 pt-1 border-t border-white/8">
              <span>Dialogues réactifs ligne par ligne</span>
              <span aria-hidden="true">·</span>
              <span>Réponses libres</span>
              <span aria-hidden="true">·</span>
              <span>Mémoire permanente</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleBeginOrResumeStory}
                className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors"
              >
                <span>
                  {state.dialogue.length > 0
                    ? `Reprendre · Niv. ${state.level}`
                    : 'Commencer l’affaire'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {state.dialogue.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetCampaign}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Nouvelle partie
                </button>
              )}
            </div>
          </div>
        </main>
      )}

      {/* 4. Focused Evidence Card (when clicking a 3D prop on the table) */}
      {selectedEvidenceOverlay && (
        <div className="fixed top-[calc(3.4rem+env(safe-area-inset-top))] inset-x-3 sm:inset-x-auto sm:left-4 z-20 sm:w-[320px] bg-[#0c1016]/95 border border-white/10 rounded-lg p-3.5 shadow-xl space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono-tabular text-amber-300">
              {selectedEvidenceOverlay.code} · {selectedEvidenceOverlay.timestampLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedEvidenceOverlay(null);
                setFocusedEvidenceId(null);
                sceneRef.current?.setCameraPreset(cameraPreset);
              }}
              className="min-h-[32px] px-2 text-xs text-slate-400 hover:text-white rounded"
            >
              Fermer
            </button>
          </div>
          <p className="text-xs font-medium text-slate-100">{selectedEvidenceOverlay.title}</p>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {selectedEvidenceOverlay.summary}
          </p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Zone d’ombre : {selectedEvidenceOverlay.uncertaintyZone}
          </p>
        </div>
      )}

      {/* 5. Screen B: Living Conversational Bottom Dock (ONE beat at a time) */}
      {state.started && (
        <section
          aria-label="Conversation en cours"
          className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1rem)] sm:w-[min(680px,93vw)]"
        >
          {/* Level Complete / Chapter End Panel */}
          {state.subStage === 'level_complete' ? (
            <div className="bg-[#0c1016]/94 border border-white/10 rounded-xl p-5 shadow-2xl space-y-4">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="text-[11px] text-emerald-400 font-medium">
                    Niveau {state.level} terminé · {activeLevel.chapterTitle}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-slate-50">
                    {state.level === totalLevels
                      ? OUTCOME_LABELS[state.campaignOutcome ?? 'innocence_eclatee']
                      : activeLevel.title}
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  Cohérence {state.coherence}%
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {state.level === totalLevels
                  ? state.campaignVerdictSummary
                  : activeLevel.cliffhangerNote}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8 text-xs">
                {nextLevelObj ? (
                  <>
                    <span className="text-slate-400">
                      Débloqué : Niveau {nextLevelObj.levelNumber} — {nextLevelObj.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLaunchLevel(nextLevelObj.levelNumber)}
                      className="min-h-[42px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold transition-colors shrink-0 ml-auto"
                    >
                      <span>Continuer</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400">
                      Profil : {dominantAttitude} · {state.facts.length} déclarations
                    </span>
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={handleResetCampaign}
                        className="min-h-[42px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/16 text-slate-100 font-medium transition-colors shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Rejouer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectStory(
                            state.storyId === 'heures_silencieuses'
                              ? 'dernier_vernissage'
                              : 'heures_silencieuses',
                            true,
                          )
                        }
                        className="min-h-[42px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold transition-colors shrink-0"
                      >
                        <span>
                          {state.storyId === 'heures_silencieuses'
                            ? 'Affaire 2 : Le Dernier Vernissage'
                            : 'Affaire 1 : Les Heures Silencieuses'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#0b0e14]/94 border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[56dvh] sm:max-h-none">
              {/* Discreet 2px countdown bar when a timed reply is active */}
              {secondsLeft !== null && activePrompt?.timerSeconds && (
                <div className="h-[2px] w-full bg-white/8 shrink-0">
                  <div
                    className={`h-full transition-all duration-1000 ${
                      secondsLeft <= 7 ? 'bg-rose-400' : 'bg-amber-400'
                    }`}
                    style={{
                      width: `${Math.max(0, (secondsLeft / activePrompt.timerSeconds) * 100)}%`,
                    }}
                  />
                </div>
              )}

              {/* Pinned quiet metadata header: time, place, tension */}
              <div className="px-3.5 pt-2.5 pb-1.5 sm:px-5 sm:pt-4 sm:pb-2 flex items-center justify-between gap-3 text-[11px] text-slate-400 border-b border-white/5 shrink-0">
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <span className="font-mono-tabular text-slate-300">{activeScene.timeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activeScene.locationLabel}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span>{tensionLabel}</span>
                  {secondsLeft !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono-tabular ${
                          secondsLeft <= 7 ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {secondsLeft}s
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Scrollable story body (tap to skip/advance when not waiting for input) */}
              <div
                onClick={(e) => {
                  if (state.subStage === 'waiting_player') return;
                  if ((e.target as HTMLElement).closest('button, a, input, form')) return;
                  handleAdvanceBeat();
                }}
                className={`px-3.5 py-2.5 sm:px-5 sm:py-3 space-y-2 sm:space-y-2.5 overflow-y-auto custom-scroll ${
                  state.subStage !== 'waiting_player' ? 'cursor-pointer' : ''
                }`}
              >
                {/* Conversational previous exchange line in the current scene */}
                {(() => {
                  const prevEntry =
                    state.dialogue.length >= 2
                      ? state.dialogue[state.dialogue.length - 2]
                      : null;
                  if (!prevEntry || prevEntry.sceneId !== activeScene.id) return null;
                  const isPlayerTurn = prevEntry.speaker === 'player';
                  return (
                    <div
                      className={`text-[11px] leading-snug px-2.5 py-1.5 rounded-lg border border-white/6 ${
                        isPlayerTurn
                          ? 'bg-amber-400/[0.06] text-amber-100/80 ml-4'
                          : 'bg-white/[0.03] text-slate-400 mr-4'
                      }`}
                    >
                      <span className="font-semibold text-slate-300 mr-1.5">
                        {isPlayerTurn ? 'Toi :' : `${prevEntry.speakerLabel} :`}
                      </span>
                      <span className="line-clamp-2">{prevEntry.text}</span>
                    </div>
                  );
                })()}

                {/* Active Speaker & Spoken Line */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 border transition-colors ${
                          isVoiceSpeaking || isTyping
                            ? 'bg-amber-400/22 border-amber-300/70 text-amber-200'
                            : 'bg-white/8 border-white/15 text-slate-300'
                        }`}
                      >
                        {(state.activeSpeakerLabel || '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-amber-300 truncate">
                        {state.activeSpeakerLabel}
                      </span>
                      {(isVoiceSpeaking || isTyping) && state.activeSpeaker !== 'player' && (
                        <span
                          className="inline-flex items-end gap-[2px] h-3 px-1"
                          aria-label="En train de parler"
                        >
                          <span className="w-[2px] h-full bg-emerald-400 rounded-full voice-bar" />
                          <span
                            className="w-[2px] h-full bg-emerald-400 rounded-full voice-bar"
                            style={{ animationDelay: '150ms' }}
                          />
                          <span
                            className="w-[2px] h-full bg-emerald-400 rounded-full voice-bar"
                            style={{ animationDelay: '300ms' }}
                          />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {state.activeSpeaker !== 'narrator' &&
                        state.activeSpeaker !== 'player' &&
                        state.activeSpeaker !== 'phone' && (
                          <span className="text-[11px] text-slate-400">
                            {MOOD_LABELS[state.activeMood]}
                          </span>
                        )}
                      {state.activeSpeaker !== 'player' && fullLine && (
                        <button
                          type="button"
                          onClick={handleReplayVoice}
                          title="Réécouter la réplique"
                          aria-label="Réécouter la réplique"
                          className="p-1 rounded hover:bg-white/8 text-slate-400 hover:text-amber-200 transition-colors"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {state.activeStageDirection && (
                    <p className="text-[11px] sm:text-xs italic text-slate-400 leading-snug sm:leading-relaxed">
                      {state.activeStageDirection}
                    </p>
                  )}

                  <p className="text-sm sm:text-[15px] text-slate-100 leading-snug sm:leading-relaxed min-h-[1.8rem] sm:min-h-[2.2rem]">
                    {visibleLine}
                  </p>
                </div>

                {/* Incoming Phone Notification (if present on beat) */}
                {state.activeNotification && typedChars >= fullLine.length && (
                  <div className="p-2.5 sm:p-3 rounded-lg bg-white/[0.04] border border-amber-400/25 flex items-start gap-2.5">
                    <MessageSquare className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 text-xs">
                      <p className="font-medium text-amber-200">
                        Message · {state.activeNotification.sender}
                      </p>
                      <p className="text-slate-200 leading-snug sm:leading-relaxed">
                        « {state.activeNotification.text} »
                      </p>
                    </div>
                  </div>
                )}

                {/* Discovery Clues (interactive examination during discovery beats) */}
                {cluesForBeat.length > 0 && state.subStage === 'beat_active' && typedChars >= fullLine.length && (
                  <div className="space-y-1.5 sm:space-y-2 pt-0.5">
                    <p className="text-[11px] text-slate-400">
                      Indices ({cluesForBeat.filter((c) => state.discoveredClueIds.includes(c.id)).length}/{cluesForBeat.length}) :
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                      {cluesForBeat.map((clue) => {
                        const inspected = state.discoveredClueIds.includes(clue.id);
                        return (
                          <button
                            key={clue.id}
                            type="button"
                            onClick={() => {
                              proceduralAudio.playTapeClick();
                              setState((prev) =>
                                inspectDiscoveryClue(prev, clue.id, clue.evidenceId),
                              );
                              if (clue.evidenceId) {
                                const ev = getCurrentEvidenceById(clue.evidenceId);
                                if (ev) handleFocusEvidence(ev);
                              }
                            }}
                            className={`text-left p-2.5 min-h-[44px] rounded-lg border transition-colors ${
                              inspected
                                ? 'bg-emerald-400/8 border-emerald-400/30'
                                : 'bg-white/[0.03] border-white/10 hover:border-amber-400/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-medium text-slate-100">{clue.title}</span>
                              {inspected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {inspected ? clue.detail : `Examiner · ${clue.subtitle}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Evidence Cited Hint during questioning */}
                {activeEvidenceCitation && state.subStage === 'waiting_player' && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                    <span className="truncate">Pièce : {activeEvidenceCitation.title}</span>
                    <button
                      type="button"
                      onClick={() => handleFocusEvidence(activeEvidenceCitation)}
                      className="text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline whitespace-nowrap shrink-0 py-1"
                    >
                      Examiner en 3D
                    </button>
                  </div>
                )}

                {/* Optional Suggestions inside scrollable body on mobile & desktop */}
                {state.subStage === 'waiting_player' && activePrompt && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => setShowMobileSuggestions((v) => !v)}
                        className="sm:hidden inline-flex items-center gap-1 text-slate-300 hover:text-white py-1"
                      >
                        <span>
                          Idées de réponse ({activePrompt.suggestions.length})
                        </span>
                        {showMobileSuggestions ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronUp className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="hidden sm:inline text-slate-500">
                        Réponses suggérées (facultatives)
                      </span>
                      {activePrompt.allowSilence && (
                        <button
                          type="button"
                          onClick={handleSubmitSilence}
                          disabled={state.isProcessing}
                          className="text-slate-400 hover:text-slate-200 transition-colors py-1"
                        >
                          Garder le silence
                        </button>
                      )}
                    </div>

                    <div
                      className={`${
                        showMobileSuggestions ? 'flex' : 'hidden'
                      } sm:flex flex-col gap-1.5`}
                    >
                      {activePrompt.suggestions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={state.isProcessing}
                          onClick={() => handleSubmitSuggestion(opt)}
                          className="text-left min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-md bg-white/[0.03] hover:bg-white/[0.07] border border-white/8 hover:border-white/18 text-xs text-slate-200 transition-colors leading-snug"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Pinned bottom action bar — always visible on mobile without scrolling */}
              <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-white/8 bg-[#090c11]/85 shrink-0">
                {state.subStage === 'waiting_player' && activePrompt ? (
                  <form onSubmit={handleSubmitFreeText} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={freeInput}
                      onChange={(e) => setFreeInput(e.target.value)}
                      placeholder={activePrompt.placeholder}
                      disabled={state.isProcessing}
                      className="flex-1 min-w-0 min-h-[42px] sm:min-h-[38px] px-3 py-2 text-base sm:text-sm bg-[#07090d] border border-white/12 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                    />
                    <button
                      type="submit"
                      disabled={!freeInput.trim() || state.isProcessing}
                      className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-semibold transition-colors shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {state.isProcessing ? 'Analyse…' : 'Répondre'}
                      </span>
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 truncate">
                      {state.subStage === 'player_echo'
                        ? 'Enregistré dans ta mémoire'
                        : 'Touche le texte ou Continuer'}
                    </span>
                    <button
                      type="button"
                      onClick={handleAdvanceBeat}
                      className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-2 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/16 text-slate-100 text-xs font-medium transition-colors shrink-0"
                    >
                      <span>
                        {typedChars < fullLine.length ? 'Afficher' : 'Continuer'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 6. Screen C: Suspect Notebook Drawer */}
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

      {/* 7. Linear Progression Modal */}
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
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-center cursor-pointer transition-opacity duration-[420ms] ${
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
