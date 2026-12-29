export type CumbiaLeadStyle =
  | 'accordion'
  | 'guitar'
  | 'villera'
  | 'marimba'
  | 'chicha'
  | 'brass';

export interface CumbiaSongDef {
  level: number;
  title: string;
  bpm: number;
  root: number;
  minor: boolean;
  leadStyle: CumbiaLeadStyle;
  // Each part has 4 bars of chord root offsets (in semitones) + 32 8th-note melody steps (or 64 16th-note steps)
  // Using 16th-note grid (16 steps per bar, 64 steps per 4-bar section) for authentic cumbia güiro & tumbao!
  parts: {
    chords: [number, number, number, number];
    // 64-step melody (16th notes across 4 bars); '.' = rest
    melody: string[];
  }[];
}

function makeCumbiaSong(
  level: number,
  title: string,
  bpm: number,
  root: number,
  minor: boolean,
  leadStyle: CumbiaLeadStyle,
  partAChords: [number, number, number, number],
  partAMelody: string,
  partBChords: [number, number, number, number],
  partBMelody: string
): CumbiaSongDef {
  return {
    level,
    title,
    bpm,
    root,
    minor,
    leadStyle,
    parts: [
      { chords: partAChords, melody: partAMelody.trim().split(/\s+/) },
      { chords: partBChords, melody: partBMelody.trim().split(/\s+/) },
    ],
  };
}

/**
 * 6 Distinct Original Cumbia Songs (16th-note resolution: 16 steps/bar × 4 bars = 64 steps/part).
 * Each level features its own cumbia subgenre, key, tempo, chord progression, lead voice, and melody.
 */
