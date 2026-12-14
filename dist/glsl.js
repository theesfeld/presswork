/**
 * Physically-Based Procedural Paper Substrate GLSL 300 es Shaders (WebGL2).
 *
 * Supports BOTH:
 * 1. `uAperiodic > 0.5` (DEFAULT v0.3.0): TRUE ZERO-REPETITION non-periodic full-sheet
 *    photographic scanned-paper synthesis (`1600×1050` continuous sheet) — NO modulo wrap,
 *    NO repeating patterns anywhere across the entire screen, smooth photographic Arches felt
 *    dimples, organic broadsheet deckle warmth, gentle scanner edge falloff, and faint handling bands.
 * 2. `uAperiodic <= 0.5`: Strictly periodic toroidal `vec2` gradient noise for optional legacy tiling.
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
uniform vec2 uResolution;
uniform float uSeed;
uniform float uRelief;
uniform float uCloudStrength;
uniform float uTooth;
uniform float uLaidWire;
uniform float uLaidChain;
uniform float uWeave;
uniform float uIntensity;
uniform float uIsDark;
uniform float uAperiodic;

const float TWO_PI = 6.28318530718;

// Exact 32-bit unsigned integer hash (zero trig banding on Apple Silicon / mobile GPUs)
float hash2i(ivec2 ip, uint seedOffset) {
  uint x = uint(ip.x + 131071);
  uint y = uint(ip.y + 131071);
  uint h = x * 374761393u + y * 668265263u + (uint(uSeed) + seedOffset) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h ^= (h >> 16u);
  return float(h) * (1.0 / 4294967296.0);
}

float pHash(vec2 p, vec2 period, uint seedOffset) {
  ivec2 ip = uAperiodic > 0.5
    ? ivec2(floor(p))
    : ivec2(mod(mod(p, period) + period, period));
  return hash2i(ip, seedOffset);
}

float gradDot(vec2 cell, vec2 delta, vec2 period, uint seedOffset) {
  float ang = pHash(cell, period, seedOffset) * TWO_PI;
  return dot(vec2(cos(ang), sin(ang)), delta);
}

// Smooth C2-continuous 2D gradient (Perlin) noise in [0, 1]
float gNoise(vec2 coord, vec2 period, uint seedOffset) {
  vec2 i = floor(coord);
  vec2 f = fract(coord);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float n00 = gradDot(i,                  f,                  period, seedOffset);
  float n10 = gradDot(i + vec2(1.0, 0.0), f - vec2(1.0, 0.0), period, seedOffset);
  float n01 = gradDot(i + vec2(0.0, 1.0), f - vec2(0.0, 1.0), period, seedOffset);
  float n11 = gradDot(i + vec2(1.0, 1.0), f - vec2(1.0, 1.0), period, seedOffset);

  float v = mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y);
  return clamp(v * 0.70710678 + 0.5, 0.0, 1.0);
}

// Domain-warped photographic fBm in physical pixel space (strictly sub-Nyquist — ZERO sandy pixelation!)
float fbmPx(vec2 px, float cellPx, int octaves, uint seedOffset) {
  float value = 0.0;
  float amp = 0.52;
  float norm = 0.0;
  float curCell = cellPx;
  for (int i = 0; i < 4; i++) {
    if (i >= octaves) break;
    // Smooth Nyquist roll-off so cells smaller than 3.5px never alias into harsh digital sand
    float nyq = clamp(smoothstep(2.2, 5.5, curCell), 0.12, 1.0);
    float w = amp * nyq;
    vec2 period = max(vec2(2.0), floor(uResolution / curCell + 0.5));
    vec2 coord = uAperiodic > 0.5 ? (px / curCell) : ((px / uResolution) * period);
    value += w * gNoise(coord, period, seedOffset + uint(i) * 1013u);
    norm += w;
    curCell *= 0.5;
    amp *= 0.52;
  }
  return norm > 0.0 ? value / norm : 0.5;
}

// Physical scanned-paper heightfield h(px) in [0, 1] — smooth photographic relief, ZERO pixel static
float paperHeight(vec2 px) {
  // Subtle organic domain warp so paper dimples never look mathematically grid-aligned
  float warpX = (fbmPx(px, 160.0, 2, 11u) - 0.5) * 14.0;
  float warpY = (fbmPx(px, 160.0, 2, 29u) - 0.5) * 14.0;
  vec2 wp = px + vec2(warpX, warpY);

  // 1. Broadsheet paper warp / soft sheet undulation (~220px)
  float deckle = fbmPx(wp, 220.0, 3, 47u);

  // 2. Photographic Arches cotton-rag felt dimples (~34px -> 8.5px)
  float felt = fbmPx(wp, 34.0, 3, 109u);

  // 3. Smooth cold-press valley tooth (~11px — velvety, never 1px sand)
  float toothRaw = fbmPx(wp, 11.0, 2, 233u);
  float toothPit = 1.0 - abs(toothRaw * 2.0 - 1.0);
  toothPit = smoothstep(0.08, 0.96, toothPit * toothPit);

  // 4. Delicate fine cellulose nap (~5.5px)
  float fineNap = fbmPx(px, 5.5, 1, 389u);

  float h = deckle * 0.28 + felt * 0.38 + mix(0.5, toothPit, uTooth) * 0.24 + fineNap * 0.10;

  // 5. Mould-made European laid paper brass wire & chain impressions (with organic mould wobble)
  if (uLaidWire > 0.001) {
    float wireWobble = (fbmPx(px, 48.0, 2, 521u) - 0.5) * 1.9;
    float wireWave = sin((px.y + wireWobble) * TWO_PI / 6.8);
    h += wireWave * 0.052 * uLaidWire;
  }
  if (uLaidChain > 0.001) {
    float chainWobble = (fbmPx(px, 64.0, 2, 613u) - 0.5) * 2.4;
    float chain = pow(max(0.0, cos((px.x + chainWobble) * TWO_PI / 78.0)), 22.0);
    h -= chain * 0.105 * uLaidChain;
  }

  // 6. Smooth Nyquist-safe woven archival bookcloth linen warp/weft cylinders (ZERO step() spikes)
  if (uWeave > 0.001) {
    float pitch = 5.5;
    float warpCyl = 0.5 + 0.5 * cos(px.x * TWO_PI / pitch);
    float weftCyl = 0.5 + 0.5 * cos(px.y * TWO_PI / pitch);
    vec2 slubPerA = vec2(32.0, 4.0);
    vec2 slubPerB = vec2(4.0, 32.0);
    vec2 cA = uAperiodic > 0.5 ? vec2(px.x / 12.0, px.y / 96.0) : ((px / uResolution) * slubPerA);
    vec2 cB = uAperiodic > 0.5 ? vec2(px.x / 96.0, px.y / 12.0) : ((px / uResolution) * slubPerB);
    float slubWarp = 0.76 + 0.48 * gNoise(cA, slubPerA, 701u);
    float slubWeft = 0.76 + 0.48 * gNoise(cB, slubPerB, 757u);
    float checker = 0.5 + 0.5 * sin(px.x * 3.14159265359 / pitch) * sin(px.y * 3.14159265359 / pitch);
    float warpH = warpCyl * slubWarp * (0.42 + 0.58 * checker);
    float weftH = weftCyl * slubWeft * (0.42 + 0.58 * (1.0 - checker));
    h += (max(warpH, weftH) - 0.5) * 0.155 * uWeave;
  }

  return h;
}

void main() {
  vec2 uv = clamp(vUv, 0.0, 1.0);
  vec2 px = uv * uResolution;
  float eps = 1.6;

  float hC = paperHeight(px);
  float hL = paperHeight(px - vec2(eps, 0.0));
  float hR = paperHeight(px + vec2(eps, 0.0));
  float hD = paperHeight(px - vec2(0.0, eps));
  float hU = paperHeight(px + vec2(0.0, eps));

  // Smooth photographic surface normal
  float bumpScale = (3.2 + uTooth * 2.2 + uWeave * 2.0) * uRelief * uIntensity;
  vec3 normal = normalize(vec3((hL - hR) * bumpScale, (hD - hU) * bumpScale, 1.0));

  // Northwest gallery studio light (+Y is north/top in WebGL2 canvas coordinates after drawImage)
  vec3 lightDir = normalize(vec3(-0.62, 0.56, 0.55));
  float ndotl = dot(normal, lightDir);
  float shadeDelta = (ndotl - lightDir.z);

  // Broad non-repeating organic pulp density clouds & warm archival sheet mottling
  float cloud = fbmPx(px, 260.0, 3, 829u);
  float cloudFine = fbmPx(px, 85.0, 2, 911u);
  float cloudMix = smoothstep(0.24, 0.78, cloud * 0.68 + cloudFine * 0.32) * uCloudStrength * uIntensity;
  vec3 col = mix(uBaseColor, uCloudColor, cloudMix);

  // Full-sheet aperiodic flatbed scanner edge patina & warm aged margins (ONLY in non-repeating sheet mode)
  if (uAperiodic > 0.5) {
    vec2 centered = (uv - vec2(0.49, 0.52)) * vec2(1.05, 1.12);
    float edgeDist = smoothstep(0.32, 0.88, length(centered));
    vec3 edgeTint = uIsDark > 0.5 ? vec3(0.03, 0.028, 0.025) : vec3(0.76, 0.69, 0.56);
    col = mix(col, edgeTint, edgeDist * (uIsDark > 0.5 ? 0.16 : 0.12) * uIntensity);
  }

  // Physical raking-light felt relief
  float lightGain = (uIsDark > 0.5 ? 0.105 : 0.145) * uRelief * uIntensity;
  vec3 highlightTint = uIsDark > 0.5 ? vec3(0.95, 0.92, 0.86) : vec3(1.0, 0.99, 0.96);
  vec3 shadowTint = uIsDark > 0.5 ? vec3(0.02, 0.02, 0.02) : vec3(0.34, 0.29, 0.21);

  if (shadeDelta >= 0.0) {
    col = mix(col, highlightTint, clamp(shadeDelta * lightGain * 1.4, 0.0, 0.18));
  } else {
    col = mix(col, shadowTint, clamp(-shadeDelta * lightGain * 1.55, 0.0, 0.21));
  }

  // Subtle valley ambient occlusion
  float ao = (hC - 0.5) * (uIsDark > 0.5 ? 0.045 : 0.062) * uRelief * uIntensity;
  col += vec3(ao);

  // Subtle woven linen sizing sheen
  if (uWeave > 0.001) {
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(normal, halfVec), 0.0), 14.0) * 0.048 * uWeave * uIntensity;
    col += vec3(spec);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
//# sourceMappingURL=glsl.js.map