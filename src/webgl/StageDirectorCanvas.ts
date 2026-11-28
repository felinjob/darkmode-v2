import * as THREE from 'three';
import {
  FERROFLUID_FRAGMENT_SHADER,
  FERROFLUID_VERTEX_SHADER,
} from './ferrofluidShaders';
import { scrollDirector, type ScrollStateSnapshot } from '../core/scrollDirector';
import { detectWebGLCapabilities } from '../core/webglSupport';

export class StageDirectorCanvas {
  private renderer: THREE.WebGLRenderer | null = null;
  private act1Scene: THREE.Scene | null = null;
  private act1Camera: THREE.OrthographicCamera | null = null;
  private act1Material: THREE.ShaderMaterial | null = null;
  private act1Quad: THREE.Mesh | null = null;

  private canvas: HTMLCanvasElement | null = null;
  private unsubscribeFrame: (() => void) | null = null;

  private targetPointer = new THREE.Vector2(0, 0);
  private smoothPointer = new THREE.Vector2(0, 0);
  private pointerActiveTarget = 0;
  private pointerActiveSmooth = 0;
  private smoothVelocity = 0;

  private elapsed = 0;
  private slowFrameCount = 0;
  private fastFrameCount = 0;
  private currentMaxSteps = 48;
  private isDisposed = false;

  private handlePointerMove = (e: PointerEvent) => {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const centerRatioX = w >= 1024 ? 0.76 : 0.5;
    const nx = ((e.clientX / w) - centerRatioX) * 2.4;
    const ny = -((e.clientY / h) - 0.5) * 2.2;
    this.targetPointer.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
    this.pointerActiveTarget = 1;
  };

  private handlePointerLeave = () => {
    this.pointerActiveTarget = 0;
  };

  private handleResize = () => {
    if (!this.renderer || !this.act1Material) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    const drawingW = Math.floor(w * dpr);
    const drawingH = Math.floor(h * dpr);
    this.act1Material.uniforms.uResolution.value.set(drawingW, drawingH);

    // Posiciona a gota exatamente no centro geométrico do anel Jog-Wheel da coluna direita
    const aspect = w / Math.max(h, 1);
    const offsetX = w >= 1024 ? aspect * 0.275 : 0.0;
    const offsetY = w >= 1024 ? 0.035 : -0.24;
    this.act1Material.uniforms.uCenterOffset.value.set(offsetX, offsetY);
  };

  public mount(canvas: HTMLCanvasElement): boolean {
    const caps = detectWebGLCapabilities();
    if (!caps.shouldUseWebGL) return false;

    this.canvas = canvas;
    this.isDisposed = false;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
        depth: false,
        stencil: false,
      });
    } catch {
      return false;
    }

    this.renderer.setClearColor(0x000000, 0);

    this.act1Scene = new THREE.Scene();
    this.act1Camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.act1Material = new THREE.ShaderMaterial({
      vertexShader: FERROFLUID_VERTEX_SHADER,
      fragmentShader: FERROFLUID_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerActive: { value: 0 },
        uScrollVelocity: { value: 0 },
        uTunnelZ: { value: 0 },
        uOpacity: { value: 1 },
        uCenterOffset: { value: new THREE.Vector2(0.48, 0.02) },
        uMaxSteps: { value: 48 },
      },
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.act1Quad = new THREE.Mesh(quadGeo, this.act1Material);
    this.act1Scene.add(this.act1Quad);

    this.handleResize();

    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', this.handlePointerLeave);

    this.unsubscribeFrame = scrollDirector.subscribeFrame((snap, dt) => {
      this.renderFrame(snap, dt);
    });

    return true;
  }

  private renderFrame(snap: ScrollStateSnapshot, dt: number): void {
    if (this.isDisposed || !this.renderer || !this.act1Scene || !this.act1Camera || !this.act1Material) {
      return;
    }

    if (document.visibilityState === 'hidden') return;

    const act1El = document.getElementById('ato-1');
    const viewportH = Math.max(window.innerHeight, 1);
    const portalSpan = act1El ? Math.max(act1El.offsetHeight - viewportH, viewportH) : viewportH * 1.5;
    const rawPortal = THREE.MathUtils.clamp(snap.scrollY / portalSpan, 0, 1.15);

    const act1Opacity =
      rawPortal <= 0.86
        ? 1.0
        : 1.0 - THREE.MathUtils.smoothstep(rawPortal, 0.86, 1.02);

    if (act1Opacity <= 0.002) {
      if (this.canvas && this.canvas.style.opacity !== '0') {
        this.renderer.clear();
        this.canvas.style.opacity = '0';
      }
      return;
    }

    if (this.canvas && this.canvas.style.opacity !== '1') {
      this.canvas.style.opacity = '1';
    }

    if (dt > 0.0185) {
      this.slowFrameCount++;
      this.fastFrameCount = 0;
      if (this.slowFrameCount >= 12 && this.currentMaxSteps > 28) {
        this.currentMaxSteps = 28;
        this.act1Material.uniforms.uMaxSteps.value = this.currentMaxSteps;
      }
    } else if (dt < 0.0145) {
      this.fastFrameCount++;
      this.slowFrameCount = 0;
      if (this.fastFrameCount >= 45 && this.currentMaxSteps < 48) {
        this.currentMaxSteps = 48;
        this.act1Material.uniforms.uMaxSteps.value = this.currentMaxSteps;
      }
    }

    this.elapsed += dt;

    const pointerLerp = 1 - Math.exp(-5.5 * dt);
    this.smoothPointer.lerp(this.targetPointer, pointerLerp);
    this.pointerActiveSmooth = THREE.MathUtils.lerp(
      this.pointerActiveSmooth,
      this.pointerActiveTarget,
      1 - Math.exp(-3.8 * dt)
    );

    const normalizedVel = THREE.MathUtils.clamp(Math.abs(snap.velocity) / 28, 0, 1);
    this.smoothVelocity = THREE.MathUtils.lerp(
      this.smoothVelocity,
      normalizedVel,
      1 - Math.exp(-6.0 * dt)
    );

    const uniforms = this.act1Material.uniforms;
    uniforms.uTime.value = this.elapsed;
    uniforms.uPointer.value.copy(this.smoothPointer);
    uniforms.uPointerActive.value = this.pointerActiveSmooth;
    uniforms.uScrollVelocity.value = this.smoothVelocity;
    uniforms.uTunnelZ.value = THREE.MathUtils.clamp(rawPortal, 0, 1);
    uniforms.uOpacity.value = act1Opacity;

    this.renderer.render(this.act1Scene, this.act1Camera);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.unsubscribeFrame?.();
    this.unsubscribeFrame = null;

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('mouseleave', this.handlePointerLeave);

    if (this.act1Quad) {
      this.act1Quad.geometry.dispose();
      this.act1Quad = null;
    }
    this.act1Material?.dispose();
    this.act1Material = null;

    this.renderer?.dispose();
    this.renderer = null;
    this.canvas = null;
  }
}
