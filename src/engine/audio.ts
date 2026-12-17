export type BgmMode = 'silent' | 'title' | 'explore' | 'boss' | 'paused';

interface BgmTrack {
  bpm: number;
  steps: number; // 16th-note steps
  leadWave: OscillatorType;
  leadGain: number;
  arpWave: OscillatorType;
  arpGain: number;
  bassGain: number;
  drumGain: number;
  lead: number[]; // MIDI note numbers (0 = rest, -1 = sustain previous)
  arp: number[];
  bass: number[];
  drums: number[]; // 0=none, 1=kick, 2=snare, 3=hat, 4=kick+hat
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Track 1: "Sky Sanctuary" — Title Screen (96 BPM, airy mystical D Dorian / F Lydian)
// prettier-ignore
const TITLE_TRACK: BgmTrack = {
  bpm: 96,
  steps: 64,
  leadWave: 'triangle',
  leadGain: 0.14,
  arpWave: 'sine',
  arpGain: 0.08,
  bassGain: 0.15,
  drumGain: 0.04,
  lead: [
    // Bar 1 (Dm9)
    74, -1, 76, -1, 77, -1, -1, -1, 81, -1, 79, -1, 76, -1, -1, -1,
    // Bar 2 (BbMaj7)
    74, -1, 72, -1, 74, -1, 77, -1, 76, -1, -1, -1, -1, -1, 0, 0,
    // Bar 3 (Gm7 -> C)
    79, -1, 81, -1, 82, -1, -1, -1, 84, -1, 81, -1, 79, -1, 76, -1,
    // Bar 4 (Am7 -> Dm)
    77, -1, 76, -1, 74, -1, 72, -1, 74, -1, -1, -1, -1, -1, 0, 0,
  ],
  arp: [
    62, 0, 69, 0, 72, 0, 69, 0, 65, 0, 69, 0, 72, 0, 69, 0,
    58, 0, 65, 0, 69, 0, 65, 0, 62, 0, 65, 0, 69, 0, 65, 0,
    55, 0, 62, 0, 67, 0, 62, 0, 60, 0, 67, 0, 72, 0, 67, 0,
    57, 0, 64, 0, 69, 0, 64, 0, 62, 0, 69, 0, 74, 0, 69, 0,
  ],
  bass: [
    38, -1, -1, -1, -1, -1, -1, -1, 45, -1, -1, -1, -1, -1, 0, 0,
    34, -1, -1, -1, -1, -1, -1, -1, 41, -1, -1, -1, -1, -1, 0, 0,
    43, -1, -1, -1, -1, -1, -1, -1, 36, -1, -1, -1, -1, -1, 0, 0,
    45, -1, -1, -1, -1, -1, -1, -1, 38, -1, -1, -1, -1, -1, 0, 0,
  ],
  drums: [
    1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0, 3, 0, 3, 0,
    1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0,
    1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0, 3, 0, 3, 0,
    1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 0,
  ],
};

// Track 2: "Across the Floating Ruins" — Exploration (128 BPM, uplifting 16-bit sky adventure in Dm/F)
// prettier-ignore
const EXPLORE_TRACK: BgmTrack = {
  bpm: 128,
  steps: 64,
  leadWave: 'square',
  leadGain: 0.085,
  arpWave: 'triangle',
  arpGain: 0.085,
  bassGain: 0.16,
  drumGain: 0.08,
  lead: [
    // Bar 1 (Dm)
    74, 0, 74, 76, 77, -1, 81, -1, 79, -1, 77, 0, 76, -1, 72, 0,
    // Bar 2 (Bb -> C)
    74, -1, 70, 0, 72, -1, 74, -1, 76, -1, 79, -1, 76, -1, 0, 0,
    // Bar 3 (F -> C/E)
    81, 0, 81, 84, 86, -1, 84, -1, 81, -1, 79, 0, 76, -1, 72, 0,
    // Bar 4 (Gm -> A7)
    74, -1, 77, -1, 76, -1, 74, 0, 73, -1, -1, -1, 76, -1, 0, 0,
  ],
  arp: [
    62, 65, 69, 65, 62, 65, 69, 65, 62, 65, 69, 65, 62, 65, 69, 65,
    58, 62, 65, 62, 58, 62, 65, 62, 60, 64, 67, 64, 60, 64, 67, 64,
    65, 69, 72, 69, 65, 69, 72, 69, 60, 64, 67, 64, 60, 64, 67, 64,
    55, 58, 62, 58, 55, 58, 62, 58, 57, 61, 64, 61, 57, 64, 69, 64,
  ],
  bass: [
    38, 0, 50, 0, 38, 0, 50, 0, 38, 0, 50, 0, 38, 0, 45, 0,
    34, 0, 46, 0, 34, 0, 46, 0, 36, 0, 48, 0, 36, 0, 43, 0,
    41, 0, 53, 0, 41, 0, 53, 0, 40, 0, 52, 0, 36, 0, 48, 0,
    43, 0, 55, 0, 43, 0, 55, 0, 45, 0, 57, 0, 45, 0, 40, 0,
  ],
  drums: [
    4, 0, 3, 0, 2, 0, 3, 0, 4, 0, 3, 0, 2, 0, 3, 3,
    4, 0, 3, 0, 2, 0, 3, 0, 4, 0, 1, 0, 2, 0, 2, 3,
    4, 0, 3, 0, 2, 0, 3, 0, 4, 0, 3, 0, 2, 0, 3, 3,
    4, 0, 3, 0, 2, 0, 3, 0, 4, 1, 2, 0, 2, 2, 3, 0,
  ],
};

// Track 3: "Awakened Stone Golem" — Boss Fight (148 BPM, urgent E Phrygian / E minor)
// prettier-ignore
const BOSS_TRACK: BgmTrack = {
  bpm: 148,
  steps: 64,
  leadWave: 'sawtooth',
  leadGain: 0.075,
  arpWave: 'square',
  arpGain: 0.06,
  bassGain: 0.18,
  drumGain: 0.1,
  lead: [
    // Bar 1 (Em driving riff)
    76, 0, 76, 77, 79, -1, 76, 0, 83, -1, 82, -1, 79, 0, 77, 0,
    // Bar 2 (F Phrygian tension)
    76, 0, 77, 0, 79, -1, 81, -1, 83, -1, -1, -1, 79, 0, 76, 0,
    // Bar 3 (C -> D ascent)
    84, 0, 84, 83, 81, -1, 79, 0, 86, -1, 84, -1, 83, -1, 81, 0,
    // Bar 4 (B7 -> Em turnaround)
    83, -1, 81, -1, 79, -1, 78, 0, 75, -1, -1, -1, 79, -1, 83, 0,
  ],
  arp: [
    64, 67, 71, 67, 64, 67, 71, 67, 64, 67, 71, 67, 64, 67, 71, 67,
    65, 69, 72, 69, 65, 69, 72, 69, 64, 67, 71, 67, 64, 67, 71, 67,
    60, 64, 67, 64, 62, 66, 69, 66, 60, 64, 67, 64, 62, 66, 69, 66,
    59, 63, 66, 63, 59, 63, 66, 63, 59, 63, 66, 71, 66, 63, 59, 0,
  ],
  bass: [
    40, 40, 52, 40, 40, 40, 52, 40, 40, 40, 52, 40, 40, 40, 43, 0,
    41, 41, 53, 41, 41, 41, 53, 41, 40, 40, 52, 40, 40, 40, 47, 0,
    36, 36, 48, 36, 38, 38, 50, 38, 36, 36, 48, 36, 38, 38, 50, 38,
    35, 35, 47, 35, 35, 35, 47, 35, 35, 47, 35, 47, 35, 0, 38, 0,
  ],
  drums: [
    4, 0, 3, 1, 2, 0, 3, 0, 4, 1, 3, 0, 2, 0, 3, 2,
    4, 0, 3, 1, 2, 0, 3, 0, 4, 1, 3, 0, 2, 2, 1, 2,
    4, 0, 3, 1, 2, 0, 3, 0, 4, 1, 3, 0, 2, 0, 3, 2,
    4, 1, 2, 1, 4, 0, 2, 3, 1, 1, 2, 2, 1, 2, 2, 2,
  ],
};

const TRACKS: Record<'title' | 'explore' | 'boss', BgmTrack> = {
  title: TITLE_TRACK,
  explore: EXPLORE_TRACK,
  boss: BOSS_TRACK,
};

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private bgmMuted = false;

