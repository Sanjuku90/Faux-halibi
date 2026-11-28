import {
  ChapterId,
  LevelNumber,
  StoryChapter,
  StoryId,
  StoryLevel,
} from '../types';
import { CHAPTER_1_LEVELS } from './chapter1';
import { CHAPTER_2_LEVELS } from './chapter2';
import { CHAPTER_3_LEVELS } from './chapter3';
import { STORY_2_CHAPTERS, STORY_2_LEVELS } from './story2';

export interface StoryMetadata {
  id: StoryId;
  badge: string;
  title: string;
  tagline: string;
  summary: string;
  chapters: StoryChapter[];
  levels: StoryLevel[];
  openingDetail: string;
  openingTimeLabel: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 1,
    title: 'Chapitre 1 — La convocation',
    subtitle: 'Niveaux 1 à 5',
    description:
      'Un appel nocturne t’entraîne dans l’affaire Alexandre Vasseur. Entre ton premier passage au commissariat, une première contradiction et les non-dits de Marc Dumas, tu poses les bases de ton récit.',
    levelNumbers: [1, 2, 3, 4, 5],
  },
  {
    id: 2,
    title: 'Chapitre 2 — Les versions',
    subtitle: 'Niveaux 6 à 10',
    description:
      'Les témoignages s’entrechoquent. Sophie Laurent livre une version qui fragilise ton emploi du temps, la vidéosurveillance s’en mêle et Marc finit par avouer son véritable lien avec la victime.',
    levelNumbers: [6, 7, 8, 9, 10],
  },
  {
    id: 3,
    title: 'Chapitre 3 — La vérité',
    subtitle: 'Niveaux 11 à 15',
    description:
      'Dernière ligne droite. Tes anciennes déclarations sont auditées, l’appartement d’Alexandre révèle l’accès de 22 h 18 et tu dois affronter le dernier bluff de Delcourt.',
    levelNumbers: [11, 12, 13, 14, 15],
  },
];

export const STORY_LEVELS: StoryLevel[] = [
  ...CHAPTER_1_LEVELS,
  ...CHAPTER_2_LEVELS,
  ...CHAPTER_3_LEVELS,
];

export const STORIES: Record<StoryId, StoryMetadata> = {
  heures_silencieuses: {
    id: 'heures_silencieuses',
    badge: 'Affaire 1 · 15 niveaux',
    title: 'Les Heures Silencieuses',
    tagline: 'L’affaire Alexandre Vasseur',
    summary:
      'Alexandre Vasseur est retrouvé mort chez lui. Plusieurs proches ont menti sur leurs déplacements — tu es l’un d’eux.',
    chapters: STORY_CHAPTERS,
    levels: STORY_LEVELS,
    openingDetail: 'Premier appel de la brigade criminelle à propos d’Alexandre Vasseur.',
    openingTimeLabel: '23 h 18',
  },
  dernier_vernissage: {
    id: 'dernier_vernissage',
    badge: 'Affaire 2 · 9 niveaux',
    title: 'Le Dernier Vernissage',
    tagline: 'L’affaire Henri Monnier',
    summary:
      'Le galeriste Henri Monnier est retrouvé mort dans sa réserve après un vernissage privé. Une toile a été remplacée par un faux — et tu étais sur la liste VIP.',
    chapters: STORY_2_CHAPTERS,
    levels: STORY_2_LEVELS,
    openingDetail: 'Contrôle sur place à la Galerie Monnier juste après la découverte du corps.',
    openingTimeLabel: '23 h 45',
  },
};

export const STORY_LIST: StoryMetadata[] = [
  STORIES.heures_silencieuses,
  STORIES.dernier_vernissage,
];

export function getStoryMetadata(storyId: StoryId = 'heures_silencieuses'): StoryMetadata {
  return STORIES[storyId] ?? STORIES.heures_silencieuses;
}

export function getStoryLevels(storyId: StoryId = 'heures_silencieuses'): StoryLevel[] {
  return getStoryMetadata(storyId).levels;
}

export function getStoryChapters(storyId: StoryId = 'heures_silencieuses'): StoryChapter[] {
  return getStoryMetadata(storyId).chapters;
}

export function getStoryLevel(
  levelNumber: LevelNumber,
  storyId: StoryId = 'heures_silencieuses',
): StoryLevel {
  const levels = getStoryLevels(storyId);
  return levels.find((l) => l.levelNumber === levelNumber) ?? levels[0];
}

export function getStoryChapter(
  chapterId: ChapterId,
  storyId: StoryId = 'heures_silencieuses',
): StoryChapter {
  const chapters = getStoryChapters(storyId);
  return chapters.find((c) => c.id === chapterId) ?? chapters[0];
}
