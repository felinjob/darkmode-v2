/**
 * Lente Iridescente de Metal Líquido + Íris de Túnel Z (inspirada em Adam Perlis + Bonanza Studios).
 *
 * Em repouso (scroll = 0):
 * - Escultura líquida central-superior compacta (raio 0.27) com dispersão cromática de filme fino
 *   (laranja-cobre, branco-prata e azul-cobalto igual ao liquid metal do Adam Perlis!) acima do título centralizado.
 * Ao rolar no Túnel Z (uTunnelZ 0 -> 1):
 * - Abre-se concentricamente como um portal óptico redondo/quadrado-suave por onde os quadros luminosos
 *   em matriz de pontos da Bonanza Studios avançam na direção do visitante!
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
uniform float uTunnelZ;
uniform float uOpacity;
uniform vec2 uCenterOffset;
uniform int uMaxSteps;

mat2 rot2D(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float mapFerrofluid(vec3 p) {
  float irisPhase = smoothstep(0.08, 0.94, uTunnelZ);

  vec3 q = p;
  q.xz *= rot2D(uTime * 0.22 + uPointer.x * 0.42);
  q.yz *= rot2D(sin(uTime * 0.28) * 0.18 - uPointer.y * 0.32);

  // Em repouso: cápsula compacta de metal líquido (raio 0.145 -> zero sobreposição com o título!)
  float outerSize = mix(0.145, 2.55, pow(irisPhase, 1.08));
  float dOuter = sdRoundBox(vec3(p.xy, p.z * mix(1.2, 2.2, irisPhase)), vec3(outerSize, outerSize, 0.14), mix(0.08, 0.42, irisPhase));

  // Subtração limpa do túnel central conforme o scroll avança
  float holePhase = smoothstep(0.12, 0.90, uTunnelZ);
  float innerSize = mix(-0.14, 2.02, pow(holePhase, 0.96));
  vec2 hp = abs(p.xy) - vec2(innerSize);
  float dHole = length(max(hp, 0.0)) + min(max(hp.x, hp.y), 0.0) - 0.28;

  float d = holePhase > 0.001 ? smax(dOuter, -dHole, 0.11) : dOuter;

  // Ondas cromadas suaves de metal líquido (estilo Paper liquid-metal de Adam Perlis)
  float ripple = sin(q.x * 8.5 + uTime * 1.2) * cos(q.y * 8.0 - uTime * 0.95) * 0.022;
  float magSpike = pow(max(0.0, 0.5 + 0.5 * sin(q.x * 14.0) * cos(q.y * 14.0) * sin(q.z * 14.0)), 3.0);
  float fieldGain = (0.25 + 0.75 * uPointerActive + uScrollVelocity * 0.4) * (1.0 - 0.35 * irisPhase);

  d -= ripple + magSpike * 0.038 * fieldGain;
  return d * 0.78;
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

// Reflexão cromática de metal líquido (faixas de interferência cobre/prata/cobalto estilo Adam Perlis)
vec3 sampleLiquidChrome(vec3 r, float shift) {
  float band = dot(r, normalize(vec3(0.45, 0.72, 0.52))) * 2.6 + shift;
  float cR = 0.5 + 0.5 * cos(band * 3.14159 + 0.0);
  float cG = 0.5 + 0.5 * cos(band * 3.14159 + 0.55);
  float cB = 0.5 + 0.5 * cos(band * 3.14159 + 1.15);

  vec3 irid = vec3(pow(cR, 2.2), pow(cG, 2.4), pow(cB, 2.0));
  // Mistura entre obsiana espelhada, prata pura e refração cobre/azul nas bordas de contorno
  vec3 studioBase = vec3(0.015, 0.018, 0.026);
  float specTop = smoothstep(0.65, 0.98, dot(r, normalize(vec3(-0.35, 0.82, 0.45))));
  float specWarm = smoothstep(0.58, 0.96, dot(r, normalize(vec3(0.75, -0.45, 0.48))));

  vec3 col = studioBase;
  col += irid * 0.68;
  col += vec3(0.96, 0.97, 1.0) * specTop * 1.35;
  col += vec3(0.95, 0.36, 0.16) * specWarm * 1.25;
  return col;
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
  // Em repouso fica centralizado acima do título (como o totem luminoso da Bonanza Studios!),
  // descendo suavemente para o eixo central (0,0) conforme o túnel Z abre!
  vec2 shiftedUv = uv - uCenterOffset * (1.0 - smoothstep(0.02, 0.28, uTunnelZ));

  vec3 ro = vec3(0.0, 0.0, 2.65);
  vec3 rd = normalize(vec3(shiftedUv, -1.45));

  float irisPhase = smoothstep(0.08, 0.94, uTunnelZ);
  float boundRadius = mix(0.56, 3.35, irisPhase);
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

  float fresnel = 0.08 + 0.92 * pow(1.0 - NdotV, 3.6);
  vec3 R = reflect(-V, N);
  vec3 refl = sampleLiquidChrome(R, fresnel * 0.65);

  vec3 col = vec3(0.01, 0.012, 0.018) + refl * (0.45 + 0.85 * fresnel);

  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

  float edgeAlpha = smoothstep(0.0, 0.06, NdotV + 0.03);
  gl_FragColor = vec4(col, clamp(edgeAlpha * uOpacity, 0.0, 1.0));
}
`;
