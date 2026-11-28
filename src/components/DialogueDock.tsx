import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  RotateCcw,
  Send,
  Volume2,
} from 'lucide-react';
import {
  AnswerSuggestion,
  EvidencePiece,
  GameState,
  LevelNumber,
  PlayerAttitude,
  PlayerPromptSpec,
  SceneBeat,
  StoryLevel,
  StoryScene,
} from '../engine/types';

export type DecorObservationId =
  | 'tape_recorder'
  | 'dossier_mug'
  | 'smartphone'
  | 'gallery_painting'
  | 'uv_easel'
  | 'vault_keypad'
  | 'car_dashboard'
  | 'wall_mirror';

interface DialogueDockProps {
  state: GameState;
  activeLevel: StoryLevel;
  activeScene: StoryScene;
  activeBeat: SceneBeat;
  activePrompt?: PlayerPromptSpec;
  activeEvidenceCitation?: EvidencePiece;
  nextLevelObj: StoryLevel | null;
  totalLevels: number;
  visibleLine: string;
  fullLine: string;
  typedChars: number;
  secondsLeft: number | null;
  tensionLabel: string;
  moodLabel: string;
  outcomeLabel: string;
  dominantAttitude: PlayerAttitude;
  freeInput: string;
  showMobileSuggestions: boolean;
  onFreeInputChange: (val: string) => void;
  onToggleMobileSuggestions: () => void;
  onAdvanceBeat: () => void;
  onReplayVoice: () => void;
  onSubmitSuggestion: (opt: AnswerSuggestion) => void;
  onSubmitSilence: () => void;
  onSubmitFreeText: (e: React.FormEvent) => void;
  onInspectClue: (clueId: string, evidenceId?: string) => void;
  onFocusEvidence: (piece: EvidencePiece) => void;
  onLaunchLevel: (lvl: LevelNumber) => void;
  onResetCampaign: () => void;
  onOpenChapters: () => void;
}

const ATTITUDE_FR: Record<PlayerAttitude, string> = {
  cooperative: 'Coopératif',
  defiant: 'Défensif',
  evasive: 'Évasif',
  silent: 'Silencieux',
  contradictory: 'Contradictoire',
};

