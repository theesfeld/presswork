/**
 * Physically-Based Procedural Paper Substrate GLSL 300 es Shaders (WebGL2).
 *
 * Uses true 32-bit uint PCG/Wang hashing (zero sin() GPU banding on Apple Silicon/mobile),
 * strictly periodic vec2 toroidal 2D gradient (Perlin) noise (ZERO seams on all axes),
 * Nyquist-safe multi-octave heightfields, smooth woven linen warp/weft cylinders,
 * and northwest raking gallery studio illumination aligned with Canvas2D & SVG letterpress.
 */
export const FULLSCREEN_VERTEX_SHADER_GLSL300 = `#version 300 es
precision highp float;

const vec2 POSITIONS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

out vec2 vUv;

void main() {
  vec2 pos = POSITIONS[gl_VertexID];
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;
export const PAPER_FRAGMENT_SHADER_GLSL300 = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec3 uBaseColor;
uniform vec3 uCloudColor;
uniform float uSeed;
uniform float uRelief;
uniform float uCloudStrength;
uniform float uTooth;
uniform float uLaidWire;
uniform float uLaidChain;
uniform float uWeave;
uniform float uIntensity;
uniform float uIsDark;
uniform float uTexelSize;

const float TWO_PI = 6.28318530718;

// Exact 32-bit unsigned integer hash on anisotropic 2D torus [0..period.x-1] x [0..period.y-1]
float pHash(vec2 p, vec2 period, uint seedOffset) {
  ivec2 ip = ivec2(mod(mod(p, period) + period, period));
  uint h = uint(ip.x) * 374761393u + uint(ip.y) * 668265263u + (uint(uSeed) + seedOffset) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h ^= (h >> 16u);
  return float(h) * (1.0 / 4294967296.0);
}

float gradDot(vec2 cell, vec2 delta, vec2 period, uint seedOffset) {
  float ang = pHash(cell, period, seedOffset) * TWO_PI;
  return dot(vec2(cos(ang), sin(ang)), delta);
}

// C2-continuous strictly periodic 2D gradient (Perlin) noise in [0, 1]
float pNoise(vec2 uv, vec2 period, uint seedOffset) {
  vec2 x = uv * period;
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float n00 = gradDot(i,                  f,                  period, seedOffset);
  float n10 = gradDot(i + vec2(1.0, 0.0), f - vec2(1.0, 0.0), period, seedOffset);
  float n01 = gradDot(i + vec2(0.0, 1.0), f - vec2(0.0, 1.0), period, seedOffset);
  float n11 = gradDot(i + vec2(1.0, 1.0), f - vec2(1.0, 1.0), period, seedOffset);

  float v = mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y);
  return clamp(v * 0.70710678 + 0.5, 0.0, 1.0);
}

// Multi-octave strictly periodic fBm with Nyquist-safe roll-off
float pFbm(vec2 uv, float basePeriod, int octaves, uint seedOffset) {
  float value = 0.0;
  float amp = 0.52;
  float norm = 0.0;
  float period = basePeriod;
  float maxPeriod = (1.0 / max(uTexelSize, 0.0005)) * 0.36;
  for (int i = 0; i < 4; i++) {
    if (i >= octaves) break;
    float nyqAtten = clamp(1.0 - smoothstep(maxPeriod * 0.75, maxPeriod * 1.2, period), 0.15, 1.0);
    float w = amp * nyqAtten;
    value += w * pNoise(uv, vec2(period), seedOffset + uint(i) * 1013u);
    norm += w;
    period *= 2.0;
    amp *= 0.52;
  }
  return norm > 0.0 ? value / norm : 0.5;
}

// Physical paper surface heightfield h(u, v) in [0, 1]
float paperHeight(vec2 uv) {
  // 1. Coarse deckle sheet undulation & soft mould felt pressure
  float deckle = pFbm(uv, 4.0, 3, 17u);

  // 2. Medium Arches / Hahnemühle cotton-rag felt dimples
  float felt = pFbm(uv, 12.0, 4, 109u);

  // 3. Crisp cold-press / uncoated micro-tooth valleys
  float rawMicro = pNoise(uv, vec2(56.0), 233u);
  float toothPit = 1.0 - abs(rawMicro * 2.0 - 1.0);
  toothPit = toothPit * toothPit;

  // 4. Fine cellulose micro-grain (Nyquist-safe on 384-512px tiles)
  float fineGrain = pNoise(uv, vec2(116.0), 389u);

  float h = deckle * 0.28 + felt * 0.36 + mix(0.5, toothPit, uTooth) * 0.24 + fineGrain * 0.12;

  // 5. Mould-made European laid paper brass wire & chain impressions
  if (uLaidWire > 0.001) {
    float wobble = (pNoise(uv, vec2(12.0), 521u) - 0.5) * 0.0032;
    float wireWave = sin((uv.y + wobble) * TWO_PI * 72.0);
    h += wireWave * 0.055 * uLaidWire;
  }
  if (uLaidChain > 0.001) {
    float chainWobble = (pNoise(uv, vec2(8.0), 613u) - 0.5) * 0.0025;
    float chain = pow(max(0.0, cos((uv.x + chainWobble) * TWO_PI * 7.0)), 22.0);
    h -= chain * 0.11 * uLaidChain;
  }

  // 6. Smooth Nyquist-safe woven archival bookcloth linen warp/weft cylinders (ZERO step() spikes, ZERO seams)
  if (uWeave > 0.001) {
    float freq = 64.0; // 32 over-under plain-weave cycles per tile (strictly 1-periodic, Nyquist-safe)
    float warpCyl = 0.5 + 0.5 * cos(uv.x * TWO_PI * freq);
    float weftCyl = 0.5 + 0.5 * cos(uv.y * TWO_PI * freq);
    // Anisotropic strictly periodic thread slubs (32x4 and 4x32)
    float slubWarp = 0.76 + 0.48 * pNoise(uv, vec2(32.0, 4.0), 701u);
    float slubWeft = 0.76 + 0.48 * pNoise(uv, vec2(4.0, 32.0), 757u);
    // Smooth plain-weave over-under alternation
    float checker = 0.5 + 0.5 * sin(uv.x * 3.14159265359 * freq) * sin(uv.y * 3.14159265359 * freq);
    float warpH = warpCyl * slubWarp * (0.42 + 0.58 * checker);
    float weftH = weftCyl * slubWeft * (0.42 + 0.58 * (1.0 - checker));
    float threadRelief = max(warpH, weftH) - 0.5;
    h += threadRelief * 0.16 * uWeave;
  }

  return h;
}

void main() {
  vec2 uv = fract(vUv);
  float eps = uTexelSize * 1.15;

  float hC = paperHeight(uv);
  float hL = paperHeight(fract(uv - vec2(eps, 0.0)));
  float hR = paperHeight(fract(uv + vec2(eps, 0.0)));
  float hD = paperHeight(fract(uv - vec2(0.0, eps)));
  float hU = paperHeight(fract(uv + vec2(0.0, eps)));

  // Finite-difference surface normal from physical paper heightfield
  float bumpScale = (3.4 + uTooth * 2.4 + uWeave * 2.1) * uRelief * uIntensity;
  vec3 normal = normalize(vec3((hL - hR) * bumpScale, (hD - hU) * bumpScale, 1.0));

  // Northwest gallery studio light (+Y is north/top in WebGL2 canvas coordinates after drawImage)
  vec3 lightDir = normalize(vec3(-0.62, 0.56, 0.55));
  float ndotl = dot(normal, lightDir);
  float neutralDot = lightDir.z;
  float shadeDelta = (ndotl - neutralDot);

  // Subtle cellulose pulp cloud mottling (strictly periodic)
  float cloud = pFbm(uv, 3.0, 3, 829u);
  float cloudFactor = smoothstep(0.28, 0.74, cloud) * uCloudStrength * uIntensity;
  vec3 col = mix(uBaseColor, uCloudColor, cloudFactor);

  // Physical micro-relief lighting: sunlit warm highlight rim + cool/sepia valley shadow
  float lightGain = (uIsDark > 0.5 ? 0.11 : 0.15) * uRelief * uIntensity;
  vec3 highlightTint = uIsDark > 0.5 ? vec3(0.95, 0.92, 0.86) : vec3(1.0, 0.99, 0.96);
  vec3 shadowTint = uIsDark > 0.5 ? vec3(0.02, 0.02, 0.02) : vec3(0.32, 0.27, 0.20);

  if (shadeDelta >= 0.0) {
    col = mix(col, highlightTint, clamp(shadeDelta * lightGain * 1.45, 0.0, 0.19));
  } else {
    col = mix(col, shadowTint, clamp(-shadeDelta * lightGain * 1.65, 0.0, 0.23));
  }

  // Micro valley ambient occlusion (darkens deepest pulp dimples slightly)
  float ao = (hC - 0.5) * (uIsDark > 0.5 ? 0.048 : 0.068) * uRelief * uIntensity;
  col += vec3(ao);

  // Subtle woven linen sizing sheen
  if (uWeave > 0.001) {
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(normal, halfVec), 0.0), 14.0) * 0.05 * uWeave * uIntensity;
    col += vec3(spec);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
//# sourceMappingURL=glsl.js.map