import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CyberfunkAudioEngine } from './audio/CyberfunkAudioEngine';
import {
  createInitialKineticState,
  getMorphStage,
  getNearestAngleForFace,
  getSpinSpeed,
  stepKineticState,
  type KineticState,
  type MonolithFaceId,
  type MonolithFaceQuickItem,
} from './core/monolithPhysics';
import {
  DEFAULT_OBSERVER,
  projectSkyCatalog,
  type HoveredConstellationHit,
  type SkyObserver,
} from './core/celestialCatalog';
import { MonolithEngine, type CelestialSkyStats } from './webgl/MonolithEngine';
import { TopBar, type ActiveView } from './components/TopBar';
import { MonolithStageHUD, type HudSnapshot } from './components/MonolithStageHUD';
import { ConstellationCallout } from './components/ConstellationCallout';
import { GalleryOverlay } from './components/GalleryOverlay';
import { ProjectLightbox } from './components/ProjectLightbox';
import { ManifestoOverlay } from './components/ManifestoOverlay';
import { AboutContactOverlay } from './components/AboutContactOverlay';
import { PORTFOLIO_WORKS, type PortfolioWork } from './data/galleryData';

function getInitialStageMode(): 'text' | 'celestial' {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'celestial';
    return 'text';
  } catch {
    return 'text';
  }
}

const OVERLAY_TRANSITION = {
  duration: 0.3,
  ease: [0.22, 1, 0.36, 1] as const,
};

