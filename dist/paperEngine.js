import { FULLSCREEN_VERTEX_SHADER_GLSL300, PAPER_FRAGMENT_SHADER_GLSL300 } from "./glsl.js";
import { mulberry32, periodicFbm2D, periodicGradientNoise2D, periodicTooth2D } from "./noise.js";
import { PAPER_STOCKS, parseHexRgb } from "./presets.js";
const MAX_CACHE_ENTRIES = 24;
const tileCache = new Map();
let sharedGl = null;
let webglUnavailable = false;
function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}
function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
}
function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
}
function isLuminanceDark(rgb) {
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 < 0.45;
}
function deriveCloudRgb(base, recipe, effectiveDark) {
    const sign = effectiveDark && recipe.polarity === "light" ? -0.75 : 1;
    const dr = (recipe.cloudRgb[0] - recipe.baseRgb[0]) * sign;
    const dg = (recipe.cloudRgb[1] - recipe.baseRgb[1]) * sign;
    const db = (recipe.cloudRgb[2] - recipe.baseRgb[2]) * sign;
    return [clampByte(base[0] + dr), clampByte(base[1] + dg), clampByte(base[2] + db)];
}
function getSharedWebGL2() {
    if (typeof document === "undefined" || webglUnavailable)
        return null;
    if (sharedGl && !sharedGl.lost && !sharedGl.gl.isContextLost()) {
        return sharedGl;
    }
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: "low-power",
    });
    if (!gl) {
        webglUnavailable = true;
        return null;
    }
    const compile = (type, source) => {
        const shader = gl.createShader(type);
        if (!shader)
            return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, FULLSCREEN_VERTEX_SHADER_GLSL300);
    const fs = compile(gl.FRAGMENT_SHADER, PAPER_FRAGMENT_SHADER_GLSL300);
    if (!vs || !fs) {
        if (vs)
            gl.deleteShader(vs);
        if (fs)
            gl.deleteShader(fs);
        webglUnavailable = true;
        return null;
    }
    const program = gl.createProgram();
    if (!program) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        webglUnavailable = true;
        return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        webglUnavailable = true;
        return null;
    }
    const pipeline = {
        canvas,
        gl,
        program,
        vao: gl.createVertexArray(),
        lost: false,
        u: {
            baseColor: gl.getUniformLocation(program, "uBaseColor"),
            cloudColor: gl.getUniformLocation(program, "uCloudColor"),
            seed: gl.getUniformLocation(program, "uSeed"),
            relief: gl.getUniformLocation(program, "uRelief"),
            cloudStrength: gl.getUniformLocation(program, "uCloudStrength"),
            tooth: gl.getUniformLocation(program, "uTooth"),
            laidWire: gl.getUniformLocation(program, "uLaidWire"),
            laidChain: gl.getUniformLocation(program, "uLaidChain"),
            weave: gl.getUniformLocation(program, "uWeave"),
            intensity: gl.getUniformLocation(program, "uIntensity"),
            isDark: gl.getUniformLocation(program, "uIsDark"),
            texelSize: gl.getUniformLocation(program, "uTexelSize"),
        },
    };
    canvas.addEventListener("webglcontextlost", (ev) => {
        ev.preventDefault();
        pipeline.lost = true;
        sharedGl = null;
    });
    sharedGl = pipeline;
    return pipeline;
}
/**
 * Pass 1A: GPU WebGL2 fragment shader synthesis (~1-3ms using reused offscreen pipeline).
 */
