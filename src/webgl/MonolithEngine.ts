import * as THREE from 'three';
import {
  KINETIC_PARTICLE_FRAGMENT_SHADER,
  KINETIC_PARTICLE_VERTEX_SHADER,
} from './monolithShaders';
import { sampleParticleTextPositions } from './particleTextSampler';
import {
  CONSTELLATION_CATALOG,
  CONSTELLATION_LINES,
  DEFAULT_OBSERVER,
  equatorialToLocalUnitVector,
  findHoveredConstellation,
  galacticToEquatorial,
  projectSkyCatalog,
  transformSkyPointToWorld,
  type HoveredConstellationHit,
  type ProjectedStar,
  type ScreenProjectedConstellation,
} from '../core/celestialCatalog';
import type { KineticState } from '../core/monolithPhysics';
import type { AudioSpectrumMetrics } from '../audio/CyberfunkAudioEngine';

export interface MonolithFrameTelemetry {
  kinetic: KineticState;
  spectrum: AudioSpectrumMetrics;
  mouseNdcX: number;
  mouseNdcY: number;
}

export interface MonolithEngineCallbacks {
  onFrame: (dt: number) => MonolithFrameTelemetry;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface CelestialSkyStats {
  visibleStarCount: number;
  featuredConstellations: string[];
}

const _mouseVec2 = new THREE.Vector2();
const _projVec3 = new THREE.Vector3();
const _highlightVec3 = new THREE.Vector3();
const SPHERE_RADIUS = 1.62;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface CelestialFieldData {
  skyPos: Float32Array;
  altSkyPos: Float32Array;
  layers: Float32Array;
  sizes: Float32Array;
  brightness: Float32Array;
  orangeFlags: Float32Array;
  starById: Map<string, ProjectedStar>;
  stats: CelestialSkyStats;
}

/**
 * Generates the razor-sharp 3D Celestial Sky Map (Mapa Celeste) particle attributes
 * computed accurately for any visitor's geographic (latDeg, lonDeg) and live UTC time:
 * - Precision Armillary Astrolabe Skeleton (Local Horizon + 4 cardinal compass spikes + degree ticks,
 *   Meridian arc, Prime Vertical, true latitude-tilted Celestial Equator & Ecliptic rings)
 * - 96 real bright catalog stars (with 4-point diffraction star glints & magnitude sizing)
 * - 13 real astronomical constellation stick figures (Cruzeiro do Sul, Órion, Escorpião, Centauro, etc.)
 * - True tilted Milky Way (Via Láctea) galactic plane river & deep-sky starfield
 * - ~12% physics-roaming Cyberfunk Orange particles that orbit & re-dock across stars & armillary rings
 */
function buildCelestialFieldData(
  particleCount: number,
  latDeg: number,
  lonDeg: number,
  date: Date,
): CelestialFieldData {
  const skyPos = new Float32Array(particleCount * 3);
  const altSkyPos = new Float32Array(particleCount * 3);
  const layers = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);
  const brightness = new Float32Array(particleCount);
  const orangeFlags = new Float32Array(particleCount);

  const projected = projectSkyCatalog(latDeg, lonDeg, date);
  const starById = new Map<string, ProjectedStar>();
  for (const s of projected.stars) {
    starById.set(s.id, s);
  }

  // Resolve valid constellation vector pairs
  const validLines: Array<[ProjectedStar, ProjectedStar]> = [];
  for (const [idA, idB] of CONSTELLATION_LINES) {
    const a = starById.get(idA);
    const b = starById.get(idB);
    if (a && b) validLines.push([a, b]);
  }

