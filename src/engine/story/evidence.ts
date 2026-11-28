import { EvidencePiece, StoryId } from '../types';
import { STORY_2_EVIDENCE } from './story2';

export const STORY_EVIDENCE: EvidencePiece[] = [
  {
    id: 'ev-01-convocation',
    code: 'PIÈCE A-01',
    title: 'Note d’accueil & registre de convocation',
    evidenceCategory: 'Humaine',
    reliability: 'Élevée',
    unlockedAtLevel: 2,
    timestampLabel: '09 h 32 · ACCUEIL',
    summary: 'Feuille de convocation mentionnant le créneau critique entre 20 h 00 et 22 h 30.',
    demonstrates: 'La brigade criminelle cible précisément cette plage horaire et a déjà entendu un autre témoin ce matin.',
    uncertaintyZone: 'Ne précise pas encore l’identité complète du témoin qui vient de sortir.',
    inspectorNote: 'Suspect arrivé à l’heure. Semble observer la salle d’attente.',
    propType: 'document',
    tablePosition: [-0.34, 0.24],
    tableRotationY: 0.14,
  },
  {
    id: 'ev-02-journal-appel',
    code: 'PIÈCE N-02',
    title: 'Journal téléphonique d’Alexandre Vasseur',
    evidenceCategory: 'Numérique',
    reliability: 'Élevée',
    unlockedAtLevel: 4,
    timestampLabel: '21 h 47 · APPEL ENREGISTRÉ',
    summary: 'Relevé opérateur indiquant un appel entre votre ligne et celle d’Alexandre Vasseur à 21 h 47.',
    demonstrates: 'Prouve l’existence d’un lien direct ou d’une tentative de contact la nuit des faits.',
    uncertaintyZone: 'La durée de 14 secondes ne permet pas à elle seule d’établir le contenu de l’échange.',
    inspectorNote: 'Toute négation d’un lien avec la victime devient immédiatement fragile.',
    propType: 'ticket',
    tablePosition: [0.28, 0.22],
    tableRotationY: -0.18,
  },
  {
    id: 'ev-03-recu-chiffre',
    code: 'PIÈCE P-03',
    title: 'Reçu de consigne retrouvé dans ta poche',
    evidenceCategory: 'Physique',
    reliability: 'Moyenne',
    unlockedAtLevel: 5,
    timestampLabel: '20 h 38 · CONSIGNE',
    summary: 'Un ticket froissé daté de la soirée, oublié dans la doublure de ton manteau.',
    demonstrates: 'Confirme une halte à deux rues du domicile d’Alexandre avant l’heure du drame.',
    uncertaintyZone: 'La police ignore encore l’existence de ce papier.',
    inspectorNote: 'Pièce personnelle non encore saisie par la brigade.',
    propType: 'ticket',
    tablePosition: [-0.08, 0.28],
    tableRotationY: 0.05,
  },
  {
    id: 'ev-04-deposition-sophie',
    code: 'PIÈCE H-04',
    title: 'Déposition de Sophie Laurent',
    evidenceCategory: 'Humaine',
    reliability: 'Moyenne',
    unlockedAtLevel: 7,
    timestampLabel: '08 h 45 · AUDITION TÉMOIN',
    summary: 'Sophie Laurent affirme avoir aperçu une silhouette familière près de l’immeuble vers 21 h 40.',
    demonstrates: 'Oriente l’enquête vers votre présence dans le quartier peu avant l’heure estimée.',
    uncertaintyZone: 'Éclairage nocturne faible ; Sophie évite d’expliquer pourquoi elle-même se trouvait dans le secteur.',
    inspectorNote: 'Déposition précise sur l’heure, étonnamment vague sur sa propre présence.',
    propType: 'document',
    tablePosition: [-0.36, 0.16],
    tableRotationY: 0.21,
  },
  {
    id: 'ev-05-cam-vivienne',
    code: 'PIÈCE V-05',
    title: 'Capture CAM-04 · Rue Vivienne',
    evidenceCategory: 'Visuelle',
    reliability: 'Élevée',
    unlockedAtLevel: 8,
    timestampLabel: '21 h 41 · CAM-04',
    summary: 'Image de vidéosurveillance montrant un manteau sombre entrant dans la rue adjacente.',
    demonstrates: 'Établit qu’une personne de votre gabarit marchait à 180 mètres de l’immeuble à 21 h 41.',
    uncertaintyZone: 'Capuche relevée et grain nocturne : le visage reste partiellement masqué.',
    inspectorNote: 'Compatibilité horaire forte avec le journal téléphonique.',
    propType: 'photo',
    tablePosition: [0.02, 0.2],
    tableRotationY: -0.09,
  },
  {
    id: 'ev-06-badge-immeuble',
    code: 'PIÈCE T-06',
    title: 'Journal du badge d’ascenseur',
    evidenceCategory: 'Temporelle',
    reliability: 'Élevée',
    unlockedAtLevel: 12,
    timestampLabel: '22 h 18 · LECTEUR HALL',
    summary: 'Relevé électronique de la résidence Vasseur : un badge d’associé a activé l’ascenseur à 22 h 18.',
    demonstrates: 'Une seconde personne est montée chez Alexandre Vasseur bien après 22 h 00.',
    uncertaintyZone: 'Le badge appartient à l’ancien jeu d’accès de la direction — jamais restitué.',
    inspectorNote: 'Élément décisif qui bouleverse la chronologie initiale.',
    propType: 'ticket',
    tablePosition: [0.35, 0.14],
    tableRotationY: 0.16,
  },
  {
    id: 'ev-07-deux-verres',
    code: 'PIÈCE S-07',
    title: 'Relevé d’appartement · Double empreinte',
    evidenceCategory: 'Scientifique',
    reliability: 'Élevée',
    unlockedAtLevel: 12,
    timestampLabel: 'APPARTEMENT VASSEUR · SALON',
    summary: 'Deux verres posés sur la table basse et un coffre laissé entrouvert.',
    demonstrates: 'Alexandre a reçu un visiteur tardif avec lequel il discutait avant l’altercation.',
    uncertaintyZone: 'Les traces partielles nécessitent la confrontation avec l’horaire de 22 h 18.',
    inspectorNote: 'Incompatibilité nette avec un départ du quartier avant 21 h 55.',
    propType: 'photo',
    tablePosition: [-0.18, 0.25],
    tableRotationY: -0.12,
  },
];

export function getStoryEvidenceList(
  storyId: StoryId = 'heures_silencieuses',
): EvidencePiece[] {
  return storyId === 'dernier_vernissage' ? STORY_2_EVIDENCE : STORY_EVIDENCE;
}

export function getEvidenceById(
  id: string,
  storyId?: StoryId,
): EvidencePiece | undefined {
  if (storyId) {
    return getStoryEvidenceList(storyId).find((e) => e.id === id);
  }
  return (
    STORY_EVIDENCE.find((e) => e.id === id) ??
    STORY_2_EVIDENCE.find((e) => e.id === id)
  );
}
