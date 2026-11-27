import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONOLITH_FACES,
  computeKineticText,
  createInitialKineticState,
  getActiveFaceIndex,
  getMorphStage,
  getNearestAngleForFace,
  getSpinSpeed,
  stepKineticState,
  validateInquiryForm,
  type KineticInput,
} from './monolithPhysics.ts';
import {
  BRIGHT_STARS,
  CONSTELLATION_CATALOG,
  CONSTELLATION_LINES,
  computeCalloutLayout,
  equatorialToLocalUnitVector,
  findHoveredConstellation,
  formatSkyCoordinates,
  galacticToEquatorial,
  projectSkyCatalog,
  transformSkyPointToWorld,
} from './celestialCatalog.ts';

function runSteps(
  initial: ReturnType<typeof createInitialKineticState>,
  input: KineticInput,
  steps: number,
  dt = 1 / 60,
) {
  let state = initial;
  for (let i = 0; i < steps; i++) {
    state = stepKineticState(state, input, dt);
  }
  return state;
}

const IDLE_INPUT: KineticInput = {
  cursorSpeedPxPerSec: 0,
  impulseVelY: 0,
  impulseVelX: 0,
  pointerEngaged: false,
  isMenuHovered: false,
  isTextLocked: false,
  isOverlayOpen: false,
  reducedMotion: false,
  audioPeak: 0,
};

test('ceremonial lifecycle: opening text dissolves into invisible void first, then continued motion slowly builds the celestial map', () => {
  let state = createInitialKineticState('text');
  assert.equal(getMorphStage(state), 'text');
  assert.equal(state.textMorph, 0);

  // Brief cursor sweep over opening text -> dissolves to dark invisible void
  state = stepKineticState(
    state,
    { ...IDLE_INPUT, cursorSpeedPxPerSec: 600, pointerEngaged: true },
    1 / 60,
  );
  assert.equal(state.phase, 'dissolving');

  // After 1.1s idle, text is dissolved into the invisible void (cohesion stays near 0.04)
  state = runSteps(state, IDLE_INPUT, 66, 1 / 60);
  assert.equal(getMorphStage(state), 'void');
  assert.ok(state.cohesion < 0.15, `expected near-invisible void cohesion, got ${state.cohesion}`);

  // Wait out the void cooldown
  state = runSteps(state, IDLE_INPUT, 55, 1 / 60);
  assert.equal(state.phase, 'active');
  assert.equal(getMorphStage(state), 'void');

  // Moving the mouse slowly condenses the celestial map (~0.4s is still mid-assembly, not instant!)
  state = runSteps(
    state,
    { ...IDLE_INPUT, cursorSpeedPxPerSec: 580, pointerEngaged: true },
    24,
    1 / 60,
  );
  assert.ok(
    state.cohesion > 0.18 && state.cohesion < 0.72,
    `expected slow gradual celestial assembly, got cohesion=${state.cohesion}`,
  );

  // Continuing movement finishes forming the crisp celestial sphere
  state = runSteps(
    state,
    { ...IDLE_INPUT, cursorSpeedPxPerSec: 700, pointerEngaged: true },
    120,
    1 / 60,
  );
  assert.equal(getMorphStage(state), 'celestial');
  assert.ok(state.cohesion > 0.85);
});

test('rotational inertia physics: faster flicks coast longer and propel orange orbital particles', () => {
  const base = createInitialKineticState('celestial');

  const gentleSpin = stepKineticState(
    base,
    { ...IDLE_INPUT, impulseVelY: 1.6, impulseVelX: 0.4, pointerEngaged: true },
    1 / 60,
  );
  const fastSpin = stepKineticState(
    base,
    { ...IDLE_INPUT, impulseVelY: 9.8, impulseVelX: 3.4, pointerEngaged: true },
    1 / 60,
  );

  const gentleAfter2s = runSteps(gentleSpin, IDLE_INPUT, 120, 1 / 60);
  const fastAfter2s = runSteps(fastSpin, IDLE_INPUT, 120, 1 / 60);

  assert.ok(
    getSpinSpeed(fastAfter2s) > getSpinSpeed(gentleAfter2s) * 2.5,
    'fast flick should keep coasting substantially faster after 2s',
  );
  assert.ok(
    fastAfter2s.orangeDriftPhase > gentleAfter2s.orangeDriftPhase + 1.5,
    'high angular velocity must drive dynamic orange orbital relocation',
  );
});