  // Deterministic PRNG so layout is always structured, balanced, and flicker-free
  let rng = 842179;
  const nextRand = () => {
    rng = (rng * 48271) % 2147483647;
    return (rng - 1) / 2147483646;
  };
  const gaussianRand = () => {
    const u1 = Math.max(1e-6, nextRand());
    const u2 = nextRand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  // Pre-sample warm orange giant anchors + armillary ring anchors for roaming orange particles
  const orangeAnchors: Array<[number, number, number]> = [];
  for (const s of projected.stars) {
    if (s.warm || s.mag < 1.3) {
      orangeAnchors.push([s.x * SPHERE_RADIUS, s.y * SPHERE_RADIUS, s.z * SPHERE_RADIUS]);
    }
  }
  for (let k = 0; k < 48; k++) {
    const ang = (k / 48) * Math.PI * 2;
    orangeAnchors.push([Math.cos(ang) * SPHERE_RADIUS, 0, Math.sin(ang) * SPHERE_RADIUS]);
  }

  // Partition exact particle budgets for crisp, unmistakably defined architectural form:
  const armillaryEnd = Math.floor(particleCount * 0.30);     // 30% razor-sharp astrolabe rings & degree ticks
  const constLinesEnd = Math.floor(particleCount * 0.44);    // 14% crisp dotted constellation vector lines
  const brightStarsEnd = Math.floor(particleCount * 0.62);   // 18% real catalog bright stars + 4-pt star glints
  const milkyWayEnd = Math.floor(particleCount * 0.88);      // 26% true tilted Milky Way (Via Láctea) band
  // Remaining 12% = deep-sky spherical starfield

  const R = SPHERE_RADIUS;
  const setPoint = (
    i: number,
    x: number,
    y: number,
    z: number,
    layer: number,
    size: number,
    bright: number,
    isOrange: boolean,
  ) => {
    const i3 = i * 3;
    skyPos[i3] = x;
    skyPos[i3 + 1] = y;
    skyPos[i3 + 2] = z;
    layers[i] = layer;
    sizes[i] = size;
    brightness[i] = bright;
    orangeFlags[i] = isOrange ? 1.0 : 0.0;

    if (isOrange && orangeAnchors.length > 0) {
      const anchor = orangeAnchors[Math.floor(nextRand() * orangeAnchors.length)];
      altSkyPos[i3] = anchor[0];
      altSkyPos[i3 + 1] = anchor[1];
      altSkyPos[i3 + 2] = anchor[2];
    } else {
      altSkyPos[i3] = x;
      altSkyPos[i3 + 1] = y;
      altSkyPos[i3 + 2] = z;
    }
  };

  // Precompute real Celestial Equator & Ecliptic ring points for the observer's exact latitude & LST
  const equatorSamples = 360;
  const equatorPts: Array<[number, number, number]> = [];
  const eclipticPts: Array<[number, number, number]> = [];
  const obliquityRad = (23.439 * Math.PI) / 180;

  for (let k = 0; k < equatorSamples; k++) {
    const raHours = (k / equatorSamples) * 24;
    const eqVec = equatorialToLocalUnitVector(raHours, 0, latDeg, projected.lstRad);
    equatorPts.push([eqVec.x * R, eqVec.y * R, eqVec.z * R]);

    // Ecliptic declination at right ascension alpha: tan(dec) = sin(alpha) * tan(obliquity)
    const raRad = (raHours * 15 * Math.PI) / 180;
    const eclDecDeg = (Math.atan(Math.sin(raRad) * Math.tan(obliquityRad)) * 180) / Math.PI;
    const eclVec = equatorialToLocalUnitVector(raHours, eclDecDeg, latDeg, projected.lstRad);
    eclipticPts.push([eclVec.x * (R * 0.995), eclVec.y * (R * 0.995), eclVec.z * (R * 0.995)]);
  }

  // --- 1) Precision Armillary Astrolabe Skeleton (Layer 0) ---
  for (let i = 0; i < armillaryEnd; i++) {
    const role = nextRand();
    const jitter = 0.008;
    const jx = (nextRand() - 0.5) * jitter;
    const jy = (nextRand() - 0.5) * jitter;
    const jz = (nextRand() - 0.5) * jitter;

    if (role < 0.30) {
      // Local Horizon Ring (y = 0) — bold architectural equator separating visible sky above from nadir below
      const ang = nextRand() * Math.PI * 2;
      const rBand = R * (1.0 + (nextRand() - 0.5) * 0.012);
      const isOrange = nextRand() < 0.10;
      setPoint(
        i,
        Math.cos(ang) * rBand + jx,
        jy * 0.7,
        Math.sin(ang) * rBand + jz,
        0,
        1.55 + nextRand() * 1.15,
        0.95,
        isOrange,
      );
    } else if (role < 0.40) {
      // 36 Horizon Azimuth Degree Ticks + 4 Prominent Cardinal Compass Spikes (N, E, S, O)
      const isCardinal = nextRand() < 0.45;
      const tickIdx = isCardinal ? Math.floor(nextRand() * 4) * 9 : Math.floor(nextRand() * 36);
      const ang = (tickIdx / 36) * Math.PI * 2;
      const tickLen = isCardinal ? 0.14 : 0.055;
      const t = nextRand();
      const rTick = R + (t - 0.25) * tickLen;
      const isOrange = isCardinal && nextRand() < 0.42;
      setPoint(
        i,
        Math.cos(ang) * rTick + jx * 0.5,
        jy * 0.5,
        Math.sin(ang) * rTick + jz * 0.5,
        0,
        isCardinal ? 1.85 + nextRand() * 1.1 : 1.25 + nextRand() * 0.8,
        isCardinal ? 1.0 : 0.72,
        isOrange,
      );
    } else if (role < 0.58) {
      // Local Meridian Ring (North - Zenith - South - Nadir great circle, x = 0)
      const ang = nextRand() * Math.PI * 2;
      const isOrange = nextRand() < 0.08;
      setPoint(
        i,
        jx * 0.8,
        Math.sin(ang) * R + jy,
        Math.cos(ang) * R + jz,
        0,
        1.35 + nextRand() * 1.0,
        0.74,
        isOrange,
      );
    } else if (role < 0.74) {
      // True Latitude-Tilted Celestial Equator Ring
      const pt = equatorPts[Math.floor(nextRand() * equatorPts.length)];
      const isOrange = nextRand() < 0.09;
      setPoint(
        i,
        pt[0] + jx,
        pt[1] + jy,
        pt[2] + jz,
        0,
        1.35 + nextRand() * 1.0,
        pt[1] >= 0 ? 0.82 : 0.42,
        isOrange,
      );
    } else if (role < 0.90) {
      // True Ecliptic (Solar Path) Ring — carries elevated Cyberfunk orange presence!
      const pt = eclipticPts[Math.floor(nextRand() * eclipticPts.length)];
      const isOrange = nextRand() < 0.28;
      setPoint(
        i,
        pt[0] + jx,
        pt[1] + jy,
        pt[2] + jz,
        0,
        1.4 + nextRand() * 1.15,
        pt[1] >= 0 ? 0.88 : 0.45,
        isOrange,
      );
    } else {
      // Subtle Altitude Parallel (+30° and +60° dome rings) + Zenith Crown Pointer
      const sub = nextRand();
      if (sub < 0.82) {
        const altDeg = nextRand() < 0.62 ? 30 : 60;
        const altRad = (altDeg * Math.PI) / 180;
        const ang = nextRand() * Math.PI * 2;
        const ringR = Math.cos(altRad) * R;
        const ringY = Math.sin(altRad) * R;
        setPoint(
          i,
          Math.cos(ang) * ringR + jx,
          ringY + jy * 0.6,
          Math.sin(ang) * ringR + jz,
          0,
          1.15 + nextRand() * 0.75,
          0.52,
          nextRand() < 0.07,
        );
      } else {
        // Vertical Zenith-to-Nadir Compass Hairline near the Zenith Crown (+Y)
        const yPole = R * (0.86 + nextRand() * 0.24);
        setPoint(
          i,
          jx * 0.7,
          yPole,
          jz * 0.7,
          0,
          1.6 + nextRand() * 1.0,
          0.95,
          nextRand() < 0.35,
        );
      }
    }
  }

  // --- 2) Real Constellation Stick-Figure Vector Lines (Layer 0) ---
  const lineCount = constLinesEnd - armillaryEnd;
  for (let k = 0; k < lineCount; k++) {
    const i = armillaryEnd + k;
    const [starA, starB] = validLines[k % validLines.length];
    // Avoid drawing right on top of the star cores (trim 6% from endpoints for architectural elegance)
    const t = 0.06 + nextRand() * 0.88;
    const lx = starA.x + (starB.x - starA.x) * t;
    const ly = starA.y + (starB.y - starA.y) * t;
    const lz = starA.z + (starB.z - starA.z) * t;
    const len = Math.hypot(lx, ly, lz) || 1;
    const rLine = R * 0.988;

    const bothAbove = starA.aboveHorizon || starB.aboveHorizon;
    const bright = bothAbove ? 0.76 : 0.32;
    const isOrange = nextRand() < 0.08;

    setPoint(
      i,
      (lx / len) * rLine + (nextRand() - 0.5) * 0.006,
      (ly / len) * rLine + (nextRand() - 0.5) * 0.006,
      (lz / len) * rLine + (nextRand() - 0.5) * 0.006,
      0,
      1.2 + nextRand() * 0.85,
      bright,
      isOrange,
    );
  }

  // --- 3) 96 Real Bright Catalog Stars with 4-Point Diffraction Glints (Layer 1) ---
  // Weight particle allocation by real visual magnitude so Sirius, Canopus, Alfa Centauri,
  // Arcturus, Vega, Rigel, Betelgeuse, Antares & Acrux shine unmistakably!
  const starWeights = projected.stars.map((s) => Math.max(0.25, Math.pow(1.68, 2.8 - s.mag)));
  const starCdf = new Float32Array(projected.stars.length);
  let starWeightSum = 0;
  for (let s = 0; s < starWeights.length; s++) starWeightSum += starWeights[s];
  let acc = 0;
  for (let s = 0; s < starWeights.length; s++) {
    acc += starWeights[s] / starWeightSum;
    starCdf[s] = acc;
  }
  starCdf[starCdf.length - 1] = 1;

  for (let i = constLinesEnd; i < brightStarsEnd; i++) {
    const rPick = nextRand();
    let lo = 0;
    let hi = starCdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (starCdf[mid] < rPick) lo = mid + 1;
      else hi = mid;
    }
    const star = projected.stars[lo];

    // Construct tangent basis (t1, t2) on the sphere around this star for a crisp star core + diffraction cross
    const nx = star.x;
    const ny = star.y;
    const nz = star.z;
    const upX = Math.abs(ny) < 0.9 ? 0 : 1;
    const upY = Math.abs(ny) < 0.9 ? 1 : 0;
    const upZ = 0;
    let t1x = upY * nz - upZ * ny;
    let t1y = upZ * nx - upX * nz;
    let t1z = upX * ny - upY * nx;
    const t1Len = Math.hypot(t1x, t1y, t1z) || 1;
    t1x /= t1Len;
    t1y /= t1Len;
    t1z /= t1Len;
    const t2x = ny * t1z - nz * t1y;
    const t2y = nz * t1x - nx * t1z;
    const t2z = nx * t1y - ny * t1x;

    const magBoost = Math.max(0.35, Math.min(1.65, (3.2 - star.mag) / 2.2));
    let ox = 0;
    let oy = 0;
    let oz = 0;
    const pattern = nextRand();

    if (pattern < 0.64) {
      // Dense luminous stellar core
      const rad = Math.pow(nextRand(), 1.8) * 0.028 * magBoost;
      const ang = nextRand() * Math.PI * 2;
      const c = Math.cos(ang) * rad;
      const s = Math.sin(ang) * rad;
      ox = t1x * c + t2x * s;
      oy = t1y * c + t2y * s;
      oz = t1z * c + t2z * s;
    } else {
      // Crisp 4-point astronomical diffraction spike cross for iconic bright stars
      const spikeDist = (nextRand() * 2 - 1) * 0.068 * magBoost;
      if (nextRand() < 0.5) {
        ox = t1x * spikeDist;
        oy = t1y * spikeDist;
        oz = t1z * spikeDist;
      } else {
        ox = t2x * spikeDist;
        oy = t2y * spikeDist;
        oz = t2z * spikeDist;
      }
    }

    const rStar = R * 0.99;
    const bright = star.aboveHorizon ? 1.0 : 0.44;
    // Real K/M orange-giant stars (Betelgeuse, Antares, Aldebaran, Arcturus, Gacrux...) glow warm Cyberfunk orange!
    const isOrange = star.warm ? nextRand() < 0.72 : nextRand() < 0.06;

    setPoint(
      i,
      nx * rStar + ox,
      ny * rStar + oy,
      nz * rStar + oz,
      1,
      (1.75 + magBoost * 1.15) * (0.75 + nextRand() * 0.45),
      bright,
      isOrange,
    );
  }

