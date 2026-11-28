import React from 'react';
import { EvidencePiece } from '../engine/types';
import { DecorObservationId } from './DialogueDock';

export const DECOR_OBSERVATIONS: Record<
  DecorObservationId,
  { tag: string; title: string; note: string }
> = {
  tape_recorder: {
    tag: 'Enregistrement actif',
    title: 'Magnétophone d’audition',
    note: 'Les bobines tournent en continu : chaque hésitation ou contradiction reste consignée sur la bande.',
  },
  dossier_mug: {
    tag: 'Bureau d’enquête',
    title: 'Dossier ouvert & café fumant',
    note: 'Des annotations au crayon soulignent les créneaux horaires sensibles. Le café vient d’être servi.',
  },
  smartphone: {
    tag: 'Appareil personnel',
    title: 'Téléphone posé sur la table',
    note: 'L’écran éclaire légèrement la surface dès qu’un message ou un appel nocturne entre en mémoire.',
  },
  gallery_painting: {
    tag: 'Galerie Monnier',
    title: 'Toile accrochée de travers',
    note: 'Le cadre doré penche nettement vers la gauche — comme si quelqu’un l’avait décroché à la hâte.',
  },
  uv_easel: {
    tag: 'Expertise UV',
    title: 'Toile sous lampe ultraviolette',
    note: 'Sous le faisceau violet, des retouches de vernis récentes contrastent avec la couche d’origine.',
  },
  vault_keypad: {
    tag: 'Réserve sécurisée',
    title: 'Digicode de la porte #03',
    note: 'Le boîtier enregistre chaque passage de badge et verrouille automatiquement l’accès après 22 h.',
  },
  car_dashboard: {
    tag: 'Habitacle nocturne',
    title: 'Tableau de bord sous la pluie',
    note: 'Les essuie-glaces balaient l’averse pendant que le moteur tourne au ralenti sur le bas-côté.',
  },
  wall_mirror: {
    tag: 'Salle d’audition',
    title: 'Vitre sans tain',
    note: 'Impossible de distinguer qui observe l’interrogatoire depuis le couloir voisin.',
  },
};

interface InspectionOverlayCardProps {
  evidence: EvidencePiece | null;
  decorId: DecorObservationId | null;
  onCloseEvidence: () => void;
  onCloseDecor: () => void;
}

export const InspectionOverlayCard: React.FC<InspectionOverlayCardProps> = ({
  evidence,
  decorId,
  onCloseEvidence,
  onCloseDecor,
}) => {
  if (evidence) {
    return (
      <div className="fixed top-[calc(3.4rem+env(safe-area-inset-top))] inset-x-3 sm:inset-x-auto sm:left-5 z-20 sm:w-[310px] bg-[#090c12]/94 border border-white/10 rounded-xl p-3.5 shadow-xl space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono-tabular text-amber-300">
            {evidence.code} · {evidence.timestampLabel}
          </span>
          <button
            type="button"
            onClick={onCloseEvidence}
            className="min-h-[30px] px-2 text-xs text-slate-400 hover:text-white rounded"
          >
            Fermer
          </button>
        </div>
        <p className="text-xs font-medium text-slate-100">{evidence.title}</p>
        <p className="text-[11px] text-slate-300 leading-relaxed">{evidence.summary}</p>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Zone d’ombre : {evidence.uncertaintyZone}
        </p>
      </div>
    );
  }

  if (decorId) {
    const obs = DECOR_OBSERVATIONS[decorId];
    return (
      <div className="fixed top-[calc(3.4rem+env(safe-area-inset-top))] inset-x-3 sm:inset-x-auto sm:left-5 z-20 sm:w-[300px] bg-[#090c12]/94 border border-white/10 rounded-xl p-3.5 shadow-xl space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono-tabular text-amber-300/90">{obs.tag}</span>
          <button
            type="button"
            onClick={onCloseDecor}
            className="min-h-[30px] px-2 text-xs text-slate-400 hover:text-white rounded"
          >
            Fermer
          </button>
        </div>
        <p className="text-xs font-medium text-slate-100">{obs.title}</p>
        <p className="text-[11px] text-slate-300 leading-relaxed">{obs.note}</p>
      </div>
    );
  }

  return null;
};
