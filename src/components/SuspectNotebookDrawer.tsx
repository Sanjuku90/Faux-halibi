import React, { useEffect, useState } from 'react';
import { Edit3, Eye, X } from 'lucide-react';
import { getStoryCharacters } from '../engine/story/characters';
import {
  AlibiFact,
  DialogueEntry,
  EvidencePiece,
  PlayerAttitude,
  StoryId,
  TimelineEvent,
} from '../engine/types';

interface SuspectNotebookDrawerProps {
  storyId: StoryId;
  isOpen: boolean;
  onClose: () => void;
  facts: AlibiFact[];
  evidence: EvidencePiece[];
  timelineEvents: TimelineEvent[];
  dialogue: DialogueEntry[];
  characterStanding: Record<'delcourt' | 'sophie' | 'marc', number>;
  attitudeCounts: Record<PlayerAttitude, number>;
  onCorrectFact: (factId: string, newValue: string) => void;
  onFocusEvidence: (piece: EvidencePiece) => void;
}

const INTENT_LABELS: Record<AlibiFact['declaredStatus'], string> = {
  verite: 'Vérité',
  mensonge: 'Mensonge',
  omission: 'Omission',
  incertitude: 'Incertitude',
};

function getStandingLabel(score: number): { label: string; tone: string } {
  if (score >= 15) return { label: 'Réceptif', tone: 'text-emerald-400' };
  if (score >= -5) return { label: 'Neutre', tone: 'text-slate-300' };
  if (score >= -25) return { label: 'Méfiant', tone: 'text-amber-300' };
  return { label: 'Hostile', tone: 'text-rose-400' };
}

const SLIDE_DURATION_MS = 300;