  // --- 4) Real Tilted Milky Way (Via Láctea) Band (Layer 2) ---
  for (let i = brightStarsEnd; i < milkyWayEnd; i++) {
    // Cluster slightly denser toward the Galactic Core (l ~ 0° / Sagittarius-Scorpius)
    let lDeg = nextRand() * 360;
    if (nextRand() < 0.36) {
      lDeg = ((gaussianRand() * 42) % 360 + 360) % 360;
    }
    // Natural Gaussian galactic latitude spread ±8.5° around the galactic plane
    const bDeg = Math.max(-28, Math.min(28, gaussianRand() * 7.8));
    const eq = galacticToEquatorial(lDeg, bDeg);
    const vec = equatorialToLocalUnitVector(eq.raHours, eq.decDeg, latDeg, projected.lstRad);

    // Subtle spherical shell thickness so the Milky Way has volumetric depth inside the astrolabe
    const rShell = R * (0.94 + nextRand() * 0.075);
    const coreDensityBoost = Math.exp(-Math.pow(((lDeg + 180) % 360) - 180, 2) / 2800);
    const aboveBoost = vec.altDeg > 0 ? 1.0 : 0.42;
    const bright = Math.min(1, (0.48 + coreDensityBoost * 0.48) * aboveBoost);
    const isOrange = nextRand() < (0.09 + coreDensityBoost * 0.12);

    setPoint(
      i,
      vec.x * rShell,
      vec.y * rShell,
      vec.z * rShell,
      2,
      1.0 + nextRand() * 1.35,
      bright,
      isOrange,
    );
  }

