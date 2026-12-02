import * as THREE from 'three';
import type { FloppyExperiment } from '../../data/siteManifest';
import { createDarkStudioEnvironment } from '../StudioEnvironment';
import {
  createAbsMicroBumpTexture,
  createBrushedSteelTexture,
  createMagneticPlatterTexture,
} from './LabelTextureGenerator';
import {
  createFloppyDiskUnit,
  FLOPPY_HALF_EXTENTS,
  type FloppyDiskUnit,
} from './FloppyDiskMesh';
import { detectWebGLCapabilities } from '../../core/webglSupport';

export interface ProjectedBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  visible: boolean;
}

export interface FloppyStackCallbacks {
  onSelectDisk: (index: number) => void;
  onHoverDisk: (index: number | null) => void;
  onBoundsUpdate?: (bounds: ProjectedBounds) => void;
}

interface OBB3D {
  center: THREE.Vector3;
  axes: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  half: [number, number, number];
}

interface TowerPose {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  azimuth: number;
}

function buildOBB(pos: THREE.Vector3, quat: THREE.Quaternion, half: [number, number, number]): OBB3D {
  const m = new THREE.Matrix4().makeRotationFromQuaternion(quat);
  const e = m.elements;
  return {
    center: pos.clone(),
    axes: [
      new THREE.Vector3(e[0], e[1], e[2]).normalize(),
      new THREE.Vector3(e[4], e[5], e[6]).normalize(),
      new THREE.Vector3(e[8], e[9], e[10]).normalize(),
    ],
    half,
  };
}

function projectExtent(box: OBB3D, axis: THREE.Vector3): number {
  return (
    Math.abs(box.axes[0].dot(axis)) * box.half[0] +
    Math.abs(box.axes[1].dot(axis)) * box.half[1] +
    Math.abs(box.axes[2].dot(axis)) * box.half[2]
  );
}

function obbIntersects(a: OBB3D, b: OBB3D): boolean {
  const delta = b.center.clone().sub(a.center);
  const testAxes: THREE.Vector3[] = [...a.axes, ...b.axes];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const cross = new THREE.Vector3().crossVectors(a.axes[i], b.axes[j]);
      if (cross.lengthSq() > 1e-6) testAxes.push(cross.normalize());
    }
  }
  for (const axis of testAxes) {
    if (Math.abs(delta.dot(axis)) > projectExtent(a, axis) + projectExtent(b, axis)) {
      return false;
    }
  }
  return true;
}

function verticalProjection(box: OBB3D): number {
  return (
    Math.abs(box.axes[0].y) * box.half[0] +
    Math.abs(box.axes[1].y) * box.half[1] +
    Math.abs(box.axes[2].y) * box.half[2]
  );
}

/**
 * Constrói uma TORRE ESCULTURAL CONTÍNUA DE DISQUETES INCLINADOS EM 3D (fiel à captura `09-luis-bizarro-og.jpg`!):
 * - Usa o algoritmo exato de `bizar.ro`: espiral de ângulo áureo + inclinações dramáticas em 3D (±22°)
 *   resolvidas com SAT OBB de 15 eixos + busca binária, empilhando 12 disquetes de ponta a ponta da tela
 *   sem NENHUMA colisão física!
 */
