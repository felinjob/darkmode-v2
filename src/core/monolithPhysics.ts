export type MonolithFaceId = 'projetos' | 'lab' | 'sobre' | 'contato';

export interface MonolithFaceQuickItem {
  label: string;
  meta: string;
  targetId?: string;
  href?: string;
}

export interface MonolithFaceMeta {
  index: number;
  id: MonolithFaceId;
  cardinal: string;
  stratumTitle: string;
  navLabel: string;
  angleDeg: number;
  poeticHeadline: string;
  poeticFragment: string;
  miniHighlights: readonly string[];
  audioMode: string;
  bpm: number;
  quickItems: readonly MonolithFaceQuickItem[];
}

export const MONOLITH_FACES: readonly MonolithFaceMeta[] = [
  {
    index: 0,
    id: 'projetos',
    cardinal: 'N · 000°',
    stratumTitle: 'Projetos',
    navLabel: 'Projetos',
    angleDeg: 0,
    poeticHeadline: '03 sistemas reais em produção.',
    poeticFragment:
      'Estudos de caso completos com métricas reais de chão de fábrica, auditoria de dados públicos e e-commerce sob medida.',
    miniHighlights: [
      'Dora MES — Controle têxtil offline-first (-100% papel)',
      'Santos PREP — Auditoria em Python + 100/100 Web Vitals',
      'Use Azevedo — E-commerce + provador virtual (-42% trocas)',
    ],
    audioMode: 'Volt Mix · 128 BPM',
    bpm: 128,
    quickItems: [
      { label: 'Dora MES', meta: 'Produção Têxtil', targetId: 'dora-mes' },
      { label: 'Santos PREP', meta: 'Auditoria & Web', targetId: 'santos-prep' },
      { label: 'Use Azevedo', meta: 'E-Commerce & IA', targetId: 'use-azevedo' },
    ],
  },
  {
    index: 1,
    id: 'lab',
    cardinal: 'E · 090°',
    stratumTitle: 'Lab & GitHub',
    navLabel: 'Lab & GitHub',
    angleDeg: 90,
    poeticHeadline: '05 experimentos abertos no GitHub.',
    poeticFragment:
      'Repositórios públicos de pesquisa, simulação de vida artificial, automações RPA e utilitários em Python puro.',
    miniHighlights: [
      'Digiente (Turi) — Vida artificial com PyTorch & Esper ECS',
      'EchoOrganize — Organizador FAT32 & ID3 para players DAP',
      'Robô de Fretes RPA & Análise Preditiva IMDb (NLP)',
    ],
    audioMode: 'Mangue · 130 BPM',
    bpm: 130,
    quickItems: [
      { label: 'Digiente (Turi)', meta: 'PyTorch · ECS', targetId: 'digiente-turi' },
      { label: 'EchoOrganize', meta: 'Python · ID3', targetId: 'echo-organize' },
      { label: 'Fretes & RPA', meta: 'BotCity · Selenium', targetId: 'robo-fretes' },
    ],
  },
  {
    index: 2,
    id: 'sobre',
    cardinal: 'S · 180°',
    stratumTitle: 'Sobre & Stack',
    navLabel: 'Sobre & Stack',
    angleDeg: 180,
    poeticHeadline: '15 anos de audiovisual no código.',
    poeticFragment:
      'A trajetória de Felipe Teles da ilha de edição até engenharia de software e dados — clareza visual aplicada a sistemas críticos.',
    miniHighlights: [
      'Web & Interfaces — TypeScript, React, Next.js, Node.js',
      'Dados & Backend — Python, PostgreSQL, Prisma, Firebase',
      'Automação & IA — BotCity, Selenium, PyTorch, Docker',
    ],
    audioMode: 'Tamborzão · 130 BPM',
    bpm: 130,
    quickItems: [
      { label: 'Web & Interfaces', meta: 'TypeScript · Next.js' },
      { label: 'Dados & Backend', meta: 'Python · PostgreSQL' },
      { label: 'RPA & P&D', meta: 'PyTorch · Selenium' },
    ],
  },
  {
    index: 3,
    id: 'contato',
    cardinal: 'O · 270°',
    stratumTitle: 'Contato',
    navLabel: 'Contato',
    angleDeg: 270,
    poeticHeadline: 'Fale direto do rascunho ao deploy.',
    poeticFragment:
      'Disponível para sistemas web sob medida, automações em Python, ciência de dados e novas oportunidades técnicas.',
    miniHighlights: [
      'Formulário direto para propostas e projetos',
      'WhatsApp direto — resposta rápida sem intermediários',
      'GitHub (@felinjob), LinkedIn e Instagram (@darkmode.id_)',
    ],
    audioMode: 'Cimática · 132 BPM',
    bpm: 132,
    quickItems: [
      { label: 'GitHub', meta: '@felinjob', href: 'https://github.com/felinjob' },
      { label: 'LinkedIn', meta: 'Felipe Teles', href: 'https://www.linkedin.com/in/felinjob/' },
      {
        label: 'WhatsApp',
        meta: 'Contato direto',
        href: 'https://wa.me/5521975659408?text=Ol%C3%A1%20Felipe%2C%20vi%20seu%20site%20no%20darkmode.id%20e%20gostaria%20de%20conversar.',
      },
    ],
  },
] as const;