export const SuspectNotebookDrawer: React.FC<SuspectNotebookDrawerProps> = ({
  storyId,
  isOpen,
  onClose,
  facts,
  evidence,
  timelineEvents,
  dialogue,
  characterStanding,
  attitudeCounts,
  onCorrectFact,
  onFocusEvidence,
}) => {
  const [activeTab, setActiveTab] = useState<'declarations' | 'characters' | 'timeline'>(
    'declarations',
  );
  const [editingFactId, setEditingFactId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }

    setIsVisible(false);
    setEditingFactId(null);
    const timer = window.setTimeout(() => {
      setIsRendered(false);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isRendered) return null;

  const startEdit = (fact: AlibiFact) => {
    setEditingFactId(fact.id);
    setEditDraft(fact.value);
  };

  const saveEdit = (factId: string) => {
    if (editDraft.trim().length > 0) {
      onCorrectFact(factId, editDraft.trim());
    }
    setEditingFactId(null);
  };

  const storyChars = getStoryCharacters(storyId);
  const castList = [
    storyChars.delcourt,
    storyChars.sophie,
    storyChars.marc,
    storyChars.vasseur,
  ];

  return (
    <>
      {/* Subtle click-away scrim (stronger on mobile sheet, light on PC) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-20 bg-black/55 sm:bg-black/25 transition-opacity duration-300 motion-reduce:transition-none ${
          isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-label="Carnet du suspect"
        aria-hidden={!isVisible}
        className={`fixed z-30 bg-[#0c1016]/96 border border-white/10 shadow-2xl flex flex-col overflow-hidden
          inset-x-0 bottom-0 top-14 rounded-t-2xl rounded-b-none
          sm:inset-x-auto sm:top-14 sm:right-4 sm:bottom-20 sm:w-[min(420px,92vw)] sm:rounded-xl
          transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none
          will-change-transform ${
            isVisible
              ? 'translate-y-0 sm:translate-x-0 opacity-100 pointer-events-auto'
              : 'translate-y-full sm:translate-y-0 sm:translate-x-[calc(100%+2rem)] opacity-0 pointer-events-none'
          }`}
      >
        {/* Mobile sheet handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/15" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 shrink-0">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Carnet du suspect
            </h2>
            <p className="text-[11px] text-slate-400">
              {facts.length} déclaration(s) · {evidence.length} pièce(s) · Coopératif{' '}
              {attitudeCounts.cooperative} / Méfiant {attitudeCounts.defiant}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le carnet"
            className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/6 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 px-4 border-b border-white/8 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('declarations')}
          className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'declarations'
              ? 'border-amber-400 text-slate-100 font-medium'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Déclarations ({facts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('characters')}
          className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'characters'
              ? 'border-amber-400 text-slate-100 font-medium'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Personnages
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('timeline')}
          className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'timeline'
              ? 'border-amber-400 text-slate-100 font-medium'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Preuves & Faits ({evidence.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3">
        {activeTab === 'declarations' && (
          <>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Mémoire permanente de tout ce que tu as déclaré depuis le Niveau 1. Tu peux corriger
              un fait mal interprété tant que l’enquêteur ne l’a pas encore contesté.
            </p>

            {facts.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Aucune déclaration enregistrée pour l’instant.
              </div>
            ) : (
              facts.map((fact) => {
                const isEditing = editingFactId === fact.id;
                const canEdit = fact.editable && !fact.discoveredByInvestigator;
                return (
                  <div
                    key={fact.id}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/8 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {fact.label} · Niv. {fact.levelAdded}
                      </span>
                      <span
                        className={`text-[11px] ${
                          fact.discoveredByInvestigator
                            ? 'text-rose-400'
                            : fact.declaredStatus === 'verite'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {fact.discoveredByInvestigator
                          ? 'Contradiction relevée'
                          : INTENT_LABELS[fact.declaredStatus]}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(fact.id);
                            if (e.key === 'Escape') setEditingFactId(null);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#080a0e] border border-amber-400/50 rounded text-slate-100 focus:outline-none"
                          autoFocus
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingFactId(null)}
                            className="px-2.5 py-1 text-[11px] text-slate-400 hover:text-slate-200"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(fact.id)}
                            className="px-2.5 py-1 text-[11px] bg-amber-400 text-slate-950 font-medium rounded"
                          >
                            Enregistrer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-slate-100 leading-relaxed">{fact.value}</p>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => startEdit(fact)}
                            title="Corriger ce fait mémorisé"
                            className="shrink-0 p-1 text-slate-400 hover:text-amber-300 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {fact.discoveredByInvestigator && fact.contradictionReason && (
                      <p className="text-[11px] text-rose-300/90 pt-0.5">
                        {fact.contradictionReason}
                      </p>
                    )}

                    {fact.version > 1 && (
                      <p className="text-[10px] text-slate-500">
                        Version {fact.version} (corrigée)
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === 'characters' && (
          <div className="space-y-3">
            {castList.map((char) => {
              const standing =
                char.id === 'delcourt' || char.id === 'sophie' || char.id === 'marc'
                  ? getStandingLabel(characterStanding[char.id])
                  : null;
              return (
                <div
                  key={char.id}
                  className="p-3 rounded-lg bg-white/[0.03] border border-white/8 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-100">
                      {char.name} · {char.age} ans
                    </span>
                    {standing && (
                      <span className={`text-[11px] ${standing.tone}`}>{standing.label}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-amber-300/90">{char.role}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{char.personality}</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {char.relations}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 font-medium">
                Pièces & indices découverts ({evidence.length})
              </p>
              {evidence.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aucune pièce matérielle révélée pour le moment.
                </p>
              ) : (
                evidence.map((piece) => (
                  <div
                    key={piece.id}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/8 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-tabular text-amber-300">
                        {piece.code} · {piece.evidenceCategory}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onFocusEvidence(piece);
                          if (window.innerWidth < 640) {
                            onClose();
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        Examiner 3D
                      </button>
                    </div>
                    <p className="text-xs font-medium text-slate-100">{piece.title}</p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{piece.summary}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Zone d’ombre : {piece.uncertaintyZone}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-white/8">
              <p className="text-[11px] text-slate-400 font-medium">
                Chronologie & messages ({timelineEvents.length})
              </p>
              {timelineEvents.map((ev) => (
                <div key={ev.id} className="text-xs space-y-0.5 pb-2 border-b border-white/5 last:border-b-0">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{ev.title}</span>
                    <span className="font-mono-tabular">
                      Niv. {ev.level} · {ev.timeLabel}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{ev.detail}</p>
                </div>
              ))}
            </div>

            {dialogue.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/8">
                <p className="text-[11px] text-slate-400 font-medium">
                  Derniers échanges ({Math.min(dialogue.length, 10)})
                </p>
                {dialogue.slice(-10).map((entry) => (
                  <div key={entry.id} className="text-[11px] space-y-0.5">
                    <span className="text-amber-300/90 font-medium">
                      {entry.speakerLabel} :{' '}
                    </span>
                    <span className="text-slate-300">{entry.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
    </>
  );
};