  // --- 5) Deep-Sky Background Spherical Starfield (Layer 2) ---
  for (let i = milkyWayEnd; i < particleCount; i++) {
    const u = nextRand() * Math.PI * 2;
    const cosTheta = 2 * nextRand() - 1;
    const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
    const rField = R * (0.92 + nextRand() * 0.11);
    const x = sinTheta * Math.cos(u) * rField;
    const y = cosTheta * rField;
    const z = sinTheta * Math.sin(u) * rField;
    const isOrange = nextRand() < 0.14;

    setPoint(
      i,
      x,
      y,
      z,
      2,
      0.95 + nextRand() * 1.25,
      y >= 0 ? 0.62 : 0.30,
      isOrange,
    );
  }

  return {
    skyPos,
    altSkyPos,
    layers,
    sizes,
    brightness,
    orangeFlags,
    starById,
    stats: {
      visibleStarCount: projected.visibleCount,
      featuredConstellations: projected.featuredConstellations,
    },
  };
}

export class MonolithEngine {
  private container: HTMLElement;
  private callbacks: MonolithEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particleGeometry: THREE.BufferGeometry;
  private particleMaterial: THREE.ShaderMaterial;
  private particleCount: number;
  private starById: Map<string, ProjectedStar> = new Map();
  private disposables: Array<{ dispose: () => void }> = [];

