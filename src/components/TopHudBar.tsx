import React from 'react';
import { AudioLines, BookOpen, Camera, Layers, Volume2, VolumeX } from 'lucide-react';
import { LevelNumber } from '../engine/types';

interface TopHudBarProps {
  started: boolean;
  chapter: number;
  level: LevelNumber;
  levelTitle: string;
  factsCount: number;
  notebookOpen: boolean;
  voiceEnabled: boolean;
  audioEnabled: boolean;
  onToggleNotebook: () => void;
  onOpenChapters: () => void;
  onCycleCamera: () => void;
  onToggleVoice: () => void;
  onToggleAudio: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  started,
  chapter,
  level,
  levelTitle,
  factsCount,
  notebookOpen,
  voiceEnabled,
  audioEnabled,
  onToggleNotebook,
  onOpenChapters,
  onCycleCamera,
  onToggleVoice,
  onToggleAudio,
}) => {
  if (!started) return null;

  return (
    <header className="fixed top-0 inset-x-0 z-20 pt-[env(safe-area-inset-top)] pointer-events-none">
      <div className="h-12 px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Left corner: concise context label */}
        <div className="pointer-events-auto flex items-center gap-2 min-w-0 px-2.5 py-1 rounded-lg bg-[#090c12]/72 border border-white/8 shrink">
          <span className="hidden sm:inline font-display text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
            Le Faux Alibi
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="sm:hidden text-[11px] font-medium tabular-nums text-amber-300/95 whitespace-nowrap">
            Niv. {level}
          </span>
          <span className="hidden sm:inline text-xs text-slate-300/85 truncate max-w-[320px]">
            Chap. {chapter} · Niv. {level} — {levelTitle}
          </span>
        </div>

        {/* Right corner: ultra-light floating icon controls */}
        <nav
          aria-label="Outils d’enquête"
          className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-1 rounded-lg bg-[#090c12]/72 border border-white/8 shrink-0 text-xs"
        >
          <button
            type="button"
            onClick={onToggleNotebook}
            title="Carnet du suspect (N)"
            aria-label={`Ouvrir le carnet (${factsCount} déclarations)`}
            className={`min-h-[34px] sm:min-h-[32px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
              notebookOpen
                ? 'bg-amber-400/20 text-amber-200'
                : 'text-slate-300 hover:text-white hover:bg-white/6'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Carnet</span>
            <span className="tabular-nums text-[11px] font-medium text-amber-300">
              {factsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenChapters}
            title="Chapitres & affaires (C)"
            aria-label="Chapitres et niveaux"
            className="min-h-[34px] sm:min-h-[32px] min-w-[34px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-1.5 sm:px-2.5 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Chapitres</span>
          </button>

          <button
            type="button"
            onClick={onCycleCamera}
            title="Angle de caméra (V)"
            aria-label="Changer l'angle de caméra"
            className="min-h-[34px] sm:min-h-[32px] min-w-[34px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-1.5 sm:px-2.5 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Caméra</span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            title={voiceEnabled ? 'Couper les voix' : 'Activer les voix parlées'}
            aria-label={voiceEnabled ? 'Couper les voix des personnages' : 'Activer les voix parlées'}
            className={`min-h-[34px] sm:min-h-[32px] min-w-[34px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-1.5 sm:px-2 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
              voiceEnabled
                ? 'text-amber-300 hover:bg-white/6'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/6'
            }`}
          >
            <AudioLines className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Voix</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Couper l’ambiance (M)' : 'Activer l’ambiance (M)'}
            aria-label={audioEnabled ? 'Couper le son' : 'Activer ambiance sonore'}
            className={`min-h-[34px] sm:min-h-[32px] min-w-[34px] sm:min-w-0 inline-flex items-center justify-center p-1.5 rounded-md transition-colors shrink-0 ${
              audioEnabled
                ? 'text-slate-300 hover:text-white hover:bg-white/6'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/6'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </nav>
      </div>
    </header>
  );
};