function renderBaseWebGL2(size, recipe, baseRgb, cloudRgb, seed, intensity, isDark) {
    const pipe = getSharedWebGL2();
    if (!pipe)
        return null;
    const { canvas, gl, program, vao, u } = pipe;
    if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
    }
    gl.viewport(0, 0, size, size);
    gl.useProgram(program);
    gl.uniform3f(u.baseColor, baseRgb[0] / 255, baseRgb[1] / 255, baseRgb[2] / 255);
    gl.uniform3f(u.cloudColor, cloudRgb[0] / 255, cloudRgb[1] / 255, cloudRgb[2] / 255);
    gl.uniform1f(u.seed, Math.abs(seed) % 10000);
    gl.uniform1f(u.relief, recipe.relief);
    gl.uniform1f(u.cloudStrength, recipe.cloudStrength);
    gl.uniform1f(u.tooth, recipe.tooth);
    gl.uniform1f(u.laidWire, recipe.laidWire);
    gl.uniform1f(u.laidChain, recipe.laidChain);
    gl.uniform1f(u.weave, recipe.weave);
    gl.uniform1f(u.intensity, intensity);
    gl.uniform1f(u.isDark, isDark ? 1 : 0);
    gl.uniform1f(u.texelSize, 1 / size);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.finish();
    return canvas;
}
/**
 * Pass 1B: Exact-parity CPU Canvas2D heightfield + northwest raking-light normal shading fallback.
 * Guarantees realistic paper even in software/headless browsers without WebGL2.
 */