test('astronomical projection: Northern vs Southern Hemisphere sky maps accurately position Polaris and Cruzeiro do Sul', () => {
  const fixedDate = new Date('2026-06-21T02:00:00Z');

  // Rio de Janeiro (-22.9068°S, -43.1729°W)
  const rioSky = projectSkyCatalog(-22.9068, -43.1729, fixedDate);
  const rioAcrux = rioSky.stars.find((s) => s.id === 'acrux');
  const rioPolaris = rioSky.stars.find((s) => s.id === 'polaris');
  assert.ok(rioAcrux && rioPolaris);
  assert.ok(
    rioAcrux.altDeg > 15,
    `Acrux (Cruzeiro do Sul) should be well above Rio's horizon, got ${rioAcrux.altDeg.toFixed(1)}°`,
  );
  assert.ok(
    rioPolaris.altDeg < -15,
    `Polaris should be below Rio's horizon, got ${rioPolaris.altDeg.toFixed(1)}°`,
  );
  assert.ok(rioSky.visibleCount >= 35);
  assert.equal(formatSkyCoordinates(-22.9068, -43.1729), `22°54'S · 43°10'W`);

  // London (+51.5074°N, -0.1278°W)
  const londonSky = projectSkyCatalog(51.5074, -0.1278, fixedDate);
  const londonPolaris = londonSky.stars.find((s) => s.id === 'polaris');
  const londonAcrux = londonSky.stars.find((s) => s.id === 'acrux');
  assert.ok(londonPolaris && londonAcrux);
  assert.ok(
    Math.abs(londonPolaris.altDeg - 51.5) < 2.0,
    `Polaris altitude should match London's ~51.5°N latitude, got ${londonPolaris.altDeg.toFixed(1)}°`,
  );
  assert.ok(
    londonAcrux.altDeg < -10,
    `Acrux should never rise in London, got ${londonAcrux.altDeg.toFixed(1)}°`,
  );

  // Verify every constellation line references real stars in BRIGHT_STARS
  const starIds = new Set(BRIGHT_STARS.map((s) => s.id));
  for (const [a, b] of CONSTELLATION_LINES) {
    assert.ok(starIds.has(a), `missing star id ${a}`);
    assert.ok(starIds.has(b), `missing star id ${b}`);
  }

  // Verify unit-vector normalization and galactic plane conversion
  const galCenter = galacticToEquatorial(0, 0);
  const vec = equatorialToLocalUnitVector(galCenter.raHours, galCenter.decDeg, -22.9, rioSky.lstRad);
  const len = Math.hypot(vec.x, vec.y, vec.z);
  assert.ok(Math.abs(len - 1) < 1e-5, `expected unit sphere vector length 1, got ${len}`);
});

test('portfolio cardinal sectors include mini summaries and angle wraparound works cleanly', () => {
  assert.equal(MONOLITH_FACES.length, 4);
  for (const face of MONOLITH_FACES) {
    assert.ok(face.miniHighlights.length >= 3);
    assert.ok(face.quickItems.length >= 3);
    assert.ok(face.cardinal.length > 0);
  }
  assert.equal(getActiveFaceIndex(0), 0);
  assert.equal(getActiveFaceIndex(Math.PI / 2), 1);
  assert.equal(getActiveFaceIndex(Math.PI), 2);
  assert.equal(getActiveFaceIndex(-Math.PI / 2), 3);

  const nearest = getNearestAngleForFace(Math.PI * 1.9, 0);
  assert.ok(Math.abs(nearest - Math.PI * 2) < 1e-6);
});

test('kinetic text dissolution and inquiry validation work accurately', () => {
  const full = '03 sistemas reais em produção.';
  assert.equal(computeKineticText(full, 0.95, 2), full);
  assert.notEqual(computeKineticText(full, 0.2, 2), full);

  const bad = validateInquiryForm({ name: 'A', email: 'invalido', projectType: '', message: 'curto' });
  assert.equal(bad.valid, false);

  const good = validateInquiryForm({
    name: 'Maria Clara',
    email: 'maria@studio.com.br',
    projectType: 'Sistema Web / MES',
    message: 'Precisamos estruturar uma plataforma web offline-first.',
  });
  assert.equal(good.valid, true);
});

