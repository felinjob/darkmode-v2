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

export interface ProjectedReticle {
  x: number;
  y: number;
  visible: boolean;
}

export interface FloppyStackCallbacks {
  onSelectDisk: (index: number) => void;
  onHoverDisk: (index: number | null) => void;
  onReticleUpdate?: (pos: ProjectedReticle) => void;
}

interface OBB3D {
  center: THREE.Vector3;
  axes: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  half: [number, number, number];
}

interface SolvedPose {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

/**
 * Motor Físico SAT OBB extraído diretamente da engenharia do `bizar.ro` (funções Zs, ec, Dc):
 * - Constrói a Oriented Bounding Box (OBB) exata de cada disquete inclinado em 3D.
 * - Executa o Teste do Eixo Separador (SAT) completo em 15 eixos (3 de A + 3 de B + 9 produtos vetoriais).
 * - Deixa cada disquete cair sob gravidade + 10 passos de busca binária até encostar exatamente
 *   sobre os disquetes de baixo sem NENHUMA intersecção de polígonos!
 */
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
      if (cross.lengthSq() > 1e-6) {
        testAxes.push(cross.normalize());
      }
    }
  }

  for (const axis of testAxes) {
    const dist = Math.abs(delta.dot(axis));
    if (dist > projectExtent(a, axis) + projectExtent(b, axis)) {
      return false; // Eixo separador encontrado -> ZERO colisão!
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
 * Soluciona uma torre/pilha orgânica irregular estilo `bizar.ro` (com inclinações 3D reais e
 * contato rígido sub-milimétrico garantido por SAT OBB + busca binária).
 */
function solveIrregularPilePoses(
  indices: number[],
  baseX: number,
  baseZ: number,
  floorY: number
): Map<number, SolvedPose> {
  const placed: OBB3D[] = [];
  const result = new Map<number, SolvedPose>();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  let topSoFar = floorY;

  indices.forEach((diskIdx, slot) => {
    // Semente determinística mas irregular por disco (parece uma pilha real largada na mesa!)
    const angle = slot * goldenAngle + Math.sin(diskIdx * 2.7 + 0.4) * 0.45;
    const radius = 0.24 + ((diskIdx * 37) % 10) * 0.028;
    const px = baseX + Math.cos(angle) * radius;
    const pz = baseZ + Math.sin(angle) * radius;

    // Pequena inclinação 3D realista quando apoiado sobre a quina de outro disquete!
    const tiltX = slot === 0 ? 0 : Math.sin(diskIdx * 1.9 + slot) * 0.085;
    const tiltZ = slot === 0 ? 0 : Math.cos(diskIdx * 2.3 - slot) * 0.075;
    const rotY = -0.45 + Math.sin(diskIdx * 3.1) * 0.65;

    const euler = new THREE.Euler(tiltX, rotY, tiltZ, 'YXZ');
    const quat = new THREE.Quaternion().setFromEuler(euler);

    const collidesAtY = (y: number): boolean => {
      const candidate = buildOBB(new THREE.Vector3(px, y, pz), quat, FLOPPY_HALF_EXTENTS);
      if (y - verticalProjection(candidate) < floorY) return true;
      return placed.some((other) => obbIntersects(candidate, other));
    };

    // Desce do topo em passos de 0.02 até tocar o chão ou o disquete de baixo
    let highY = topSoFar + 0.65;
    while (!collidesAtY(highY - 0.02) && highY > floorY - 1) {
      highY -= 0.02;
    }
    let lowY = highY - 0.02;

    // 10 iterações de busca binária para repouso físico exato sem interpenetração!
    for (let iter = 0; iter < 10; iter++) {
      const mid = (lowY + highY) * 0.5;
      if (collidesAtY(mid)) lowY = mid;
      else highY = mid;
    }

    const finalPos = new THREE.Vector3(px, highY + 0.004, pz);
    const finalBox = buildOBB(finalPos, quat, FLOPPY_HALF_EXTENTS);
    placed.push(finalBox);
    topSoFar = Math.max(topSoFar, finalPos.y + verticalProjection(finalBox));

    result.set(diskIdx, { pos: finalPos, quat });
  });

  return result;
}

export class FloppyStackScene {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTexture: THREE.Texture | null = null;
  private stageGroup = new THREE.Group();

  private units: FloppyDiskUnit[] = [];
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
  private userSpin = 0;
  private spinVelocity = 0;

  private activeIndex = 0;
  private hoveredIndex: number | null = null;
  private cachedPilePoses = new Map<number, SolvedPose>();
  private lastSolvedKey = '';

  private isVisible = true;
  private rafId: number | null = null;
  private lastTime = 0;
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private callbacks: FloppyStackCallbacks;
  private tempProj = new THREE.Vector3();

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

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.envTexture = createDarkStudioEnvironment(this.renderer);
    this.scene.environment = this.envTexture;
    this.scene.add(this.stageGroup);

    // Câmera enquadrada de modo que os disquetes fiquem 100% na zona central-esquerda (sem invadir o texto da direita!)
    this.camera = new THREE.PerspectiveCamera(27, 1, 0.1, 50);
    this.camera.position.set(0.0, 6.2, 11.4);
    this.camera.lookAt(0.2, 0.15, 0.0);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(-3.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0004;
    this.scene.add(keyLight);

    const rimCopper = new THREE.SpotLight(0xff7434, 24, 24, Math.PI * 0.4, 0.65, 1.2);
    rimCopper.position.set(6.8, 4.2, -4.8);
    this.scene.add(rimCopper);

    const coolRim = new THREE.DirectionalLight(0x7dd3fc, 1.25);
    coolRim.position.set(-7.0, 3.8, -1.2);
    this.scene.add(coolRim);

    const shadowCatcherGeo = new THREE.PlaneGeometry(26, 26);
    shadowCatcherGeo.rotateX(-Math.PI / 2);
    const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.56 });
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
    shadowCatcher.position.y = -1.52;
    shadowCatcher.receiveShadow = true;
    this.stageGroup.add(shadowCatcher);

    this.sharedMaps = {
      brushedSteel: createBrushedSteelTexture(),
      absBump: createAbsMicroBumpTexture(),
      platterTex: createMagneticPlatterTexture(),
    };

    this.units = disks.map((disk, idx) => {
      const unit = createFloppyDiskUnit(disk, idx, this.sharedMaps!);
      this.stageGroup.add(unit.group);
      return unit;
    });

    this.recomputePilePhysics(true);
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

  private recomputePilePhysics(snapImmediately = false): void {
    const isDesktop = window.innerWidth >= 1024;
    const key = `${this.activeIndex}-${isDesktop ? 'd' : 'm'}`;
    if (key === this.lastSolvedKey && !snapImmediately) return;
    this.lastSolvedKey = key;

    // Pilha irregular à esquerda (x = -2.85) e disco inspecionado ao centro (x = +0.15, z = 1.05)
    // mantendo proporção elegante sem jamais tocar o título no topo-esquerdo nem a coluna da direita!
    const pileBaseX = isDesktop ? -3.25 : -1.05;
    const pileBaseZ = isDesktop ? -0.45 : -1.45;
    const floorY = -1.52;

    const pileIndices: number[] = [];
    for (let i = this.units.length - 1; i >= 0; i--) {
      if (i !== this.activeIndex) pileIndices.push(i);
    }

    this.cachedPilePoses = solveIrregularPilePoses(pileIndices, pileBaseX, pileBaseZ, floorY);

    if (snapImmediately) {
      const inspectPos = this.getInspectTargetPos(isDesktop, 0);
      const inspectQuat = this.getInspectTargetQuat();
      for (let i = 0; i < this.units.length; i++) {
        const u = this.units[i];
        if (i === this.activeIndex) {
          u.group.position.copy(inspectPos);
          u.group.quaternion.copy(inspectQuat);
        } else {
          const solved = this.cachedPilePoses.get(i);
          if (solved) {
            u.group.position.copy(solved.pos);
            u.group.quaternion.copy(solved.quat);
          }
        }
      }
    }
  }

  private getInspectTargetPos(isDesktop: boolean, timeMs: number): THREE.Vector3 {
    const bob = Math.sin(timeMs * 0.0018) * 0.035;
    return new THREE.Vector3(
      isDesktop ? 0.62 : 0.0,
      (isDesktop ? 0.25 : 0.85) + bob,
      isDesktop ? 0.95 : 1.15
    );
  }

  private getInspectTargetQuat(): THREE.Quaternion {
    const euler = new THREE.Euler(
      0.66,
      -0.16 + this.userSpin + this.smoothParallax.x * 0.16,
      0.03 - this.smoothParallax.x * 0.04,
      'YXZ'
    );
    return new THREE.Quaternion().setFromEuler(euler);
  }

  public setActiveIndex(index: number): void {
    const next = Math.max(0, Math.min(this.units.length - 1, index));
    if (next !== this.activeIndex) {
      this.activeIndex = next;
      this.userSpin = 0;
      this.recomputePilePhysics(false);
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
    this.recomputePilePhysics(false);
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
      const deltaAngle = (dx / Math.max(rect.width, 1)) * 3.4;
      this.userSpin += deltaAngle;
      this.spinVelocity = deltaAngle * 14;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      return;
    }

    if (!inside) return;

    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    this.pointerNdc.set(nx, ny);
    this.targetParallax.set(nx * 0.45, ny * 0.28);

    if (this.camera) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.units.map((u) => u.hitTarget),
        false
      );
      const nextHover = hits.length > 0 ? (hits[0].object.userData.diskIndex as number) : null;
      if (nextHover !== this.hoveredIndex) {
        this.hoveredIndex = nextHover;
        this.renderer.domElement.style.cursor = nextHover !== null ? 'pointer' : 'grab';
        this.callbacks.onHoverDisk(nextHover);
      }
    }
  };

  private handlePointerUp = () => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.renderer) {
      this.renderer.domElement.style.cursor = this.hoveredIndex !== null ? 'pointer' : 'grab';
    }
    if (this.pressDist < 6 && this.hoveredIndex !== null) {
      this.setActiveIndex(this.hoveredIndex);
      this.callbacks.onSelectDisk(this.hoveredIndex);
    }
  };

  private handlePointerLeave = () => {
    if (!this.isDragging) {
      this.targetParallax.set(0, 0);
      if (this.hoveredIndex !== null) {
        this.hoveredIndex = null;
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

    if (!this.isDragging) {
      this.userSpin += this.spinVelocity * dt;
      this.spinVelocity *= Math.exp(-4.5 * dt);
    }

    this.recomputePilePhysics(false);

    const camLerp = 1 - Math.exp(-4.2 * dt);
    this.smoothParallax.lerp(this.targetParallax, camLerp);

    const isDesktop = window.innerWidth >= 1024;
    this.camera.position.set(
      (isDesktop ? 0.65 : 0.0) + this.smoothParallax.x,
      (isDesktop ? 6.6 : 7.4) + this.smoothParallax.y * 0.45,
      isDesktop ? 13.2 : 14.2
    );
    this.camera.lookAt(isDesktop ? 0.55 : 0.0, -0.05, 0.0);

    const posLerp = 1 - Math.exp(-6.5 * dt);
    const inspectPos = this.getInspectTargetPos(isDesktop, now);
    const inspectQuat = this.getInspectTargetQuat();

    for (let i = 0; i < this.units.length; i++) {
      const unit = this.units[i];
      const isActive = i === this.activeIndex;
      const isHovered = i === this.hoveredIndex;

      if (isActive) {
        const horizDist = Math.hypot(
          unit.group.position.x - inspectPos.x,
          unit.group.position.z - inspectPos.z
        );
        const arcY = horizDist > 0.3 ? Math.min(0.9, horizDist * 0.28) : 0;
        const targetWithArc = inspectPos.clone();
        targetWithArc.y += arcY;

        unit.group.position.lerp(targetWithArc, posLerp);
        unit.group.quaternion.slerp(inspectQuat, posLerp);
      } else {
        const solved = this.cachedPilePoses.get(i);
        if (solved) {
          const target = solved.pos.clone();
          if (isHovered) {
            target.z += 0.26;
            target.x += 0.12;
          }
          const horizDist = Math.hypot(
            unit.group.position.x - target.x,
            unit.group.position.z - target.z
          );
          if (horizDist > 0.35) target.y += Math.min(0.85, horizDist * 0.25);

          unit.group.position.lerp(target, posLerp);
          unit.group.quaternion.slerp(solved.quat, posLerp);
        }
      }

      const targetOpen = isActive ? 1.0 : isHovered ? 0.38 : 0.0;
      unit.shutterOpen = THREE.MathUtils.lerp(unit.shutterOpen, targetOpen, 1 - Math.exp(-8.5 * dt));
      unit.shutterGroup.position.x = -0.02 - unit.shutterOpen * 0.50;

      if (unit.shutterOpen > 0.05) {
        unit.platterGroup.rotation.y += dt * 1.85 * unit.shutterOpen;
      }
    }

    this.renderer.render(this.scene, this.camera);

    // Projeta a borda direita exata (+1.82) do disquete ativo para conectar limpa à ficha da direita!
    if (this.callbacks.onReticleUpdate && this.units[this.activeIndex]) {
      const activeObj = this.units[this.activeIndex].group;
      this.tempProj.set(1.82, 0.06, 0.1).applyMatrix4(activeObj.matrixWorld);
      this.tempProj.project(this.camera);
      const rect = this.container.getBoundingClientRect();
      const sx = (this.tempProj.x * 0.5 + 0.5) * rect.width;
      const sy = (-this.tempProj.y * 0.5 + 0.5) * rect.height;
      this.callbacks.onReticleUpdate({
        x: sx,
        y: sy,
        visible: this.tempProj.z < 1,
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