function renderBaseCanvas2D(ctx, size, recipe, baseRgb, cloudRgb, seed, intensity, isDark) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const height = new Float32Array(size * size);
    const twoPi = Math.PI * 2;
    const pi = Math.PI;
    for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
            const u = x / size;
            const deckle = periodicFbm2D(u, v, 4, 3, seed + 17);
            const felt = periodicFbm2D(u, v, 12, 4, seed + 109);
            const toothPit = periodicTooth2D(u, v, 56, seed + 233);
            const fine = periodicGradientNoise2D(u, v, 116, seed + 389);
            let h = deckle * 0.28 + felt * 0.36 + (0.5 + (toothPit - 0.5) * recipe.tooth) * 0.24 + fine * 0.12;
            if (recipe.laidWire > 0.001) {
                const wobble = (periodicGradientNoise2D(u, v, 12, seed + 521) - 0.5) * 0.0032;
                h += Math.sin((v + wobble) * twoPi * 72) * 0.055 * recipe.laidWire;
            }
            if (recipe.laidChain > 0.001) {
                const cw = (periodicGradientNoise2D(u, v, 8, seed + 613) - 0.5) * 0.0025;
                const c = Math.max(0, Math.cos((u + cw) * twoPi * 7));
                h -= Math.pow(c, 22) * 0.11 * recipe.laidChain;
            }
            if (recipe.weave > 0.001) {
                const freq = 64;
                const warpCyl = 0.5 + 0.5 * Math.cos(u * twoPi * freq);
                const weftCyl = 0.5 + 0.5 * Math.cos(v * twoPi * freq);
                const slubWarp = 0.76 + 0.48 * periodicGradientNoise2D(u, v, 32, seed + 701, 4);
                const slubWeft = 0.76 + 0.48 * periodicGradientNoise2D(u, v, 4, seed + 757, 32);
                const checker = 0.5 + 0.5 * Math.sin(u * pi * freq) * Math.sin(v * pi * freq);
                const warpH = warpCyl * slubWarp * (0.42 + 0.58 * checker);
                const weftH = weftCyl * slubWeft * (0.42 + 0.58 * (1 - checker));
                h += (Math.max(warpH, weftH) - 0.5) * 0.16 * recipe.weave;
            }
            height[y * size + x] = h;
        }
    }
    // Normalized northwest gallery raking studio light (matches WebGL2 & SVG letterpress)
    const lNorm = Math.hypot(-0.62, -0.56, 0.55);
    const lx = -0.62 / lNorm;
    const ly = -0.56 / lNorm;
    const lz = 0.55 / lNorm;
    const hx = lx;
    const hy = ly;
    const hz = lz + 1;
    const hNorm = Math.hypot(hx, hy, hz);
    const halfX = hx / hNorm;
    const halfY = hy / hNorm;
    const halfZ = hz / hNorm;
    const bumpScale = (3.4 + recipe.tooth * 2.4 + recipe.weave * 2.1) * recipe.relief * intensity;
    const lightGain = (isDark ? 0.11 : 0.15) * recipe.relief * intensity;
    const hiR = isDark ? 242 : 255;
    const hiG = isDark ? 235 : 252;
    const hiB = isDark ? 219 : 245;
    const shR = isDark ? 5 : 82;
    const shG = isDark ? 5 : 69;
    const shB = isDark ? 5 : 51;
    for (let y = 0; y < size; y++) {
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        const v = y / size;
        for (let x = 0; x < size; x++) {
            const xm = (x - 1 + size) % size;
            const xp = (x + 1) % size;
            const u = x / size;
            const idx = y * size + x;
            const hC = height[idx];
            const nx = (height[y * size + xm] - height[y * size + xp]) * bumpScale;
            const ny = (height[ym * size + x] - height[yp * size + x]) * bumpScale;
            const invLen = 1 / Math.sqrt(nx * nx + ny * ny + 1);
            const nnx = nx * invLen;
            const nny = ny * invLen;
            const nnz = invLen;
            const ndotl = nnx * lx + nny * ly + nnz * lz;
            const delta = ndotl - lz;
            const cloud = periodicFbm2D(u, v, 3, 3, seed + 829);
            const cf = smoothstep(0.28, 0.74, cloud) * recipe.cloudStrength * intensity;
            let r = baseRgb[0] + (cloudRgb[0] - baseRgb[0]) * cf;
            let g = baseRgb[1] + (cloudRgb[1] - baseRgb[1]) * cf;
            let b = baseRgb[2] + (cloudRgb[2] - baseRgb[2]) * cf;
            if (delta >= 0) {
                const k = Math.min(delta * lightGain * 1.45, 0.19);
                r += (hiR - r) * k;
                g += (hiG - g) * k;
                b += (hiB - b) * k;
            }
            else {
                const k = Math.min(-delta * lightGain * 1.65, 0.23);
                r += (shR - r) * k;
                g += (shG - g) * k;
                b += (shB - b) * k;
            }
            const ao = (hC - 0.5) * (isDark ? 12.2 : 17.3) * recipe.relief * intensity;
            let specBoost = 0;
            if (recipe.weave > 0.001) {
                const ndoth = Math.max(0, nnx * halfX + nny * halfY + nnz * halfZ);
                specBoost = Math.pow(ndoth, 14) * 12.75 * recipe.weave * intensity;
            }
            const p = idx * 4;
            data[p] = clampByte(r + ao + specBoost);
            data[p + 1] = clampByte(g + ao + specBoost);
            data[p + 2] = clampByte(b + ao + specBoost);
            data[p + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}
/**
 * Pass 2: Toroidally-wrapped organic curved cellulose cotton/linen fibers,
 * delicate highlight under-shadows, subtle newsprint foxing micro-halos,
 * and toroidally-wrapped raw mineral/lignin flecks (ZERO tile seams).
 */
function overlayToroidalFibersAndFlecks(ctx, size, recipe, seed, intensity, isDark) {
    const rand = mulberry32(seed ^ 0x51a7f3);
    const scale = size / 512;
    const fiberTotal = Math.round(recipe.fiberCount * scale * scale);
    const fleckTotal = Math.round(recipe.fleckCount * scale * scale);
    const hasGrainBias = recipe.id === "newsprint-1923" || recipe.id === "laid-archival";
    ctx.save();
    ctx.lineCap = "round";
    // 0. Subtle warm archival foxing micro-clouds on 1923 newsprint (toroidally wrapped)
    if (recipe.id === "newsprint-1923" && !isDark) {
        const foxCount = Math.round(14 * scale * scale);
        for (let i = 0; i < foxCount; i++) {
            const fx = rand() * size;
            const fy = rand() * size;
            const rad = (10 + rand() * 26) * scale;
            const oxList = [0];
            if (fx < rad)
                oxList.push(size);
            if (fx > size - rad)
                oxList.push(-size);
            const oyList = [0];
            if (fy < rad)
                oyList.push(size);
            if (fy > size - rad)
                oyList.push(-size);
            const alpha = clamp01(0.055 * (0.5 + rand() * 0.8) * intensity);
            for (const ox of oxList) {
                for (const oy of oyList) {
                    const g = ctx.createRadialGradient(fx + ox, fy + oy, 0, fx + ox, fy + oy, rad);
                    g.addColorStop(0, `rgba(142, 108, 56, ${alpha.toFixed(3)})`);
                    g.addColorStop(1, "rgba(142, 108, 56, 0)");
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(fx + ox, fy + oy, rad, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
    // 1. Curved organic cotton / linen cellulose fibers (padded 3x3 toroidal wrap)
    for (let i = 0; i < fiberTotal; i++) {
        const x0 = rand() * size;
        const y0 = rand() * size;
        // Machine-direction fiber alignment bias on newsprint & laid stock
        const rawAngle = rand() * Math.PI * 2;
        const angle = hasGrainBias && rand() < 0.58 ? (rand() - 0.5) * 0.52 + (rand() > 0.5 ? 0 : Math.PI) : rawAngle;
        const len = (5 + rand() * 24) * scale;
        const bend = (rand() - 0.5) * len * 0.55;
        const x2 = x0 + Math.cos(angle) * len;
        const y2 = y0 + Math.sin(angle) * len;
        const cx = (x0 + x2) * 0.5 - Math.sin(angle) * bend;
        const cy = (y0 + y2) * 0.5 + Math.cos(angle) * bend;
        const isHighlightFiber = rand() > 0.52;
        const alpha = clamp01(recipe.fiberOpacity * (0.35 + rand() * 0.85) * intensity);
        const width = (0.45 + rand() * 0.85) * scale;
        const pad = width + 2;
        const minX = Math.min(x0, cx, x2);
        const maxX = Math.max(x0, cx, x2);
        const minY = Math.min(y0, cy, y2);
        const maxY = Math.max(y0, cy, y2);
        const oxList = [0];
        if (minX < pad)
            oxList.push(size);
        if (maxX > size - pad)
            oxList.push(-size);
        const oyList = [0];
        if (minY < pad)
            oyList.push(size);
        if (maxY > size - pad)
            oyList.push(-size);
        for (const ox of oxList) {
            for (const oy of oyList) {
                // Subtle southeast micro-shadow underneath raised highlight cotton fibers (northwest light!)
                if (isHighlightFiber && !isDark) {
                    ctx.strokeStyle = `rgba(74, 61, 44, ${(alpha * 0.24).toFixed(3)})`;
                    ctx.lineWidth = width;
                    ctx.beginPath();
                    ctx.moveTo(x0 + ox + 0.55 * scale, y0 + oy + 0.55 * scale);
                    ctx.quadraticCurveTo(cx + ox + 0.55 * scale, cy + oy + 0.55 * scale, x2 + ox + 0.55 * scale, y2 + oy + 0.55 * scale);
                    ctx.stroke();
                }
                if (isDark) {
                    ctx.strokeStyle = isHighlightFiber
                        ? `rgba(228, 220, 204, ${(alpha * 0.42).toFixed(3)})`
                        : `rgba(5, 4, 4, ${(alpha * 0.78).toFixed(3)})`;
                }
                else {
                    ctx.strokeStyle = isHighlightFiber
                        ? `rgba(255, 252, 244, ${(alpha * 0.76).toFixed(3)})`
                        : `rgba(92, 78, 56, ${(alpha * 0.62).toFixed(3)})`;
                }
                ctx.lineWidth = width;
                ctx.beginPath();
                ctx.moveTo(x0 + ox, y0 + oy);
                ctx.quadraticCurveTo(cx + ox, cy + oy, x2 + ox, y2 + oy);
                ctx.stroke();
            }
        }
    }
    // 2. Natural raw-linen shives, mineral inclusions, and delicate archival flecks (toroidally wrapped!)
    for (let i = 0; i < fleckTotal; i++) {
        const fx = rand() * size;
        const fy = rand() * size;
        const r = (0.45 + rand() * 1.15) * scale;
        const rx = r * (0.7 + rand() * 0.8);
        const ry = r * (0.5 + rand() * 0.7);
        const rot = rand() * Math.PI;
        const pad = Math.max(rx, ry) + 2;
        const alpha = clamp01(recipe.fleckOpacity * (0.3 + rand() * 0.85) * intensity);
        if (isDark) {
            ctx.fillStyle = rand() > 0.38
                ? `rgba(196, 186, 168, ${(alpha * 0.34).toFixed(3)})`
                : `rgba(8, 7, 6, ${(alpha * 0.72).toFixed(3)})`;
        }
        else {
            ctx.fillStyle = rand() > 0.3
                ? `rgba(76, 61, 41, ${(alpha * 0.58).toFixed(3)})`
                : `rgba(148, 114, 62, ${(alpha * 0.44).toFixed(3)})`;
        }
        const oxList = [0];
        if (fx < pad)
            oxList.push(size);
        if (fx > size - pad)
            oxList.push(-size);
        const oyList = [0];
        if (fy < pad)
            oyList.push(size);
        if (fy > size - pad)
            oyList.push(-size);
        for (const ox of oxList) {
            for (const oy of oyList) {
                ctx.beginPath();
                ctx.ellipse(fx + ox, fy + oy, rx, ry, rot, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    ctx.restore();
}
/**
 * Synthesizes a seamless, high-DPI physically-based archival paper tile.
 * Reuses a single offscreen WebGL2 GLSL shader pipeline (zero context leaks) with exact Canvas2D fallback.
 */
export function synthesizePaperTile(options) {
    const recipe = PAPER_STOCKS[options.stock] ?? PAPER_STOCKS["cotton-rag"];
    const size = Math.max(128, Math.min(1024, Math.round(options.size ?? 512)));
    const seed = Math.round(options.seed ?? 1923);
    const intensity = clamp01((options.intensity ?? 1.0) / 1.6) * 1.6;
    const output = options.output ?? "data-url";
    const backendPref = options.backend ?? "auto";
    const parsedOverride = parseHexRgb(options.baseColor);
    const baseRgb = parsedOverride ?? recipe.baseRgb;
    const effectivePolarity = options.polarity ?? (parsedOverride ? (isLuminanceDark(baseRgb) ? "dark" : "light") : recipe.polarity);
    const isDark = effectivePolarity === "dark";
    const cloudRgb = parsedOverride ? deriveCloudRgb(parsedOverride, recipe, isDark) : recipe.cloudRgb;
    const cacheKey = `${recipe.id}|${size}|${seed}|${baseRgb.join(",")}|${effectivePolarity}|${intensity.toFixed(2)}|${output}|${backendPref}`;
    const cached = tileCache.get(cacheKey);
    if (cached)
        return cached;
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (typeof document === "undefined") {
        return {
            stock: recipe.id,
            url: "",
            size,
            tileCssSize: recipe.tileCssSize,
            backend: "canvas2d",
            durationMs: 0,
            revoke: () => { },
        };
    }
    const outCanvas = document.createElement("canvas");
    outCanvas.width = size;
    outCanvas.height = size;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) {
        outCanvas.width = 0;
        outCanvas.height = 0;
        return {
            stock: recipe.id,
            url: "",
            size,
            tileCssSize: recipe.tileCssSize,
            backend: "canvas2d",
            durationMs: 0,
            revoke: () => { },
        };
    }
    let backend = "canvas2d";
    if (backendPref === "auto" || backendPref === "webgl2") {
        const glCanvas = renderBaseWebGL2(size, recipe, baseRgb, cloudRgb, seed, intensity, isDark);
        if (glCanvas) {
            ctx.drawImage(glCanvas, 0, 0);
            backend = "webgl2";
        }
    }
    if (backend === "canvas2d") {
        renderBaseCanvas2D(ctx, size, recipe, baseRgb, cloudRgb, seed, intensity, isDark);
    }
    overlayToroidalFibersAndFlecks(ctx, size, recipe, seed, intensity, isDark);
    let url = "";
    let isBlob = false;
    if (output === "blob-url" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const dataUrl = outCanvas.toDataURL("image/png");
        const bin = atob(dataUrl.split(",")[1] ?? "");
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++)
            bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: "image/png" });
        url = URL.createObjectURL(blob);
        isBlob = true;
    }
    else {
        url = outCanvas.toDataURL("image/png");
    }
    // Release temporary 2D canvas backing store immediately
    outCanvas.width = 0;
    outCanvas.height = 0;
    const durationMs = Math.round(((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0) * 10) / 10;
    const result = {
        stock: recipe.id,
        url,
        size,
        tileCssSize: recipe.tileCssSize,
        backend,
        durationMs,
        revoke() {
            if (isBlob) {
                try {
                    URL.revokeObjectURL(url);
                }
                catch {
                    // ignore
                }
            }
            if (tileCache.get(cacheKey) === result) {
                tileCache.delete(cacheKey);
            }
        },
    };
    if (tileCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = tileCache.keys().next().value;
        if (oldestKey) {
            const oldest = tileCache.get(oldestKey);
            oldest?.revoke();
            tileCache.delete(oldestKey);
        }
    }
    tileCache.set(cacheKey, result);
    return result;
}
/**
 * Synthesizes a non-repeating, single-sheet macro archival paper scan overlay (1024x768).
 * Rendered ONCE and stretched `100% 100% no-repeat` across the viewport so NO TWO SPOTS
 * on the screen share the same tonal aging, edge deckle patina, faint handling crease,
 * or organic cellulose density cloud (eliminates digital tiling completely).
 */
export function synthesizeSheetMacroOverlay(options) {
    const polarity = options.polarity ?? "light";
    const stock = options.stock ?? "cotton-rag";
    const seed = Math.round(options.seed ?? 1923);
    const intensity = clamp01((options.intensity ?? 1.0) / 1.6) * 1.6;
    const output = options.output ?? "data-url";
    const isDark = polarity === "dark";
    const cacheKey = `macro|${stock}|${polarity}|${seed}|${intensity.toFixed(2)}|${output}`;
    const cached = tileCache.get(cacheKey);
    if (cached)
        return { url: cached.url, revoke: cached.revoke };
    if (typeof document === "undefined") {
        return { url: "", revoke: () => { } };
    }
    const w = 960;
    const h = 640;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        return { url: "", revoke: () => { } };
    }
    const rand = mulberry32(seed ^ 0x9e3779b9);
    // 1. Flatbed scanner / museum daylight gentle edge patina (warm aged broadsheet margins)
    const edgeGrad = ctx.createRadialGradient(w * 0.48, h * 0.45, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    if (isDark) {
        edgeGrad.addColorStop(0, "rgba(255, 248, 236, 0)");
        edgeGrad.addColorStop(0.7, `rgba(6, 5, 4, ${(0.08 * intensity).toFixed(3)})`);
        edgeGrad.addColorStop(1, `rgba(4, 3, 3, ${(0.22 * intensity).toFixed(3)})`);
    }
    else {
        edgeGrad.addColorStop(0, "rgba(255, 253, 246, 0)");
        edgeGrad.addColorStop(0.66, `rgba(168, 146, 108, ${(0.045 * intensity).toFixed(3)})`);
        edgeGrad.addColorStop(1, `rgba(128, 104, 68, ${(0.135 * intensity).toFixed(3)})`);
    }
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, w, h);
    // 2. Aperiodic large organic cellulose pulp clouds & subtle archival tea/age blooms
    const cloudCount = stock === "newsprint-1923" ? 28 : 18;
    for (let i = 0; i < cloudCount; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        const rad = (70 + rand() * 190);
        const warm = rand() > 0.35;
        const alpha = clamp01((stock === "newsprint-1923" ? 0.065 : 0.042) * (0.45 + rand() * 0.8) * intensity);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        if (isDark) {
            const rgb = warm ? "230, 220, 202" : "5, 4, 4";
            g.addColorStop(0, `rgba(${rgb}, ${(alpha * (warm ? 0.55 : 1.1)).toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb}, 0)`);
        }
        else {
            const rgb = warm ? "156, 128, 84" : "255, 252, 242";
            g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb}, 0)`);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
    }
    // 3. Ultra-subtle press-bed roller & broadsheet handling impression bands (non-repeating)
    ctx.save();
    const creaseCount = stock === "newsprint-1923" ? 4 : 2;
    for (let i = 0; i < creaseCount; i++) {
        const y0 = (0.18 + rand() * 0.64) * h;
        const y1 = y0 + (rand() - 0.5) * 46;
        const bandAlpha = clamp01(0.028 * intensity);
        const grad = ctx.createLinearGradient(0, y0 - 12, 0, y0 + 12);
        if (isDark) {
            grad.addColorStop(0, "rgba(0,0,0,0)");
            grad.addColorStop(0.48, `rgba(0,0,0,${(bandAlpha * 1.4).toFixed(3)})`);
            grad.addColorStop(0.54, `rgba(240,232,216,${(bandAlpha * 0.55).toFixed(3)})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");
        }
        else {
            grad.addColorStop(0, "rgba(104,88,62,0)");
            grad.addColorStop(0.47, `rgba(104,88,62,${bandAlpha.toFixed(3)})`);
            grad.addColorStop(0.54, `rgba(255,253,246,${(bandAlpha * 1.25).toFixed(3)})`);
            grad.addColorStop(1, "rgba(255,253,246,0)");
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.quadraticCurveTo(w * 0.5, (y0 + y1) * 0.5 + (rand() - 0.5) * 20, w, y1);
        ctx.stroke();
    }
    ctx.restore();
    let url = "";
    let isBlob = false;
    if (output === "blob-url" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const dataUrl = canvas.toDataURL("image/png");
        const bin = atob(dataUrl.split(",")[1] ?? "");
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++)
            bytes[i] = bin.charCodeAt(i);
        url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
        isBlob = true;
    }
    else {
        url = canvas.toDataURL("image/png");
    }
    canvas.width = 0;
    canvas.height = 0;
    const entry = {
        stock,
        url,
        size: w,
        tileCssSize: w,
        backend: "canvas2d",
        durationMs: 0,
        revoke() {
            if (isBlob) {
                try {
                    URL.revokeObjectURL(url);
                }
                catch {
                    // ignore
                }
            }
            if (tileCache.get(cacheKey) === entry)
                tileCache.delete(cacheKey);
        },
    };
    tileCache.set(cacheKey, entry);
    return { url, revoke: entry.revoke };
}
/**
 * Synthesizes a transparent-alpha co-prime secondary micro-fiber & paper-tooth overprint tile (523px CSS pitch).
 * Layered over the 349px base paper (LCM = 182,527px = ZERO visual repetition) AND used as the
 * full-page scanned-document paper-over-ink optical integration layer so ink, borders, and charts
 * physically absorb cotton rag grain!
 */
export function synthesizeOverprintGrainTile(options) {
    const polarity = options.polarity ?? "light";
    const stock = options.stock ?? "cotton-rag";
    const seed = Math.round(options.seed ?? 1923) + 4999;
    const intensity = clamp01((options.intensity ?? 1.0) / 1.6) * 1.6;
    const output = options.output ?? "data-url";
    const isDark = polarity === "dark";
    const tileCssSize = 523; // Co-prime to 349/353/337/331/347 -> LCM > 170,000px!
    const cacheKey = `overprint|${stock}|${polarity}|${seed}|${intensity.toFixed(2)}|${output}`;
    const cached = tileCache.get(cacheKey);
    if (cached)
        return { url: cached.url, tileCssSize, revoke: cached.revoke };
    if (typeof document === "undefined") {
        return { url: "", tileCssSize, revoke: () => { } };
    }
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        return { url: "", tileCssSize, revoke: () => { } };
    }
    const recipe = PAPER_STOCKS[stock] ?? PAPER_STOCKS["cotton-rag"];
    const rand = mulberry32(seed ^ 0xa3c59ac3);
    // Fine transparent paper-tooth dust specks (allows ink & solid rules underneath to show micro-tooth)
    const dustCount = Math.round((stock === "newsprint-1923" ? 2600 : 1850) * Math.min(intensity, 1.3));
    for (let i = 0; i < dustCount; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 0.4 + rand() * 0.95;
        const lightSpeck = rand() > 0.48;
        const a = clamp01((lightSpeck ? 0.055 : 0.068) * (0.4 + rand() * 0.8) * intensity);
        ctx.fillStyle = isDark
            ? lightSpeck
                ? `rgba(235, 226, 208, ${(a * 0.7).toFixed(3)})`
                : `rgba(4, 3, 3, ${(a * 1.1).toFixed(3)})`
            : lightSpeck
                ? `rgba(252, 248, 238, ${(a * 1.15).toFixed(3)})`
                : `rgba(74, 60, 40, ${a.toFixed(3)})`;
        ctx.fillRect(x, y, r, r);
    }
    // Secondary co-prime toroidally-wrapped long organic cotton/hemp fibers & rare raw-seed flecks
    overlayToroidalFibersAndFlecks(ctx, size, {
        ...recipe,
        fiberCount: Math.round(recipe.fiberCount * 0.55),
        fiberOpacity: recipe.fiberOpacity * 0.78,
        fleckCount: Math.round(recipe.fleckCount * 0.45),
        fleckOpacity: recipe.fleckOpacity * 0.72,
    }, seed, intensity, isDark);
    let url = "";
    let isBlob = false;
    if (output === "blob-url" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const dataUrl = canvas.toDataURL("image/png");
        const bin = atob(dataUrl.split(",")[1] ?? "");
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++)
            bytes[i] = bin.charCodeAt(i);
        url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
        isBlob = true;
    }
    else {
        url = canvas.toDataURL("image/png");
    }
    canvas.width = 0;
    canvas.height = 0;
    const entry = {
        stock,
        url,
        size,
        tileCssSize,
        backend: "canvas2d",
        durationMs: 0,
        revoke() {
            if (isBlob) {
                try {
                    URL.revokeObjectURL(url);
                }
                catch {
                    // ignore
                }
            }
            if (tileCache.get(cacheKey) === entry)
                tileCache.delete(cacheKey);
        },
    };
    tileCache.set(cacheKey, entry);
    return { url, tileCssSize, revoke: entry.revoke };
}
/** Clears cached procedural paper tiles and revokes any Blob URLs. */
export function clearPaperTileCache() {
    const entries = Array.from(tileCache.values());
    tileCache.clear();
    for (const item of entries) {
        item.revoke();
    }
}
export function getPaperStockRecipe(stock) {
    return PAPER_STOCKS[stock] ?? PAPER_STOCKS["cotton-rag"];
}
//# sourceMappingURL=paperEngine.js.map