import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/status', (_req, res) => {
    const available = Boolean(getAiClient());
    res.json({ available });
  });

  // Extraction sémantique + réaction contextuelle d'un personnage selon sa fiche interne
  app.post('/api/ai/extract', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY absente. Utilisation du moteur narratif local.',
        code: 'NO_API_KEY',
      });
      return;
    }

    const {
      questionText,
      fieldKey,
      fieldLabel,
      candidateOptions,
      userAnswer,
      knownFacts,
      speakerName,
      speakerDossier,
      levelTitle,
    } = req.body ?? {};

    if (!userAnswer || typeof userAnswer !== 'string') {
      res.status(400).json({ error: 'Réponse utilisateur manquante.' });
      return;
    }

    try {
      const optionsDescription = Array.isArray(candidateOptions)
        ? candidateOptions
            .map(
              (opt: { id: string; label: string; factValue: string; attitude?: string }) =>
                `- id="${opt.id}" (attitude=${opt.attitude ?? 'cooperative'}): ${opt.factValue} (${opt.label})`,
            )
            .join('\n')
        : '';

      const factsSummary = Array.isArray(knownFacts)
        ? knownFacts
            .map((f: { label: string; value: string }) => `${f.label}: ${f.value}`)
            .join(' | ')
        : '';

      const prompt = `Tu es le moteur de dialogue d'un jeu narratif policier en français (« Le Faux Alibi : Les Heures Silencieuses »).
Tu dois faire deux choses :
1) Extraire le fait structuré contenu dans la réponse libre du joueur, sans juger moralement.
2) Écrire la réplique de réaction immédiate (1 à 2 phrases courtes maximum) de l'interlocuteur actif, en respectant STRICTEMENT sa fiche de personnage (ce qu'il sait, ce qu'il ignore, ce qu'il cache, son style).

Scène active : ${levelTitle || 'Audition'}
Interlocuteur actif : ${speakerName || 'Inspecteur Delcourt'}
Fiche interne de l'interlocuteur : ${speakerDossier || 'Enquêteur calme et méthodique.'}
Question ou réplique posée au joueur : "${questionText}"
Champ mémorisé : "${fieldLabel}" (clé: ${fieldKey})
Faits déjà déclarés par le joueur : ${factsSummary || 'aucun'}

Options canoniques pour mapper l'intention si elle correspond :
${optionsDescription}

Réponse libre du joueur : "${userAnswer}"

Contraintes absolues pour npcReaction :
- Réagis directement à ce que le joueur vient d'écrire (oui / non / contre-question / détail précis / esquive).
- N'invente JAMAIS un événement futur, un nouveau suspect ou un indice que le personnage ne connaît pas encore.
- N'interromps pas la progression linéaire du niveau.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              factValue: {
                type: Type.STRING,
                description: 'Valeur factuelle courte enregistrée en mémoire, en français.',
              },
              matchedOptionId: {
                type: Type.STRING,
                description: 'L identifiant exact d une option candidate ou "custom".',
              },
              attitude: {
                type: Type.STRING,
                description: 'Une valeur parmi: cooperative, defiant, evasive, silent.',
              },
              evasive: {
                type: Type.BOOLEAN,
                description: 'Vrai si le joueur esquive ou reste volontairement flou.',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Confiance de 0 à 1.',
              },
              detectedNote: {
                type: Type.STRING,
                description: 'Note neutre courte sur ce qui a été retenu (max 14 mots).',
              },
              npcReaction: {
                type: Type.STRING,
                description: 'Réplique directe de réaction du personnage (1 à 2 phrases courtes en français).',
              },
            },
            required: [
              'factValue',
              'matchedOptionId',
              'attitude',
              'evasive',
              'confidence',
              'detectedNote',
              'npcReaction',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur Gemini API';
      res.status(502).json({ error: message, code: 'GEMINI_ERROR' });
    }
  });

  // Reformulation légère d'une réplique selon l'attitude du joueur sans modifier les faits du scénario
  app.post('/api/ai/rephrase', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY absente.',
        code: 'NO_API_KEY',
      });
      return;
    }

    const { templateQuestion, suspicion, speakerName, speakerStyle, attitude } = req.body ?? {};
    if (!templateQuestion) {
      res.status(400).json({ error: 'Gabarit de réplique manquant.' });
      return;
    }

    try {
      const prompt = `Tu incarnes ${speakerName || 'Inspecteur Delcourt'} (${speakerStyle || 'calme et méthodique'}) dans le jeu narratif « Le Faux Alibi ».
Reformule légèrement la réplique ci-dessous en français parlé naturel (1 à 2 phrases courtes max), en tenant compte de l'attitude du joueur (${attitude || 'cooperative'}) et du niveau de tension (${suspicion ?? 20}%).

CONTRAINTES STRICTES :
- Conserve EXACTEMENT les faits, heures, lieux et noms du gabarit.
- N'invente aucune nouvelle preuve ni révélation.
- Réponds uniquement par la réplique directe, sans guillemets externes superflus.

Gabarit :
"${templateQuestion}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const rephrased = (response.text ?? '').trim().replace(/^["«]|["»]$/g, '');
      res.json({ text: rephrased || templateQuestion });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur Gemini API';
      res.status(502).json({ error: message, code: 'GEMINI_ERROR' });
    }
  });

  // Synthèse vocale (TTS) des répliques des personnages via Gemini TTS
  const ttsCache = new Map<string, string>();
  const TTS_VOICE_BY_SPEAKER: Record<
    string,
    { voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'; style: string }
  > = {
    delcourt: {
      voiceName: 'Charon',
      style: 'Inspecteur de police français, voix grave, calme, posée et incisive.',
    },
    sophie: {
      voiceName: 'Kore',
      style: 'Femme française élégante et cultivée, voix claire, mesurée et parfois tendue.',
    },
    marc: {
      voiceName: 'Puck',
      style: 'Homme français trentenaire, voix expressive, vive et légèrement anxieuse.',
    },
    agent: {
      voiceName: 'Fenrir',
      style: 'Agent de police français, voix sobre, directe et officielle.',
    },
    narrator: {
      voiceName: 'Zephyr',
      style: 'Narrateur de polar français, voix calme, posée et cinématographique.',
    },
    phone: {
      voiceName: 'Zephyr',
      style: 'Voix posée et claire en français.',
    },
  };

  app.post('/api/ai/tts', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY absente.',
        code: 'NO_API_KEY',
      });
      return;
    }

    const { text, speaker, mood } = req.body ?? {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Texte à synthétiser manquant.' });
      return;
    }

    const cleanText = text.replace(/[«»]/g, '').trim().slice(0, 650);
    if (!cleanText) {
      res.status(400).json({ error: 'Texte vide.' });
      return;
    }

    const speakerKey = typeof speaker === 'string' ? speaker : 'delcourt';
    const moodKey = typeof mood === 'string' ? mood : 'neutral';
    const profile = TTS_VOICE_BY_SPEAKER[speakerKey] ?? TTS_VOICE_BY_SPEAKER.delcourt;
    const cacheKey = `${speakerKey}:${moodKey}:${cleanText}`;

    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav' });
      return;
    }

    const moodHint =
      moodKey === 'accusatory'
        ? 'Ton ferme, pressant et accusateur.'
        : moodKey === 'skeptical'
        ? 'Ton sceptique et suspicieux.'
        : moodKey === 'guarded'
        ? 'Ton sur la défensive et sec.'
        : moodKey === 'empathetic'
        ? 'Ton plus bas, confidentiel et attentif.'
        : 'Ton calme et naturel.';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: `${profile.style} ${moodHint}`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: profile.voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Aucune donnée audio renvoyée par Gemini TTS.' });
        return;
      }

      if (ttsCache.size >= 40) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, base64Audio);

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur Gemini TTS';
      res.status(502).json({ error: message, code: 'GEMINI_TTS_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur Le Faux Alibi actif sur http://0.0.0.0:${PORT}`);
  });
}

startServer();