export const DialogueDock: React.FC<DialogueDockProps> = ({
  state,
  activeLevel,
  activeScene,
  activeBeat,
  activePrompt,
  activeEvidenceCitation,
  nextLevelObj,
  totalLevels,
  visibleLine,
  fullLine,
  typedChars,
  secondsLeft,
  tensionLabel,
  moodLabel,
  outcomeLabel,
  dominantAttitude,
  freeInput,
  showMobileSuggestions,
  onFreeInputChange,
  onToggleMobileSuggestions,
  onAdvanceBeat,
  onReplayVoice,
  onSubmitSuggestion,
  onSubmitSilence,
  onSubmitFreeText,
  onInspectClue,
  onFocusEvidence,
  onLaunchLevel,
  onResetCampaign,
  onOpenChapters,
}) => {
  const cluesForBeat = activeBeat.discoveryClues ?? [];
  const lineFinished = typedChars >= fullLine.length;

  return (
    <section
      aria-label="Conversation en cours"
      className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1rem)] sm:w-[min(640px,92vw)]"
    >
      {state.subStage === 'level_complete' ? (
        <div className="bg-[#090c12]/94 border border-white/10 rounded-xl p-5 shadow-2xl space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-emerald-400">
                {state.level === totalLevels
                  ? `Affaire clôturée · ${activeLevel.chapterTitle}`
                  : `Niveau ${state.level} terminé · ${activeLevel.chapterTitle}`}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-50 mt-0.5">
                {state.level === totalLevels ? outcomeLabel : activeLevel.title}
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
              {state.coherence}% cohérence
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {state.level === totalLevels
              ? state.campaignVerdictSummary
              : activeLevel.cliffhangerNote}
          </p>

          {state.level === totalLevels && (
            <div className="grid grid-cols-3 gap-3 py-2.5 border-y border-white/8 text-xs">
              <div>
                <span className="block text-[11px] text-slate-400">Cohérence</span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-100">
                  {state.coherence}%
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-400">Crédibilité</span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-100">
                  {state.credibility}%
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-400">Attitude</span>
                <span className="text-sm font-semibold text-amber-300">
                  {ATTITUDE_FR[dominantAttitude]}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            {nextLevelObj ? (
              <button
                type="button"
                onClick={() => onLaunchLevel(nextLevelObj.levelNumber)}
                className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors"
              >
                <span>
                  Niveau {nextLevelObj.levelNumber} · {nextLevelObj.title}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={onResetCampaign}
                  className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rejouer l’affaire</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenChapters}
                  className="min-h-[40px] px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors"
                >
                  Changer d’affaire
                </button>
              </div>
            )}

            {nextLevelObj && (
              <button
                type="button"
                onClick={onOpenChapters}
                className="min-h-[40px] px-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
              >
                Chapitres
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-[#090c12]/90 border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[46dvh] sm:max-h-[44dvh]">
          {/* Discreet timed-turn progress line */}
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

          {/* Compact single-line scene metadata */}
          <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-3 text-[11px] text-slate-400 border-b border-white/6 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="tabular-nums font-medium text-slate-300">{activeScene.timeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeScene.locationLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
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

          {/* Scrollable single-beat dialogue body */}
          <div
            onClick={(e) => {
              if (state.subStage === 'waiting_player') return;
              if ((e.target as HTMLElement).closest('button, a, input, form')) return;
              onAdvanceBeat();
            }}
            className={`px-4 py-2.5 sm:px-5 sm:py-3 space-y-2 overflow-y-auto custom-scroll ${
              state.subStage !== 'waiting_player' ? 'cursor-pointer' : ''
            }`}
          >
            {/* Speaker line (no initial circle or noisy animated bars) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-amber-300 truncate">
                    {state.activeSpeakerLabel}
                  </span>
                  {state.activeSpeaker !== 'narrator' &&
                    state.activeSpeaker !== 'player' &&
                    state.activeSpeaker !== 'phone' && (
                      <span className="text-[11px] text-slate-400 truncate">
                        · {moodLabel}
                      </span>
                    )}
                </div>
                {state.activeSpeaker !== 'player' && fullLine && (
                  <button
                    type="button"
                    onClick={onReplayVoice}
                    title="Réécouter la réplique"
                    aria-label="Réécouter la réplique"
                    className="p-1 rounded hover:bg-white/8 text-slate-400 hover:text-amber-200 transition-colors shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {state.activeStageDirection && (
                <p className="text-[11px] italic text-slate-400 leading-snug">
                  {state.activeStageDirection}
                </p>
              )}

              <p className="text-sm sm:text-[15px] text-slate-100 leading-snug sm:leading-relaxed">
                {visibleLine}
              </p>
            </div>

            {/* Incoming SMS notification (clean left accent, no nested box) */}
            {state.activeNotification && lineFinished && (
              <div className="border-l-2 border-amber-400/70 pl-3 py-0.5 flex items-start gap-2 text-xs">
                <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-0.5 min-w-0">
                  <p className="font-medium text-amber-200">
                    {state.activeNotification.sender}
                  </p>
                  <p className="text-slate-200 leading-snug">
                    « {state.activeNotification.text} »
                  </p>
                </div>
              </div>
            )}

            {/* Discovery Clues (hairline grid) */}
            {cluesForBeat.length > 0 && state.subStage === 'beat_active' && lineFinished && (
              <div className="space-y-1.5 pt-1 border-t border-white/6">
                <p className="text-[11px] text-slate-400">
                  Indices ({cluesForBeat.filter((c) => state.discoveredClueIds.includes(c.id)).length}/{cluesForBeat.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {cluesForBeat.map((clue) => {
                    const inspected = state.discoveredClueIds.includes(clue.id);
                    return (
                      <button
                        key={clue.id}
                        type="button"
                        onClick={() => onInspectClue(clue.id, clue.evidenceId)}
                        className={`text-left px-2.5 py-2 rounded-md border transition-colors ${
                          inspected
                            ? 'bg-emerald-400/8 border-emerald-400/30'
                            : 'bg-white/[0.02] border-white/8 hover:border-amber-400/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-slate-100">{clue.title}</span>
                          {inspected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {inspected ? clue.detail : clue.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cited 3D evidence quick focus */}
            {activeEvidenceCitation && state.subStage === 'waiting_player' && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                <span className="truncate">Pièce : {activeEvidenceCitation.title}</span>
                <button
                  type="button"
                  onClick={() => onFocusEvidence(activeEvidenceCitation)}
                  className="text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline whitespace-nowrap shrink-0"
                >
                  Voir en 3D
                </button>
              </div>
            )}

            {/* Suggestions (collapsed cleanly on mobile, airy hairline items on desktop) */}
            {state.subStage === 'waiting_player' && activePrompt && (
              <div className="space-y-1.5 pt-1 border-t border-white/6">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={onToggleMobileSuggestions}
                    className="sm:hidden inline-flex items-center gap-1 text-slate-300 hover:text-white py-0.5"
                  >
                    <span>Choix suggérés ({activePrompt.suggestions.length})</span>
                    {showMobileSuggestions ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span className="hidden sm:inline text-slate-400">
                    Réponses suggérées
                  </span>
                  {activePrompt.allowSilence && (
                    <button
                      type="button"
                      onClick={onSubmitSilence}
                      disabled={state.isProcessing}
                      className="text-slate-400 hover:text-slate-200 transition-colors py-0.5"
                    >
                      Garder le silence
                    </button>
                  )}
                </div>

                <div
                  className={`${
                    showMobileSuggestions ? 'flex' : 'hidden'
                  } sm:flex flex-col gap-1`}
                >
                  {activePrompt.suggestions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={state.isProcessing}
                      onClick={() => onSubmitSuggestion(opt)}
                      className="text-left min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-md bg-white/[0.025] hover:bg-white/[0.07] border border-white/8 hover:border-white/20 text-xs text-slate-200 transition-colors leading-snug"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pinned bottom input / continue bar */}
          <div className="px-4 py-2.5 sm:px-5 border-t border-white/8 bg-[#07090e]/90 shrink-0">
            {state.subStage === 'waiting_player' && activePrompt ? (
              <form onSubmit={onSubmitFreeText} className="flex items-center gap-2">
                <input
                  type="text"
                  value={freeInput}
                  onChange={(e) => onFreeInputChange(e.target.value)}
                  placeholder="Ta réponse…"
                  aria-label={activePrompt.placeholder}
                  disabled={state.isProcessing}
                  className="flex-1 min-w-0 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 text-sm bg-white/[0.04] border border-white/12 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                />
                <button
                  type="submit"
                  disabled={!freeInput.trim() || state.isProcessing}
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-semibold transition-colors shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{state.isProcessing ? 'Analyse…' : 'Répondre'}</span>
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 truncate">
                  Touche le texte ou Continuer
                </span>
                <button
                  type="button"
                  onClick={onAdvanceBeat}
                  className="min-h-[38px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/16 text-slate-100 text-xs font-medium transition-colors shrink-0"
                >
                  <span>{!lineFinished ? 'Afficher' : 'Continuer'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
