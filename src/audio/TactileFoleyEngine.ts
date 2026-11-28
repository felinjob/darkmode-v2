/**
 * TactileFoleyEngine — Arquitetura de Som Silenciosa (Selene + Homem de Lata).
 *
 * 5 Mandamentos:
 * 1. Nasce 100% mudo (AudioContext só é criado após clique intencional no TopBar).
 * 2. Zero loops, zero sequenciador rítmico, 0% CPU em repouso.
 * 3. Agendamento exclusivo pelo relógio de hardware (ctx.currentTime).
 * 4. Câmara acústica de ilha de edição (ConvolverNode com IR sintética RT60 = 0.28s, 82% Dry / 18% Wet).
 * 5. Respeito a prefers-reduced-motion e document.visibilityState (soft mute 60ms) + teto de 6 vozes.
 */
export class TactileFoleyEngine {
  private ctx: AudioContext | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;

  private enabled = false;
  private activeVoices = 0;
  private readonly maxVoices = 6;
  private lastEventTime = new Map<string, number>();

  private handleVisibilityChange = () => {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = document.visibilityState === 'hidden' || !this.enabled ? 0.0001 : 0.38;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.02);
  };

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (next && reducedMotion) {
      // Mesmo em reduced-motion permitimos opt-in explícito, porém em volume mais gentil
    }

    this.enabled = next;

    if (next) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(reducedMotion ? 0.22 : 0.38, now, 0.025);
      }
      // Confirmação tátil sutil ao ligar o som
      this.playChipClick();
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.02);
    }

    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Compressor suave (-18dB) + Ganho Mestre
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(14, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.12, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain = masterGain;

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(0.82, ctx.currentTime);
    this.dryGain = dryGain;

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.18, ctx.currentTime);
    this.wetGain = wetGain;

    // Câmara de Ilha de Edição: ConvolverNode com Impulse Response sintética (RT60 = 0.28s, LP 3.2kHz)
    const convolver = ctx.createConvolver();
    convolver.buffer = this.createEditingRoomIR(ctx, 0.28);

    const wetLowpass = ctx.createBiquadFilter();
    wetLowpass.type = 'lowpass';
    wetLowpass.frequency.setValueAtTime(3200, ctx.currentTime);

    dryGain.connect(compressor);
    wetGain.connect(convolver);
    convolver.connect(wetLowpass);
    wetLowpass.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.pinkNoiseBuffer = this.createNoiseBuffer(ctx, 'pink', 0.45);
    this.whiteNoiseBuffer = this.createNoiseBuffer(ctx, 'white', 0.35);

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private createEditingRoomIR(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const decay = Math.pow(1 - t, 3.4);
        const white = Math.random() * 2 - 1;
        // Filtro passa-baixa simples integrado na IR para soar como sala tratada em madeira/borracha
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * decay * 0.55;
      }
    }
    return buffer;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'white', durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // Filtro Paul Kellet para ruído rosa orgânico (papel 300g)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private canTrigger(key: string, cooldownMs: number): boolean {
    if (!this.enabled || !this.ctx || !this.dryGain || !this.wetGain) return false;
    if (document.visibilityState === 'hidden') return false;
    if (this.activeVoices >= this.maxVoices) return false;

    const nowMs = performance.now();
    const last = this.lastEventTime.get(key) ?? 0;
    if (nowMs - last < cooldownMs) return false;
    this.lastEventTime.set(key, nowMs);
    return true;
  }

  private routeNode(node: AudioNode): void {
    if (!this.dryGain || !this.wetGain) return;
    node.connect(this.dryGain);
    node.connect(this.wetGain);
  }

  private trackVoice(source: AudioScheduledSourceNode, cleanupNodes: AudioNode[]): void {
    this.activeVoices++;
    source.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        source.disconnect();
        for (const n of cleanupNodes) n.disconnect();
      } catch {
        // já desconectado
      }
    };
  }

  /** Ato II: Virada de Lâmina 300g (ruído rosa filtrado em banda 950Hz -> 620Hz, 85ms) */
  public playLaminaTurn(): void {
    if (!this.canTrigger('lamina', 140) || !this.ctx || !this.pinkNoiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 0.085);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(filter);
    filter.connect(env);
    this.routeNode(env);

    this.trackVoice(src, [filter, env]);
    src.start(now);
    src.stop(now + 0.095);
  }

  /** Ato II · Dora MES: Queda de rede ou sincronização concluída (<45ms) */
  public playWifiToggle(online: boolean): void {
    if (!this.canTrigger('wifi', 75) || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!online) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.045);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.12, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      osc.connect(env);
      this.routeNode(env);
      this.trackVoice(osc, [env]);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    // Duplo micro-blip cristalino (880Hz + 1320Hz)
    [
      { freq: 880, offset: 0 },
      { freq: 1320, offset: 0.032 },
    ].forEach(({ freq, offset }) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + offset);
      env.gain.linearRampToValueAtTime(0.085, now + offset + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.032);

      osc.connect(env);
      this.routeNode(env);
      this.trackVoice(osc, [env]);
      osc.start(now + offset);
      osc.stop(now + offset + 0.036);
    });
  }

  /** Ato II · Santos PREP: Micro-tick de leitura do parser PyPDF (2.2kHz, 4ms) */
  public playParserTick(): void {
    if (!this.canTrigger('parser', 45) || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2200, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.07, now + 0.0015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    osc.connect(env);
    this.routeNode(env);
    this.trackVoice(osc, [env]);
    osc.start(now);
    osc.stop(now + 0.015);
  }

  /** Ato II · Use Azevedo: Detent tátil ao cruzar faixa de modelagem */
  public playDetent(): void {
    if (!this.canTrigger('detent', 60) || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.018);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(env);
    this.routeNode(env);
    this.trackVoice(osc, [env]);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  /** Ato III · Disquete 3,5": Micro-deslize do aço escovado no hover */
  public playFloppyHover(): void {
    if (!this.canTrigger('floppy-hover', 90) || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2800, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.045, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    src.connect(hp);
    hp.connect(env);
    this.routeNode(env);
    this.trackVoice(src, [hp, env]);
    src.start(now);
    src.stop(now + 0.026);
  }

  /** Ato III · Disquete 3,5": Abertura do Obturador Metálico (shhhk-clack) + 2 micro-seeks magnéticos */
  public playFloppyInspect(): void {
    if (!this.canTrigger('floppy-inspect', 110) || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1. Deslize metálico da mola de aço (2.4kHz -> 3.1kHz, 45ms)
    const slide = this.ctx.createBufferSource();
    slide.buffer = this.whiteNoiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(3.2, now);
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(3100, now + 0.045);

    const slideEnv = this.ctx.createGain();
    slideEnv.gain.setValueAtTime(0.0001, now);
    slideEnv.gain.linearRampToValueAtTime(0.12, now + 0.008);
    slideEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    slide.connect(bp);
    bp.connect(slideEnv);
    this.routeNode(slideEnv);
    this.trackVoice(slide, [bp, slideEnv]);
    slide.start(now);
    slide.stop(now + 0.052);

    // 2. Clique agudo do batente metálico do shutter (4.2kHz, 6ms)
    const clack = this.ctx.createOscillator();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(4200, now + 0.042);
    clack.frequency.exponentialRampToValueAtTime(1600, now + 0.052);

    const clackEnv = this.ctx.createGain();
    clackEnv.gain.setValueAtTime(0.0001, now + 0.042);
    clackEnv.gain.linearRampToValueAtTime(0.11, now + 0.044);
    clackEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

    clack.connect(clackEnv);
    this.routeNode(clackEnv);
    this.trackVoice(clack, [clackEnv]);
    clack.start(now + 0.042);
    clack.stop(now + 0.06);

    // 3. Dois micro-pulsos graves de cabeçote magnético (110Hz, 15ms)
    [0.085, 0.125].forEach((offset) => {
      if (!this.ctx) return;
      const seek = this.ctx.createOscillator();
      seek.type = 'sine';
      seek.frequency.setValueAtTime(118, now + offset);
      seek.frequency.exponentialRampToValueAtTime(76, now + offset + 0.016);

      const seekEnv = this.ctx.createGain();
      seekEnv.gain.setValueAtTime(0.0001, now + offset);
      seekEnv.gain.linearRampToValueAtTime(0.11, now + offset + 0.003);
      seekEnv.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.02);

      seek.connect(seekEnv);
      this.routeNode(seekEnv);
      this.trackVoice(seek, [seekEnv]);
      seek.start(now + offset);
      seek.stop(now + offset + 0.024);
    });
  }

  /** Ato V / Botões táteis: Micro-clique físico seco de 14ms */
  public playChipClick(): void {
    if (!this.canTrigger('chip', 55) || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.014);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    osc.connect(env);
    this.routeNode(env);
    this.trackVoice(osc, [env]);
    osc.start(now);
    osc.stop(now + 0.018);
  }

  public dispose(): void {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const tactileFoley = new TactileFoleyEngine();