  private requestedMode: BgmMode = 'silent';
  private activeTrackKey: 'title' | 'explore' | 'boss' | null = null;
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (!allowWhenMuted && this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.ctx && !this.bgmGain) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.getTargetBgmVolume(), this.ctx.currentTime);
      this.bgmGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getTargetBgmVolume(): number {
    if (this.muted || this.bgmMuted || this.requestedMode === 'silent') return 0;
    if (this.requestedMode === 'paused') return 0.14;
    return 0.42;
  }

  private syncBgmVolume() {
    if (!this.ctx || !this.bgmGain) return;
    const target = this.getTargetBgmVolume();
    this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  public unlock() {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        this.syncBgmVolume();
        if (this.activeTrackKey && this.schedulerId === null && !this.muted && !this.bgmMuted) {
          this.startScheduler();
        }
      });
    } else if (this.activeTrackKey && this.schedulerId === null && !this.muted && !this.bgmMuted) {
      this.startScheduler();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncBgmVolume();
    if (muted) {
      this.stopScheduler();
    } else if (this.activeTrackKey && this.requestedMode !== 'silent' && this.requestedMode !== 'paused' && !this.bgmMuted) {
      this.startScheduler();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBgmMuted(bgmMuted: boolean) {
    this.bgmMuted = bgmMuted;
    this.syncBgmVolume();
    if (bgmMuted) {
      this.stopScheduler();
    } else if (this.activeTrackKey && this.requestedMode !== 'silent' && this.requestedMode !== 'paused' && !this.muted) {
      this.startScheduler();
    }
  }

  public isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  public setBgmMode(mode: BgmMode) {
    if (this.requestedMode === mode) return;
    this.requestedMode = mode;

    if (mode === 'silent') {
      this.activeTrackKey = null;
      this.syncBgmVolume();
      this.stopScheduler();
      return;
    }

    if (mode === 'paused') {
      this.syncBgmVolume();
      this.stopScheduler();
      return;
    }

    const trackChanged = this.activeTrackKey !== mode;
    this.activeTrackKey = mode;
    if (trackChanged) {
      this.stepIndex = 0;
    }

    this.ensureContext(true);
    this.syncBgmVolume();
    if (!this.muted && !this.bgmMuted) {
      this.startScheduler();
    }
  }

  private startScheduler() {
    const ctx = this.ensureContext(true);
    if (!ctx || !this.activeTrackKey) return;
    if (this.schedulerId !== null) return;

    this.nextStepTime = Math.max(ctx.currentTime + 0.04, this.nextStepTime);
    this.schedulerId = window.setInterval(() => {
      this.scheduleAhead();
    }, 45);
    this.scheduleAhead();
  }

  private stopScheduler() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead() {
    if (!this.ctx || !this.bgmGain || !this.activeTrackKey) return;
    if (this.ctx.state !== 'running' || this.muted || this.bgmMuted) return;
    if (this.requestedMode === 'silent' || this.requestedMode === 'paused') return;

    const track = TRACKS[this.activeTrackKey];
    const stepDur = 60 / track.bpm / 4; // 16th note duration in seconds

    // Recover gracefully if tab was backgrounded
    if (this.nextStepTime < this.ctx.currentTime - 0.2) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < this.ctx.currentTime + 0.16) {
      this.playTrackStep(track, this.stepIndex, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % track.steps;
    }
  }

  private playTrackStep(track: BgmTrack, idx: number, when: number, stepDur: number) {
    const ctx = this.ctx;
    const dest = this.bgmGain;
    if (!ctx || !dest) return;

    // 1. Lead melody (supports sustain markers `-1`)
    const leadNote = track.lead[idx];
    if (leadNote > 0) {
      let sustainSteps = 1;
      for (let s = 1; s < 8; s++) {
        if (track.lead[(idx + s) % track.steps] === -1) {
          sustainSteps++;
        } else {
          break;
        }
      }
      const dur = sustainSteps * stepDur * 0.94;
      this.triggerBgmNote(ctx, dest, leadNote, when, dur, track.leadWave, track.leadGain, 0.008);
    }

    // 2. Harmony arpeggio
    const arpNote = track.arp[idx];
    if (arpNote > 0) {
      this.triggerBgmNote(ctx, dest, arpNote, when, stepDur * 0.78, track.arpWave, track.arpGain, 0.005);
    }

    // 3. Bassline (supports sustain `-1`)
    const bassNote = track.bass[idx];
    if (bassNote > 0) {
      let sustainSteps = 1;
      for (let s = 1; s < 8; s++) {
        if (track.bass[(idx + s) % track.steps] === -1) {
          sustainSteps++;
        } else {
          break;
        }
      }
      const dur = sustainSteps * stepDur * 0.9;
      this.triggerBgmNote(ctx, dest, bassNote, when, dur, 'triangle', track.bassGain, 0.006);
    }

    // 4. Retro percussion
    const drum = track.drums[idx];
    if (drum > 0 && track.drumGain > 0) {
      if (drum === 1 || drum === 4) {
        this.triggerKick(ctx, dest, when, track.drumGain);
      }
      if (drum === 2) {
        this.triggerSnare(ctx, dest, when, track.drumGain * 0.85);
      }
      if (drum === 3 || drum === 4) {
        this.triggerHiHat(ctx, dest, when, track.drumGain * 0.48);
      }
    }
  }

  private triggerBgmNote(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    when: number,
    dur: number,
    type: OscillatorType,
    peakGain: number,
    attack: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(peakGain, when + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peakGain * 0.65), when + dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private triggerKick(ctx: AudioContext, dest: AudioNode, when: number, level: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.09);
    gain.gain.setValueAtTime(level * 1.4, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.1);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + 0.11);
  }

  private triggerSnare(ctx: AudioContext, dest: AudioNode, when: number, level: number) {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, when);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(when);
    noise.stop(when + 0.1);
  }

  private triggerHiHat(ctx: AudioContext, dest: AudioNode, when: number, level: number) {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6200, when);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.038);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(when);
    noise.stop(when + 0.045);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.13);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLand() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playStep() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.035);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playFireball() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.17);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.19);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playCollect(isRune = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isRune ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playCheckpoint() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    melody.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }
}

export const gameAudio = new RetroAudioEngine();
