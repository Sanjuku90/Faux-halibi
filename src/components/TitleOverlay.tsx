import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { StoryMetadata } from '../engine/story/chapters';
import { StoryId } from '../engine/types';

interface TitleOverlayProps {
  stories: StoryMetadata[];
  activeStory: StoryMetadata;
  currentLevel: number;
  hasSavedProgress: boolean;
  onSelectStory: (storyId: StoryId) => void;
  onStartOrResume: () => void;
  onResetCampaign: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  stories,
  activeStory,
  currentLevel,
  hasSavedProgress,
  onSelectStory,
  onStartOrResume,
  onResetCampaign,
}) => {
  return (
    <main className="fixed inset-0 z-20 flex items-end sm:items-center justify-start pointer-events-none">
      {/* Asymmetric edge scrim: keeps the 3D suspect, desk & atmosphere clearly visible */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(7,9,14,0.96) 0%, rgba(7,9,14,0.82) 40%, rgba(7,9,14,0.2) 74%, rgba(7,9,14,0.05) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="sm:hidden absolute inset-0"
        style={{
          background:
            'linear-gradient(0deg, rgba(7,9,14,0.96) 0%, rgba(7,9,14,0.84) 44%, rgba(7,9,14,0.18) 76%, transparent 100%)',
        }}
      />

      <div className="relative w-full sm:max-w-[460px] px-5 pb-[max(1.35rem,env(safe-area-inset-bottom))] pt-8 sm:pl-12 sm:pr-6 sm:py-10 space-y-5 pointer-events-auto">
        {/* Custom minimalist dossier crest + brand lockup */}
        <div className="flex items-center gap-2.5 text-amber-300/90">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="9.5" cy="11.5" r="5" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="17.5" cy="11.5" r="3.5" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.65" />
            <path d="M5 17.5H19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="9.5" cy="11.5" r="1.3" fill="currentColor" />
          </svg>
          <span className="text-[11px] uppercase tracking-[0.18em] font-medium text-slate-300">
            Le Faux Alibi
          </span>
        </div>

        {/* Sleek hairline affair switcher */}
        <div
          role="tablist"
          aria-label="Choix de l'affaire"
          className="flex items-center gap-5 border-b border-white/10"
        >
          {stories.map((story) => {
            const selected = story.id === activeStory.id;
            return (
              <button
                key={story.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => onSelectStory(story.id)}
                className={`pb-2.5 text-left transition-colors border-b-2 -mb-px ${
                  selected
                    ? 'border-amber-400 text-slate-50'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="block text-[10px] font-mono-tabular uppercase tracking-wider text-amber-300/85">
                  {story.badge}
                </span>
                <span className="block text-xs font-medium mt-0.5">{story.title}</span>
              </button>
            );
          })}
        </div>

        {/* Display Title + Tagline */}
        <div className="space-y-1.5">
          <p className="text-xs text-amber-300/90">
            {activeStory.tagline} · {activeStory.chapters.length} chapitres
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-slate-50 tracking-tight leading-[1.12]">
            {activeStory.title}
          </h1>
        </div>

        {/* Short pitch */}
        <p className="text-xs sm:text-sm text-slate-300/95 leading-relaxed">
          {activeStory.summary}
        </p>

        {/* Primary CTA */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStartOrResume}
            className="min-h-[44px] sm:min-h-[42px] inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-semibold transition-colors shadow-lg shadow-amber-950/30"
          >
            <span>
              {hasSavedProgress
                ? `Reprendre · Niveau ${currentLevel}`
                : 'Commencer l’affaire'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {hasSavedProgress && (
            <button
              type="button"
              onClick={onResetCampaign}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Recommencer
            </button>
          )}
        </div>

        {/* Flat single-line interaction hint */}
        <p className="hidden sm:block text-[11px] text-slate-300/85 pt-1">
          Glisser pour observer la scène · Entrée pour commencer
        </p>
      </div>
    </main>
  );
};
