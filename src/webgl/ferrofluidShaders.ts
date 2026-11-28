/**
 * Íris Magnética de Ferrofluido Negro-Cromo (Ato I -> Ato II).
 *
 * Correções dos bugs visuais detectados em captura real:
 * 1. Tamanho inicial compacto e escultural (raio 0.44 em repouso na coluna direita `uCenterOffset.x = 0.44`):
 *    JAMAIS cobre nenhuma letra do título à esquerda!
 * 2. Material negro-cromo verdadeiro de alto contraste (sem aspecto cinza/marrom lavado):
 *    núcleo profundo #050609 com reflexos nítidos em Cobre (#E85028), Azul Cobalto (#38BDF8) e Cromo (#E2E8F0),
 *    e espinhos de Rosensweig bem definidos na silhueta quando o mouse se aproxima.
 * 3. Abertura limpa de Íris de Câmera (sem artefato de convergência central!):
 *    usamos subtração booleana suave (`smax(dOuterRing, -dInnerHole)`) para abrir um furo circular
 *    perfeitamente limpo no centro da gota conforme `uTunnelZ` avança (0.20 -> 0.92), revelando
 *    o Ato II crescendo lá dentro como através da lente de uma câmera de cinema!
 */

export const FERROFLUID_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const FERROFLUID_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform float uScrollVelocity;
uniform float uTunnelZ;        // 0..1
uniform float uOpacity;
uniform vec2 uCenterOffset;
uniform int uMaxSteps;

mat2 rot2D(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

// Smooth maximum para subtração booleana líquida (abre a íris no centro sem fechar nunca!)
float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float mapFerrofluid(vec3 p) {
  float breath = sin(uTime * 1.6) * 0.012;

  // Fase do portal: 0 em repouso, 1 quando a íris já se abriu além das bordas do monitor
  float irisPhase = smoothstep(0.16, 0.94, uTunnelZ);

  vec3 q = p;
  q.xz *= rot2D(uTime * 0.18 + uPointer.x * 0.4);
  q.yz *= rot2D(sin(uTime * 0.25) * 0.15 - uPointer.y * 0.3);

  // Em repouso: gota compacta centrada dentro do anel Jog-Wheel (raio 0.31 -> zero sobreposição!)
  // Na travessia: expande externamente até 2.55 enquanto um cilindro líquido abre o centro até 1.98!
  float outerR = mix(0.31 + breath, 2.55, pow(irisPhase, 1.05));
  float zSquash = mix(1.0, 2.2, irisPhase);
  float dOuter = length(vec3(p.xy, p.z * zSquash)) - outerR;

  // Furo da Íris (começa a abrir suavemente em uTunnelZ = 0.20, limpando 100% o centro!)
  float holePhase = smoothstep(0.20, 0.92, uTunnelZ);
  float innerHoleR = mix(-0.18, 1.98, pow(holePhase, 0.95));
  float holeWave = sin(atan(p.y, p.x) * 6.0 - uTime * 1.1) * 0.035 * holePhase;
  float dHole = length(p.xy) - (innerHoleR + holeWave);

  float d = holePhase > 0.001 ? smax(dOuter, -dHole, 0.14) : dOuter;

  // Espinhos magnéticos nítidos de Rosensweig na silhueta
  vec3 dir = normalize(p + vec3(0.0001));
  vec3 fieldDir = normalize(vec3(uPointer.x * 1.2, uPointer.y * 1.2, 0.65));
  float align = max(0.0, dot(dir, fieldDir));
  float mag = (0.28 + 0.72 * uPointerActive) * (0.35 + 0.65 * pow(align, 1.6));
  float velBoost = clamp(uScrollVelocity * 0.55 + irisPhase * 0.25, 0.0, 0.75);

  vec3 sc = q * 9.5;
  float wave = sin(sc.x) * cos(sc.y) * sin(sc.z);
  float wave2 = cos(sc.x * 1.4 - uTime * 0.9) * sin(sc.y * 1.4 + uTime * 0.7) * cos(sc.z * 1.4);
  float spikes = pow(max(0.0, 0.5 + 0.5 * (wave * 0.65 + wave2 * 0.35)), 3.4);

  float spikeAmp = (0.068 * mag + 0.045 * velBoost) * (1.0 - 0.3 * irisPhase);
  d -= spikes * spikeAmp;

  // Pequena tensão direcional quando o cursor passa perto em repouso
  if (uPointerActive > 0.02 && irisPhase < 0.35) {
    vec3 pullPos = fieldDir * (0.34 + 0.09 * uPointerActive);
    float dPull = length(p - pullPos) - 0.17 * uPointerActive * (1.0 - irisPhase * 2.5);
    d = smin(d, dPull, 0.18);
  }

  return d * 0.75;
}

vec3 calcNormal(vec3 p) {
  const float h = 0.0018;
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapFerrofluid(p + k.xyy * h) +
    k.yyx * mapFerrofluid(p + k.yyx * h) +
    k.yxy * mapFerrofluid(p + k.yxy * h) +
    k.xxx * mapFerrofluid(p + k.xxx * h)
  );
}