export type MorphStage = 'text' | 'void' | 'celestial';

export interface KineticState {
  phase: 'text' | 'dissolving' | 'active';
  voidCooldownSec: number; // quiet darkness window after opening text dissolves before sky condenses
  textMorph: number; // 0 = opening particle typography, 1 = dissolved away from text
  cohesion: number; // 0.04 = invisible dark void dust, 1.0 = full precision 3D Celestial Map
  agitation: number; // 0 = stark luminous white stars + orange embers, 1 = rhythmic chromatic surge
  rhythmPhase: number; // continuous beat phase driven by tempo & agitation
  textVisibility: number; // 0 = dissolved HUD copy when idle, 1 = crisp HUD copy
  cursorVelocity: number; // smoothed normalized cursor speed [0..1]
  rotationRad: number; // Y rotation (azimuth yaw) in radians
  rotationXRad: number; // X rotation (elevation pitch, up/down) in radians
  angularVelY: number; // rotational inertia velocity around Y (rad/s)
  angularVelX: number; // rotational inertia velocity around X (rad/s)
  orangeDriftPhase: number; // cumulative physics impulse driving orange particles to relocate dynamically
  snapTargetY: number | null;
  snapTargetX: number | null;
  idleSeconds: number;
  activeFaceIndex: number; // 0..3 (N, E, S, O sectors)
  entropy: number;
}