  private frameId = 0;
  private isDisposed = false;
  private lastTimeMs = performance.now();
  private elapsedSec = 0;
  private smoothParallaxX = 0;
  private smoothParallaxY = 0;
  private verticalOffset = 0;
  private sphereScale = 0.96;

  // Live shader transform mirror for exact 3D -> 2D constellation leader-line projection
  private lastRotX = 0.36;
  private lastRotY = -0.22;
  private lastRotZ = 0;
  private lastFloatY = 0;
  private lastBassScale = 1;
  private targetHighlightActive = 0;
  private smoothHighlightActive = 0;

  private boundResize: () => void;
  private boundContextLost: (event: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, callbacks: MonolithEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.particleCount = this.isSoftwareGl ? 18000 : 34000;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050506');

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.applyResponsiveCamera(width, height);

    const { geometry, material } = this.buildParticleSystem(pixelRatio);
    this.particleGeometry = geometry;
    this.particleMaterial = material;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.boundResize = this.handleResize.bind(this);
    this.boundContextLost = (event: Event) => {
      event.preventDefault();
      this.cancelScheduledFrame();
      this.callbacks.onContextLost?.();
    };
    this.boundContextRestored = () => {
      this.callbacks.onContextRestored?.();
      this.scheduleNextTick();
    };

    window.addEventListener('resize', this.boundResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored, false);

    this.tick();
  }