test('grab-and-hold freezes inertia, rotates 1:1 while held, and prevents idle void dispersion', () => {
  // Start with a fast spinning globe
  let state = stepKineticState(
    createInitialKineticState('celestial'),
    { ...IDLE_INPUT, impulseVelY: 8.5, impulseVelX: 2.2, pointerEngaged: true },
    1 / 60,
  );
  assert.ok(getSpinSpeed(state) > 5);

  // Grab and hold still for 3 seconds -> inertia brakes immediately, angle stays locked, cohesion stays high
  const grabbed = stepKineticState(state, { ...IDLE_INPUT, isHolding: true }, 1 / 60);
  assert.equal(getSpinSpeed(grabbed), 0);
  const heldAngleY = grabbed.rotationRad;
  const heldAngleX = grabbed.rotationXRad;

  const afterHold3s = runSteps(grabbed, { ...IDLE_INPUT, isHolding: true }, 180, 1 / 60);
  assert.equal(afterHold3s.rotationRad, heldAngleY);
  assert.equal(afterHold3s.rotationXRad, heldAngleX);
  assert.ok(afterHold3s.cohesion > 0.94, `expected solid cohesion while holding, got ${afterHold3s.cohesion}`);
  assert.equal(afterHold3s.idleSeconds, 0);

  // Dragging while holding rotates 1:1 directly without coasting velocity
  const turned = stepKineticState(
    afterHold3s,
    { ...IDLE_INPUT, isHolding: true, directDeltaY: 0.35, directDeltaX: -0.2 },
    1 / 60,
  );
  assert.ok(Math.abs(turned.rotationRad - (heldAngleY + 0.35)) < 1e-6);
  assert.ok(Math.abs(turned.rotationXRad - (heldAngleX - 0.2)) < 1e-6);
  assert.equal(getSpinSpeed(turned), 0);
});

test('constellation catalog hit-testing, transform parity, and callout layout stay accurate and in-bounds', () => {
  assert.equal(CONSTELLATION_CATALOG.length, 13);

  // Verify GLSL-matching rotation preserves spherical radius
  const world = transformSkyPointToWorld(1.2, 0.8, -0.5, 0.4, -0.7, 0.1, 1.0, 0, 0);
  const lenBefore = Math.hypot(1.2, 0.8, -0.5);
  const lenAfter = Math.hypot(world.x, world.y, world.z);
  assert.ok(Math.abs(lenAfter - lenBefore) < 1e-5);

  const crux = CONSTELLATION_CATALOG[0];
  const orion = CONSTELLATION_CATALOG[2];

  const projected = [
    {
      meta: crux,
      anchorX: 600,
      anchorY: 420,
      anchorWorldZ: 1.1,
      altDeg: 42,
      aboveHorizon: true,
      localAnchor: [0.4, 0.8, 0.2] as [number, number, number],
      screenSegments: [[600, 420, 640, 460]] as const,
      screenStars: [[600, 420], [640, 460]] as const,
    },
    {
      meta: orion,
      anchorX: 605,
      anchorY: 425,
      anchorWorldZ: -1.2, // back hemisphere — must be ignored!
      altDeg: -15,
      aboveHorizon: false,
      localAnchor: [-0.4, -0.8, -0.2] as [number, number, number],
      screenSegments: [[605, 425, 650, 470]] as const,
      screenStars: [[605, 425]] as const,
    },
  ];

  const hit = findHoveredConstellation(618, 438, projected, 45);
  assert.ok(hit);
  assert.equal(hit.meta.id, 'crux');

  const miss = findHoveredConstellation(200, 200, projected, 45);
  assert.equal(miss, null);

  // Callout layout clamps cleanly inside desktop and mobile viewports
  const desktopLayout = computeCalloutLayout(1360, 120, 1440, 900);
  assert.ok(desktopLayout.cardLeft >= 16);
  assert.ok(desktopLayout.cardLeft + desktopLayout.cardWidth <= 1440 - 16);
  assert.ok(desktopLayout.cardTop >= 82);
});

