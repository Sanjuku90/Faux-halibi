import { SceneLocation } from '../engine/types';

type FootstepSurface = 'wood' | 'tile' | 'wet';
type DoorStyle = 'heavy_metal' | 'wooden' | 'car_door';

class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private userMuted = false;
  private hasUserGesture = false;
  private currentLocation: SceneLocation = 'apartment';

  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  public isEnabled(): boolean {
    return this.enabled && !this.userMuted;
  }

  public unlockIfEnabled() {
    this.hasUserGesture = true;
    if (this.userMuted) return;
    this.enabled = true;
    this.ensureContext();
    if (!this.humOsc && !this.rainNode) {
      this.startAmbienceForLocation(this.currentLocation);
    }
  }

  public toggle(): boolean {
    if (this.isEnabled()) {
      this.userMuted = true;
      this.enabled = false;
      this.stopAmbience();
    } else {
      this.hasUserGesture = true;
      this.userMuted = false;
      this.enabled = true;
      this.ensureContext();
      this.startAmbienceForLocation(this.currentLocation);
    }
    return this.isEnabled();
  }

  public setLocationAmbience(location: SceneLocation) {
    const sameLocation = this.currentLocation === location;
    this.currentLocation = location;
    if (!this.isEnabled() || !this.hasUserGesture) return;
    if (sameLocation && (this.humOsc || this.rainNode)) return;
    this.ensureContext();
    if (!this.ctx) return;
    this.startAmbienceForLocation(location);
  }

  private getOutputNode(): AudioNode | null {
    return this.masterGain ?? this.ctx?.destination ?? null;
  }

  private unlockedBufferPlayed = false;

  private ensureContext() {
    if (!this.hasUserGesture) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.15;

        const master = this.ctx.createGain();
        master.gain.value = 0.9;
        master.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.masterGain = master;
      }
    }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.unlockedBufferPlayed) {
        try {
          const silent = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
          this.unlockedBufferPlayed = true;
        } catch {
          // ignore
        }
      }
    }
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * durationSec));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startAmbienceForLocation(location: SceneLocation) {
    if (!this.ctx || !this.isEnabled()) return;
    this.stopAmbience();

    const isPolice =
      location === 'interrogation_room' ||
      location === 'confrontation_room' ||
      location === 'police_lobby';
    const isRainy =
      location === 'street_car' || location === 'apartment' || location === 'art_gallery';
    const isReserveHum = location === 'gallery_reserve';

    const out = this.getOutputNode();
    if (!out) return;

    const now = this.ctx.currentTime;

    if (isPolice || isReserveHum) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = isReserveHum ? 'triangle' : 'sine';
      osc.frequency.value = isReserveHum ? 96 : location === 'police_lobby' ? 62 : 58;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      const targetHumGain = isReserveHum
        ? 0.028
        : location === 'confrontation_room'
        ? 0.036
        : 0.028;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetHumGain, now + 0.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      this.humOsc = osc;
      this.humGain = gain;
    }

    if (isRainy) {
      const noiseBuf = this.createNoiseBuffer(2.0);
      if (!noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value =
        location === 'street_car' ? 920 : location === 'art_gallery' ? 520 : 640;
      filter.Q.value = 0.65;

      const targetRainGain =
        location === 'street_car' ? 0.065 : location === 'art_gallery' ? 0.032 : 0.04;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetRainGain, now + 0.5);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      this.rainNode = src;
      this.rainGain = gain;
    }
  }

  private stopAmbience() {
    if (this.humOsc) {
      try {
        this.humOsc.stop();
        this.humOsc.disconnect();
      } catch {
        // ignore
      }
      this.humOsc = null;
    }
    if (this.humGain) {
      this.humGain.disconnect();
      this.humGain = null;
    }
    if (this.rainNode) {
      try {
        this.rainNode.stop();
        this.rainNode.disconnect();
      } catch {
        // ignore
      }
      this.rainNode = null;
    }
    if (this.rainGain) {
      this.rainGain.disconnect();
      this.rainGain = null;
    }
  }

  private scheduleFootstep(offsetSec: number, surface: FootstepSurface, volume = 0.08) {
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;
    const t = this.ctx.currentTime + offsetSec;

    // Heel thud
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    const startFreq = surface === 'tile' ? 145 : surface === 'wet' ? 115 : 102;
    const endFreq = surface === 'tile' ? 52 : 38;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.075);

    oscGain.gain.setValueAtTime(0.0001, t);
    oscGain.gain.linearRampToValueAtTime(volume, t + 0.006);
    oscGain.gain.exponentialRampToValueAtTime(0.0005, t + (surface === 'tile' ? 0.14 : 0.095));

    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(t);
    osc.stop(t + 0.16);

    // Surface scuff / grit transient
    const buf = this.createNoiseBuffer(0.09);
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = surface === 'tile' ? 1650 : surface === 'wet' ? 2350 : 900;
      filter.Q.value = surface === 'wet' ? 1.1 : 1.8;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(volume * (surface === 'wet' ? 0.65 : 0.42), t);
      nGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.085);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(t);
      noise.stop(t + 0.09);
    }
  }

  private scheduleDoor(offsetSec: number, style: DoorStyle) {
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;
    const t = this.ctx.currentTime + offsetSec;

    if (style === 'heavy_metal') {
      // Metallic handle latch click
      const latchOsc = this.ctx.createOscillator();
      const latchGain = this.ctx.createGain();
      latchOsc.type = 'triangle';
      latchOsc.frequency.setValueAtTime(1650, t);
      latchOsc.frequency.exponentialRampToValueAtTime(520, t + 0.035);
      latchGain.gain.setValueAtTime(0.08, t);
      latchGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.04);
      latchOsc.connect(latchGain);
      latchGain.connect(out);
      latchOsc.start(t);
      latchOsc.stop(t + 0.045);

      // Heavy damped door seal thud
      const thudT = t + 0.11;
      const thudOsc = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(98, thudT);
      thudOsc.frequency.exponentialRampToValueAtTime(34, thudT + 0.18);
      thudGain.gain.setValueAtTime(0.18, thudT);
      thudGain.gain.exponentialRampToValueAtTime(0.0008, thudT + 0.22);
      thudOsc.connect(thudGain);
      thudGain.connect(out);
      thudOsc.start(thudT);
      thudOsc.stop(thudT + 0.24);
    } else if (style === 'car_door') {
      // Airtight rubberized cabin thump
      const thudOsc = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(118, t);
      thudOsc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      thudGain.gain.setValueAtTime(0.18, t);
      thudGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      thudOsc.connect(thudGain);
      thudGain.connect(out);
      thudOsc.start(t);
      thudOsc.stop(t + 0.17);

      // Faint dashboard chime ping
      const chimeT = t + 0.36;
      const chime = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(880, chimeT);
      chimeGain.gain.setValueAtTime(0.04, chimeT);
      chimeGain.gain.exponentialRampToValueAtTime(0.0005, chimeT + 0.32);
      chime.connect(chimeGain);
      chimeGain.connect(out);
      chime.start(chimeT);
      chime.stop(chimeT + 0.34);
    } else {
      // Wooden door creak + soft latch
      const creak = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const cGain = this.ctx.createGain();
      creak.type = 'sawtooth';
      creak.frequency.setValueAtTime(195, t);
      creak.frequency.linearRampToValueAtTime(248, t + 0.22);
      filter.type = 'bandpass';
      filter.frequency.value = 540;
      filter.Q.value = 4.5;
      cGain.gain.setValueAtTime(0.0005, t);
      cGain.gain.linearRampToValueAtTime(0.04, t + 0.06);
      cGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.25);
      creak.connect(filter);
      filter.connect(cGain);
      cGain.connect(out);
      creak.start(t);
      creak.stop(t + 0.26);

      const latchT = t + 0.26;
      const latch = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      latch.type = 'triangle';
      latch.frequency.setValueAtTime(150, latchT);
      latch.frequency.exponentialRampToValueAtTime(52, latchT + 0.08);
      lGain.gain.setValueAtTime(0.12, latchT);
      lGain.gain.exponentialRampToValueAtTime(0.0008, latchT + 0.09);
      latch.connect(lGain);
      lGain.connect(out);
      latch.start(latchT);
      latch.stop(latchT + 0.1);
    }
  }

  private scheduleMicCrackle(offsetSec: number, withRadioSquelch = false) {
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;
    const t = this.ctx.currentTime + offsetSec;

    // Mechanical mic switch pop
    const pop = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(160, t);
    pop.frequency.exponentialRampToValueAtTime(48, t + 0.045);
    popGain.gain.setValueAtTime(0.11, t);
    popGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
    pop.connect(popGain);
    popGain.connect(out);
    pop.start(t);
    pop.stop(t + 0.06);

    // Filtered crackle burst + subtle magnetic static
    const buf = this.createNoiseBuffer(0.28);
    if (buf) {
      const data = buf.getChannelData(0);
      // Sparse crackle spikes for realistic mic static texture
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() > 0.92 ? (Math.random() * 2 - 1) : data[i] * 0.22;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = withRadioSquelch ? 2100 : 1450;
      bandpass.Q.value = 1.6;

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.07, t + 0.015);
      sGain.gain.exponentialRampToValueAtTime(0.0006, t + 0.28);

      src.connect(bandpass);
      bandpass.connect(sGain);
      sGain.connect(out);
      src.start(t + 0.015);
      src.stop(t + 0.29);
    }
  }

  public playTransitionSfx(location: SceneLocation) {
    if (!this.isEnabled() || !this.hasUserGesture) return;
    this.ensureContext();
    if (!this.ctx) return;

    switch (location) {
      case 'interrogation_room':
        this.scheduleFootstep(0.06, 'tile', 0.075);
        this.scheduleFootstep(0.42, 'tile', 0.065);
        this.scheduleDoor(0.74, 'heavy_metal');
        this.scheduleMicCrackle(1.22, false);
        break;
      case 'confrontation_room':
        this.scheduleFootstep(0.05, 'tile', 0.07);
        this.scheduleFootstep(0.34, 'tile', 0.06);
        this.scheduleFootstep(0.52, 'tile', 0.065);
        this.scheduleDoor(0.82, 'heavy_metal');
        this.scheduleMicCrackle(1.25, false);
        break;
      case 'police_lobby':
        this.scheduleFootstep(0.05, 'tile', 0.07);
        this.scheduleFootstep(0.36, 'tile', 0.07);
        this.scheduleFootstep(0.66, 'tile', 0.055);
        this.scheduleDoor(0.88, 'heavy_metal');
        this.scheduleMicCrackle(1.22, true);
        break;
      case 'street_car':
        this.scheduleFootstep(0.06, 'wet', 0.07);
        this.scheduleFootstep(0.42, 'wet', 0.065);
        this.scheduleDoor(0.78, 'car_door');
        break;
      case 'art_gallery':
        this.scheduleFootstep(0.06, 'wood', 0.07);
        this.scheduleFootstep(0.38, 'wood', 0.062);
        this.scheduleFootstep(0.7, 'wood', 0.055);
        this.scheduleMicCrackle(1.02, true);
        break;
      case 'gallery_reserve':
        this.scheduleFootstep(0.05, 'tile', 0.072);
        this.scheduleFootstep(0.4, 'tile', 0.065);
        this.scheduleDoor(0.72, 'heavy_metal');
        break;
      case 'vasseur_apartment':
        this.scheduleFootstep(0.08, 'wood', 0.07);
        this.scheduleFootstep(0.54, 'wood', 0.065);
        this.scheduleDoor(0.92, 'wooden');
        break;
      case 'apartment':
      default:
        this.scheduleFootstep(0.06, 'wood', 0.065);
        this.scheduleFootstep(0.46, 'wood', 0.055);
        this.scheduleDoor(0.82, 'wooden');
        break;
    }
  }

  public playTapeClick() {
    if (!this.isEnabled()) return;
    this.ensureContext();
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playEvidenceSlap() {
    if (!this.isEnabled()) return;
    this.ensureContext();
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playContradictionSting() {
    if (!this.isEnabled()) return;
    this.ensureContext();
    const out = this.getOutputNode();
    if (!this.ctx || !out) return;

    const now = this.ctx.currentTime;
    [110, 116.5].forEach((freq) => {
      if (!this.ctx || !out) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.62);
    });
  }

  public dispose() {
    this.stopAmbience();
    this.masterGain = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const proceduralAudio = new ProceduralAudio();