  /**
   * Re-projects the entire 3D Celestial Sphere, bright catalog stars, constellations,
   * celestial equator, ecliptic, and tilted Milky Way for the visitor's real GPS position!
   */
  public setObserverLocation(latDeg: number, lonDeg: number, date: Date = new Date()): CelestialSkyStats {
    const field = buildCelestialFieldData(this.particleCount, latDeg, lonDeg, date);
    this.starById = field.starById;
    if (!this.isDisposed && this.particleGeometry) {
      const updateAttr = (name: string, data: Float32Array) => {
        const attr = this.particleGeometry.getAttribute(name) as THREE.BufferAttribute | undefined;
        if (attr) {
          attr.copyArray(data);
          attr.needsUpdate = true;
        }
      };
      updateAttr('aSkyPos', field.skyPos);
      updateAttr('aAltSkyPos', field.altSkyPos);
      updateAttr('aLayer', field.layers);
      updateAttr('aSize', field.sizes);
      updateAttr('aBrightness', field.brightness);
      updateAttr('aOrangeFlag', field.orangeFlags);
    }
    return field.stats;
  }

  /**
   * Highlights the currently inspected constellation in the WebGL particle shader.
   */
  public setHighlightedConstellation(localAnchor: [number, number, number] | null): void {
    if (localAnchor) {
      _highlightVec3.set(localAnchor[0], localAnchor[1], localAnchor[2]);
      this.targetHighlightActive = 1;
    } else {
      this.targetHighlightActive = 0;
    }
  }

  /**
   * Projects all 13 astronomical constellations from the live rotated 3D celestial sphere
   * into exact viewport CSS pixels matching the rendered WebGL stars.
   */
  public getProjectedConstellations(): ScreenProjectedConstellation[] {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const rStar = SPHERE_RADIUS * 0.99;
    const effectiveScale = this.sphereScale * this.lastBassScale;

    const projectStar = (star: ProjectedStar) => {
      const lx = star.x * rStar;
      const ly = star.y * rStar;
      const lz = star.z * rStar;
      const world = transformSkyPointToWorld(
        lx,
        ly,
        lz,
        this.lastRotX,
        this.lastRotY,
        this.lastRotZ,
        effectiveScale,
        this.verticalOffset,
        this.lastFloatY,
      );
      _projVec3.set(world.x, world.y, world.z).project(this.camera);
      const sx = (_projVec3.x * 0.5 + 0.5) * width;
      const sy = (-_projVec3.y * 0.5 + 0.5) * height;
      return { sx, sy, worldZ: world.z, local: [lx, ly, lz] as [number, number, number] };
    };

    const results: ScreenProjectedConstellation[] = [];

    for (const meta of CONSTELLATION_CATALOG) {
      const starScreenMap = new Map<string, ReturnType<typeof projectStar>>();
      const screenStars: Array<[number, number]> = [];

      let primaryStar: ProjectedStar | null = null;
      let primaryProj: ReturnType<typeof projectStar> | null = null;
      let sumZ = 0;
      let count = 0;

      for (const sid of meta.starIds) {
        const star = this.starById.get(sid);
        if (!star) continue;
        const proj = projectStar(star);
        starScreenMap.set(sid, proj);
        screenStars.push([proj.sx, proj.sy]);
        sumZ += proj.worldZ;
        count += 1;
        // Anchor leader line onto the brightest catalog star of this constellation
        if (!primaryStar || star.mag < primaryStar.mag) {
          primaryStar = star;
          primaryProj = proj;
        }
      }

      if (!primaryStar || !primaryProj || count === 0) continue;

      const screenSegments: Array<[number, number, number, number]> = [];
      for (const [idA, idB] of meta.segments) {
        const a = starScreenMap.get(idA);
        const b = starScreenMap.get(idB);
        if (a && b) {
          screenSegments.push([a.sx, a.sy, b.sx, b.sy]);
        }
      }

      results.push({
        meta,
        anchorX: primaryProj.sx,
        anchorY: primaryProj.sy,
        anchorWorldZ: sumZ / count,
        altDeg: primaryStar.altDeg,
        aboveHorizon: primaryStar.aboveHorizon,
        localAnchor: primaryProj.local,
        screenSegments,
        screenStars,
      });
    }

    return results;
  }