export const CUMBIA_SONGS: CumbiaSongDef[] = [
  // Level 1: El Camino — Cumbia del Barrio (96 BPM, C Major, Classic Accordion Cumbia)
  makeCumbiaSong(
    1,
    'Cumbia del Barrio',
    96,
    60,
    false,
    'accordion',
    [0, 7, 7, 0],
    // Bar 1 (C): upbeat accordion riff | Bar 2 (G) | Bar 3 (G) | Bar 4 (C)
    '12 . 16 . 19 . 16 19 . . 16 . 12 . . . ' +
      '14 . 17 . 19 . 17 14 . . 11 . 7 . . . ' +
      '11 . 14 . 17 . 19 17 . . 14 . 11 . 14 . ' +
      '12 . . 16 19 . 16 . 12 . . . . . . .',
    [5, 0, 7, 0],
    '17 . 21 . 24 . 21 17 . . 21 . 17 . . . ' +
      '16 . 19 . 24 . 19 16 . . 19 . 16 . . . ' +
      '14 . 17 . 19 . 23 19 . . 17 . 14 . 11 . ' +
      '12 . 16 . 19 . 24 . 12 . . . . . . .'
  ),

  // Level 2: El Patio — Cumbia del Mate (92 BPM, D Minor, Cumbia Santafesina Plucked Guitar)
  makeCumbiaSong(
    2,
    'Cumbia del Mate',
    92,
    62,
    true,
    'guitar',
    [0, 10, 8, 7],
    '12 . 15 17 19 . 15 . 12 . 15 . 19 . . . ' +
      '10 . 14 15 17 . 14 . 10 . 14 . 17 . . . ' +
      '8 . 12 14 15 . 12 . 8 . 12 . 15 . . . ' +
      '11 . 14 . 17 . 14 11 . . 7 . . . . .',
    [5, 0, 7, 0],
    '17 . 20 19 17 . 15 . 17 . 20 . 17 . . . ' +
      '15 . 19 17 15 . 12 . 15 . 19 . 15 . . . ' +
      '14 . 17 15 14 . 11 . 14 . 17 . 19 . 17 . ' +
      '15 . 14 12 12 . . . . . . . . . . .'
  ),

  // Level 3: La Plaza — Cumbia de la Noche (100 BPM, A Minor, Cumbia Villera Synth Lead)
  makeCumbiaSong(
    3,
    'Cumbia de la Noche',
    100,
    57,
    true,
    'villera',
    [0, 8, 3, 7],
    '12 . . 15 19 . 15 . 19 20 19 . 15 . . . ' +
      '20 . . 19 15 . 12 . 15 . 20 . 19 . . . ' +
      '15 . . 19 22 . 19 . 15 . 19 . 22 . 19 . ' +
      '19 . 16 . 19 . 23 . 19 . . . . . . .',
    [5, 0, 8, 7],
    '17 . 20 . 24 . 20 17 . . 20 . 24 . . . ' +
      '19 . 24 . 27 . 24 19 . . 15 . 12 . . . ' +
      '20 . 19 . 15 . 12 . 15 . 19 . 20 . 19 . ' +
      '16 . 19 . 23 . 19 16 . . 12 . . . . .'
  ),

  // Level 4: La Playa — Cumbia Costeña (98 BPM, G Major, Tropical Marimba Cumbia)
  makeCumbiaSong(
    4,
    'Cumbia Costeña',
    98,
    67,
    false,
    'marimba',
    [0, 5, 7, 0],
    '12 16 19 . 21 . 19 16 . 12 . 16 19 . . . ' +
      '17 21 24 . 21 . 17 . 21 . 17 . 12 . . . ' +
      '14 19 23 . 21 . 19 . 14 . 19 . 23 . 21 . ' +
      '19 . 16 . 12 . 16 19 . . 12 . . . . .',
    [9, 5, 7, 0],
    '21 . 24 21 16 . 12 . 16 . 21 . 24 . . . ' +
      '17 . 21 17 12 . 17 . 21 . 24 . 21 . . . ' +
      '19 . 23 19 14 . 19 . 23 . 26 . 23 . 19 . ' +
      '24 . . 19 16 . 12 . . . . . . . . .'
  ),

  // Level 5: El Bosque — Cumbia Misteriosa (90 BPM, E Minor, Psychedelic Chicha Cumbia)
  makeCumbiaSong(
    5,
    'Cumbia Misteriosa',
    90,
    64,
    true,
    'chicha',
    [0, 3, 5, 7],
    '12 . 15 19 . 17 15 . 12 . . 10 12 . . . ' +
      '15 . 19 22 . 19 15 . 19 . . 15 12 . . . ' +
      '17 . 20 24 . 22 20 . 17 . . 15 17 . . . ' +
      '19 . 17 15 14 . 11 . 14 . 19 . 14 . . .',
    [8, 10, 0, 7],
    '20 . 24 20 15 . 20 . 24 . 20 . 15 . . . ' +
      '22 . 26 22 17 . 22 . 26 . 22 . 17 . . . ' +
      '24 . 19 15 12 . 15 . 19 . 24 . 19 . 15 . ' +
      '19 . 16 14 11 . 14 . 19 . . . . . . .'
  ),

  // Level 6: La Fiesta — Cumbia del Tortugón (106 BPM, F Major, Gran Fiesta Brass Cumbia)
  makeCumbiaSong(
    6,
    'Cumbia del Tortugón',
    106,
    65,
    false,
    'brass',
    [0, 5, 7, 0],
    '12 16 19 24 . 21 19 . 16 . 19 . 24 . . . ' +
      '17 21 24 29 . 24 21 . 17 . 21 . 24 . . . ' +
      '19 23 26 23 . 19 14 . 19 . 23 . 26 . 23 . ' +
      '24 . 21 . 19 . 16 12 . . 24 . . . . .',
    [5, 7, 4, 9],
    '24 . 21 17 21 . 24 . 29 . 24 . 21 . . . ' +
      '23 . 19 14 19 . 23 . 26 . 23 . 19 . . . ' +
      '23 . 19 16 19 . 23 . 19 . 16 . 12 . . . ' +
      '21 . 24 . 28 . 24 21 . . 16 . 12 . . .'
  ),
];

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  private ac: AudioContext | null = null;
  private bus: GainNode | null = null;
  private duckBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private nextTime = 0;
  private nextAmbienceTime = 0;
  private ambienceStep = 0;
  private activeTune = 0;
  private muted = false;
  private musicOn = true;
  private musicVolume = 0.78;
  private sfxVolume = 0.9;
  private ambienceEnabled = true;
  private level = 1;
  private isPlayingAudio = false;

  constructor(
    initialMuted: boolean,
    initialMusic: boolean,
    initialMusicVol = 0.78,
    initialSfxVol = 0.9,
    initialAmbience = true
  ) {
    this.muted = initialMuted;
    this.musicOn = initialMusic;
    this.musicVolume = Math.max(0, Math.min(1, initialMusicVol));
    this.sfxVolume = Math.max(0, Math.min(1, initialSfxVol));
    this.ambienceEnabled = initialAmbience;
  }

  init(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ac && AudioCtx) {
        this.ac = new AudioCtx();
      }
      if (this.ac && this.ac.state === 'suspended') {
        void this.ac.resume();
      }
      if (this.ac && !this.bus) {
        this.duckBus = this.ac.createGain();
        this.duckBus.gain.value = 1;
        this.duckBus.connect(this.ac.destination);

        this.bus = this.ac.createGain();
        this.bus.gain.value = 0;
        this.bus.connect(this.duckBus);

        this.sfxBus = this.ac.createGain();
        this.sfxBus.gain.value = this.muted ? 0 : this.sfxVolume;
        this.sfxBus.connect(this.ac.destination);

        this.ambienceBus = this.ac.createGain();
        this.ambienceBus.gain.value = 0;
        this.ambienceBus.connect(this.ac.destination);

        this.noise = this.createNoiseBuffer(this.ac);
      }
      this.syncBusGains();
      if (this.timer === null) {
        this.timer = window.setInterval(() => this.tickMusic(), 30);
      }
    } catch {
      // Ignore browser audio restrictions
    }
  }

  destroy(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ac) {
      void this.ac.close();
      this.ac = null;
      this.bus = null;
      this.duckBus = null;
      this.sfxBus = null;
      this.ambienceBus = null;
    }
  }

  setPreferences(
    muted: boolean,
    musicOn: boolean,
    musicVolume?: number,
    sfxVolume?: number,
    ambienceEnabled?: boolean
  ): void {
    this.muted = muted;
    this.musicOn = musicOn;
    if (musicVolume !== undefined) {
      this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    }
    if (sfxVolume !== undefined) {
      this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    }
    if (ambienceEnabled !== undefined) {
      this.ambienceEnabled = ambienceEnabled;
    }
    this.syncBusGains();
  }

  setPlaybackState(level: number, active: boolean): void {
    this.level = Math.max(1, Math.min(CUMBIA_SONGS.length, level));
    this.isPlayingAudio = active;
    this.syncBusGains();
  }

  private syncBusGains(): void {
    if (!this.ac || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    const musicActive =
      this.musicOn && !this.muted && !document.hidden && this.isPlayingAudio && this.musicVolume > 0.001;
    const targetMusic = musicActive ? 0.52 * this.musicVolume : 0;
    if (this.bus) {
      this.bus.gain.setTargetAtTime(targetMusic, now, 0.045);
    }
    if (this.sfxBus) {
      const targetSfx = this.muted ? 0 : this.sfxVolume;
      this.sfxBus.gain.setTargetAtTime(targetSfx, now, 0.02);
    }
    if (this.ambienceBus) {
      const ambActive =
        this.ambienceEnabled && !this.muted && !document.hidden && this.isPlayingAudio && this.sfxVolume > 0.001;
      this.ambienceBus.gain.setTargetAtTime(ambActive ? 0.22 * this.sfxVolume : 0, now, 0.12);
    }
  }

  duckMusic(durationSec = 0.65, depth = 0.32): void {
    if (!this.ac || !this.duckBus || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    this.duckBus.gain.cancelScheduledValues(now);
    this.duckBus.gain.setTargetAtTime(depth, now, 0.03);
    this.duckBus.gain.setTargetAtTime(1.0, now + durationSec, 0.18);
  }

  suspend(): void {
    if (this.ac && this.ac.state === 'running') {
      void this.ac.suspend();
    }
  }

  resume(): void {
    if (this.ac && this.ac.state === 'suspended') {
      void this.ac.resume();
    }
    this.syncBusGains();
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.28), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private playLeadNote(
    ctx: AudioContext,
    out: GainNode,
    style: CumbiaLeadStyle,
    freq: number,
    t: number,
    dur: number
  ): void {
    if (style === 'accordion') {
      // Detuned twin reeds through warm lowpass filter
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2400, t);
      flt.connect(out);
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = freq;
        o.detune.value = detune;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.068, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g);
        g.connect(flt);
        o.start(t);
        o.stop(t + dur + 0.02);
      }
    } else if (style === 'guitar') {
      // Cumbia santafesina bright plucked electric guitar
      const o = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3400, t);
      flt.frequency.exponentialRampToValueAtTime(950, t + Math.min(dur, 0.22));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
      o.connect(flt);
      flt.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    } else if (style === 'villera') {
      // Punchy Argentine cumbia villera synth organ lead
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o2.type = 'square';
      o.frequency.value = freq;
      o2.frequency.value = freq * 2;
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1900, t);
      flt.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(flt);
      o2.connect(flt);
      flt.connect(g);
      g.connect(out);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.02);
      o2.stop(t + dur + 0.02);
    } else if (style === 'marimba') {
      // Wooden tropical marimba strike with fast resonant decay
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o2.type = 'triangle';
      o.frequency.value = freq;
      o2.frequency.value = freq * 4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + Math.min(dur, 0.24));
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.06, t);
      g2.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
      o.connect(g);
      o2.connect(g2);
      g2.connect(out);
      g.connect(out);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.02);
      o2.stop(t + 0.06);
    } else if (style === 'chicha') {
      // Peruvian psychedelic chicha cumbia organ + slight vibrato
      const o = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      lfo.frequency.value = 6.2;
      lfoGain.gain.value = 5.5;
      lfo.connect(lfoGain);
      lfoGain.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      lfo.start(t);
      o.stop(t + dur + 0.02);
      lfo.stop(t + dur + 0.02);
    } else {
      // Festive cumbia brass section fanfare
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(900, t);
      flt.frequency.linearRampToValueAtTime(3200, t + 0.045);
      flt.frequency.exponentialRampToValueAtTime(1400, t + dur);
      flt.connect(out);
      for (const detune of [-5, 5]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = freq;
        o.detune.value = detune;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g);
        g.connect(flt);
        o.start(t);
        o.stop(t + dur + 0.02);
      }
    }
  }

  private playNote(
    ctx: AudioContext,
    out: GainNode,
    type: OscillatorType,
    freq: number,
    t: number,
    dur: number,
    vol: number
  ): void {
    const o = ctx.createOscillator();
    const a = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(vol, t + 0.008);
    a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(a);
    a.connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private playGuiro(ctx: AudioContext, out: GainNode, t: number, longStroke: boolean): void {
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = this.noise;
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(longStroke ? 4200 : 5400, t);
    flt.Q.value = longStroke ? 2.4 : 3.2;
    const dur = longStroke ? 0.1 : 0.036;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(longStroke ? 0.13 : 0.09, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  private playTamboraKick(ctx: AudioContext, out: GainNode, t: number, accent: boolean): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(accent ? 132 : 112, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    g.gain.setValueAtTime(accent ? 0.34 : 0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.14);
  }

  private playCongaRim(ctx: AudioContext, out: GainNode, t: number, high: boolean): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(high ? 460 : 310, t);
    o.frequency.exponentialRampToValueAtTime(high ? 290 : 185, t + 0.065);
    g.gain.setValueAtTime(high ? 0.13 : 0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.08);
  }

  private playStep(q: number, i: number, t: number): void {
    if (!this.ac || !this.bus) return;
    const song = CUMBIA_SONGS[q];
    // 16th-note duration
    const sixteenth = 60 / song.bpm / 4;
    const pos = i % 128;
    const part = song.parts[pos < 64 ? 0 : 1];
    const k = pos % 64;
    const bar = Math.floor(k / 16);
    const s = k % 16; // 0..15 within bar
    const ch = part.chords[bar];
    const third = (song.minor ? [0, 5, 7].includes(ch) : [9, 2, 4].includes(ch)) ? 3 : 4;

    // 1. Cumbia Lead Melody
    const melNote = part.melody[k];
    if (melNote && melNote !== '.') {
      this.playLeadNote(
        this.ac,
        this.bus,
        song.leadStyle,
        midiToHz(song.root + Number(melNote)),
        t,
        sixteenth * 3.1
      );
    }

    // 2. Classic Cumbia Tumbao Bass (Root -> 3rd -> 5th bounce: steps 0, 3, 6, 8, 11, 14)
    if (s === 0 || s === 8) {
      this.playNote(this.ac, this.bus, 'triangle', midiToHz(song.root - 24 + ch), t, sixteenth * 2.5, 0.3);
    } else if (s === 3 || s === 11) {
      this.playNote(
        this.ac,
        this.bus,
        'triangle',
        midiToHz(song.root - 24 + ch + third),
        t,
        sixteenth * 2.0,
        0.24
      );
    } else if (s === 6 || s === 14) {
      this.playNote(
        this.ac,
        this.bus,
        'triangle',
        midiToHz(song.root - 24 + ch + 7),
        t,
        sixteenth * 2.0,
        0.26
      );
    }

    // 3. Cumbia Off-Beat Piano/Guitar "Skank" Chords (steps 2, 6, 10, 14 = "um-CHA um-CHA")
    if (s === 2 || s === 6 || s === 10 || s === 14) {
      for (const iv of [0, third, 7]) {
        this.playNote(
          this.ac,
          this.bus,
          'triangle',
          midiToHz(song.root + ch + iv),
          t,
          sixteenth * 1.15,
          0.048
        );
      }
    }

    // 4. Signature Cumbia Güiro Shuffle: "CHHH - chiki - CHHH - chiki" (0, 2, 3 | 4, 6, 7 | 8, 10, 11 | 12, 14, 15)
    const sub = s % 4;
    if (sub === 0) {
      this.playGuiro(this.ac, this.bus, t, true);
    } else if (sub === 2 || sub === 3) {
      this.playGuiro(this.ac, this.bus, t, false);
    }

    // 5. Tambora / Cumbia Kick on quarter beats + syncopated turnaround on bar 4
    if (s === 0 || s === 4 || s === 8 || s === 12) {
      this.playTamboraKick(this.ac, this.bus, t, s === 0 || s === 8);
    } else if (bar === 3 && s === 14) {
      this.playTamboraKick(this.ac, this.bus, t, false);
    }

    // 6. Conga / Timbal accents on offbeats & festive fills on bar 4
    if (s === 2 || s === 10) {
      this.playCongaRim(this.ac, this.bus, t, false);
    } else if (s === 6 || s === 14) {
      this.playCongaRim(this.ac, this.bus, t, true);
    } else if (bar === 3 && (s === 13 || s === 15)) {
      this.playCongaRim(this.ac, this.bus, t, true);
    }
  }

  private playBiomeAmbiencePulse(ctx: AudioContext, out: GainNode, t: number): void {
    const lvl = this.level;
    const step = this.ambienceStep++;
    if (lvl === 1 || lvl === 2) {
      // Gentle cheerful neighborhood bird chirp (short finite sine glide)
      const base = lvl === 1 ? 1650 + (step % 3) * 190 : 1420 + (step % 4) * 160;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.24, t + 0.06);
      o.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.13);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.15);
    } else if (lvl === 3 || lvl === 5) {
      // Soft nocturnal crickets pulse
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(lvl === 3 ? 3400 : 3900, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.1);
    } else if (lvl === 4) {
      // Soft coastal sea breeze wash using filtered noise
      if (!this.noise) return;
      const src = ctx.createBufferSource();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = this.noise;
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(520, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      src.connect(flt);
      flt.connect(g);
      g.connect(out);
      src.start(t);
      src.stop(t + 0.28);
    } else {
      // Distant fiesta shimmer chime
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const freq = [880, 1046, 1318][step % 3];
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.24);
    }
  }

  private tickMusic(): void {
    if (!this.ac || this.ac.state !== 'running' || !this.bus) return;
    this.syncBusGains();

    const now = this.ac.currentTime;
    const ambOn =
      this.ambienceEnabled && !this.muted && !document.hidden && this.isPlayingAudio && this.sfxVolume > 0.001;
    if (ambOn && this.ambienceBus) {
      if (this.nextAmbienceTime < now) {
        this.nextAmbienceTime = now + 0.85;
      }
      if (this.nextAmbienceTime < now + 0.2) {
        this.playBiomeAmbiencePulse(this.ac, this.ambienceBus, this.nextAmbienceTime);
        this.nextAmbienceTime += 1.65 + (this.ambienceStep % 3) * 0.45;
      }
    } else {
      this.nextAmbienceTime = 0;
    }

    const on =
      this.musicOn && !this.muted && !document.hidden && this.isPlayingAudio && this.musicVolume > 0.001;
    if (!on) {
      this.nextTime = 0;
      return;
    }
    const want = this.level - 1;
    if (want !== this.activeTune) {
      this.activeTune = want;
      this.stepIdx = 0;
    }
    if (this.nextTime < now) {
      this.nextTime = now + 0.05;
    }
    while (this.nextTime < now + 0.2) {
      this.playStep(this.activeTune, this.stepIdx++, this.nextTime);
      this.nextTime += 60 / CUMBIA_SONGS[this.activeTune].bpm / 4;
    }
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    delay = 0
  ): void {
    if (!this.ac || !this.sfxBus || this.muted || this.sfxVolume <= 0.001 || this.ac.state !== 'running') {
      return;
    }
    const t = this.ac.currentTime + delay;
    const o = this.ac.createOscillator();
    const a = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    a.gain.setValueAtTime(vol, t);
    a.gain.linearRampToValueAtTime(0.001, t + dur);
    o.connect(a);
    a.connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur);
  }

  /**
   * Synthesizes a single playful Red Electric Motorbike "BRRRR!" burst:
   * - Amplitude-modulated sawtooth rumble (28Hz lip-trill flutter = unmistakable "b-r-r-r-r!")
   * - High-tech electric motor turbine whine harmonic
   */
  private playSingleBikeBrrr(delay: number, dur: number, peakPitch: number, vol: number): void {
    if (!this.ac || !this.sfxBus || this.muted || this.sfxVolume <= 0.001 || this.ac.state !== 'running') {
      return;
    }
    const ctx = this.ac;
    const out = this.sfxBus;
    const t = ctx.currentTime + delay;

    // Layer 1: Fluttery "BRRRR" engine rumble
    const eng = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const amGain = ctx.createGain();
    const env = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();

    eng.type = 'sawtooth';
    eng.frequency.setValueAtTime(peakPitch * 0.58, t);
    eng.frequency.exponentialRampToValueAtTime(peakPitch, t + dur * 0.42);
    eng.frequency.exponentialRampToValueAtTime(peakPitch * 0.68, t + dur);

    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(420, t);
    flt.frequency.linearRampToValueAtTime(820, t + dur * 0.45);
    flt.frequency.linearRampToValueAtTime(460, t + dur);
    flt.Q.value = 1.8;

    // 28Hz-34Hz flutter gives the classic "brrrrrr!" trill texture
    amGain.gain.setValueAtTime(0.65, t);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, t);
    lfo.frequency.linearRampToValueAtTime(36, t + dur * 0.5);
    lfo.frequency.linearRampToValueAtTime(24, t + dur);
    lfoDepth.gain.setValueAtTime(0.42, t);
    lfo.connect(lfoDepth);
    lfoDepth.connect(amGain.gain);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.02);
    env.gain.setValueAtTime(vol * 0.9, t + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    eng.connect(flt);
    flt.connect(amGain);
    amGain.connect(env);
    env.connect(out);

    eng.start(t);
    lfo.start(t);
    eng.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);

    // Layer 2: Electric motorbike smooth turbine whine
    const wh = ctx.createOscillator();
    const wg = ctx.createGain();
    wh.type = 'triangle';
    wh.frequency.setValueAtTime(peakPitch * 3.4, t);
    wh.frequency.exponentialRampToValueAtTime(peakPitch * 6.2, t + dur * 0.48);
    wh.frequency.exponentialRampToValueAtTime(peakPitch * 3.8, t + dur);
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.linearRampToValueAtTime(vol * 0.24, t + 0.025);
    wg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    wh.connect(wg);
    wg.connect(out);
    wh.start(t);
    wh.stop(t + dur + 0.02);
  }

  /** Double "BRRRR! BRRRR!" rev on motorbike pickup or PODER turbo wheelie */
  playMotoRev(): void {
    this.playSingleBikeBrrr(0, 0.19, 138, 0.34);
    this.playSingleBikeBrrr(0.21, 0.24, 168, 0.38);
  }

  /** Shorter playful "brrr!" purr while cruising/jumping on the red electric motorbike */
  playMotoPurr(): void {
    this.playSingleBikeBrrr(0, 0.14, 118, 0.2);
  }

  /** Crisp earthy shovel dig scoop + crunch */
  playDig(): void {
    this.tone('triangle', 260, 95, 0.11, 0.28);
    this.tone('sawtooth', 165, 68, 0.14, 0.2, 0.03);
    if (this.ac && this.sfxBus && !this.muted && this.sfxVolume > 0.001 && this.ac.state === 'running' && this.noise) {
      const t = this.ac.currentTime;
      const src = this.ac.createBufferSource();
      const flt = this.ac.createBiquadFilter();
      const g = this.ac.createGain();
      src.buffer = this.noise;
      flt.type = 'bandpass';
      flt.frequency.value = 1200;
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.13);
    }
  }

  /** Tricycle turbo whoosh */
  playDash(): void {
    this.tone('sawtooth', 190, 480, 0.14, 0.22);
    this.tone('triangle', 320, 620, 0.12, 0.18, 0.04);
  }

  /** Playful Dino-Shark roar / chomp */
  playDinoRoar(): void {
    this.tone('sawtooth', 240, 88, 0.2, 0.28);
    this.tone('square', 175, 72, 0.16, 0.18, 0.03);
  }

  playJump(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.tone('triangle', 165 * jitter, 390 * jitter, 0.12, 0.24);
  }

  /** Soft earthy footstep landing thud */
  playLand(): void {
    this.tone('sine', 135, 62, 0.065, 0.12);
  }

  playBounce(): void {
    this.tone('sine', 220, 660, 0.18, 0.32);
  }

  playStar(): void {
    this.tone('sine', 587, 592, 0.08, 0.2);
    this.tone('sine', 880, 886, 0.17, 0.22, 0.08);
  }

  /** Sparkling hidden secret treasure discovery fanfare with smooth music duck */
  playSecret(): void {
    this.duckMusic(0.75, 0.32);
    const notes = [587.3, 740, 880, 1174.7];
    notes.forEach((f, idx) => {
      this.tone('triangle', f, f * 1.01, 0.18, 0.22, idx * 0.075);
      this.tone('sine', f * 2, f * 2.01, 0.14, 0.09, idx * 0.075 + 0.02);
    });
  }

  /** Uplifting achievement unlock chime with brief music duck */
  playAchievement(): void {
    this.duckMusic(0.6, 0.38);
    this.tone('triangle', 523.25, 526, 0.12, 0.2, 0);
    this.tone('triangle', 659.25, 662, 0.12, 0.2, 0.09);
    this.tone('sine', 1046.5, 1052, 0.22, 0.24, 0.18);
  }

  playMate(): void {
    this.tone('triangle', 330, 660, 0.2, 0.24);
  }

  playSmash(): void {
    this.tone('sawtooth', 145, 42, 0.24, 0.32);
  }

  playHurt(): void {
    this.duckMusic(0.35, 0.45);
    this.tone('square', 220, 70, 0.22, 0.2);
  }

  playWin(): void {
    this.duckMusic(0.9, 0.25);
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone('triangle', f, f + 2, 0.2, 0.24, i * 0.14);
    });
  }

  playChomp(): void {
    this.tone('square', 180, 90, 0.07, 0.12);
  }

  playShoutPapa(): void {
    this.duckMusic(0.55, 0.35);
    this.playPa(0, 400);
    this.playPa(0.2, 370);
  }

  private playPa(delay: number, pitch: number): void {
    if (!this.ac || !this.sfxBus || this.muted || this.sfxVolume <= 0.001 || this.ac.state !== 'running') {
      return;
    }
    const t = this.ac.currentTime + delay;
    const o = this.ac.createOscillator();
    const a = this.ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(pitch * 1.08, t);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.9, t + 0.17);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(0.5, t + 0.02);
    a.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    for (const [f, q] of [
      [1050, 6],
      [1600, 8],
    ]) {
      const b = this.ac.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      o.connect(b);
      b.connect(a);
    }
    a.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.2);
  }
}
