/**
 * GLSL Shaders for darkmode.id — 3-Phase Live 3D Celestial Sky Map (Mapa Celeste):
 * 1) Opening Particle Typography (uTextMorph = 0): Razor-sharp white sand text on pitch black.
 * 2) Invisible Dark Void (uTextMorph -> 1, uCohesion ~ 0.04): Text dissolves completely into near-invisible
 *    dark stardust until the visitor moves the cursor again.
 * 3) Precision 3D Celestial Astrolabe & Live Star Map (uCohesion -> 1):
 *    - Razor-sharp armillary horizon, meridian, celestial equator & ecliptic rings (zero mushiness!)
 *    - Real-time catalog stars & dotted constellation vectors computed from the visitor's live lat/lon + UTC time
 *    - Real tilted Milky Way (Via Láctea) galactic plane band
 *    - ~12% physics-roaming Cyberfunk ORANGE orbital particles (#FF541F / amber) that unlatch, arc along
 *      centrifugal orbital trajectories as the sphere spins, and re-dock into new stellar/armillary nodes!
 */

export const KINETIC_PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTextPos;
  attribute vec3 aSkyPos;
  attribute vec3 aAltSkyPos;
  attribute vec3 aScatterPos;
  attribute float aSeed;
  attribute float aSize;
  attribute float aLayer;       // 0 = precision armillary rings & constellation lines, 1 = bright catalog stars, 2 = Milky Way & deep field
  attribute float aBrightness;  // real star magnitude + above/below horizon clarity [0.22..1.0]
  attribute float aOrangeFlag;  // 1.0 = physics-roaming Cyberfunk orange orbital particle / orange giant ember

  uniform float uTime;
  uniform float uTextMorph;
  uniform float uCohesion;
  uniform float uAgitation;
  uniform float uRhythmPhase;
  uniform float uCursorSpeed;
  uniform float uSpinSpeed;
  uniform float uOrangeDriftPhase;
  uniform float uSubBass;
  uniform float uPeak;
  uniform float uRotX;
  uniform float uRotY;
  uniform float uRotZ;
  uniform float uSphereScale;
  uniform float uVerticalOffset;
  uniform vec2 uMouse;
  uniform float uPixelRatio;
  uniform vec3 uHighlightPos;
  uniform float uHighlightActive;

  varying float vSeed;
  varying float vTextMorph;
  varying float vCohesion;
  varying float vAgitation;
  varying float vWave;
  varying float vLayer;
  varying float vBrightness;
  varying float vOrange;
  varying float vViewDepth;
  varying float vTwinkle;
  varying float vHighlight;

  mat2 rot2(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    vSeed = aSeed;
    vLayer = aLayer;
    vBrightness = aBrightness;
    vOrange = aOrangeFlag;

    // Subtle resonance highlight on stars & vector lines belonging to the inspected constellation
    float hlDist = distance(aSkyPos, uHighlightPos);
    vHighlight = uHighlightActive * smoothstep(0.62, 0.14, hlDist) * (aLayer < 1.5 ? 1.0 : 0.25);

    // 1) Dynamic Physics-Roaming Orange Particles:
    // Orange particles are NOT fixed — they glide between distinct stellar & armillary anchor slots
    // along great-circle orbital arcs that surge outward with centrifugal angular momentum!
    vec3 skyLocal = aSkyPos;
    if (aOrangeFlag > 0.5) {
      float cycle = fract(aSeed * 7.13 + uOrangeDriftPhase * (0.14 + aSeed * 0.12));
      float hop = smoothstep(0.10, 0.42, cycle) * (1.0 - smoothstep(0.60, 0.92, cycle));

      // Spherical slerp-like interpolation so roaming orange particles travel cleanly along the celestial shell
      vec3 lerped = mix(aSkyPos, aAltSkyPos, hop);
      float targetLen = mix(length(aSkyPos), length(aAltSkyPos), hop);
      float arcLift = sin(hop * 3.14159265) * 0.16 + clamp(uSpinSpeed * 0.045, 0.0, 0.22);
      skyLocal = normalize(lerped + vec3(0.0001)) * (targetLen * (1.0 + arcLift));

      float orbitSwing = uOrangeDriftPhase * (0.75 + aSeed * 1.1) + aSeed * 19.0;
      float swingEnv = sin(hop * 3.14159265) * 0.35 + clamp(uSpinSpeed * 0.06, 0.0, 0.35);
      skyLocal.xz = rot2(swingEnv * sin(orbitSwing)) * skyLocal.xz;
    }

    skyLocal *= uSphereScale;

    // Crisp, restrained rhythmic breathing — keeps armillary rings & constellations razor sharp (never mushy!)
    float waveField =
      cos(skyLocal.x * 3.4 + uRhythmPhase * 0.45) *
      cos(skyLocal.y * 3.4 - uRhythmPhase * 0.25) -
      cos(skyLocal.z * 3.2 + uRhythmPhase * 0.45);
    float beatPulse = pow(max(0.0, sin(uRhythmPhase * 0.5)), 4.0);

    // Armillary rings (layer 0) stay ultra-rigid; Milky Way dust (layer 2) breathes gently with the beat
    float layerFlex = aLayer < 0.5 ? 0.08 : (aLayer < 1.5 ? 0.18 : 0.48);
    float pulseAmp = (uAgitation * 0.032 + uSubBass * 0.025 + uPeak * 0.018) * layerFlex;
    vec3 radialDir = normalize(skyLocal + vec3(0.0001));
    skyLocal += radialDir * (waveField * pulseAmp + beatPulse * uAgitation * 0.022 * layerFlex);

    // Full 3D Omnidirectional Celestial Sphere Rotation (driven by real angular inertia)
    vec3 skyRot = skyLocal;
    skyRot.yz = rot2(uRotX) * skyRot.yz;
    skyRot.xz = rot2(uRotY) * skyRot.xz;
    skyRot.xy = rot2(uRotZ) * skyRot.xy;

    float bassScale = 1.0 + uSubBass * (0.012 + uAgitation * 0.022) + beatPulse * uAgitation * 0.012;
    skyRot *= bassScale;
    skyRot.y += uVerticalOffset + sin(uTime * 0.85) * 0.028;

    // 2) Slow, Ceremonial Void Dispersion <-> Condensed Precision Celestial Sphere
    float layerBias = aLayer < 0.5 ? 0.12 : (aLayer < 1.5 ? 0.04 : -0.08);
    float personalCohesion = clamp(
      smoothstep(0.02, 0.98, (uCohesion + layerBias * uCohesion) * 1.12 - (aSeed * 0.28) * (1.0 - uCohesion)),
      0.0,
      1.0
    );
    vCohesion = personalCohesion;

    vec3 voidDrift = vec3(
      sin(uTime * (0.28 + aSeed * 0.5) + aSeed * 21.0) * 0.62,
      cos(uTime * (0.25 + aSeed * 0.45) + aSeed * 15.0) * 0.62,
      sin(uTime * 0.34 + aSeed * 29.0) * 0.45
    ) * (1.0 - personalCohesion * 0.96);

    vec3 skyWorld = mix(aScatterPos + voidDrift, skyRot, personalCohesion);

    // 3) Opening Particle Typography -> Invisible Void Dissolution
    float staggeredText = clamp((uTextMorph * 1.36) - aSeed * 0.36, 0.0, 1.0);
    float smoothText = smoothstep(0.0, 1.0, staggeredText);
    vTextMorph = smoothText;
    vAgitation = uAgitation;

    vec3 textAlive = aTextPos + vec3(
      sin(uTime * 1.1 + aSeed * 43.0) * 0.0035,
      cos(uTime * 1.0 + aSeed * 31.0) * 0.0035,
      sin(uTime * 1.3 + aSeed * 19.0) * 0.008
    );

    float dissolveSwirl = sin(smoothText * 3.14159265);
    vec3 finalPos = mix(textAlive, skyWorld, smoothText);
    finalPos.xz = rot2(dissolveSwirl * (1.1 + aSeed * 1.8) * 0.34) * finalPos.xz;
    finalPos.y += sin(aSeed * 24.0 + uTime * 2.1) * dissolveSwirl * 0.32;

    // Gentle cursor magnetic wake in sky mode (disabled on highlighted constellation so stars stay locked!)
    vec3 mouseWorld = vec3(uMouse.x * 2.4, uMouse.y * 1.7, 0.5);
    vec3 toParticle = finalPos - mouseWorld;
    float dist = length(toParticle);
    float wake = exp(-dist * 1.85) * (0.03 + uCursorSpeed * 0.14) * smoothText * (1.0 - vHighlight * 0.9);
    float wakeWeight = aOrangeFlag > 0.5 ? 0.55 : (aLayer < 0.5 ? 0.08 : 0.18);
    finalPos += normalize(toParticle + vec3(0.0001)) * wake * wakeWeight;

    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vWave = 0.5 + 0.5 * sin(waveField * 2.4 + uRhythmPhase + aSeed * 3.14159);
    // Depth-cueing: front hemisphere of the celestial sphere is razor-bright, back hemisphere reads cleanly as X-ray depth
    vViewDepth = clamp(1.42 - (-mvPosition.z - 4.0) * 0.24, 0.22, 1.0);
    vTwinkle = 0.78 + 0.22 * sin(uTime * (2.2 + aSeed * 4.2) + aSeed * 37.0);

    float textPt = mix(1.75, 2.35, aSeed);
    float skyPt = aSize * mix(0.86, 1.12, personalCohesion) * (aOrangeFlag > 0.5 ? 1.22 : 1.0) * (1.0 + vHighlight * 0.32);
    float basePt = mix(textPt, skyPt, smoothText);
    float rhythmBoost = 1.0 + (beatPulse * uAgitation * 0.24 + uSubBass * 0.14) * smoothText * (aLayer < 0.5 ? 0.4 : 1.0);

    gl_PointSize = clamp(basePt * rhythmBoost * uPixelRatio * (5.2 / max(1.3, -mvPosition.z)), 1.2, 6.4);
  }