  /**
   * Returns the closest front-hemisphere constellation under the given viewport CSS coordinates.
   */
  public pickConstellationAtScreenPoint(
    clientX: number,
    clientY: number,
    maxDistPx = 46,
  ): HoveredConstellationHit | null {
    const projected = this.getProjectedConstellations();
    return findHoveredConstellation(clientX, clientY, projected, maxDistPx);
  }

  private buildParticleSystem(pixelRatio: number): {
    geometry: THREE.BufferGeometry;
    material: THREE.ShaderMaterial;
  } {
    const particleCount = this.particleCount;
    const positions = new Float32Array(particleCount * 3);
    const scatterPos = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount);

    let rng = 739153;
    const nextRand = () => {
      rng = (rng * 48271) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    const textPos = sampleParticleTextPositions(particleCount, nextRand);
    const initialField = buildCelestialFieldData(
      particleCount,
      DEFAULT_OBSERVER.latDeg,
      DEFAULT_OBSERVER.lonDeg,
      new Date(),
    );
    this.starById = initialField.starById;

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      seeds[i] = nextRand();

      // Wide ambient dark-void positions (near-invisible when dispersed)
      const theta = nextRand() * Math.PI * 2;
      const phi = Math.acos(2 * nextRand() - 1);
      const radius = 2.0 + Math.pow(nextRand(), 0.65) * 4.2;
      scatterPos[i3] = radius * Math.sin(phi) * Math.cos(theta) * 1.5;
      scatterPos[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 1.1;
      scatterPos[i3 + 2] = radius * Math.cos(phi) * 1.1;

      positions[i3] = textPos[i3];
      positions[i3 + 1] = textPos[i3 + 1];
      positions[i3 + 2] = textPos[i3 + 2];
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aTextPos', new THREE.BufferAttribute(textPos, 3));
    geometry.setAttribute('aSkyPos', new THREE.BufferAttribute(initialField.skyPos, 3));
    geometry.setAttribute('aAltSkyPos', new THREE.BufferAttribute(initialField.altSkyPos, 3));
    geometry.setAttribute('aScatterPos', new THREE.BufferAttribute(scatterPos, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(initialField.sizes, 1));
    geometry.setAttribute('aLayer', new THREE.BufferAttribute(initialField.layers, 1));
    geometry.setAttribute('aBrightness', new THREE.BufferAttribute(initialField.brightness, 1));
    geometry.setAttribute('aOrangeFlag', new THREE.BufferAttribute(initialField.orangeFlags, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTextMorph: { value: 0 },
        uCohesion: { value: 0.04 },
        uAgitation: { value: 0.0 },
        uRhythmPhase: { value: 0.0 },
        uCursorSpeed: { value: 0.0 },
        uSpinSpeed: { value: 0.0 },
        uOrangeDriftPhase: { value: 0.0 },
        uSubBass: { value: 0.0 },
        uPeak: { value: 0.0 },
        uRotX: { value: 0.36 },
        uRotY: { value: 0.22 },
        uRotZ: { value: 0.0 },
        uSphereScale: { value: this.sphereScale },
        uVerticalOffset: { value: this.verticalOffset },
        uMouse: { value: _mouseVec2 },
        uPixelRatio: { value: pixelRatio },
        uHighlightPos: { value: _highlightVec3 },
        uHighlightActive: { value: 0.0 },
      },
      vertexShader: KINETIC_PARTICLE_VERTEX_SHADER,
      fragmentShader: KINETIC_PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.disposables.push(geometry, material);

    return { geometry, material };
  }

  private applyResponsiveCamera(width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    if (aspect < 0.72) {
      this.camera.position.set(0, 0.14, 12.2);
      this.verticalOffset = -0.34;
      this.sphereScale = 0.78;
    } else if (aspect < 1.05) {
      this.camera.position.set(0, 0.05, 8.6);
      this.verticalOffset = -0.06;
      this.sphereScale = 0.88;
    } else {
      this.camera.position.set(0, 0.02, 6.9);
      this.verticalOffset = 0.04;
      this.sphereScale = 0.98;
    }
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }

  private handleResize(): void {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.applyResponsiveCamera(width, height);

    const pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.particleMaterial.uniforms.uPixelRatio.value = pixelRatio;
    this.particleMaterial.uniforms.uSphereScale.value = this.sphereScale;
    this.particleMaterial.uniforms.uVerticalOffset.value = this.verticalOffset;
  }

  private cancelScheduledFrame(): void {
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.isDisposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 75);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 85);
    }
  }

