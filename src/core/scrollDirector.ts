import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ACTS } from '../data/siteManifest';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollStateSnapshot {
  scrollY: number;
  maxScroll: number;
  progress: number; // 0..1 global
  vhProgress: number; // 0..860 aprox
  velocity: number;
  activeAct: number; // 1..5
  actLocalProgress: number; // 0..1 dentro do ato ativo
  isTourRunning: boolean;
}

type FrameListener = (state: ScrollStateSnapshot, dt: number) => void;
type ActChangeListener = (actNumber: number) => void;
type TourStateListener = (running: boolean) => void;

export interface TourCue {
  atSeconds: number;
  onTrigger: () => void;
}

/**
 * Orquestrador único de scroll e tempo de quadro.
 * Dirige Lenis, GSAP ScrollTrigger e renderizadores 3D/DOM a partir de um único gsap.ticker,
 * evitando loops concorrentes e eliminando re-renders contínuos no React.
 */
export class ScrollDirector {
  private lenis: Lenis | null = null;
  private tickerFn: ((time: number, deltaTime: number) => void) | null = null;
  private frameListeners = new Set<FrameListener>();
  private actListeners = new Set<ActChangeListener>();
  private tourListeners = new Set<TourStateListener>();

  private tourTween: gsap.core.Tween | null = null;
  private tourTimers: number[] = [];
  private isTourRunning = false;
  private lastAct = 1;
  private reducedMotion = false;

  public readonly state: ScrollStateSnapshot = {
    scrollY: 0,
    maxScroll: 1,
    progress: 0,
    vhProgress: 0,
    velocity: 0,
    activeAct: 1,
    actLocalProgress: 0,
    isTourRunning: false,
  };

  private handleUserInterrupt = () => {
    if (this.isTourRunning) {
      this.stopTour();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.isTourRunning) {
      this.stopTour();
    }
  };

  public init(): void {
    if (this.lenis) return;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.lenis = new Lenis({
      duration: this.reducedMotion ? 0.01 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !this.reducedMotion,
      touchMultiplier: 1.4,
    });

    this.lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    this.tickerFn = (time: number, deltaTime: number) => {
      this.lenis?.raf(time * 1000);
      this.computeState();
      const dt = Math.min(deltaTime / 1000, 0.05);
      this.frameListeners.forEach((fn) => fn(this.state, dt));
    };

    gsap.ticker.add(this.tickerFn);
    gsap.ticker.lagSmoothing(0);

    window.addEventListener('wheel', this.handleUserInterrupt, { passive: true });
    window.addEventListener('touchstart', this.handleUserInterrupt, { passive: true });
    window.addEventListener('pointerdown', this.handleUserInterrupt, { passive: true });
    window.addEventListener('keydown', this.handleKeyDown);

    this.handleInitialDeepLink();
  }

