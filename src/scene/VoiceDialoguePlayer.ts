import { CharacterId, ExpressionMood } from '../engine/types';

interface SpeakRequest {
  text: string;
  speaker: CharacterId;
  mood: ExpressionMood;
  aiAvailable: boolean;
  onSpeakingChange: (speaking: boolean) => void;
}

const CHARACTER_SPEECH_TUNING: Record<
  CharacterId,
  { pitch: number; rate: number; baseHz: number; preferFemale?: boolean }
> = {
  delcourt: { pitch: 0.84, rate: 0.96, baseHz: 126, preferFemale: false },
  sophie: { pitch: 1.16, rate: 1.0, baseHz: 222, preferFemale: true },
  marc: { pitch: 0.98, rate: 1.07, baseHz: 174, preferFemale: false },
  agent: { pitch: 0.9, rate: 1.0, baseHz: 146, preferFemale: false },
  narrator: { pitch: 0.94, rate: 1.02, baseHz: 158, preferFemale: false },
  phone: { pitch: 1.02, rate: 1.04, baseHz: 290, preferFemale: false },
  player: { pitch: 1.0, rate: 1.0, baseHz: 170, preferFemale: false },
};

class VoiceDialoguePlayer {
  private enabled = true;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private contextUnlocked = false;
  private hasUserGesture = false;
  private speechPrimed = false;

  private activeSource: AudioBufferSourceNode | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private abortController: AbortController | null = null;

  private audioBufferCache = new Map<string, ArrayBuffer>();
  private speakSeq = 0;
  private lastCallback: ((speaking: boolean) => void) | null = null;