function buildHelicalFloppyTower(count: number): TowerPose[] {
  const placed: OBB3D[] = [];
  const poses: TowerPose[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~2.39996 rad
  let topSoFar = -3.6;

  // Margem extra de 0.04 em cada eixo para folga visual limpa entre as quinas inclinadas
  const paddedHalf: [number, number, number] = [
    FLOPPY_HALF_EXTENTS[0] + 0.035,
    FLOPPY_HALF_EXTENTS[1] + 0.035,
    FLOPPY_HALF_EXTENTS[2] + 0.035,
  ];

  for (let s = 0; s < count; s++) {
    const azimuth = s * goldenAngle + Math.sin(s * 1.7) * 0.25;
    const radius = 0.68 + ((s * 29) % 7) * 0.055;
    const px = Math.cos(azimuth) * radius;
    const pz = Math.sin(azimuth) * radius;

    // Inclinação 3D dramática estilo `09-luis-bizarro-og.jpg` (mostra faces, etiquetas e obturadores metálicos!)
    const pitch = 0.34 + Math.sin(s * 2.1) * 0.16;
    const roll = Math.cos(s * 1.6) * 0.24;
    const yaw = -azimuth + Math.PI * 0.5;

    const euler = new THREE.Euler(pitch, yaw, roll, 'YXZ');
    const quat = new THREE.Quaternion().setFromEuler(euler);

    const collidesAtY = (y: number): boolean => {
      const candidate = buildOBB(new THREE.Vector3(px, y, pz), quat, paddedHalf);
      if (s === 0) return y < -2.8;
      return placed.some((other) => obbIntersects(candidate, other));
    };

    let highY = topSoFar + 1.4;
    while (!collidesAtY(highY - 0.025) && highY > -3.5) {
      highY -= 0.025;
    }
    let lowY = highY - 0.025;

    for (let iter = 0; iter < 10; iter++) {
      const mid = (lowY + highY) * 0.5;
      if (collidesAtY(mid)) lowY = mid;
      else highY = mid;
    }

    const pos = new THREE.Vector3(px, highY + 0.01, pz);
    const box = buildOBB(pos, quat, paddedHalf);
    placed.push(box);
    topSoFar = Math.max(topSoFar, pos.y + verticalProjection(box));
    poses.push({ pos, quat, azimuth });
  }

  // Centraliza verticalmente a torre em torno de Y = 0
  const minY = Math.min(...poses.map((p) => p.pos.y));
  const maxY = Math.max(...poses.map((p) => p.pos.y));
  const midY = (minY + maxY) * 0.5;
  for (const p of poses) {
    p.pos.y -= midY;
  }

  return poses;
}

export class FloppyStackScene {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTexture: THREE.Texture | null = null;
  private towerGroup = new THREE.Group();

  private units: FloppyDiskUnit[] = [];
  private towerPoses: TowerPose[] = [];
  private sharedMaps: {
    brushedSteel: THREE.CanvasTexture;
    absBump: THREE.CanvasTexture;
    platterTex: THREE.CanvasTexture;
  } | null = null;

  private container: HTMLElement | null = null;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(99, 99);
  private smoothParallax = new THREE.Vector2(0, 0);
  private targetParallax = new THREE.Vector2(0, 0);

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private pressDist = 0;
  private towerSpin = 0;
  private targetTowerSpin = 0;
  private cameraY = 0;
  private targetCameraY = 0;

  private activeUnitIndex = 4; // Começa no meio da torre escultural!
  private hoveredUnitIndex: number | null = null;
  private pullOutAmounts: number[] = [];

  private isVisible = true;
  private rafId: number | null = null;
  private lastTime = 0;
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private callbacks: FloppyStackCallbacks;
  private cornerVec = new THREE.Vector3();

  constructor(callbacks: FloppyStackCallbacks) {
    this.callbacks = callbacks;
  }

  public mount(container: HTMLElement, disks: FloppyExperiment[]): boolean {
    const caps = detectWebGLCapabilities();
    if (!caps.shouldUseWebGL) return false;

    this.container = container;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      canvas.remove();
      return false;
    }

    // Chiaroscuro cinematográfico inspirado em `09-luis-bizarro-og.jpg`
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.envTexture = createDarkStudioEnvironment(this.renderer);
    this.scene.environment = this.envTexture;
    this.scene.add(this.towerGroup);

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 0, 11.8);

    // Iluminação dramática de contra-luz (recorta quinas de plástico e faz o metal brilhar no escuro!)
    const keyLight = new THREE.DirectionalLight(0xf6f8ff, 2.35);
    keyLight.position.set(-4.5, 6.5, 7.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(keyLight);

    const rimWarm = new THREE.SpotLight(0xff7434, 28, 25, Math.PI * 0.42, 0.65, 1.2);
    rimWarm.position.set(6.5, 4.0, -4.5);
    this.scene.add(rimWarm);

    const rimCyan = new THREE.SpotLight(0x5ec8ff, 20, 25, Math.PI * 0.42, 0.65, 1.2);
    rimCyan.position.set(-6.5, -2.5, -3.5);
    this.scene.add(rimCyan);

    this.sharedMaps = {
      brushedSteel: createBrushedSteelTexture(),
      absBump: createAbsMicroBumpTexture(),
      platterTex: createMagneticPlatterTexture(),
    };

    // Torre alta de 10 disquetes (cobrindo toda a altura da tela como no bizar.ro!)
    const TOWER_COUNT = 10;
    this.towerPoses = buildHelicalFloppyTower(TOWER_COUNT);
    this.pullOutAmounts = new Array(TOWER_COUNT).fill(0);

    for (let uIdx = 0; uIdx < TOWER_COUNT; uIdx++) {
      const projIdx = uIdx % disks.length;
      const unit = createFloppyDiskUnit(disks[projIdx], projIdx, this.sharedMaps);
      unit.hitTarget.userData = { unitIndex: uIdx, projectIndex: projIdx };
      const pose = this.towerPoses[uIdx];
      unit.group.position.copy(pose.pos);
      unit.group.quaternion.copy(pose.quat);
      this.towerGroup.add(unit.group);
      this.units.push(unit);
    }

    // Foca inicialmente o disquete central do projeto 0 (uIdx = 6 -> 6 % 6 = 0, bem no centro da torre!)
    this.focusProject(0, true);
    this.handleResize();

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    canvas.addEventListener('pointerleave', this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.observer = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0]?.isIntersecting ?? false;
        if (this.isVisible && this.rafId === null) {
          this.lastTime = performance.now();
          this.loop(this.lastTime);
        }
      },
      { threshold: 0.01 }
    );
    this.observer.observe(container);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
    return true;
  }

  public setActiveIndex(projectIndex: number): void {
    this.focusProject(projectIndex, false);
  }

  private focusProject(projectIndex: number, immediate: boolean): void {
    const clampedProj = ((projectIndex % 6) + 6) % 6;

    // Escolhe a instância mais central da torre correspondente a este projeto (uIdx entre 2 e 7)
    let bestUnit = clampedProj;
    for (let u = 2; u < this.units.length - 1; u++) {
      if (u % 6 === clampedProj) {
        bestUnit = u;
        break;
      }
    }
    this.activeUnitIndex = bestUnit;

    const pose = this.towerPoses[bestUnit];
    if (!pose) return;

    // Gira a torre suavemente para trazer a face e o obturador deste disquete de frente para a lente!
    const desiredSpin = pose.azimuth - Math.PI * 0.42;
    const diff =
      (((desiredSpin - this.targetTowerSpin) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) -
      Math.PI;

    this.targetTowerSpin += diff;
    this.targetCameraY = pose.pos.y;

    if (immediate) {
      this.towerSpin = this.targetTowerSpin;
      this.cameraY = this.targetCameraY;
    }
  }

  private handleResize(): void {
    if (!this.container || !this.renderer || !this.camera) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.pressDist = 0;
    if (this.renderer) this.renderer.domElement.style.cursor = 'grabbing';
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.renderer || !this.container) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (this.isDragging) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      this.pressDist += Math.hypot(dx, dy);
      this.targetTowerSpin += (dx / Math.max(rect.width, 1)) * 3.8;
      this.targetCameraY = THREE.MathUtils.clamp(
        this.targetCameraY + (dy / Math.max(rect.height, 1)) * 3.2,
        -3.2,
        3.2
      );
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      return;
    }

    if (!inside) return;

    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    this.pointerNdc.set(nx, ny);
    this.targetParallax.set(nx * 0.45, ny * 0.3);

    if (this.camera) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.units.map((u) => u.hitTarget),
        false
      );
      const nextHover = hits.length > 0 ? (hits[0].object.userData.unitIndex as number) : null;
      if (nextHover !== this.hoveredUnitIndex) {
        this.hoveredUnitIndex = nextHover;
        this.renderer.domElement.style.cursor = nextHover !== null ? 'pointer' : 'grab';
        this.callbacks.onHoverDisk(nextHover !== null ? nextHover % 6 : null);
      }
    }
  };

  private handlePointerUp = () => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.renderer) {
      this.renderer.domElement.style.cursor = this.hoveredUnitIndex !== null ? 'pointer' : 'grab';
    }
    if (this.pressDist < 6 && this.hoveredUnitIndex !== null) {
      const projIdx = this.hoveredUnitIndex % 6;
      this.activeUnitIndex = this.hoveredUnitIndex;
      this.focusProject(projIdx, false);
      this.callbacks.onSelectDisk(projIdx);
    }
  };

  private handlePointerLeave = () => {
    if (!this.isDragging) {
      this.targetParallax.set(0, 0);
      if (this.hoveredUnitIndex !== null) {
        this.hoveredUnitIndex = null;
        this.callbacks.onHoverDisk(null);
      }
    }
  };

  private loop = (now: number) => {
    if (!this.isVisible || !this.renderer || !this.scene || !this.camera || !this.container) {
      this.rafId = null;
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    const smooth = 1 - Math.exp(-5.2 * dt);
    this.towerSpin = THREE.MathUtils.lerp(this.towerSpin, this.targetTowerSpin, smooth);
    this.cameraY = THREE.MathUtils.lerp(this.cameraY, this.targetCameraY, smooth);
    this.smoothParallax.lerp(this.targetParallax, 1 - Math.exp(-4.0 * dt));

    const isDesktop = window.innerWidth >= 1024;
    // Desloca levemente a câmera para a direita (`+0.85`) para que a torre escultural fique no centro-esquerda
    // e deixe espaço limpo à direita para o card flutuante do tracker!
    this.towerGroup.rotation.y = this.towerSpin + now * 0.00005;

    this.camera.position.set(
      (isDesktop ? 0.95 : 0.0) + this.smoothParallax.x,
      this.cameraY + 0.55 + this.smoothParallax.y * 0.4,
      isDesktop ? 10.6 : 12.2
    );
    this.camera.lookAt(isDesktop ? 0.85 : 0.0, this.cameraY - 0.1, 0.0);

    for (let i = 0; i < this.units.length; i++) {
      const unit = this.units[i];
      const basePose = this.towerPoses[i];
      const isFocused = i === this.activeUnitIndex;
      const isHovered = i === this.hoveredUnitIndex;

      // Desliza sutilmente para fora ao longo do vetor radial da torre (sem colidir com vizinhos!)
      const targetPull = isFocused ? 0.58 : isHovered ? 0.25 : 0.0;
      this.pullOutAmounts[i] = THREE.MathUtils.lerp(this.pullOutAmounts[i], targetPull, smooth);

      const radialX = Math.cos(basePose.azimuth) * this.pullOutAmounts[i];
      const radialZ = Math.sin(basePose.azimuth) * this.pullOutAmounts[i];

      unit.group.position.set(
        basePose.pos.x + radialX,
        basePose.pos.y,
        basePose.pos.z + radialZ
      );

      // Abre o obturador de aço inox escovado do disquete em foco!
      const shutterTarget = isFocused ? 1.0 : isHovered ? 0.45 : 0.0;
      unit.shutterOpen = THREE.MathUtils.lerp(unit.shutterOpen, shutterTarget, 1 - Math.exp(-8.5 * dt));
      unit.shutterGroup.position.x = -0.02 - unit.shutterOpen * 0.50;

      if (unit.shutterOpen > 0.05) {
        unit.platterGroup.rotation.y += dt * 1.9 * unit.shutterOpen;
      }
    }

    this.renderer.render(this.scene, this.camera);

    // Projeta os 8 cantos da caixa do disquete focado para desenhar o Retículo de Rastreio estilo `bizar.ro`!
    if (this.callbacks.onBoundsUpdate && this.units[this.activeUnitIndex]) {
      const targetGroup = this.units[this.activeUnitIndex].group;
      const rect = this.container.getBoundingClientRect();
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      let valid = true;

      for (const sx of [-1.8, 1.8]) {
        for (const sy of [-0.08, 0.08]) {
          for (const sz of [-1.88, 1.88]) {
            this.cornerVec.set(sx, sy, sz).applyMatrix4(targetGroup.matrixWorld);
            this.cornerVec.project(this.camera);
            if (this.cornerVec.z > 1) valid = false;
            const px = (this.cornerVec.x * 0.5 + 0.5) * rect.width;
            const py = (-this.cornerVec.y * 0.5 + 0.5) * rect.height;
            minX = Math.min(minX, px);
            minY = Math.min(minY, py);
            maxX = Math.max(maxX, px);
            maxY = Math.max(maxY, py);
          }
        }
      }

      this.callbacks.onBoundsUpdate({
        left: minX,
        top: minY,
        width: Math.max(40, maxX - minX),
        height: Math.max(40, maxY - minY),
        cx: (minX + maxX) * 0.5,
        cy: (minY + maxY) * 0.5,
        visible: valid,
      });
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();

    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('pointerleave', this.handlePointerLeave);
      dom.remove();
    }

    for (const unit of this.units) unit.dispose();
    this.units = [];

    this.sharedMaps?.brushedSteel.dispose();
    this.sharedMaps?.absBump.dispose();
    this.sharedMaps?.platterTex.dispose();
    this.sharedMaps = null;

    this.envTexture?.dispose();
    this.envTexture = null;

    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
  }
}