declare global {
  interface Window {
    __getProjectedConstellations?: () => Array<{
      id: string;
      name: string;
      x: number;
      y: number;
      z: number;
    }>;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MonolithEngine | null>(null);
  const audioRef = useRef<CyberfunkAudioEngine | null>(null);
  const kineticRef = useRef<KineticState>(createInitialKineticState(getInitialStageMode()));

  const pointerRef = useRef({
    clientX: -999,
    clientY: -999,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    ndcX: 0,
    ndcY: 0,
    speedPxPerSec: 0,
    isHolding: false,
    pendingDirectDeltaY: 0,
    pendingDirectDeltaX: 0,
    lastDragVelY: 0,
    lastDragVelX: 0,
    pendingImpulseY: 0,
    pendingImpulseX: 0,
    engagedThisFrame: false,
    hasPointerSample: false,
    stillMs: 0,
  });

  const [activeView, setActiveView] = useState<ActiveView>('monolith');
  const [selectedWork, setSelectedWork] = useState<PortfolioWork | null>(null);
  const [highlightedLabId, setHighlightedLabId] = useState<string | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [isHoldingGlobe, setIsHoldingGlobe] = useState(false);
  const [hoveredConstellation, setHoveredConstellation] = useState<HoveredConstellationHit | null>(null);
  const hoveredConstellationRef = useRef<HoveredConstellationHit | null>(null);

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [observer, setObserver] = useState<SkyObserver>(DEFAULT_OBSERVER);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'locked' | 'denied'>('idle');
  const [skyStats, setSkyStats] = useState<CelestialSkyStats>(() => {
    const proj = projectSkyCatalog(DEFAULT_OBSERVER.latDeg, DEFAULT_OBSERVER.lonDeg, new Date());
    return {
      visibleStarCount: proj.visibleCount,
      featuredConstellations: proj.featuredConstellations,
    };
  });

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initial = kineticRef.current;
    return {
      morphStage: getMorphStage(initial),
      textMorph: initial.textMorph,
      cohesion: initial.cohesion,
      agitation: initial.agitation,
      spinSpeed: getSpinSpeed(initial),
      textVisibility: initial.textVisibility,
      rotationRad: initial.rotationRad,
      rotationXRad: initial.rotationXRad,
      activeFaceIndex: initial.activeFaceIndex,
      entropy: initial.entropy,
      subBass: 0,
      phaseTick: 0,
    };
  });

  const flagsRef = useRef({
    isMenuHovered: false,
    isOverlayOpen: false,
    reducedMotion: false,
  });

  useEffect(() => {
    flagsRef.current.isOverlayOpen = activeView !== 'monolith' || selectedWork !== null;
    if (flagsRef.current.isOverlayOpen) {
      hoveredConstellationRef.current = null;
      setHoveredConstellation(null);
      engineRef.current?.setHighlightedConstellation(null);
    }
  }, [activeView, selectedWork]);

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    flagsRef.current.reducedMotion = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      flagsRef.current.reducedMotion = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const applyObserverCoordinates = useCallback((latDeg: number, lonDeg: number, isLiveGps: boolean) => {
    const nextObserver: SkyObserver = {
      latDeg,
      lonDeg,
      label: isLiveGps ? 'Sua Posição' : DEFAULT_OBSERVER.label,
      isLiveGps,
    };
    setObserver(nextObserver);
    if (engineRef.current) {
      const stats = engineRef.current.setObserverLocation(latDeg, lonDeg, new Date());
      setSkyStats(stats);
    } else {
      const proj = projectSkyCatalog(latDeg, lonDeg, new Date());
      setSkyStats({
        visibleStarCount: proj.visibleCount,
        featuredConstellations: proj.featuredConstellations,
      });
    }
  }, []);

  const handleRequestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus('locked');
        applyObserverCoordinates(pos.coords.latitude, pos.coords.longitude, true);
        audioRef.current?.triggerTactilePulse(164);
      },
      () => {
        setGpsStatus('denied');
      },
      {
        enableHighAccuracy: false,
        timeout: 9000,
        maximumAge: 300000,
      },
    );
  }, [applyObserverCoordinates]);

  // Silently sync visitor's live sky if browser geolocation permission is already granted
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (res.state === 'granted') {
            handleRequestLocation();
          }
        })
        .catch(() => {
          // Ignore permissions API quirks cleanly
        });
    }
  }, [handleRequestLocation]);

  // Mount WebGLRenderer + Audio engine exactly once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const audio = new CyberfunkAudioEngine();
    audioRef.current = audio;

    let hudAccum = 0;
    let pickAccum = 0;
    let lastSyncedFace = kineticRef.current.activeFaceIndex;
    let lastSyncedStage = getMorphStage(kineticRef.current);
    let phaseTick = 0;
    let engine: MonolithEngine | null = null;

    try {
      engine = new MonolithEngine(container, {
        onContextLost: () => setWebglUnavailable(true),
        onContextRestored: () => setWebglUnavailable(false),
        onFrame: (dt) => {
          const ptr = pointerRef.current;
          const flags = flagsRef.current;

          const now = performance.now();
          if (now - ptr.lastTime > 65) {
            ptr.speedPxPerSec *= Math.exp(-14 * dt);
            ptr.lastDragVelY *= Math.exp(-14 * dt);
            ptr.lastDragVelX *= Math.exp(-14 * dt);
          }

          if (ptr.hasPointerSample && ptr.speedPxPerSec < 280) {
            ptr.stillMs = Math.min(2000, ptr.stillMs + dt * 1000);
          } else {
            ptr.stillMs = 0;
          }

          const impulseY = ptr.pendingImpulseY;
          const impulseX = ptr.pendingImpulseX;
          const directY = ptr.pendingDirectDeltaY;
          const directX = ptr.pendingDirectDeltaX;
          const engaged = ptr.engagedThisFrame;
          ptr.pendingImpulseY = 0;
          ptr.pendingImpulseX = 0;
          ptr.pendingDirectDeltaY = 0;
          ptr.pendingDirectDeltaX = 0;
          ptr.engagedThisFrame = false;

          const prevKinetic = kineticRef.current;
          const spectrum = audio.sampleSpectrum(
            dt,
            prevKinetic.cursorVelocity,
            prevKinetic.activeFaceIndex,
          );

          const isInspecting = hoveredConstellationRef.current !== null && !ptr.isHolding;

          const nextKinetic = stepKineticState(
            prevKinetic,
            {
              cursorSpeedPxPerSec: ptr.speedPxPerSec,
              impulseVelY: impulseY,
              impulseVelX: impulseX,
              directDeltaY: directY,
              directDeltaX: directX,
              isHolding: ptr.isHolding,
              isInspecting,
              pointerEngaged: engaged,
              isMenuHovered: flags.isMenuHovered,
              isTextLocked: false,
              isOverlayOpen: flags.isOverlayOpen,
              reducedMotion: flags.reducedMotion,
              audioPeak: spectrum.peak,
            },
            dt,
          );
          kineticRef.current = nextKinetic;

          if (
            nextKinetic.phase === 'active' &&
            nextKinetic.activeFaceIndex !== prevKinetic.activeFaceIndex
          ) {
            audio.setStratum(nextKinetic.activeFaceIndex);
            audio.triggerTactilePulse(86 + nextKinetic.activeFaceIndex * 22);
          }
          audio.updateKinesthetics(
            nextKinetic.cursorVelocity,
            nextKinetic.cohesion,
            nextKinetic.agitation,
          );

          const nextStage = getMorphStage(nextKinetic);

          // Live constellation hover detection when the cursor rests over a constellation
          pickAccum += dt;
          if (pickAccum >= 0.032) {
            pickAccum = 0;
            const canPick =
              nextStage === 'celestial' &&
              nextKinetic.cohesion > 0.55 &&
              !flags.isOverlayOpen &&
              !flags.isMenuHovered &&
              ptr.hasPointerSample &&
              ptr.stillMs >= 60 &&
              ptr.speedPxPerSec < 280;

            if (canPick && engine) {
              // Wider hysteresis once locked onto a constellation so gentle drift never flickers
              const radius = hoveredConstellationRef.current ? 64 : 48;
              const hit = engine.pickConstellationAtScreenPoint(ptr.clientX, ptr.clientY, radius);
              const prevHit = hoveredConstellationRef.current;

              if (hit) {
                hoveredConstellationRef.current = hit;
                engine.setHighlightedConstellation(hit.localAnchor);
                const movedSignificantly =
                  !prevHit ||
                  prevHit.meta.id !== hit.meta.id ||
                  Math.abs(prevHit.anchorX - hit.anchorX) > 1.2 ||
                  Math.abs(prevHit.anchorY - hit.anchorY) > 1.2;
                if (movedSignificantly) {
                  setHoveredConstellation(hit);
                }
              } else if (prevHit) {
                hoveredConstellationRef.current = null;
                engine.setHighlightedConstellation(null);
                setHoveredConstellation(null);
              }
            } else if (hoveredConstellationRef.current) {
              hoveredConstellationRef.current = null;
              engine?.setHighlightedConstellation(null);
              setHoveredConstellation(null);
            }
          }

          hudAccum += dt;
          if (
            hudAccum >= 0.11 ||
            nextKinetic.activeFaceIndex !== lastSyncedFace ||
            nextStage !== lastSyncedStage
          ) {
            hudAccum = 0;
            lastSyncedFace = nextKinetic.activeFaceIndex;
            lastSyncedStage = nextStage;
            phaseTick += 1;
            setHud({
              morphStage: nextStage,
              textMorph: nextKinetic.textMorph,
              cohesion: nextKinetic.cohesion,
              agitation: nextKinetic.agitation,
              spinSpeed: getSpinSpeed(nextKinetic),
              textVisibility: nextKinetic.textVisibility,
              rotationRad: nextKinetic.rotationRad,
              rotationXRad: nextKinetic.rotationXRad,
              activeFaceIndex: nextKinetic.activeFaceIndex,
              entropy: nextKinetic.entropy,
              subBass: spectrum.subBass,
              phaseTick,
            });
          }

          return {
            kinetic: nextKinetic,
            spectrum,
            mouseNdcX: ptr.ndcX,
            mouseNdcY: ptr.ndcY,
          };
        },
      });
      engineRef.current = engine;

      window.__getProjectedConstellations = () =>
        (engine?.getProjectedConstellations() ?? []).map((c) => ({
          id: c.meta.id,
          name: c.meta.name,
          x: Math.round(c.anchorX),
          y: Math.round(c.anchorY),
          z: Number(c.anchorWorldZ.toFixed(2)),
        }));
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      delete window.__getProjectedConstellations;
      engine?.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Global kinetic pointer, grab-and-hold 1:1 rotation, release flick inertia, wheel, and keyboard listeners
  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const ptr = pointerRef.current;
      const now = performance.now();
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);

      ptr.clientX = event.clientX;
      ptr.clientY = event.clientY;
      ptr.ndcX = (event.clientX / width) * 2 - 1;
      ptr.ndcY = -((event.clientY / height) * 2 - 1);
      ptr.engagedThisFrame = true;

      if (ptr.hasPointerSample) {
        const dx = event.clientX - ptr.lastX;
        const dy = event.clientY - ptr.lastY;
        const dtSec = Math.max(0.008, (now - ptr.lastTime) / 1000);
        const dist = Math.hypot(dx, dy);
        ptr.speedPxPerSec = Math.min(3800, dist / dtSec);

        if (ptr.speedPxPerSec > 240) {
          ptr.stillMs = 0;
        }

        if (!flagsRef.current.isOverlayOpen && !flagsRef.current.isMenuHovered) {
          if (ptr.isHolding) {
            // Direct 1:1 tactile manual rotation while holding the celestial globe!
            const dYaw = -dx * 0.0068;
            const dPitch = dy * 0.0068;
            ptr.pendingDirectDeltaY += dYaw;
            ptr.pendingDirectDeltaX += dPitch;
            // Track instantaneous angular velocity for smooth flick-coast only if released while moving
            ptr.lastDragVelY = dYaw / dtSec;
            ptr.lastDragVelX = dPitch / dtSec;
          } else if (hoveredConstellationRef.current === null && ptr.speedPxPerSec > 340) {
            // Fast open-air swipes still impart playful kinetic spin, while slow aiming keeps stars steady
            ptr.pendingImpulseY += dx * 0.0028;
            ptr.pendingImpulseX += dy * 0.0028;
          }
        }
      } else {
        ptr.speedPxPerSec = 520;
      }

      ptr.lastX = event.clientX;
      ptr.lastY = event.clientY;
      ptr.lastTime = now;
      ptr.hasPointerSample = true;
    };

    const releaseHold = () => {
      const ptr = pointerRef.current;
      if (!ptr.isHolding) return;
      ptr.isHolding = false;
      setIsHoldingGlobe(false);

      // Transfer gentle momentum ONLY if released during an active fast drag flick;
      // if the user was holding the globe steady to inspect constellations, it stays poised!
      const recentDragAgeMs = performance.now() - ptr.lastTime;
      const releaseSpeed = Math.hypot(ptr.lastDragVelX, ptr.lastDragVelY);
      if (recentDragAgeMs < 70 && releaseSpeed > 0.75) {
        ptr.pendingImpulseY += Math.max(-10, Math.min(10, ptr.lastDragVelY * 0.55));
        ptr.pendingImpulseX += Math.max(-10, Math.min(10, ptr.lastDragVelX * 0.55));
      }
      ptr.lastDragVelY = 0;
      ptr.lastDragVelX = 0;
    };

    const onWheel = (event: WheelEvent) => {
      if (flagsRef.current.isOverlayOpen) return;
      const dominant = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      pointerRef.current.engagedThisFrame = true;
      pointerRef.current.stillMs = 0;
      pointerRef.current.pendingImpulseY += dominant * 0.0082;
      pointerRef.current.pendingImpulseX += event.deltaY * 0.0038;
      pointerRef.current.speedPxPerSec = Math.max(
        pointerRef.current.speedPxPerSec,
        Math.min(2400, Math.abs(dominant) * 16),
      );
      pointerRef.current.lastTime = performance.now();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if (event.key === 'Escape') {
        if (selectedWork) {
          setSelectedWork(null);
        } else if (activeView !== 'monolith') {
          setActiveView('monolith');
        }
        return;
      }

      if (flagsRef.current.isOverlayOpen) return;

      const keyLower = event.key.toLowerCase();
      if (event.key === 'ArrowRight' || keyLower === 'd') {
        pointerRef.current.engagedThisFrame = true;
        pointerRef.current.pendingImpulseY += 3.6;
        pointerRef.current.speedPxPerSec = 1600;
        pointerRef.current.lastTime = performance.now();
      } else if (event.key === 'ArrowLeft' || keyLower === 'a') {
        pointerRef.current.engagedThisFrame = true;
        pointerRef.current.pendingImpulseY -= 3.6;
        pointerRef.current.speedPxPerSec = 1600;
        pointerRef.current.lastTime = performance.now();
      } else if (event.key === 'ArrowUp' || keyLower === 'w') {
        pointerRef.current.engagedThisFrame = true;
        pointerRef.current.pendingImpulseX -= 3.0;
        pointerRef.current.speedPxPerSec = 1600;
        pointerRef.current.lastTime = performance.now();
      } else if (event.key === 'ArrowDown' || keyLower === 's') {
        pointerRef.current.engagedThisFrame = true;
        pointerRef.current.pendingImpulseX += 3.0;
        pointerRef.current.speedPxPerSec = 1600;
        pointerRef.current.lastTime = performance.now();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);
    window.addEventListener('blur', releaseHold);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', releaseHold);
      window.removeEventListener('pointercancel', releaseHold);
      window.removeEventListener('blur', releaseHold);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeView, selectedWork]);

  const handleToggleAudio = useCallback(async () => {
    const engine = audioRef.current;
    if (!engine) return;
    engine.setStratum(kineticRef.current.activeFaceIndex);
    const active = await engine.toggle();
    setAudioEnabled(active);
  }, []);

  const handleWakeStage = useCallback(() => {
    pointerRef.current.engagedThisFrame = true;
    pointerRef.current.speedPxPerSec = 900;
    pointerRef.current.lastTime = performance.now();
    audioRef.current?.triggerTactilePulse(110);
  }, []);

  const handleSelectFace = useCallback((faceIndex: number) => {
    const current = kineticRef.current;
    const nearest = getNearestAngleForFace(current.rotationRad, faceIndex);
    kineticRef.current = {
      ...current,
      phase: current.phase === 'text' ? 'dissolving' : current.phase,
      snapTargetY: nearest,
      snapTargetX: current.rotationXRad,
      idleSeconds: 0,
    };
    pointerRef.current.speedPxPerSec = Math.max(pointerRef.current.speedPxPerSec, 800);
    pointerRef.current.lastTime = performance.now();
    audioRef.current?.setStratum(faceIndex);
    audioRef.current?.triggerTactilePulse(86 + faceIndex * 22);
  }, []);

  const handleReturnHome = useCallback(() => {
    setSelectedWork(null);
    setHighlightedLabId(null);
    setActiveView('monolith');
    flagsRef.current.isMenuHovered = false;
    audioRef.current?.triggerTactilePulse(96);
  }, []);

  const handleOpenFaceSection = useCallback((faceId: MonolithFaceId) => {
    setSelectedWork(null);
    setHighlightedLabId(null);
    setActiveView(faceId);
    flagsRef.current.isMenuHovered = false;
    audioRef.current?.triggerTactilePulse(140);
  }, []);

  const handleOpenQuickItem = useCallback(
    (faceId: MonolithFaceId, item: MonolithFaceQuickItem) => {
      flagsRef.current.isMenuHovered = false;
      if (faceId === 'projetos' && item.targetId) {
        const match = PORTFOLIO_WORKS.find((w) => w.id === item.targetId);
        if (match) {
          setActiveView('projetos');
          setSelectedWork(match);
          audioRef.current?.triggerTactilePulse(150);
          return;
        }
      }
      if (faceId === 'lab' && item.targetId) {
        setHighlightedLabId(item.targetId);
        setActiveView('lab');
        audioRef.current?.triggerTactilePulse(145);
        return;
      }
      handleOpenFaceSection(faceId);
    },
    [handleOpenFaceSection],
  );

  const handleSelectMobileView = useCallback(
    (view: ActiveView) => {
      setSelectedWork(null);
      setHighlightedLabId(null);
      setActiveView(view);
      if (view === 'projetos') handleSelectFace(0);
      else if (view === 'lab') handleSelectFace(1);
      else if (view === 'sobre') handleSelectFace(2);
      else if (view === 'contato') handleSelectFace(3);
    },
    [handleSelectFace],
  );

  return (
    <div
      data-testid="monolith-stage"
      data-view={activeView}
      data-morph-stage={hud.morphStage}
      data-text-morph={hud.textMorph.toFixed(2)}
      data-face={hud.activeFaceIndex}
      data-cohesion={hud.cohesion.toFixed(2)}
      data-agitation={hud.agitation.toFixed(2)}
      data-spin-speed={hud.spinSpeed.toFixed(2)}
      data-rot-x={hud.rotationXRad.toFixed(2)}
      data-rot-y={hud.rotationRad.toFixed(2)}
      data-sky-lat={observer.latDeg.toFixed(2)}
      data-sky-lon={observer.lonDeg.toFixed(2)}
      data-sky-gps={observer.isLiveGps ? 'live' : 'default'}
      data-holding={isHoldingGlobe ? 'true' : 'false'}
      data-hovered-constellation={hoveredConstellation?.meta.id ?? ''}
      data-audio={audioEnabled ? 'on' : 'off'}
      className="relative w-screen h-screen overflow-hidden bg-[#050506] text-[#F2F0EA]"
    >
      {/* Dedicated WebGL Mount Container — press & hold to grab/freeze/turn the Celestial Globe */}
      <div
        ref={canvasMountRef}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (!flagsRef.current.isOverlayOpen) {
            const ptr = pointerRef.current;
            ptr.isHolding = true;
            ptr.engagedThisFrame = true;
            ptr.clientX = e.clientX;
            ptr.clientY = e.clientY;
            ptr.lastX = e.clientX;
            ptr.lastY = e.clientY;
            ptr.lastTime = performance.now();
            ptr.lastDragVelY = 0;
            ptr.lastDragVelX = 0;
            ptr.hasPointerSample = true;
            setIsHoldingGlobe(true);
            audioRef.current?.triggerTactilePulse(72);
          }
        }}
        className={`fixed inset-0 z-0 ${
          isHoldingGlobe ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      {/* Graceful Static Architectural Fallback if WebGL Context is Unavailable */}
      {webglUnavailable && (
        <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#050506] concrete-grid-overlay pointer-events-none">
          <div className="w-56 h-56 rounded-full border border-[#F2F0EA]/60 flex items-center justify-center p-5">
            <span className="font-mono text-xs text-[#F2F0EA]">
              DARKMODE.ID · MAPA CELESTE
            </span>
          </div>
        </div>
      )}

      {/* Subtle architectural registration grid */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-16 bottom-0 z-[5] pointer-events-none concrete-grid-overlay opacity-35"
      />

      {/* Minimal TopBar (Zero duplicate nav links; GPS sky sync; easy Return Home when inside any menu) */}
      <TopBar
        activeView={activeView}
        hasLightboxOpen={selectedWork !== null}
        onSelectView={handleSelectMobileView}
        onReturnHome={handleReturnHome}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        observer={observer}
        gpsStatus={gpsStatus}
        onRequestLocation={handleRequestLocation}
      />

      {/* Interactive Stage HUD with hover-responsive side menu & contact-only bottom bar */}
      <AnimatePresence mode="wait">
        {activeView === 'monolith' && !selectedWork && (
          <motion.main
            key="stage-hud"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
          >
            <MonolithStageHUD
              hud={hud}
              observer={observer}
              skyStats={skyStats}
              onSelectFace={handleSelectFace}
              onMenuHoverChange={(hovered) => {
                flagsRef.current.isMenuHovered = hovered;
              }}
              onWakeStage={handleWakeStage}
              onOpenSection={handleOpenFaceSection}
              onOpenQuickItem={handleOpenQuickItem}
            />
          </motion.main>
        )}
      </AnimatePresence>

      {/* Precision SVG Leader-Line Callout when cursor rests over a constellation */}
      <AnimatePresence>
        {activeView === 'monolith' && !selectedWork && hoveredConstellation && (
          <motion.div
            key={`constellation-${hoveredConstellation.meta.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.13 }}
          >
            <ConstellationCallout
              hit={hoveredConstellation}
              viewportWidth={viewport.width}
              viewportHeight={viewport.height}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Animated Section Transitions */}
      <AnimatePresence mode="wait">
        {activeView === 'projetos' && (
          <motion.div
            key="view-projetos"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={OVERLAY_TRANSITION}
          >
            <GalleryOverlay
              onClose={handleReturnHome}
              onSelectWork={(work) => setSelectedWork(work)}
            />
          </motion.div>
        )}

        {activeView === 'lab' && (
          <motion.div
            key="view-lab"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={OVERLAY_TRANSITION}
          >
            <ManifestoOverlay
              highlightedExperimentId={highlightedLabId}
              onReturnToMonolith={handleReturnHome}
              onOpenGallery={() => setActiveView('projetos')}
            />
          </motion.div>
        )}

        {(activeView === 'sobre' || activeView === 'contato') && (
          <motion.div
            key={`view-${activeView}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={OVERLAY_TRANSITION}
          >
            <AboutContactOverlay
              initialFocus={activeView}
              onClose={handleReturnHome}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Animated Project Case Study Lightbox */}
      <AnimatePresence>
        {selectedWork && (
          <motion.div
            key={`lightbox-${selectedWork.id}`}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={OVERLAY_TRANSITION}
          >
            <ProjectLightbox
              work={selectedWork}
              onClose={() => setSelectedWork(null)}
              onNavigateWork={(work) => setSelectedWork(work)}
              onTuneMonolithStratum={(stratumIdx) => {
                handleSelectFace(stratumIdx);
                handleReturnHome();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
