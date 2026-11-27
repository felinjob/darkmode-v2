export interface AudioSpectrumMetrics {
  subBass: number; // 0..1 low-frequency physical pressure
  mid: number; // 0..1 rhythmic body
  high: number; // 0..1 granular shimmer & clicks
  peak: number; // 0..1 transient spike for datamosh glitch
  active: boolean;
}

/**
 * Procedural Web Audio API engine tailored for Manto de Silício:
 * - Real AnalyserNode FFT driving shader uniforms (uSubBass, uMid, uHigh, uPeak)
 * - Kinesthetic ambient layer modulated continuously by cursor velocity & particle cohesion
 * - 4-stratum rhythm progression: Volt Mix -> Mangue -> Tamborzão -> Cimática
 */
export class CyberfunkAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private shimmerFilter: BiquadFilterNode | null = null;
  private shimmerGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  private isPlaying = false;
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private currentStratum = 0;
  private currentAgitation = 0;

  private smoothedSub = 0;
  private smoothedMid = 0;
  private smoothedHigh = 0;
  private peakDecay = 0;

  // Synthetic envelope used smoothly when muted so visuals still breathe with cursor energy
  private silentPhase = 0;

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public setStratum(stratum: number): void {
    this.currentStratum = Math.max(0, Math.min(3, Math.round(stratum)));
  }

  public async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    await this.start();
    return this.isPlaying;
  }

  public async start(): Promise<void> {
    if (this.isPlaying) return;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      this.masterGain.connect(compressor);
      compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.setupKinestheticAmbient(this.ctx, this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(0.55, now, 0.12);

    this.isPlaying = true;
    this.stepIndex = 0;
    this.scheduleNextStep();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  public dispose(): void {
    this.stop();
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
    } catch {
      // Ignore already-stopped oscillators
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  /**
   * Modulates the ambient drone, harmonic tension & rhythmic excitement from cursor velocity,
   * cohesion, and sustained agitation.
   */
  public updateKinesthetics(cursorVelocity: number, cohesion: number, agitation = 0): void {
    this.currentAgitation = Math.max(0, Math.min(1, agitation));
    if (!this.isPlaying || !this.ctx || !this.droneFilter || !this.droneGain || !this.shimmerFilter || !this.shimmerGain) {
      return;
    }
    const now = this.ctx.currentTime;
    // Faster cursor + sustained agitation => brighter metallic resonance & rhythmic lift
    const cutoff =
      110 +
      cursorVelocity * 1100 +
      cohesion * 240 +
      this.currentAgitation * 980 +
      this.currentStratum * 85;
    this.droneFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
    this.droneFilter.Q.setTargetAtTime(2.6 + this.currentAgitation * 4.5, now, 0.08);
    this.droneGain.gain.setTargetAtTime(
      0.1 + cohesion * 0.08 + cursorVelocity * 0.06 + this.currentAgitation * 0.08,
      now,
      0.08,
    );

    const shimmerFreq = 900 + cursorVelocity * 3400 + this.currentAgitation * 1600;
    this.shimmerFilter.frequency.setTargetAtTime(shimmerFreq, now, 0.05);
    this.shimmerGain.gain.setTargetAtTime(
      0.012 + cursorVelocity * 0.09 + this.currentAgitation * 0.08,
      now,
      0.05,
    );

    if (this.droneOscB) {
      const baseDetune =
        52 * (1.5 + this.currentStratum * 0.04 + cursorVelocity * 0.05 + this.currentAgitation * 0.12);
      this.droneOscB.frequency.setTargetAtTime(baseDetune, now, 0.1);
    }
  }

  /**
   * Short tactile micro-click triggered when changing monolith face or opening a work.
   */
  public triggerTactilePulse(pitchHz = 110): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchHz * 1.8, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.55, now + 0.09);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Extracts real FFT spectrum metrics from AnalyserNode when playing,
   * or a smooth velocity-coupled silent pulse when muted.
   */
  public sampleSpectrum(dt: number, cursorVelocity: number, stratum: number): AudioSpectrumMetrics {
    if (this.isPlaying && this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);

      let subSum = 0;
      for (let i = 0; i < 6; i++) subSum += this.freqData[i];
      const rawSub = subSum / (6 * 255);

      let midSum = 0;
      for (let i = 6; i < 28; i++) midSum += this.freqData[i];
      const rawMid = midSum / (22 * 255);

      let highSum = 0;
      for (let i = 28; i < 72; i++) highSum += this.freqData[i];
      const rawHigh = highSum / (44 * 255);

      this.smoothedSub += (rawSub - this.smoothedSub) * 0.35;
      this.smoothedMid += (rawMid - this.smoothedMid) * 0.3;
      this.smoothedHigh += (rawHigh - this.smoothedHigh) * 0.3;

      const transient = Math.max(0, rawSub - this.smoothedSub * 0.85) * 3.2;
      this.peakDecay = Math.max(transient, this.peakDecay * Math.exp(-6.5 * dt));

      return {
        subBass: Math.min(1, this.smoothedSub * 1.45),
        mid: Math.min(1, this.smoothedMid * 1.5),
        high: Math.min(1, this.smoothedHigh * 1.7),
        peak: Math.min(1, this.peakDecay),
        active: true,
      };
    }

    // Silent kinetic fallback so visuals pulse rhythmically even before enabling audio
    const bpm = (stratum >= 2 ? 130 : 128) + this.currentAgitation * 14;
    this.silentPhase += dt * (bpm / 60) * Math.PI * 2;
    const pulse = Math.pow(Math.max(0, Math.sin(this.silentPhase * 0.5)), 5);
    const subPulse = Math.pow(Math.max(0, Math.sin(this.silentPhase)), 4);
    const subBass = Math.min(
      1,
      pulse * (0.2 + stratum * 0.12 + this.currentAgitation * 0.45) + cursorVelocity * 0.24,
    );
    const mid = Math.min(
      1,
      (0.08 + cursorVelocity * 0.38 + this.currentAgitation * 0.4) * (0.65 + 0.35 * subPulse),
    );
    const high = Math.min(1, cursorVelocity * 0.55 + this.currentAgitation * 0.45);
    const peak = Math.min(
      1,
      pulse * (stratum === 3 ? 0.55 : 0.16 + this.currentAgitation * 0.52) + cursorVelocity * 0.18,
    );

    return { subBass, mid, high, peak, active: false };
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupKinestheticAmbient(ctx: AudioContext, destination: AudioNode): void {
    // Obsidian subterranean drone (52 Hz fundamental + harmonic fifth)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 180;
    droneFilter.Q.value = 3.2;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.14;

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 52;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 78;

    oscA.connect(droneFilter);
    oscB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(destination);

    oscA.start();
    oscB.start();

    this.droneFilter = droneFilter;
    this.droneGain = droneGain;
    this.droneOscA = oscA;
    this.droneOscB = oscB;

    // Granular kinetic air/mineral dust loop driven by cursor velocity
    if (this.noiseBuffer) {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.noiseBuffer;
      noiseSrc.loop = true;

      const shimmerFilter = ctx.createBiquadFilter();
      shimmerFilter.type = 'bandpass';
      shimmerFilter.frequency.value = 1400;
      shimmerFilter.Q.value = 4.5;

      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.015;

      noiseSrc.connect(shimmerFilter);
      shimmerFilter.connect(shimmerGain);
      shimmerGain.connect(destination);
      noiseSrc.start();

      this.shimmerFilter = shimmerFilter;
      this.shimmerGain = shimmerGain;
    }
  }

  private scheduleNextStep(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const baseBpm = this.currentStratum === 0 ? 128 : this.currentStratum === 3 ? 132 : 130;
    const bpm = baseBpm + this.currentAgitation * 14;
    const sixteenthMs = (60 / bpm / 4) * 1000;
    const step = this.stepIndex % 16;
    const now = this.ctx.currentTime;

    this.triggerStratumStep(step, now);
    this.stepIndex = (this.stepIndex + 1) % 16;

    this.stepTimer = window.setTimeout(() => this.scheduleNextStep(), sixteenthMs);
  }

  private triggerStratumStep(step: number, time: number): void {
    if (!this.ctx || !this.masterGain) return;
    const agit = this.currentAgitation;

    // Sustained agitation dynamically adds syncopated rhythmic subdivisions across any stratum!
    if (agit > 0.32 && (step === 3 || step === 11)) {
      this.playMangueTom(time, 0.16 + agit * 0.28, 96 + agit * 48);
    }
    if (agit > 0.55 && step % 2 === 1) {
      this.playMetalClick(time, 0.05 + agit * 0.11);
    }
    if (agit > 0.72 && (step === 6 || step === 14)) {
      this.playParedaoSub(time, 0.45 + agit * 0.35, 48);
    }

    // 0: Volt Mix — dry minimal clinical pulse
    if (this.currentStratum === 0) {
      if (step === 0 || step === 8) this.playDryKick(time, 0.45 + agit * 0.22, 58);
      if (step === 4 || step === 12) this.playMetalClick(time, 0.14 + agit * 0.1);
      if (step === 14) this.playMetalClick(time, 0.08 + agit * 0.08);
      return;
    }

    // 1: Mangue — organic polyrhythmic low toms & dry clicks
    if (this.currentStratum === 1) {
      if (step === 0 || step === 6 || step === 10) this.playDryKick(time, 0.56, 54);
      if (step === 3 || step === 11 || step === 14) this.playMangueTom(time, 0.28, step === 14 ? 140 : 108);
      if (step === 4 || step === 12) this.playMetalClick(time, 0.16);
      return;
    }

    // 2: Tamborzão — classic Brazilian funk syncopated 3-3-2 / heavy atabaque & sub
    if (this.currentStratum === 2) {
      // Heavy syncopated funk bass hits: 0, 3, 6, 8, 11, 14
      if (step === 0 || step === 6 || step === 8 || step === 14) {
        this.playDryKick(time, 0.78, 50);
      }
      if (step === 3 || step === 11) {
        this.playMangueTom(time, 0.42, 92);
      }
      if (step === 4 || step === 12) {
        this.playSnareSnap(time, 0.22);
      }
      if (step % 2 === 1) {
        this.playMetalClick(time, 0.06);
      }
      return;
    }

    // 3: Cimática — Paredão sub-bass pressure & resonant hits
    if (step === 0 || step === 3 || step === 6 || step === 10 || step === 12) {
      this.playParedaoSub(time, step === 0 ? 0.92 : 0.72, step === 10 ? 44 : 50);
    }
    if (step === 4 || step === 12) {
      this.playSnareSnap(time, 0.24);
    }
    if (step === 2 || step === 7 || step === 15) {
      this.playMetalClick(time, 0.15);
    }
  }

  private playDryKick(time: number, level: number, endFreq: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.08);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.22);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playParedaoSub(time: number, level: number, holdFreq: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(holdFreq, time + 0.06);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.36);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  private playMangueTom(time: number, level: number, freq: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.07);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, time + 0.18);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playMetalClick(time: number, level: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.036);
  }

  private playSnareSnap(time: number, level: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.11);
  }
}
