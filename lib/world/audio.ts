// PROJECT X — Procedural Spatial & Atmospheric Web Audio Synthesizer
// Zero external audio files — 100% real-time Web Audio API synthesis

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private unlockBound: boolean = false;

  // Ambient nodes
  private rainNode: AudioBufferSourceNode | null = null;
  private surfNode: AudioBufferSourceNode | null = null;
  private surfLfo: OscillatorNode | null = null;
  private humNode: OscillatorNode | null = null;

  private rainGain: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private activeHasRain: boolean = false;
  private activeHasOcean: boolean = false;

  private initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.5, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => { });
    }

    // Bind one-time user gesture unlock so browser autoplay restrictions clear seamlessly
    if (!this.unlockBound && typeof window !== 'undefined') {
      this.unlockBound = true;
      const unlock = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => { });
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.05);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public startAmbience(hasRain: boolean, hasOcean: boolean, isStorm: boolean = false) {
    this.activeHasRain = hasRain;
    this.activeHasOcean = hasOcean;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    this.stopAmbience();

    const bufferSize = this.ctx.sampleRate * 3;
    const createNoiseBuffer = (pinkish: boolean) => {
      const buf = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (pinkish) {
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.96300 * b1 + white * 0.2965164;
          b2 = 0.57000 * b2 + white * 1.0526913;
          out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.22;
        } else {
          out[i] = white;
        }
      }
      return buf;
    };

    // 1. Rain / Storm Precipitation Layer
    if (hasRain) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = createNoiseBuffer(false);
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isStorm ? 1550 : 1150, this.ctx.currentTime);
        filter.Q.setValueAtTime(0.65, this.ctx.currentTime);

        this.rainGain = this.ctx.createGain();
        this.rainGain.gain.setValueAtTime(isStorm ? 0.16 : 0.1, this.ctx.currentTime);

        src.connect(filter);
        filter.connect(this.rainGain);
        this.rainGain.connect(this.masterGain);

        src.start();
        this.rainNode = src;
      } catch (e) {
        console.warn('Audio rain synth error:', e);
      }
    }

    // 2. Ocean Surf Swells (LFO-modulated pink noise waves)
    if (hasOcean) {
      try {
        const surfSrc = this.ctx.createBufferSource();
        surfSrc.buffer = createNoiseBuffer(true);
        surfSrc.loop = true;

        const surfFilter = this.ctx.createBiquadFilter();
        surfFilter.type = 'lowpass';
        surfFilter.frequency.setValueAtTime(360, this.ctx.currentTime);

        this.surfGain = this.ctx.createGain();
        this.surfGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

        // Slow coastal wave swell LFO (7.5s period)
        const lfo = this.ctx.createOscillator();
        const lfoFilterDepth = this.ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.13, this.ctx.currentTime);
        lfoFilterDepth.gain.setValueAtTime(220, this.ctx.currentTime);

        lfo.connect(lfoFilterDepth);
        lfoFilterDepth.connect(surfFilter.frequency);

        surfSrc.connect(surfFilter);
        surfFilter.connect(this.surfGain);
        this.surfGain.connect(this.masterGain);

        surfSrc.start();
        lfo.start();
        this.surfNode = surfSrc;
        this.surfLfo = lfo;
      } catch (e) {
        console.warn('Audio ocean surf synth error:', e);
      }
    }

    // 3. Subtle Sci-Fi City Power Grid Hum
    try {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(55, this.ctx.currentTime);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(130, this.ctx.currentTime);

      oscGain.gain.setValueAtTime(0.032, this.ctx.currentTime);
      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(this.masterGain);

      osc.start();
      this.humNode = osc;
    } catch (e) {
      console.warn('Audio hum synth error:', e);
    }
  }

  // Spatial proximity modulation: ocean waves grow louder as player walks toward the shoreline (+Z)
  public updateSpatialProximity(playerZ: number) {
    if (!this.ctx || !this.surfGain || !this.activeHasOcean) return;
    // Shoreline starts around z = 35..70
    const normalized = Math.max(0.02, Math.min(0.24, (playerZ + 20) / 360));
    this.surfGain.gain.setTargetAtTime(normalized, this.ctx.currentTime, 0.25);
  }

  public stopAmbience() {
    const safeStop = (node: { stop?: () => void; disconnect?: () => void } | null) => {
      if (!node) return;
      try {
        node.stop?.();
        node.disconnect?.();
      } catch { }
    };
    safeStop(this.rainNode);
    safeStop(this.surfNode);
    safeStop(this.surfLfo);
    safeStop(this.humNode);
    this.rainNode = null;
    this.surfNode = null;
    this.surfLfo = null;
    this.humNode = null;
    this.rainGain = null;
    this.surfGain = null;
  }

  public playThunderclap() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const duration = 2.2;
      const len = Math.floor(this.ctx.sampleRate * duration);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.exp(-i / (this.ctx.sampleRate * 0.65));
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
    } catch { }
  }

  public playFootstep(surface: 'sand' | 'asphalt' | 'water' = 'asphalt', sprinting: boolean = false) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime;
      const dur = surface === 'sand' ? 0.09 : 0.055;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = surface === 'water' ? 'bandpass' : 'lowpass';
      const baseFreq = surface === 'sand' ? 900 : surface === 'water' ? 1400 : 380;
      filter.frequency.setValueAtTime(baseFreq + (Math.random() - 0.5) * 90, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(sprinting ? 0.075 : 0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
    } catch { }
  }

  public playJumpSound(hoverBoost: boolean = false) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = hoverBoost ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(hoverBoost ? 180 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(hoverBoost ? 620 : 290, now + (hoverBoost ? 0.24 : 0.12));

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(hoverBoost ? 0.12 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (hoverBoost ? 0.25 : 0.14));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + (hoverBoost ? 0.25 : 0.14));
    } catch { }
  }

  public playVehicleToggle(mounted: boolean) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(mounted ? 110 : 420, now);
      osc.frequency.exponentialRampToValueAtTime(mounted ? 480 : 110, now + 0.28);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch { }
  }

  public playBeaconScanSound() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const freqs = [523.25, 783.99, 1046.5]; // C5 - G5 - C6
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  public playInteractBlip() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    } catch { }
  }

  public playMissionCompleteFanfare() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.09);

      gain.gain.setValueAtTime(0, this.ctx.currentTime + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.09 + 0.38);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(this.ctx.currentTime + idx * 0.09);
      osc.stop(this.ctx.currentTime + idx * 0.09 + 0.38);
    });
  }

  public playCommandPatchSound() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(280, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1240, this.ctx.currentTime + 0.24);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch { }
  }
}

export const soundEngine = new ProceduralSoundEngine();
