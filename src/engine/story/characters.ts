import { CharacterProfile, StoryId } from '../types';
import { STORY_2_CHARACTERS } from './story2';

export const CHARACTER_PROFILES: Record<CharacterProfile['id'], CharacterProfile> = {
  delcourt: {
    id: 'delcourt',
    name: 'Inspecteur Delcourt',
    age: 46,
    role: 'Brigade criminelle · Principal enquêteur',
    shortTitle: 'Brigade criminelle',
    personality: 'Expérimenté, calme, méthodique. Parle peu, observe beaucoup et déteste les réponses imprécises.',
    speakingStyle: 'Phrases courtes, posées, ton neutre qui se durcit uniquement face aux contradictions avérées.',
    personalHistory: 'Vingt ans de brigade criminelle. A déjà vu des innocents se perdre par peur autant que des coupables se trahir par orgueil.',
    knows: [
      'Alexandre Vasseur a été retrouvé mort dans son appartement vers 22h45.',
      'Le téléphone de Vasseur contient un appel sortant/manqué lié au joueur à 21h47.',
      'Plusieurs proches ont livré des versions discordantes de la soirée.',
    ],
    ignores: [
      'La nature exacte de l’accord confidentiel entre le joueur et Marc Dumas (jusqu’au Chapitre 2/3).',
      'La raison personnelle pour laquelle Sophie Laurent veut écarter les soupçons de son propre passage.',
    ],
    hides: [
      'Il possède parfois les relevés techniques avant même de poser la question.',
      'Il utilise le silence pour laisser le suspect combler les vides.',
    ],
    relations: 'Soupçonne autant le joueur que Sophie Laurent, mais garde une approche strictement factuelle.',
    revealThreshold: 'Ne dévoile ses pièces qu’une fois la déclaration du suspect verrouillée.',
  },
  sophie: {
    id: 'sophie',
    name: 'Sophie Laurent',
    age: 31,
    role: 'Ancienne collaboratrice d’Alexandre · Témoin clé',
    shortTitle: 'Ex-collaboratrice',
    personality: 'Maîtrisée, coopérative en apparence, mais attentive à orienter les soupçons loin d’elle.',
    speakingStyle: 'Polie, précise sur certains détails, soudain fuyante dès qu’on aborde les horaires après 22h00.',
    personalHistory: 'A dirigé un dossier financier sensible avec Alexandre Vasseur jusqu’à leur rupture professionnelle récente.',
    knows: [
      'Elle s’est rendue dans l’immeuble de Vasseur après 22h10 pour récupérer un document.',
      'Elle a croisé une silhouette dans la rue Vivienne vers 21h40.',
    ],
    ignores: [
      'Que le badge numérique de l’immeuble a enregistré un deuxième accès tardif à 22h18.',
      'Ce que Marc Dumas a confié au joueur la nuit même.',
    ],
    hides: [
      'Son propre passage tardif dans l’appartement d’Alexandre après 22h15.',
      'Le reçu du coffre qu’elle cherchait à détruire.',
    ],
    relations: 'Se présente comme témoin serviable auprès de Delcourt tout en maintenant une version qui fragilise l’alibi du joueur.',
    revealThreshold: 'Se crispe uniquement lorsqu’on la confronte avec un horodatage matériel après 22h10.',
  },
  marc: {
    id: 'marc',
    name: 'Marc Dumas',
    age: 34,
    role: 'Ami du joueur · Lié à l’alibi',
    shortTitle: 'Ami & complice d’alibi',
    personality: 'Nerveux, protecteur mais pragmatique. Veut t’aider à tenir ta version tout en protégeant son propre secret.',
    speakingStyle: 'Direct, pressé au téléphone, parfois tendu quand l’étau policier se resserre.',
    personalHistory: 'Ami de longue date. A emprunté une somme importante liée aux affaires d’Alexandre Vasseur.',
    knows: [
      'Il était avec toi en début de soirée jusqu’à 20h55.',
      'Alexandre avait menacé de révéler des anomalies comptables impliquant votre cercle.',
    ],
    ignores: [
      'Ce que Delcourt te montre exactement en salle d’interrogatoire.',
      'Le contenu de la déposition exacte de Sophie Laurent avant le Chapitre 2.',
    ],
    hides: [
      'Qu’il s’est lui-même arrêté près du domicile de Vasseur vers 21h30 pour déposer une enveloppe.',
    ],
    relations: 'Allié fragile : peut te soutenir si tu le protèges, ou paniquer si la police remonte jusqu’à lui.',
    revealThreshold: 'Avoue son rôle exact uniquement au Niveau 10 lorsque la pression devient intenable.',
  },
  vasseur: {
    id: 'vasseur',
    name: 'Alexandre Vasseur',
    age: 42,
    role: 'Homme d’affaires · Victime',
    shortTitle: 'La victime',
    personality: 'Influent, secret, habitué aux rapports de force et aux dossiers compromettants.',
    speakingStyle: 'Absent des dialogues directs, présent à travers ses relevés, messages et son appartement.',
    personalHistory: 'Entrepreneur influent dont l’entourage professionnel et personnel cachait plusieurs dettes et accords parallèles.',
    knows: [
      'Détenait un reçu chiffré et des pièces sensibles dans son coffre.',
    ],
    ignores: [
      'Qui viendrait finalement forcer la discussion après 22h15.',
    ],
    hides: [
      'La double comptabilité conservée dans son bureau privé.',
    ],
    relations: 'Point de convergence entre toi, Marc Dumas et Sophie Laurent.',
    revealThreshold: 'Son appartement (Niveau 12) révèle la véritable chronologie de la nuit.',
  },
  agent: {
    id: 'agent',
    name: 'Agent Moreau',
    age: 38,
    role: 'Accueil du commissariat',
    shortTitle: 'Accueil · Commissariat',
    personality: 'Courtois mais strict sur les procédures d’entrée.',
    speakingStyle: 'Factuel, administratif, attentif aux horaires de convocation.',
    personalHistory: 'En poste à l’accueil de la brigade ce matin-là.',
    knows: [
      'Les horaires d’arrivée et de départ des personnes convoquées à l’accueil.',
    ],
    ignores: [
      'Le détail des pièces scellées par la brigade criminelle.',
    ],
    hides: [
      'Rien de personnel.',
    ],
    relations: 'Premier contact institutionnel au commissariat.',
    revealThreshold: 'Transmet simplement les consignes d’attente et confirme le passage de Sophie.',
  },
};

export function getStoryCharacters(
  storyId: StoryId = 'heures_silencieuses',
): Record<CharacterProfile['id'], CharacterProfile> {
  return storyId === 'dernier_vernissage' ? STORY_2_CHARACTERS : CHARACTER_PROFILES;
}