  private speakDelayTimer: number | null = null;
  private watchdogTimer: number | null = null;
  private cadenceEndTimer: number | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerAttached = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stop();
    } else {
      this.unlock();
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * Must be called synchronously inside user interactions (pointerdown, click, keydown)
   * so Web Audio and SpeechSynthesis remain unlocked for subsequent narrative beats.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.hasUserGesture = true;

    this.ensureContext();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.contextUnlocked) {
        try {
          const silent = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
          this.contextUnlocked = true;
        } catch {
          // ignore
        }
      }
    }

    if ('speechSynthesis' in window) {
      this.attachVoicesListener();
      if (!this.speechPrimed) {
        this.speechPrimed = true;
        try {
          this.cachedVoices = window.speechSynthesis.getVoices();
          window.speechSynthesis.resume();
        } catch {
          // ignore
        }
      }
    }
  }

  private attachVoicesListener(): void {
    if (
      this.voicesListenerAttached ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    this.voicesListenerAttached = true;
    const synth = window.speechSynthesis;
    try {
      this.cachedVoices = synth.getVoices();
      synth.addEventListener?.('voiceschanged', () => {
        try {
          this.cachedVoices = synth.getVoices();
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.hasUserGesture) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 16;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.14;

        const gain = this.ctx.createGain();
        gain.gain.value = 0.95;
        gain.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.masterGain = gain;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private clearTimersAndFallbackNodes(): void {
    if (this.speakDelayTimer !== null) {
      window.clearTimeout(this.speakDelayTimer);
      this.speakDelayTimer = null;
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.cadenceEndTimer !== null) {
      window.clearTimeout(this.cadenceEndTimer);
      this.cadenceEndTimer = null;
    }
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeOscillators = [];
  }

  public stop(): void {
    this.speakSeq++;
    this.clearTimersAndFallbackNodes();

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    if (this.activeUtterance) {
      this.activeUtterance.onstart = null;
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (this.lastCallback) {
      this.lastCallback(false);
      this.lastCallback = null;
    }
  }

  public async speak(req: SpeakRequest): Promise<void> {
    this.stop();
    if (!this.enabled || !this.hasUserGesture) return;

    const clean = req.text.replace(/[«»]/g, '').trim();
    if (!clean || req.speaker === 'player') return;

    const seq = ++this.speakSeq;
    this.lastCallback = req.onSpeakingChange;

    const cacheKey = `${req.speaker}:${req.mood}:${clean}`;
    const cachedBuffer = this.audioBufferCache.get(cacheKey);
    if (cachedBuffer) {
      const ok = await this.playAudioBytes(cachedBuffer, seq, req.onSpeakingChange);
      if (ok || seq !== this.speakSeq || !this.enabled) return;
    }

    if (req.aiAvailable) {
      try {
        this.abortController = new AbortController();
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: clean,
            speaker: req.speaker,
            mood: req.mood,
          }),
          signal: this.abortController.signal,
        });

        if (seq !== this.speakSeq || !this.enabled) return;

        if (res.ok) {
          const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
          if (data.audioBase64) {
            const binary = atob(data.audioBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            const rawBuffer = bytes.buffer;
            if (this.audioBufferCache.size >= 40) {
              const oldest = this.audioBufferCache.keys().next().value;
              if (oldest) this.audioBufferCache.delete(oldest);
            }
            this.audioBufferCache.set(cacheKey, rawBuffer);
            const ok = await this.playAudioBytes(
              rawBuffer,
              seq,
              req.onSpeakingChange,
              data.mimeType || 'audio/wav',
            );
            if (ok || seq !== this.speakSeq || !this.enabled) return;
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        // Fall through cleanly to browser SpeechSynthesis
      }
    }

    if (seq !== this.speakSeq || !this.enabled) return;
    this.speakWithBrowserSynthesis(clean, req.speaker, req.mood, seq, req.onSpeakingChange);
  }

  private async playAudioBytes(
    rawBuffer: ArrayBuffer,
    seq: number,
    onSpeakingChange: (speaking: boolean) => void,
    mimeType = 'audio/wav',
  ): Promise<boolean> {
    if (seq !== this.speakSeq || !this.enabled) return false;

    // Prefer decoding via already-unlocked Web AudioContext so async beat transitions
    // never fail HTMLAudio autoplay checks.
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
        if (seq !== this.speakSeq || !this.enabled) return true;

        const src = ctx.createBufferSource();
        src.buffer = decoded;
        src.connect(this.masterGain);
        this.activeSource = src;

        onSpeakingChange(true);
        src.onended = () => {
          if (this.activeSource === src) this.activeSource = null;
          if (seq === this.speakSeq) onSpeakingChange(false);
        };
        src.start(0);
        return true;
      } catch {
        // Fallback to HTMLAudioElement below
      }
    }

    if (seq !== this.speakSeq || !this.enabled) return false;
    const blob = new Blob([rawBuffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    this.currentAudio = audio;

    audio.onplay = () => {
      if (seq === this.speakSeq) onSpeakingChange(true);
    };
    audio.onended = () => {
      URL.revokeObjectURL(url);
      if (seq === this.speakSeq) onSpeakingChange(false);
      if (this.currentAudio === audio) this.currentAudio = null;
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      if (seq === this.speakSeq) onSpeakingChange(false);
      if (this.currentAudio === audio) this.currentAudio = null;
    };

    try {
      await audio.play();
      return true;
    } catch {
      URL.revokeObjectURL(url);
      if (this.currentAudio === audio) this.currentAudio = null;
      return false;
    }
  }

  private speakWithBrowserSynthesis(
    text: string,
    speaker: CharacterId,
    mood: ExpressionMood,
    seq: number,
    onSpeakingChange: (speaking: boolean) => void,
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.playProceduralVoiceCadence(text, speaker, mood, seq, onSpeakingChange);
      return;
    }

    this.attachVoicesListener();
    const synth = window.speechSynthesis;
    const tuning = CHARACTER_SPEECH_TUNING[speaker] ?? CHARACTER_SPEECH_TUNING.delcourt;
    const moodRateOffset =
      mood === 'accusatory' ? 0.05 : mood === 'skeptical' ? -0.03 : 0;

    let started = false;
    let fallbackTriggered = false;

    const triggerFallback = () => {
      if (fallbackTriggered || started || seq !== this.speakSeq || !this.enabled) return;
      fallbackTriggered = true;
      if (this.watchdogTimer !== null) {
        window.clearTimeout(this.watchdogTimer);
        this.watchdogTimer = null;
      }
      if (this.activeUtterance) {
        this.activeUtterance.onstart = null;
        this.activeUtterance.onend = null;
        this.activeUtterance.onerror = null;
        this.activeUtterance = null;
      }
      try {
        synth.cancel();
      } catch {
        // ignore
      }
      this.playProceduralVoiceCadence(text, speaker, mood, seq, onSpeakingChange);
    };

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      utterance.volume = 1;
      utterance.pitch = tuning.pitch;
      utterance.rate = Math.max(0.84, Math.min(1.22, tuning.rate + moodRateOffset));

      const voices = synth.getVoices();
      const pool = voices.length > 0 ? voices : this.cachedVoices;
      const frenchVoices = pool.filter((v) => v.lang.toLowerCase().startsWith('fr'));

      if (frenchVoices.length > 0) {
        if (tuning.preferFemale) {
          const fem = frenchVoices.find((v) =>
            /amelie|audrey|celine|claire|denise|eloise|hortense|julie|lea|marie|sylvie|virginie|google français|female/i.test(
              v.name,
            ),
          );
          utterance.voice = fem ?? frenchVoices[0];
        } else {
          const male = frenchVoices.find((v) =>
            /antoine|daniel|henri|paul|thomas|nicolas|remi|alain|male/i.test(v.name),
          );
          utterance.voice = male ?? frenchVoices[0];
        }
      } else if (pool.length > 0) {
        const defaultVoice = pool.find((v) => v.default);
        if (defaultVoice) utterance.voice = defaultVoice;
      }

      // Keep strong reference on `this` to prevent V8 GC from dropping callbacks mid-speech.
      this.activeUtterance = utterance;

      utterance.onstart = () => {
        if (seq !== this.speakSeq) return;
        started = true;
        if (this.watchdogTimer !== null) {
          window.clearTimeout(this.watchdogTimer);
          this.watchdogTimer = null;
        }
        onSpeakingChange(true);
      };
      utterance.onend = () => {
        if (this.watchdogTimer !== null) {
          window.clearTimeout(this.watchdogTimer);
          this.watchdogTimer = null;
        }
        if (this.activeUtterance === utterance) this.activeUtterance = null;
        if (seq === this.speakSeq) onSpeakingChange(false);
      };
      utterance.onerror = () => {
        if (!started) {
          triggerFallback();
          return;
        }
        if (this.activeUtterance === utterance) this.activeUtterance = null;
        if (seq === this.speakSeq) onSpeakingChange(false);
      };

      const startSpeaking = () => {
        if (seq !== this.speakSeq || !this.enabled) return;
        try {
          synth.speak(utterance);
          synth.resume();
          // Watchdog: in sandboxed iframes or headless/Linux Chromium without TTS daemon,
          // SpeechSynthesis silently drops utterances without firing onstart/onerror.
          this.watchdogTimer = window.setTimeout(() => {
            if (!started && seq === this.speakSeq) {
              triggerFallback();
            }
          }, 320);
        } catch {
          triggerFallback();
        }
      };

      // Avoid Chromium's cancel()+speak() race condition that drops utterances silently.
      if (synth.speaking || synth.pending) {
        synth.cancel();
        this.speakDelayTimer = window.setTimeout(() => {
          this.speakDelayTimer = null;
          startSpeaking();
        }, 70);
      } else {
        startSpeaking();
      }
    } catch {
      triggerFallback();
    }
  }

  /**
   * Subtle, character-tuned vocal syllable cadence via Web Audio so spoken dialogue
   * and 3D lip-sync remain audible and expressive even when SpeechSynthesis is unavailable
   * or blocked by browser/iframe voice engines.
   */
  private playProceduralVoiceCadence(
    text: string,
    speaker: CharacterId,
    mood: ExpressionMood,
    seq: number,
    onSpeakingChange: (speaking: boolean) => void,
  ): void {
    const ctx = this.ensureContext();
    const out = this.masterGain ?? ctx?.destination;
    if (!ctx || !out || seq !== this.speakSeq || !this.enabled) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const tuning = CHARACTER_SPEECH_TUNING[speaker] ?? CHARACTER_SPEECH_TUNING.delcourt;
    const words = text
      .split(/\s+/)
      .map((w) => w.replace(/[^a-zA-ZÀ-ÿ0-9]/g, ''))
      .filter(Boolean);

    // Cap audible phrase cadence cleanly at 10–14 articulated syllables (~1.1s to ~2.8s)
    const syllableCount = Math.max(4, Math.min(14, Math.round(words.length * 1.15)));
    const isQuestion = text.trim().endsWith('?');
    const moodBias =
      mood === 'accusatory' ? 1.07 : mood === 'skeptical' ? 0.96 : mood === 'empathetic' ? 0.94 : 1.0;
    const baseHz = tuning.baseHz * moodBias;

    const now = ctx.currentTime + 0.02;
    let cursor = now;

    onSpeakingChange(true);

    for (let i = 0; i < syllableCount; i++) {
      const progress = syllableCount > 1 ? i / (syllableCount - 1) : 0;
      const wordHint = words[i % Math.max(1, words.length)] ?? 'aa';
      const sylDur = Math.max(0.085, Math.min(0.16, 0.08 + wordHint.length * 0.008)) / tuning.rate;
      const pause = i % 4 === 3 ? 0.065 : 0.028;

      // Natural spoken prosody curve: slight rise then fall, or upward inflection on questions
      const contour = isQuestion
        ? 0.97 + progress * 0.14
        : 1.04 - Math.sin(progress * Math.PI * 0.85) * 0.06 - progress * 0.09;
      const microVar = ((wordHint.charCodeAt(0) % 7) - 3) * 0.012;
      const f0 = Math.max(85, baseHz * (contour + microVar));

      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = speaker === 'phone' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f0, cursor);
      osc.frequency.linearRampToValueAtTime(f0 * (isQuestion && i === syllableCount - 1 ? 1.08 : 0.95), cursor + sylDur);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(f0 * 2.02, cursor);

      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(
        speaker === 'phone' ? 1450 : speaker === 'sophie' ? 880 : 620 + (i % 3) * 140,
        cursor,
      );
      formant.Q.value = speaker === 'phone' ? 2.4 : 1.35;

      const peak = speaker === 'narrator' ? 0.065 : 0.085;
      gain.gain.setValueAtTime(0.0001, cursor);
      gain.gain.linearRampToValueAtTime(peak, cursor + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0005, cursor + sylDur);

      osc.connect(formant);
      sub.connect(formant);
      formant.connect(gain);
      gain.connect(out);

      osc.start(cursor);
      sub.start(cursor);
      osc.stop(cursor + sylDur + 0.015);
      sub.stop(cursor + sylDur + 0.015);

      this.activeOscillators.push(osc, sub);
      cursor += sylDur + pause;
    }

    const totalMs = Math.max(350, Math.round((cursor - now) * 1000) + 40);
    this.cadenceEndTimer = window.setTimeout(() => {
      this.cadenceEndTimer = null;
      this.activeOscillators = [];
      if (seq === this.speakSeq) {
        onSpeakingChange(false);
      }
    }, totalMs);
  }

  public dispose(): void {
    this.stop();
    this.audioBufferCache.clear();
    this.masterGain = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const voiceDialoguePlayer = new VoiceDialoguePlayer();