  private handleInitialDeepLink(): void {
    const params = new URLSearchParams(window.location.search);
    const sectionParam = params.get('section');
    const hash = window.location.hash.replace('#', '');
    const targetId = sectionParam || hash;
    if (!targetId) return;

    window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        this.scrollToElement(el, { immediate: true });
      }
    });
  }

  private computeState(): void {
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const viewportH = Math.max(window.innerHeight, 1);
    const maxScroll = Math.max(document.documentElement.scrollHeight - viewportH, 1);
    const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);
    const vhProgress = (scrollY / viewportH) * 100;

    let activeAct = 1;
    let actLocalProgress = 0;

    for (let i = 0; i < ACTS.length; i++) {
      const act = ACTS[i];
      const el = document.getElementById(act.id);
      if (el) {
        const rect = el.getBoundingClientRect();
        const sectionTop = rect.top + scrollY;
        const sectionHeight = Math.max(el.offsetHeight, 1);
        if (scrollY + viewportH * 0.35 >= sectionTop) {
          activeAct = act.number;
          actLocalProgress = Math.min(Math.max((scrollY - sectionTop) / Math.max(sectionHeight - viewportH * 0.5, 1), 0), 1);
        }
      }
    }

    this.state.scrollY = scrollY;
    this.state.maxScroll = maxScroll;
    this.state.progress = progress;
    this.state.vhProgress = vhProgress;
    this.state.velocity = this.lenis?.velocity ?? 0;
    this.state.activeAct = activeAct;
    this.state.actLocalProgress = actLocalProgress;
    this.state.isTourRunning = this.isTourRunning;

    if (activeAct !== this.lastAct) {
      this.lastAct = activeAct;
      this.actListeners.forEach((fn) => fn(activeAct));
    }
  }

  public subscribeFrame(listener: FrameListener): () => void {
    this.frameListeners.add(listener);
    return () => this.frameListeners.delete(listener);
  }

  public subscribeActChange(listener: ActChangeListener): () => void {
    this.actListeners.add(listener);
    return () => this.actListeners.delete(listener);
  }

  public subscribeTourState(listener: TourStateListener): () => void {
    this.tourListeners.add(listener);
    return () => this.tourListeners.delete(listener);
  }

  public scrollToElement(target: string | HTMLElement, options?: { immediate?: boolean; offset?: number }): void {
    this.stopTour();
    const el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
    if (!el) return;

    if (this.lenis) {
      this.lenis.scrollTo(el, {
        immediate: options?.immediate ?? this.reducedMotion,
        offset: options?.offset ?? -56,
        duration: 1.2,
      });
    } else {
      el.scrollIntoView({ behavior: options?.immediate ? 'auto' : 'smooth' });
    }
  }

  /**
   * Modo Diretor / Tour Guiado (45s).
   * Percorre suavemente os 5 Atos e devolve 100% do controle ao visitante
   * no primeiro toque de roda do mouse, drag, touch ou Esc.
   */
  public startTour(cues: TourCue[] = []): void {
    if (this.isTourRunning) {
      this.stopTour();
      return;
    }

    const viewportH = Math.max(window.innerHeight, 1);
    const maxScroll = Math.max(document.documentElement.scrollHeight - viewportH, 1);
    const startY = window.scrollY;
    const remainingRatio = Math.max(0.15, (maxScroll - startY) / maxScroll);
    const totalDuration = 45 * remainingRatio;

    this.isTourRunning = true;
    this.state.isTourRunning = true;
    this.tourListeners.forEach((fn) => fn(true));

    const proxy = { y: startY };
    this.tourTween = gsap.to(proxy, {
      y: maxScroll,
      duration: totalDuration,
      ease: 'none',
      onUpdate: () => {
        if (this.lenis) {
          this.lenis.scrollTo(proxy.y, { immediate: true, force: true });
        } else {
          window.scrollTo(0, proxy.y);
        }
      },
      onComplete: () => {
        this.stopTour();
      },
    });

    for (const cue of cues) {
      const scaledMs = cue.atSeconds * 1000 * remainingRatio;
      const timerId = window.setTimeout(() => {
        if (this.isTourRunning) cue.onTrigger();
      }, scaledMs);
      this.tourTimers.push(timerId);
    }
  }

  public stopTour(): void {
    if (!this.isTourRunning) return;
    this.isTourRunning = false;
    this.state.isTourRunning = false;

    if (this.tourTween) {
      this.tourTween.kill();
      this.tourTween = null;
    }

    for (const id of this.tourTimers) {
      window.clearTimeout(id);
    }
    this.tourTimers = [];

    this.tourListeners.forEach((fn) => fn(false));
  }

  public destroy(): void {
    this.stopTour();
    if (this.tickerFn) {
      gsap.ticker.remove(this.tickerFn);
      this.tickerFn = null;
    }
    window.removeEventListener('wheel', this.handleUserInterrupt);
    window.removeEventListener('touchstart', this.handleUserInterrupt);
    window.removeEventListener('pointerdown', this.handleUserInterrupt);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.lenis?.destroy();
    this.lenis = null;
  }
}

export const scrollDirector = new ScrollDirector();