export interface KineticInput {
  cursorSpeedPxPerSec: number;
  impulseVelY: number;
  impulseVelX: number;
  /** Direct 1:1 manual globe rotation while grabbing/holding the celestial sphere */
  directDeltaY?: number;
  directDeltaX?: number;
  /** True while the user is pressing and holding the celestial globe with the mouse */
  isHolding?: boolean;
  /** True while the pointer is resting over a constellation reading its callout */
  isInspecting?: boolean;
  pointerEngaged: boolean;
  isMenuHovered?: boolean;
  isTextLocked: boolean;
  isOverlayOpen: boolean;
  reducedMotion: boolean;
  audioPeak: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function getMorphStage(
  state: Pick<KineticState, 'phase' | 'textMorph' | 'cohesion'>,
): MorphStage {
  if (state.phase === 'text' || state.textMorph < 0.35) return 'text';
  if (state.phase === 'dissolving' || state.cohesion < 0.24) return 'void';
  return 'celestial';
}

export function getSpinSpeed(state: Pick<KineticState, 'angularVelX' | 'angularVelY'>): number {
  return Math.hypot(state.angularVelX, state.angularVelY);
}

export function getActiveFaceIndex(rotationRad: number): number {
  const twoPi = Math.PI * 2;
  const normalized = ((rotationRad % twoPi) + twoPi) % twoPi;
  return Math.round(normalized / (Math.PI / 2)) % 4;
}

export function getNearestAngleForFace(currentRotationRad: number, faceIndex: number): number {
  const safeFace = ((faceIndex % 4) + 4) % 4;
  const desiredMod = safeFace * (Math.PI / 2);
  const twoPi = Math.PI * 2;
  const baseCycles = Math.round((currentRotationRad - desiredMod) / twoPi);
  return baseCycles * twoPi + desiredMod;
}

export function getFaceAlignment(rotationRad: number, faceIndex: number): number {
  const twoPi = Math.PI * 2;
  const faceAngle = (((faceIndex % 4) + 4) % 4) * (Math.PI / 2);
  let diff = ((rotationRad - faceAngle) % twoPi + twoPi) % twoPi;
  if (diff > Math.PI) diff = twoPi - diff;
  const maxSpan = (Math.PI * 78) / 180;
  return clamp(1 - diff / maxSpan, 0, 1);
}

export function createInitialKineticState(
  mode: 'text' | 'celestial' = 'text',
): KineticState {
  if (mode === 'celestial') {
    return {
      phase: 'active',
      voidCooldownSec: 0,
      textMorph: 1,
      cohesion: 0.96,
      agitation: 0,
      rhythmPhase: 0,
      textVisibility: 0.96,
      cursorVelocity: 0.12,
      rotationRad: 0.22,
      rotationXRad: 0.36, // gentle elevated tilt so horizon, zenith & constellations read in crisp 3D
      angularVelY: 0.18,
      angularVelX: 0.02,
      orangeDriftPhase: 0.6,
      snapTargetY: null,
      snapTargetX: null,
      idleSeconds: -2.0,
      activeFaceIndex: 0,
      entropy: 0.12,
    };
  }

  return {
    phase: 'text',
    voidCooldownSec: 0,
    textMorph: 0,
    cohesion: 0.04,
    agitation: 0,
    rhythmPhase: 0,
    textVisibility: 0,
    cursorVelocity: 0,
    rotationRad: 0.22,
    rotationXRad: 0.36,
    angularVelY: 0,
    angularVelX: 0,
    orangeDriftPhase: 0,
    snapTargetY: null,
    snapTargetX: null,
    idleSeconds: 0,
    activeFaceIndex: 0,
    entropy: 0.06,
  };
}

/**
 * Advances the 3-phase Cyberfunk Celestial kinetic physics:
 * 1) `text` -> first mouse sweep dissolves the opening typography slowly into an invisible dark void.
 * 2) Once in the void (`active`), moving the mouse **gradually and deliberately** condenses the crisp 3D
 *    Celestial Sky Map (~2.0-2.6s of continuous motion). Stopping returns it slowly toward the quiet void.
 * 3) Grab & Hold (`isHolding`): pressing the mouse grabs the globe immediately — braking spin inertia,
 *    keeping cohesion locked, and letting the user hold it steady or rotate 1:1 in any direction.
 * 4) Hovering a constellation (`isInspecting`): gently steadies the sphere so the user can read the
 *    leader-line callout without stars drifting away underneath the cursor.
 */
export function stepKineticState(
  prev: KineticState,
  input: KineticInput,
  rawDt: number,
): KineticState {
  const dt = clamp(rawDt, 0.001, 0.1);
  const instantSpeed = clamp(input.cursorSpeedPxPerSec / 1700, 0, 1);
  const directDeltaY = input.directDeltaY ?? 0;
  const directDeltaX = input.directDeltaX ?? 0;
  const directMag = Math.hypot(directDeltaX, directDeltaY);
  const impulseMag = Math.hypot(input.impulseVelX, input.impulseVelY);
  const isHolding = Boolean(input.isHolding);
  const isInspecting = Boolean(input.isInspecting);
  const isMoving = instantSpeed > 0.025 || impulseMag > 0.04 || directMag > 0.001;
  const isMenuHovered = Boolean(input.isMenuHovered);

  let phase = prev.phase;
  let voidCooldownSec = prev.voidCooldownSec;
  let textMorph = prev.textMorph;

  // --- Phase Transitions: text -> dissolving into invisible void -> active ---
  if (phase === 'text') {
    if (input.pointerEngaged || isMoving || isHolding || input.isOverlayOpen) {
      phase = 'dissolving';
      voidCooldownSec = input.reducedMotion ? 0 : 0.78;
    }
  } else if (phase === 'dissolving') {
    const dissolveSpeed = input.reducedMotion ? 6.0 : 1.18;
    textMorph = clamp(prev.textMorph + dissolveSpeed * dt, 0, 1);
    if (textMorph >= 0.98) {
      voidCooldownSec = Math.max(0, prev.voidCooldownSec - dt);
      if (voidCooldownSec <= 0) {
        phase = 'active';
      }
    }
  } else {
    textMorph = 1;
  }

  const cursorVelocity = damp(prev.cursorVelocity, instantSpeed, isMoving ? 8 : 3.0, dt);

  let idleSeconds = prev.idleSeconds;
  if (
    phase !== 'active' ||
    isMoving ||
    isHolding ||
    isInspecting ||
    isMenuHovered ||
    input.isTextLocked ||
    input.isOverlayOpen ||
    input.reducedMotion
  ) {
    idleSeconds = 0;
  } else {
    idleSeconds += dt;
  }

  // --- Rotational Inertia + Tactile Grab & Hold Physics ---
  let angularVelY = prev.angularVelY;
  let angularVelX = prev.angularVelX;
  let rotationRad = prev.rotationRad;
  let rotationXRad = prev.rotationXRad;
  let snapTargetY = prev.snapTargetY;
  let snapTargetX = prev.snapTargetX;

  const MAX_ANGULAR_VEL = 16.0;

  if (phase === 'active' && isHolding) {
    // Direct physical grip: immediately stops coasting inertia and rotates 1:1 with the hand!
    snapTargetY = null;
    snapTargetX = null;
    angularVelY = 0;
    angularVelX = 0;
    rotationRad += directDeltaY;
    rotationXRad += directDeltaX;
  } else {
    if (phase === 'active' && impulseMag > 0.01) {
      snapTargetY = null;
      snapTargetX = null;
      angularVelY = clamp(angularVelY + input.impulseVelY, -MAX_ANGULAR_VEL, MAX_ANGULAR_VEL);
      angularVelX = clamp(angularVelX + input.impulseVelX, -MAX_ANGULAR_VEL, MAX_ANGULAR_VEL);
    }

    if (phase === 'active' && !input.reducedMotion) {
      if (snapTargetY !== null) {
        rotationRad = damp(rotationRad, snapTargetY, 5.8, dt);
        if (snapTargetX !== null) {
          rotationXRad = damp(rotationXRad, snapTargetX, 5.8, dt);
        }
        angularVelY = damp(angularVelY, 0, 7.5, dt);
        angularVelX = damp(angularVelX, 0, 7.5, dt);
        if (Math.abs(rotationRad - snapTargetY) < 0.012) {
          rotationRad = snapTargetY;
          snapTargetY = null;
          snapTargetX = null;
        }
      } else if (isInspecting) {
        // Soft magnetic brake when resting cursor on a constellation so it never drifts away
        angularVelY = damp(angularVelY, 0, 7.5, dt);
        angularVelX = damp(angularVelX, 0, 7.5, dt);
        rotationRad += angularVelY * dt;
        rotationXRad += angularVelX * dt;
      } else {
        const currentSpeed = Math.hypot(angularVelX, angularVelY);
        const dragLambda = currentSpeed > 2.4 ? 0.56 : currentSpeed > 0.6 ? 0.84 : 1.22;
        const decay = Math.exp(-dragLambda * dt);

        angularVelY *= decay;
        angularVelX *= decay;

        const ambientY = prev.cohesion > 0.45 ? 0.11 : 0;
        const ambientX = 0;
        if (currentSpeed < 0.14 && idleSeconds < 1.8) {
          angularVelY = damp(angularVelY, ambientY, 1.1, dt);
          angularVelX = damp(angularVelX, ambientX, 1.1, dt);
        }

        rotationRad += angularVelY * dt;
        rotationXRad += angularVelX * dt;
      }
    } else if (input.reducedMotion && snapTargetY !== null) {
      rotationRad = damp(rotationRad, snapTargetY, 8, dt);
      if (Math.abs(rotationRad - snapTargetY) < 0.01) snapTargetY = null;
    }
  }

  const spinSpeed = Math.hypot(angularVelX, angularVelY);
  const spinEnergy = clamp(spinSpeed / 5.5, 0, 1);

  // Orange particles dynamically relocate along orbital celestial trajectories as the sphere spins
  const orangeDriftPhase =
    prev.orangeDriftPhase +
    dt * (isHolding && directMag < 0.001 ? 0.18 : 0.3 + spinSpeed * 0.55 + instantSpeed * 1.65);

  // --- Slow, Deliberate Particle Cohesion (Invisible Void <-> Precision 3D Celestial Sphere) ---
  let cohesion = prev.cohesion;
  if (phase === 'text') {
    cohesion = damp(prev.cohesion, 0.04, 5, dt);
  } else if (phase === 'dissolving') {
    cohesion = damp(prev.cohesion, 0.04, 4.2, dt);
  } else if (input.reducedMotion) {
    cohesion = damp(prev.cohesion, 0.96, 5, dt);
  } else if (isHolding || isInspecting) {
    // Keep the celestial globe rock-solid while held in hand or inspecting a constellation!
    cohesion = damp(prev.cohesion, 0.98, 2.4, dt);
  } else if (isMoving || spinSpeed > 0.55 || isMenuHovered) {
    // Deliberately slow, ceremonial condensation (~2.0-2.6s of continuous motion)
    const drive = Math.max(instantSpeed, spinEnergy * 0.88, isMenuHovered ? 0.45 : 0);
    const slowAssemblyRate = 0.58 + drive * 1.45;
    cohesion = damp(prev.cohesion, clamp(0.88 + drive * 0.12, 0, 1), slowAssemblyRate, dt);
  } else if (idleSeconds > 1.8) {
    const restCohesion = input.isTextLocked ? 0.88 : 0.06;
    cohesion = damp(prev.cohesion, restCohesion, 0.52, dt);
  }

  // --- Sustained Agitation -> Unlocks Rhythmic Chromatic Solar Flare across the Sky Map ---
  let agitation = prev.agitation;
  const kineticDrive = Math.max(instantSpeed, clamp((spinSpeed - 2.4) / 6.2, 0, 1));
  if (phase !== 'active') {
    agitation = 0;
  } else if (input.reducedMotion) {
    agitation = damp(prev.agitation, 0.12, 3, dt);
  } else if (cohesion > 0.72 && (instantSpeed > 0.15 || spinSpeed > 3.8)) {
    const chargeRate = (0.26 + kineticDrive * 0.62) * ((cohesion - 0.64) / 0.36);
    agitation = clamp(prev.agitation + chargeRate * dt, 0, 1);
  } else {
    const coolLambda = isMoving ? 0.18 : 0.42;
    agitation = damp(prev.agitation, 0, coolLambda, dt);
  }

  // --- Ephemeral HUD Text Visibility ---
  let textVisibility = prev.textVisibility;
  if (phase === 'text') {
    textVisibility = 0;
  } else if (phase === 'dissolving') {
    textVisibility = damp(prev.textVisibility, 0.12, 4, dt);
  } else if (input.isTextLocked || input.isOverlayOpen || input.reducedMotion || isMenuHovered) {
    textVisibility = damp(prev.textVisibility, 1, 7, dt);
  } else if (isMoving || spinSpeed > 0.4 || cohesion > 0.35) {
    const targetVis = clamp(cohesion * 1.25, 0.25, 1);
    textVisibility = damp(prev.textVisibility, targetVis, 3.6 + kineticDrive * 5, dt);
  } else if (idleSeconds > 2.2) {
    textVisibility = damp(prev.textVisibility, 0.08, 0.65, dt);
  }

  const activeFaceIndex = getActiveFaceIndex(rotationRad);

  const bpm = (MONOLITH_FACES[activeFaceIndex]?.bpm ?? 128) + agitation * 16;
  const rhythmPhase = prev.rhythmPhase + dt * (bpm / 60) * Math.PI * 2;

  const targetEntropy = clamp(
    activeFaceIndex * 0.18 + agitation * 0.55 + spinEnergy * 0.2 + input.audioPeak * 0.18,
    0,
    1,
  );
  const entropy = damp(prev.entropy, targetEntropy, 4.5, dt);

  return {
    phase,
    voidCooldownSec,
    textMorph: clamp(textMorph, 0, 1),
    cohesion: clamp(cohesion, 0, 1),
    agitation: clamp(agitation, 0, 1),
    rhythmPhase,
    textVisibility: clamp(textVisibility, 0, 1),
    cursorVelocity: clamp(cursorVelocity, 0, 1),
    rotationRad,
    rotationXRad,
    angularVelY,
    angularVelX,
    orangeDriftPhase,
    snapTargetY,
    snapTargetX,
    idleSeconds,
    activeFaceIndex,
    entropy,
  };
}

const FRAGMENT_GLYPHS = '·.:-+=*#%░▒';

export function computeKineticText(fullText: string, visibility: number, phaseTick = 0): string {
  const v = clamp(visibility, 0, 1);
  if (v >= 0.86) return fullText;

  let result = '';
  for (let i = 0; i < fullText.length; i++) {
    const ch = fullText[i];
    if (ch === ' ' || ch === '\n') {
      result += ch;
      continue;
    }
    const hash = Math.abs(Math.sin((i + 1) * 12.9898 + 4.1414) * 43758.5453) % 1;
    if (hash < v * 1.12) {
      result += ch;
    } else if (hash < v * 1.12 + 0.14) {
      const glyphIdx = Math.floor((i + phaseTick) % FRAGMENT_GLYPHS.length);
      result += FRAGMENT_GLYPHS[glyphIdx];
    } else {
      result += ' ';
    }
  }
  return result;
}

export interface InquiryFormValues {
  name: string;
  email: string;
  projectType: string;
  message: string;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof InquiryFormValues, string>>;
}

export function validateInquiryForm(values: InquiryFormValues): InquiryValidationResult {
  const errors: Partial<Record<keyof InquiryFormValues, string>> = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();
  const trimmedMessage = values.message.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Informe seu nome ou empresa (mínimo 2 caracteres).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Informe um endereço de e-mail válido.';
  }
  if (!values.projectType.trim()) {
    errors.projectType = 'Selecione o tipo de projeto ou demanda.';
  }
  if (trimmedMessage.length < 12) {
    errors.message = 'Descreva o contexto ou desafio (mínimo 12 caracteres).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