`;

export const KINETIC_PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  varying float vSeed;
  varying float vTextMorph;
  varying float vCohesion;
  varying float vAgitation;
  varying float vWave;
  varying float vLayer;
  varying float vBrightness;
  varying float vOrange;
  varying float vViewDepth;
  varying float vTwinkle;
  varying float vHighlight;

  void main() {
    vec2 p = abs(gl_PointCoord - 0.5);
    float distSq = dot(p, p);
    if (distSq > 0.24) discard;
    float grainEdge = smoothstep(0.24, 0.09, distSq);

    // Crisp luminous white starlight + cool celestial silver on far hemisphere
    vec3 pureWhite = vec3(1.0, 0.99, 0.97);
    vec3 starSilver = vec3(0.72, 0.78, 0.88);
    vec3 baseColor = mix(starSilver, pureWhite, mix(0.96, smoothstep(0.20, 0.92, vViewDepth * 0.65 + vBrightness * 0.35), vTextMorph));

    // Dynamic physics-roaming Cyberfunk Orange particles (#FF541F / solar ember)
    vec3 cyberOrange = vec3(1.00, 0.36, 0.12);
    vec3 amberSpark = vec3(1.00, 0.66, 0.20);
    vec3 roamingOrange = mix(cyberOrange, amberSpark, 0.30 + 0.70 * vWave);

    // Sustained agitation solar flare wave across the Milky Way & stars
    vec3 cinnabar = vec3(0.98, 0.30, 0.11);
    vec3 solarAmber = vec3(1.00, 0.68, 0.18);
    vec3 mineralGold = vec3(1.00, 0.90, 0.58);
    vec3 heatedPalette = mix(cinnabar, solarAmber, smoothstep(0.18, 0.78, vWave));
    heatedPalette = mix(heatedPalette, mineralGold, smoothstep(0.74, 1.0, vWave) * 0.55);

    float heatMix = smoothstep(0.22, 0.88, vAgitation) * (0.42 + 0.58 * vWave) * vTextMorph;
    vec3 skyColor = mix(baseColor, heatedPalette, heatMix);
    skyColor = mix(skyColor, roamingOrange, vOrange * smoothstep(0.15, 0.55, vTextMorph));
    // Warm sunlit highlight on the currently inspected constellation
    skyColor = mix(skyColor, mix(pureWhite, amberSpark, 0.42), vHighlight * 0.75 * vTextMorph);

    // Void invisibility discipline:
    // After opening text dissolves and cohesion sits at 0.04, particles fade almost completely invisible
    // until mouse movement slowly sculpts the precision 3D Celestial Sky Map!
    float voidPresence = smoothstep(0.05, 0.42, vCohesion);

    // Layer alpha hierarchy:
    // Layer 0 (Armillary horizon/meridian/equator/ecliptic & constellation vectors): razor-sharp structural presence
    // Layer 1 (Bright catalog stars): intense pinpoint brilliance with subtle twinkle
    // Layer 2 (Tilted Milky Way & deep starfield): atmospheric luminous stardust band
    float skyLayerAlpha = vLayer < 0.5
      ? (0.64 * vBrightness)
      : (vLayer < 1.5 ? (0.88 * vBrightness * vTwinkle) : (0.34 * vBrightness));

    float skyAlpha = mix(0.022, skyLayerAlpha + vHighlight * 0.28, voidPresence) * (vOrange > 0.5 ? mix(1.0, 1.28, voidPresence) : 1.0);

    float textAlpha = 0.92;
    float baseAlpha = mix(textAlpha, skyAlpha, vTextMorph);
    float depthFade = mix(0.98, 0.36 + 0.64 * vViewDepth, vTextMorph);
    float finalAlpha = clamp(baseAlpha * grainEdge * depthFade, 0.0, 0.96);

    gl_FragColor = vec4(skyColor, finalAlpha);
  }
`;