// Estúdio negro de altíssimo contraste (preto espelhado real, não cinza fosco!)
vec3 sampleMirrorChromeStudio(vec3 r) {
  vec3 env = vec3(0.004, 0.005, 0.008);

  // Faixa especular fina Fria/Ciano de monitor broadcast (#38BDF8 / #E2E8F0)
  vec3 coolStrip = normalize(vec3(-0.58, 0.76, 0.28));
  float s1 = smoothstep(0.88, 0.985, dot(r, coolStrip));
  float s1Halo = smoothstep(0.68, 0.92, dot(r, coolStrip));
  env += vec3(0.90, 0.95, 1.0) * s1 * 1.65;
  env += vec3(0.14, 0.48, 0.78) * s1Halo * 0.38;

  // Faixa especular fina Cobre/Âmbar de lâmpada de mesa (#E85028 / #D97736)
  vec3 warmStrip = normalize(vec3(0.76, -0.52, 0.38));
  float s2 = smoothstep(0.86, 0.98, dot(r, warmStrip));
  float s2Halo = smoothstep(0.62, 0.90, dot(r, warmStrip));
  env += vec3(1.0, 0.56, 0.24) * s2 * 1.75;
  env += vec3(0.91, 0.31, 0.16) * s2Halo * 0.48;

  return env;
}

vec2 intersectBoundingSphere(vec3 ro, vec3 rd, float rad) {
  float b = dot(ro, rd);
  float c = dot(ro, ro) - rad * rad;
  float h = b * b - c;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

void main() {
  if (uOpacity <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);
  // Em repouso fica encaixado à direita (uCenterOffset.x = 0.46), longe do título;
  // ao rolar (0.05..0.32), desliza para o centro para abrir a íris da câmera!
  vec2 shiftedUv = uv - uCenterOffset * (1.0 - smoothstep(0.05, 0.32, uTunnelZ));

  vec3 ro = vec3(0.0, 0.0, 2.65);
  vec3 rd = normalize(vec3(shiftedUv, -1.45));

  float irisPhase = smoothstep(0.16, 0.94, uTunnelZ);
  float boundRadius = mix(0.68, 2.95, irisPhase);
  vec2 bounds = intersectBoundingSphere(ro, rd, boundRadius);

  if (bounds.y < 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float t = max(0.05, bounds.x);
  float tMax = bounds.y;
  bool hit = false;

  for (int i = 0; i < 48; i++) {
    if (i >= uMaxSteps || t > tMax) break;
    vec3 p = ro + rd * t;
    float d = mapFerrofluid(p);
    if (d < 0.002) {
      hit = true;
      break;
    }
    t += max(d, 0.01);
  }

  if (!hit) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 pos = ro + rd * t;
  vec3 N = calcNormal(pos);
  vec3 V = -rd;
  float NdotV = max(dot(N, V), 0.0);

  // Metal líquido negro-espelhado profundo (zero aspecto cinza leitoso!)
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 4.5);
  vec3 R = reflect(-V, N);
  vec3 envRefl = sampleMirrorChromeStudio(R);

  vec3 keyDir = normalize(vec3(0.85, -0.52, 0.42));
  vec3 cyanDir = normalize(vec3(-0.78, 0.72, 0.45));

  float specKey = pow(max(dot(N, normalize(keyDir + V)), 0.0), 96.0);
  float specCyan = pow(max(dot(N, normalize(cyanDir + V)), 0.0), 110.0);

  float rimCopper = pow(1.0 - NdotV, 3.8) * max(0.0, dot(N, keyDir));
  float rimCyan = pow(1.0 - NdotV, 4.2) * max(0.0, dot(N, cyanDir));

  vec3 col = vec3(0.008, 0.010, 0.015);
  col += envRefl * (0.55 + 0.85 * fresnel);
  col += vec3(0.91, 0.31, 0.16) * (rimCopper * 1.45 + specKey * 1.25);
  col += vec3(0.22, 0.74, 0.97) * (rimCyan * 0.95 + specCyan * 0.90);

  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

  float edgeAlpha = smoothstep(0.0, 0.06, NdotV + 0.03);
  gl_FragColor = vec4(col, clamp(edgeAlpha * uOpacity, 0.0, 1.0));
}
`;
