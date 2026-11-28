import React, { useState } from 'react';
import { Check, Lock, Play, RotateCcw, X } from 'lucide-react';
import {
  getStoryMetadata,
  STORY_LIST,
} from '../engine/story/chapters';
import { LevelNumber, StoryId } from '../engine/types';

interface ChapterMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  storyId: StoryId;
  currentLevel: LevelNumber;
  unlockedLevel: LevelNumber;
  completedLevels: LevelNumber[];
  onSelectStory: (storyId: StoryId) => void;
  onSelectLevel: (levelNumber: LevelNumber) => void;
  onResetCampaign: () => void;
}

export const ChapterMapModal: React.FC<ChapterMapModalProps> = ({
  isOpen,
  onClose,
  storyId,
  currentLevel,
  unlockedLevel,
  completedLevels,
  onSelectStory,
  onSelectLevel,
  onResetCampaign,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const activeStory = getStoryMetadata(storyId);
  const totalLevels = activeStory.levels.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Progression de l'histoire"
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[min(780px,95vw)] max-h-[90dvh] sm:max-h-[86dvh] bg-[#0c1016] border border-white/10 rounded-t-2xl sm:rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile Sheet Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/8 shrink-0">
          <div className="min-w-0 pr-2">
            <h2 className="font-display text-base font-semibold text-slate-100 truncate">
              {activeStory.title} · Progression
            </h2>
            <p className="text-xs text-slate-400">
              Progression linéaire ({completedLevels.length}/{totalLevels} terminés)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la progression"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/6 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Story Switcher */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/8 bg-[#090c11] shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {STORY_LIST.map((story) => {
              const selected = story.id === storyId;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => {
                    if (story.id !== storyId) {
                      setConfirmReset(false);
                      onSelectStory(story.id);
                    }
                  }}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                    selected
                      ? 'bg-amber-400/12 border-amber-400/50 text-slate-100'
                      : 'bg-white/[0.02] border-white/8 text-slate-400 hover:text-slate-200 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={selected ? 'text-amber-300 font-medium' : 'text-slate-400'}>
                      {story.badge}
                    </span>
                    {selected && <span className="text-[10px] text-amber-300">Active</span>}
                  </div>
                  <p className="text-xs font-medium text-slate-100 mt-0.5 truncate">
                    {story.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapters & Levels */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-6">
          {activeStory.chapters.map((chapter) => {
            const chapterLevels = activeStory.levels.filter((l) => l.chapter === chapter.id);
            const firstLvl = chapterLevels[0]?.levelNumber ?? 1;
            const chapterUnlocked = unlockedLevel >= firstLvl;

            return (
              <section key={chapter.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {chapter.title}
                    </h3>
                    <p className="text-xs text-slate-400">{chapter.description}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    {chapterUnlocked ? chapter.subtitle : 'Verrouillé'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {chapterLevels.map((lvl) => {
                    const isUnlocked = lvl.levelNumber <= unlockedLevel;
                    const isCompleted = completedLevels.includes(lvl.levelNumber);
                    const isCurrent = lvl.levelNumber === currentLevel;

                    return (
                      <button
                        key={lvl.levelNumber}
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => {
                          if (!isUnlocked) return;
                          onSelectLevel(lvl.levelNumber);
                          onClose();
                        }}
                        className={`text-left p-3.5 sm:p-3 min-h-[44px] rounded-lg border transition-colors ${
                          !isUnlocked
                            ? 'bg-white/[0.015] border-white/5 opacity-50 cursor-not-allowed'
                            : isCurrent
                            ? 'bg-amber-400/10 border-amber-400/45 hover:bg-amber-400/15'
                            : 'bg-white/[0.03] border-white/8 hover:border-white/20 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-mono-tabular text-slate-400">
                            Niveau {lvl.levelNumber} · {lvl.categoryLabel}
                          </span>
                          {!isUnlocked ? (
                            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          ) : isCompleted ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs font-medium text-slate-100">{lvl.title}</p>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                          {isUnlocked ? lvl.synopsis : 'Termine le niveau précédent pour débloquer.'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/8 bg-[#090c11] shrink-0">
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-rose-300">Recommencer cette affaire au Niveau 1 ?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetCampaign();
                  onClose();
                }}
                className="min-h-[36px] px-3 py-1 rounded bg-rose-500 text-white font-medium hover:bg-rose-400 transition-colors"
              >
                Confirmer
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[36px] px-2.5 py-1 text-slate-400 hover:text-slate-200"
              >
                Annuler
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Recommencer l’affaire
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-1.5 text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/12 rounded-md transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