  private scheduleNextTick(): void {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.isDisposed) return;

    const nowMs = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    this.elapsedSec += dt;

    const telemetry = this.callbacks.onFrame(dt);
    const { kinetic, spectrum, mouseNdcX, mouseNdcY } = telemetry;

    _mouseVec2.set(mouseNdcX, mouseNdcY);

    this.smoothParallaxX = THREE.MathUtils.damp(this.smoothParallaxX, -mouseNdcY * 0.12, 5.5, dt);
    this.smoothParallaxY = THREE.MathUtils.damp(this.smoothParallaxY, mouseNdcX * 0.12, 5.5, dt);

    const rotX = kinetic.rotationXRad + this.smoothParallaxX;
    const rotY = -kinetic.rotationRad + this.smoothParallaxY;
    const rotZ =
      Math.sin(kinetic.rhythmPhase * 0.18) * (0.02 + kinetic.agitation * 0.06) - mouseNdcX * 0.04;
    const beatPulse = Math.pow(Math.max(0, Math.sin(kinetic.rhythmPhase * 0.5)), 4);
    const bassScale =
      1.0 + spectrum.subBass * (0.012 + kinetic.agitation * 0.022) + beatPulse * kinetic.agitation * 0.012;
    const floatY = Math.sin(this.elapsedSec * 0.85) * 0.028;

    this.lastRotX = rotX;
    this.lastRotY = rotY;
    this.lastRotZ = rotZ;
    this.lastFloatY = floatY;
    this.lastBassScale = bassScale;

    this.smoothHighlightActive = THREE.MathUtils.damp(
      this.smoothHighlightActive,
      this.targetHighlightActive,
      8.5,
      dt,
    );

    const u = this.particleMaterial.uniforms;
    u.uTime.value = this.elapsedSec;
    u.uTextMorph.value = kinetic.textMorph;
    u.uCohesion.value = kinetic.cohesion;
    u.uAgitation.value = kinetic.agitation;
    u.uRhythmPhase.value = kinetic.rhythmPhase;
    u.uCursorSpeed.value = kinetic.cursorVelocity;
    u.uSpinSpeed.value = Math.hypot(kinetic.angularVelX, kinetic.angularVelY);
    u.uOrangeDriftPhase.value = kinetic.orangeDriftPhase;
    u.uSubBass.value = spectrum.subBass;
    u.uPeak.value = spectrum.peak;
    u.uRotX.value = rotX;
    u.uRotY.value = rotY;
    u.uRotZ.value = rotZ;
    u.uSphereScale.value = this.sphereScale;
    u.uVerticalOffset.value = this.verticalOffset;
    u.uHighlightActive.value = this.smoothHighlightActive;

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  public dispose(): void {
    this.isDisposed = true;
    this.cancelScheduledFrame();
    window.removeEventListener('resize', this.boundResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);

    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
