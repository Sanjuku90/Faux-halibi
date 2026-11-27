import { ChapterId, LevelNumber, StoryChapter, StoryLevel } from '../types';
import { CHAPTER_1_LEVELS } from './chapter1';
import { CHAPTER_2_LEVELS } from './chapter2';
import { CHAPTER_3_LEVELS } from './chapter3';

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

export function getStoryLevel(levelNumber: LevelNumber): StoryLevel {
  return STORY_LEVELS.find((l) => l.levelNumber === levelNumber) ?? STORY_LEVELS[0];
}

export function getStoryChapter(chapterId: ChapterId): StoryChapter {
  return STORY_CHAPTERS.find((c) => c.id === chapterId) ?? STORY_CHAPTERS[0];
}
