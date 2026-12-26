// ZipMelt's 3D scene: an archive drawn as a block of ice with a zipper, and the files frozen inside it.
// Plain WebGL2, no libraries. Same interface as melt3d.js, and also a pure function of S (hero, spill, melt),
// so scrolling back plays it backwards.
// Scale: the drive is a glass tank 13 wide and 10 high that holds 26 GB, so 1 wide x 10 high = 2 GB.
// The ice is 10 wide (20 GB). The files fill 11 wide (22 GB).
window.Melt3D = function (canvas, opts) {
  'use strict';
  const o = opts || {}, gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const D = Object.assign({ base: [.17, .195, .235], rail: [.62, .70, .80], full: [.96, .42, .38], glass: .10, bg: [.141, .227, .561], ink: [1, 1, 1] }, o.drive), still = !!o.still;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  let seed = 11; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- the files: name, size, where they stand in the drive ---------- */
  const T3 = 20 / 3, FILES = [
    ['Movie', 4, 5, -5, 3, T3, [.16, .62, .50]], ['Music', 2, 5, -5 + T3, 3, 10 / 3, [.42, .84, .69]],
    ['Photos', 3, 2, -5, 3, 5, [.36, .79, .64]], ['Apps', 3, 2, 0, 3, 5, [.13, .55, .46]],
    ['Game', 4, -1, -5, 3, T3, [.27, .72, .58]], ['Docs', 2, -1, -5 + T3, 3, 10 / 3, [.16, .60, .49]],
    ['Backup', 2, -3.5, -5, 2, 5, [.45, .86, .71]], ['Maps', 2, -3.5, 0, 2, 5, [.20, .66, .54]],
  ].map(([name, gb, x, y0, w, h, c], i) => ({ name, gb, w, h, c, slot: [x, y0 + h / 2, 0], mini: [1.95 - 2.32 * Math.floor(i / 2) + (rnd() - .5) * .12, i % 2 ? -3.12 : .02, .7 + (rnd() - .5) * .4], ms: Math.min(2.0 / w, 2.9 / h), tilt: [(rnd() - .5) * .26, (rnd() - .5) * .28, (rnd() - .5) * .28] }));
  let sum = 0; for (const f of FILES) { f.t0 = sum / 22; sum += f.gb; f.t1 = sum / 22; }
  const N = FILES.length, COPIES = [0, 1, 2, 3, 5], OBJ = { world: 0, file: 1, copy: 1 + N, tape: 6 + N, pull: 7 + N, drop: 8 + N, tag: 15 + N }, DROPS = 7, NOBJ = OBJ.tag + 2;

  /* ---------- parts: every shape is a rounded box, a ball or a rounded triangle ---------- */
  const CREAM = [1, .965, .89], INK = [.07, .10, .22], SUN = [1, .80, .33], CORAL = [.941, .53, .41], METAL = [.93, .94, .97];
  const round = [], tris = [], zip = [];
  const part = (list, id, c, s, r, col, rot = 0, kind = 0) => list.push(id, rot, kind, 0, ...c, 0, ...s, 0, ...(Array.isArray(r) ? r : s.map(v => Math.min(v, r))), 0, ...col, 0);
  const ICON = {
    Movie(p, t, z) { p([0, 0, z], [1.02, .98, .16], .22, INK); for (const y of [-.8, .8]) for (let i = -2; i <= 2; i++) p([i * .39, y, z + .15], [.115, .085, .05], .04, CREAM); t([.04, 0, z + .2], [.5, .5, .15], CORAL, -Math.PI / 2); },
    Music(p, t, z) { p([-.42, -.44, z + .1], [.30, .22, .2], [.30, .22, .2], CREAM, .35); p([.52, -.30, z + .1], [.30, .22, .2], [.30, .22, .2], CREAM, .35); p([-.19, .1, z + .1], [.075, .56, .1], .07, CREAM); p([.75, .24, z + .1], [.075, .56, .1], .07, CREAM); p([.28, .68, z + .1], [.55, .13, .1], .07, CREAM, .15); },
    Photos(p, t, z) { p([0, 0, z], [1.06, .92, .16], .16, CREAM); p([0, .08, z + .08], [.88, .66, .12], .06, [.42, .70, 1]); p([.46, .38, z + .2], [.19, .19, .12], [.19, .19, .12], SUN); t([-.28, -.23, z + .18], [.55, .5, .09], [.10, .46, .38]); t([.38, -.30, z + .22], [.4, .36, .09], [.18, .62, .50]); },
    Apps(p, t, z) { [[-.48, .48, CORAL], [.48, .48, SUN], [-.48, -.48, CREAM], [.48, -.48, [.45, .70, 1]]].forEach(([x, y, c]) => p([x, y, z + .06], [.39, .39, .2], .15, c)); },
    Game(p, t, z) { p([0, .05, z + .04], [1.02, .50, .24], .24, CREAM); p([-.72, -.28, z + .04], [.32, .50, .24], .30, CREAM, -.28); p([.72, -.28, z + .04], [.32, .50, .24], .30, CREAM, .28); p([-.52, .14, z + .28], [.27, .085, .07], .05, INK); p([-.52, .14, z + .28], [.085, .27, .07], .05, INK); p([.42, .04, z + .28], [.12, .12, .08], [.12, .12, .08], CORAL); p([.68, .26, z + .28], [.12, .12, .08], [.12, .12, .08], SUN); },
    Docs(p, t, z) { p([0, 0, z + .02], [.62, .80, .14], .1, CREAM); p([-.08, .44, z + .15], [.36, .075, .05], .05, CORAL); for (const [y, w] of [[.14, .42], [-.12, .42], [-.38, .28]]) p([w - .44, y, z + .15], [w, .05, .04], .04, [.55, .62, .78]); },
    Backup(p, t, z) { p([-.30, .44, z - .02], [.36, .2, .12], .1, [.96, .68, .22]); p([0, 0, z], [.74, .54, .16], .12, SUN); p([0, -.07, z + .13], [.74, .47, .08], .08, [1, .87, .48]); },
    Maps(p, t, z) { t([0, -.36, z + .1], [.42, .52, .16], CORAL, Math.PI); p([0, .20, z + .1], [.52, .52, .24], [.52, .52, .24], CORAL); p([0, .22, z + .34], [.2, .2, .07], [.2, .2, .07], CREAM); },
  };
  const build = (f, id) => {
    const hw = f.w / 2 - .09, hh = f.h / 2 - .07, hz = 3.05, k = (f.w < 3 ? 1.14 : f.h < 4 ? .98 : 1.26), iy = f.w < 3 ? .55 : f.h < 4 ? .36 : .45;
    part(round, id, [0, 0, 0], [hw, hh, hz], .34, f.c);
    const p = (c, s, r, col, rot) => part(round, id, [c[0] * k, c[1] * k + iy, hz + (c[2] - hz) * k], s.map(v => v * k), Array.isArray(r) ? r.map(v => v * k) : r * k, col, rot);
    const t = (c, s, col, rot) => part(tris, id, [c[0] * k, c[1] * k + iy, hz + (c[2] - hz) * k], s.map(v => v * k), 0, col, rot);
    ICON[f.name](p, t, hz);
  };
  FILES.forEach((f, i) => build(f, OBJ.file + i)); COPIES.forEach((j, i) => build(FILES[j], OBJ.copy + i));
  // the drive: a slab with a light and a mark every 2 GB
  part(round, 0, [0, -5.98, 0], [7.35, .82, 4.95], .3, D.base); part(round, 0, [0, -5.16, 0], [6.62, .1, 4.1], .08, D.base.map(v => v * .72));
  for (let i = 0; i <= 13; i++) part(round, 0, [i - 6.5, -5.40, 4.93], [.03, i % 13 ? .10 : .17, .05], .02, D.ink);
  part(round, 0, [6.35, -6.12, 4.93], [.15, .15, .09], [.15, .15, .09], [1, 1, 1], 0, 3);
  for (let i = 0; i < DROPS; i++) part(round, OBJ.drop + i, [0, 0, 0], [.17, .2, .17], [.17, .2, .17], [.80, .92, 1]);
  // the zipper on the front of the ice
  const ZY = 2.72, ZZ = 3.62;
  part(zip, OBJ.tape, [.5, 0, 0], [.5, .62, .10], [.02, .1, .08], [.80, .30, .20]); part(zip, OBJ.tape, [.5, 0, .06], [.5, .13, .07], [.02, .05, .05], [.36, .09, .07]);
  for (let i = 0; i < 46; i++) { const u = i % 2 ? 1 : -1; part(zip, 0, [-6.05 + i * .208, ZY + u * .15, ZZ + .2], [.085, .27, .12], .05, METAL, 0, u > 0 ? 1 : 2); }
  part(zip, OBJ.pull, [0, 0, .28], [.40, .50, .17], .14, SUN); part(zip, OBJ.pull, [0, .02, .46], [.12, .30, .08], .07, [.86, .60, .18]);
  part(zip, OBJ.pull, [0, -.72, .44], [.20, .52, .07], .07, SUN); part(zip, OBJ.pull, [0, -.94, .50], [.10, .20, .05], .05, [.80, .54, .15]);

  /* ---------- meshes ---------- */
  const grid = (faces, n, f) => { const v = [], ix = []; for (let q = 0; q < faces; q++) { const b = v.length / 6; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) v.push(...f(q, i, j)); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i; ix.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } } return [v, ix]; };
  const face = (q, a, b) => { const s = q % 2 ? 1 : -1, k = q >> 1, r = [0, 0, 0]; r[k] = s; r[(k + 1) % 3] = s > 0 ? a : b; r[(k + 2) % 3] = s > 0 ? b : a; return r; };
  const RB = grid(6, 8, (q, i, j) => { const c = i => { const s = i < 4 ? -1 : 1, t = (i < 4 ? 3 - i : i - 4) / 3; return [s * Math.tan(t * Math.PI / 4), s]; }, [a, sa] = c(i), [b, sb] = c(j), d = face(q, a, b), l = Math.hypot(...d); return [...face(q, sa, sb), ...d.map(v => v / l)]; });
  const ICE = grid(6, 72, (q, i, j) => [i / 71 * 2 - 1, j / 71 * 2 - 1, q, 0, 0, 0]);
  const TRI = (() => { // rounded triangle, pointing up, with a soft front edge
    const v = [], ix = [], out = [], R = .26; for (let c = 0; c < 3; c++) { const a = Math.PI / 2 + c * Math.PI * 2 / 3, m = [Math.cos(a) * (1 - R), Math.sin(a) * (1 - R)]; for (let k = 0; k <= 8; k++) { const g = a - Math.PI / 3 + k / 8 * Math.PI * 2 / 3; out.push([m[0] + Math.cos(g) * R, m[1] + Math.sin(g) * R, Math.cos(g), Math.sin(g)]); } }
    const rings = [[.20, 1, 0, 1], [.07, .94, .6, .8], [0, .72, 1, 0], [0, -1, 1, 0]], n = out.length;
    v.push(0, 0, 1, 0, 0, 1); for (const [d, z, r, f] of rings) for (const [x, y, nx, ny] of out) v.push(x - nx * d, y - ny * d, z, nx * r, ny * r, f);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + i, 1 + j); for (let r = 0; r < rings.length - 1; r++) { const a = 1 + r * n; ix.push(a + i, a + n + i, a + n + j, a + i, a + n + j, a + j); } } return [v, ix]; })();

  /* ---------- shaders ---------- */
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
  const SH = 1024, LIT = `uniform highp sampler2DShadow uShadow; uniform vec3 uEye; const vec3 L = normalize(vec3(-.40, 1., .72));
  float shade(vec4 s, float b){ vec3 q = s.xyz / s.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.; float v = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) v += texture(uShadow, vec3(q.xy + vec2(x, y) * 1.4 / ${SH}., q.z - b)); return v / 9.; }
  vec3 lin(vec3 c){ return pow(c, vec3(2.2)); } vec3 out3(vec3 c){ c = c / (1. + max(c - .8, 0.) * .5); return pow(c, vec3(1. / 2.2)); }
  // a small photo studio to reflect: a big soft light above, a strip on the right, blue below
  vec3 studio(vec3 r){ vec3 c = mix(vec3(.05, .08, .24), vec3(.34, .44, .80), smoothstep(-.5, .8, r.y)); float top = smoothstep(.62, .80, r.y) * smoothstep(.75, .45, abs(r.x + .1)); float side = smoothstep(.10, .03, abs(r.x - .62)) * smoothstep(-.45, -.15, r.y) * smoothstep(.75, .4, r.y) * step(0., r.z); float left = smoothstep(.22, .08, abs(r.x + .70)) * smoothstep(-.2, .1, r.y) * smoothstep(.8, .5, r.y); return c + vec3(1.9, 1.85, 1.8) * top + vec3(1.5, 1.45, 1.5) * side + vec3(.55, .6, .8) * left; }`;
  const PART = `layout(location=0) in vec3 aS; layout(location=1) in vec3 aN; layout(location=2) in vec4 iO; layout(location=3) in vec4 iC; layout(location=4) in vec4 iS; layout(location=5) in vec4 iR; layout(location=6) in vec4 iK;
  uniform mat4 uM[${NOBJ}]; uniform vec4 uF[${NOBJ}]; uniform vec4 uZip; uniform vec3 uLed; uniform float uTri;
  void place(out vec3 w, out vec3 n, out vec3 c, out vec2 f){
    vec3 p, q = max(iR.xyz, vec3(1e-3)); if (uTri > .5) { p = aS * iS.xyz; n = normalize(aN / iS.xyz); } else { p = aN * q + aS * (iS.xyz - q); n = normalize(aN / q); }
    float s = sin(iO.y), k = cos(iO.y); mat2 r = mat2(k, s, -s, k); p.xy = r * p.xy; n.xy = r * n.xy; c = iK.rgb; f = vec2(0.);
    int id = int(iO.x + .5); vec3 o = iC.xyz;
    if (iO.z > 2.5) { c = uLed; f.x = 1.6; } else if (iO.z > .5) { float past = o.x - uZip.x; o.y += (iO.z < 1.5 ? 1. : -1.) * smoothstep(-.1, .9, past) * .24 * uZip.y; p *= 1. - smoothstep(-.1, .35, past) * uZip.z; p *= uZip.w; }
    vec4 a = uM[id] * vec4(p + o, 1.); w = a.xyz; n = normalize(mat3(uM[id]) * n); f += uF[id].xy;
  }`;
  const solid = prog(PART + `uniform mat4 uVP, uSVP; out vec3 vN, vC, vW; out vec4 vS; out vec2 vF; void main(){ vec3 w, n, c; vec2 f; place(w, n, c, f); vN = n; vC = c; vW = w; vF = f; vS = uSVP * vec4(w, 1.); gl_Position = uVP * vec4(w, 1.); }`,
    `in vec3 vN, vC, vW; in vec4 vS; in vec2 vF; uniform vec4 uGlow; out vec4 o; ` + LIT + ` void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW); vec3 a = mix(lin(vC), vec3(.86, .10, .08), vF.y); float d = max(dot(n, L), 0.), s = shade(vS, .003), fr = pow(1. - max(dot(n, v), 0.), 4.);
    vec3 amb = mix(vec3(.13, .15, .30), vec3(.52, .56, .68), n.y * .5 + .5); vec3 c = a * (amb + vec3(1.45, 1.38, 1.30) * d * s) + studio(reflect(-v, n)) * (.045 + .30 * fr) * (.45 + .55 * s) + a * vF.x * .9;
    float fl = smoothstep(-4.9, -5.12, vW.y) * step(.6, n.y); c += vec3(.20, .42, .85) * fl * uGlow.y * smoothstep(uGlow.x + 1.6, uGlow.x - 1.2, vW.x) * .55; o = vec4(out3(c), 1.); }`);
  const dark = prog(PART + `uniform mat4 uSVP; void main(){ vec3 w, n, c; vec2 f; place(w, n, c, f); gl_Position = uSVP * vec4(w, 1.); }`, `void main(){}`);
  const NOISE = `float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  // The ice is a rounded block whose right end slumps, drips and spreads as it melts.
  const ice = prog(NOISE + `layout(location=0) in vec3 aU; uniform mat4 uVP, uSVP; uniform vec4 uIce; uniform vec4 uPtr; uniform float uTime, uDrop; out vec3 vN, vW; out vec4 vS;
    vec3 cube(vec2 u, int q){ float s = (q & 1) == 1 ? 1. : -1.; int k = q >> 1; vec2 a = s > 0. ? u : u.yx; vec3 r; r[k] = s; r[(k + 1) % 3] = a.x; r[(k + 2) % 3] = a.y; return r; }
    vec3 surf(vec2 u, int q){
      float W = uIce.x, H = uIce.y, wet = uIce.z, xf = -6.4 + W; vec3 S = vec3(W, H, 6.8) * .5, r = min(vec3(.85), S * .96), p = cube(u, q) * S, c = clamp(p, -(S - r), S - r), n = normalize((p - c) / r), x = c + n * r; x += vec3(-6.4 + S.x, -5. + S.y, 0.);
      float v = clamp((x.y + 5.) / H, 0., 1.), thick = smoothstep(.2, 4., H) * smoothstep(.1, 1.6, W), df = max(xf - x.x, 0.), near = exp(-df / 2.1), side = 1. - abs(n.y);
      x += n * ((vn(x * .42 + 3.) - .5) * .42 + (vn(x * 1.25) - .5) * .13) * smoothstep(.02, .2, v) * thick;
      // icing: the top layer runs down the sides in tongues
      float g = abs(n.z) > abs(n.x) ? x.x + 20. : x.z + 60.; float len = .16 + .62 * vn(vec3(g * .72, 1.5, 0.)) * vn(vec3(g * .33, 7.5, 0.)) * 1.7 + .03 * sin(uTime * .8 + g * 2.) + .14 * wet * near; float tip = 1. - len, body = smoothstep(tip - .035, tip + .03, v), bead = exp(-pow((v - tip - .03) * 17., 2.));
      x += n * side * (.13 * body + .17 * bead) * (.55 + .45 * wet) * thick;
      // the melting end leans back, sinks and spreads out at the foot
      float lean = thick * wet * min(W * .45, 1.7) * near; x.x -= lean * (v * v * 1.05 + (vn(vec3(x.y * .55, x.z * .6, uTime * .12)) - .5) * .55 * v); x.y -= wet * near * 1.5 * v * v * min(1., W * .35) * thick * (.7 + .6 * vn(vec3(x.z * .5, 3., 1.)));
      float foot = pow(1. - smoothstep(0., .11, v), 2.) * (.25 + wet * near * 1.35); x.xz += normalize(n.xz + 1e-4) * foot * (.5 + .7 * vn(vec3(x.x * .8, x.z * .8, 5.))) * vec2(1., .34);
      // warm hand: the pointer melts a dent
      vec3 a = x - uPtr.xyz; x -= n * uPtr.w * exp(-dot(a, a) / 2.6) * 1.05;
      x.y = max(x.y, -5.05); x.y += uDrop; return x; }
    void main(){ int q = int(aU.z + .5); vec2 u = aU.xy; const float e = .012; vec2 g = vec2(u.x > 0. ? -e : e, u.y > 0. ? -e : e); vec3 p = surf(u, q), a = (surf(u + vec2(g.x, 0.), q) - p) / g.x, b = (surf(u + vec2(0., g.y), q) - p) / g.y; vN = normalize(cross(a, b)); vW = p; vS = uSVP * vec4(p, 1.); gl_Position = uVP * vec4(p, 1.); }`,
    NOISE + `in vec3 vN, vW; in vec4 vS; uniform sampler2D uScene, uText; uniform vec2 uRes; uniform vec3 uBg, uRight, uUp; uniform vec4 uIce, uPtr; uniform float uDrop; out vec4 o; ` + LIT + `
    vec3 look(vec2 q, float l){ vec4 t = textureLod(uScene, q, l); return lin(t.rgb + uBg * (1. - t.a)); }
    void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW), w = vW; w.y -= uDrop; float tiny = vn(w * 5.5) - .5; n = normalize(n + .05 * vec3(tiny, vn(w * 4.7 + 9.) - .5, vn(w * 5.1 + 4.) - .5)); float nv = max(dot(n, v), 0.), fr = .04 + .96 * pow(1. - nv, 4.), s = shade(vS, .004);
    vec2 q = gl_FragCoord.xy / uRes, k = -vec2(dot(n, uRight), dot(n, uUp)) * vec2(uRes.y / uRes.x, 1.) * .036; vec3 t = vec3(look(q + k * .90, .6).r, look(q + k, .6).g, look(q + k * 1.10, .6).b);
    // cloudy veins and bubbles deeper in the ice
    vec3 in1 = w - v * 1.3 + n * .6; float vein = pow(1. - abs(vn(in1 * vec3(.55, .75, .6)) * 2. - 1.), 9.) * .5, cloud = smoothstep(.45, .95, vn(in1 * .5 + 11.)), bub = smoothstep(.80, .90, vn(in1 * 3.1));
    float up = smoothstep(.35, .95, n.y), frost = up * (.55 + .45 * vn(w * vec3(1.6, 1., 1.6))) + .5 * smoothstep(-4.2, -5., w.y); vec3 body = vec3(.56, .78, 1.); float wrap = max(dot(n, L) * .6 + .4, 0.) * (.55 + .45 * s), edge = pow(1. - nv, 1.6);
    vec3 c = t * vec3(.84, .95, 1.02) * (1. - .55 * edge) + body * (.07 + .17 * wrap + .62 * edge + .30 * frost) + vec3(.80, .92, 1.) * (vein * .22 + cloud * .10 + bub * .12) * (.4 + .6 * wrap);
    c += vec3(.8, .92, 1.) * pow(max(dot(-v, normalize(L + n * .35)) * .5 + .5, 0.), 6.) * .10; c += studio(reflect(-v, n)) * fr * .85 + pow(max(dot(n, normalize(L + v)), 0.), 160.) * 2.2 * s;
    vec3 a = w - uPtr.xyz; c += vec3(1., .42, .12) * uPtr.w * exp(-dot(a, a) / 3.) * .35;
    // the name, written in the ice
    vec2 z = vec2((w.x + 5.95) / 6.1, (w.y - 3.46) / 1.12); if (n.z > .25 && z.x > 0. && z.x < 1. && z.y > 0. && z.y < 1.) c = mix(c, vec3(1.25, 1.28, 1.35), texture(uText, vec2(z.x * .75, (1. - z.y) * .125)).a * .95 * smoothstep(5., 7.5, uIce.y));
    o = vec4(out3(c), 1.); }`);
  const text = prog(`layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; uniform mat4 uM[${NOBJ}]; uniform mat4 uVP; out vec2 vQ; void main(){ vQ = aQ.xy; gl_Position = uVP * uM[int(aP.w + .5)] * vec4(aP.xyz, 1.); }`, `in vec2 vQ; uniform sampler2D uText; uniform vec3 uCol; out vec4 o; void main(){ float a = texture(uText, vQ).a; o = vec4(uCol * a, a); }`);
  const pane = prog(`layout(location=0) in vec3 aS; layout(location=1) in vec3 aN; uniform mat4 uVP; uniform vec3 uC, uS, uR; out vec3 vN, vW; void main(){ vec3 r = uR; vec3 w = aN * r + aS * (uS - r) + uC; vN = aN; vW = w; gl_Position = uVP * vec4(w, 1.); }`,
    `in vec3 vN, vW; uniform vec4 uCol; uniform float uMode; out vec4 o; ` + LIT.replace('uniform highp sampler2DShadow uShadow;', 'uniform highp sampler2DShadow uShadow;') + ` void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW); if (uMode < .5) { o = vec4(uCol.rgb, 1.) * uCol.a; return; } float f = pow(1. - abs(dot(n, v)), 2.5); vec3 r = studio(reflect(-v, n)); float g = smoothstep(.12, .0, abs(fract((vW.x + vW.y * .55 + vW.z) * .055 + .3) - .5) - .06) * .035; o = vec4(uCol.rgb * uCol.a * (.4 + f) + r * (.02 + .10 * f) + g, uCol.a * (.4 + f)); }`);

  /* ---------- buffers ---------- */
  const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const mesh = ([v, ix], inst) => { const vb = buf(gl.ARRAY_BUFFER, new Float32Array(v)), a = gl.createVertexArray(); gl.bindVertexArray(a); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    if (inst) { buf(gl.ARRAY_BUFFER, new Float32Array(inst)); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(2 + i, 1); } } gl.bindVertexArray(null); return { a, n: ix.length, c: inst ? inst.length / 20 : 1 }; };
  const mRound = mesh(RB, round), mTri = mesh(TRI, tris), mZip = mesh(RB, zip), mIce = mesh(ICE), mBox = mesh(RB);
  const show = (m, inst) => { gl.bindVertexArray(m.a); if (inst) gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.c); else gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };

  // all the writing sits in one picture: row 0 the archive's name, then the files, then the drive
  const TW = 1024, tc = document.createElement('canvas'); tc.width = tc.height = TW; const g2 = tc.getContext('2d'), font = (w, s) => { g2.font = w + ' ' + s + 'px "Segoe UI Variable Display","Segoe UI",system-ui,Roboto,Arial,sans-serif'; }, ROW = TW / 12;
  g2.fillStyle = '#fff'; g2.textBaseline = 'middle'; font(800, 112); g2.fillText('archive.zip', 6, 70, 750);
  const quads = []; const quad = (id, x, y, z, w, h, q) => { const P = [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, -1, 0, 1], [1, 1, 1, 0], [-1, 1, 0, 0]]; for (const [a, b, u, v] of P) quads.push(x + a * w / 2, y + b * h / 2, z, id, q[0] + (q[2] - q[0]) * u, q[1] + (q[3] - q[1]) * v, 0, 0); };
  FILES.forEach((f, i) => { const y = ROW * (2 + i), w = (f.w - .5) / .62 * ROW, narrow = f.w < 3; font(700, narrow ? 50 : 56); g2.fillText(f.name, 2, y + ROW / 2); if (!narrow) { font(500, 50); g2.textAlign = 'right'; g2.fillText(f.gb + ' GB', w - 2, y + ROW / 2); g2.textAlign = 'left'; } f.q = [0, y / TW, w / TW, (y + ROW) / TW]; if (narrow) { font(500, 46); g2.fillText(f.gb + ' GB', 512, y + ROW / 2); f.q2 = [.5, y / TW, .5 + w / TW, (y + ROW) / TW]; } });
  const label = (f, id) => { const z = 3.075, y = -f.h / 2 + (f.q2 ? 1.10 : .54); quad(id, 0, y, z, f.w - .5, .62, f.q); if (f.q2) quad(id, 0, y - .54, z, f.w - .5, .62, f.q2); };
  FILES.forEach((f, i) => label(f, OBJ.file + i)); COPIES.forEach((j, i) => label(FILES[j], OBJ.copy + i)); const nFileText = quads.length / 8;
  font(700, 58); g2.fillText('Your drive', 2, ROW * 10.5); font(500, 58); g2.fillText('26 GB', 330, ROW * 10.5); const nDrive = 6; quad(0, -4.2, -6.13, 4.965, 512 / ROW * .62, .62, [0, 10 / 12, .5, 11 / 12]);
  font(800, 74); g2.textAlign = 'center'; ['6 GB', '4 GB', 'free'].forEach((t, i) => g2.fillText(t, 128 + i * 256, ROW * 11.5)); g2.textAlign = 'left';
  [0, 1].forEach(i => { const k = i ? .74 : 1; quad(OBJ.tag + i, 0, .42 * k, 0, 2.9 * k, .96 * k, [i * .25, 11 / 12, i * .25 + .25, 1]); quad(OBJ.tag + i, 0, -.42 * k, 0, 2.9 * k, .96 * k, [.5, 11 / 12, .75, 1]); }); const nText = quads.length / 8;
  const tex = (t, f) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  const tText = tex(gl.createTexture(), gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.generateMipmap(gl.TEXTURE_2D);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const vText = gl.createVertexArray(); gl.bindVertexArray(vText); buf(gl.ARRAY_BUFFER, new Float32Array(quads)); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null);
  const tShadow = tex(gl.createTexture(), gl.LINEAR); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fShadow = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fShadow); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tShadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  // what stands behind and inside the ice, drawn small, so the ice can bend it
  const tScene = tex(gl.createTexture(), gl.LINEAR_MIPMAP_LINEAR), dScene = gl.createRenderbuffer(), fScene = gl.createFramebuffer(); let sw = 0, sh = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  function sceneSize() { const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); if (a === sw && b === sh) return; sw = a; sh = b; gl.bindTexture(gl.TEXTURE_2D, tScene); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindRenderbuffer(gl.RENDERBUFFER, dScene); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, sw, sh); gl.bindFramebuffer(gl.FRAMEBUFFER, fScene); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tScene, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dScene); }

  /* ---------- maths ---------- */
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < 4; i++) s += a[i * 4 + k] * b[c * 4 + i]; r[c * 4 + k] = s; } return r; };
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, t) => { const z = norm(e.map((v, i) => v - t[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  const SVP = mul(ortho(15, 1, 70), look([-.40 * 28, 28, .72 * 28], [0, -.5, 0]));
  const M = new Float32Array(NOBJ * 16), F = new Float32Array(NOBJ * 4);
  const put = (id, c, r, s, glow = 0, red = 0) => { const [sx, cx, sy, cy, sz, cz] = [Math.sin(r[0]), Math.cos(r[0]), Math.sin(r[1]), Math.cos(r[1]), Math.sin(r[2]), Math.cos(r[2])], S3 = Array.isArray(s) ? s : [s, s, s];
    M.set([cy * cz * S3[0], cy * sz * S3[0], -sy * S3[0], 0, (sx * sy * cz - cx * sz) * S3[1], (sx * sy * sz + cx * cz) * S3[1], sx * cy * S3[1], 0, (cx * sy * cz + sx * sz) * S3[2], (cx * sy * sz - sx * cz) * S3[2], cx * cy * S3[2], 0, c[0], c[1], c[2], 1], id * 16); F.set([glow, red, 0, 0], id * 4); };

  /* ---------- the story ---------- */
  const S = { hero: 1, spill: 0, melt: 0, intro: still ? 9 : 0, full: 0 }, ptr = { x: 0, y: 0, on: 0, s: 0, p: [0, 0, 99] };
  const bounce = u => u < .55 ? 1 - (u / .55) ** 2 : u < .82 ? .10 * (1 - ((u - .685) / .135) ** 2) : .025 * Math.max(0, 1 - ((u - .91) / .09) ** 2); // height left above the floor
  // out of the ice, up over the glass, unpacked to full size, down into its place
  function fly(f, u, to, id, red) {
    const x = mix(f.mini[0], to[0], ss(.14, .56, u)), z = mix(f.mini[2], to[2], ss(.1, .5, u)), s = mix(f.ms, 1, ss(.40, .74, u)), air = Math.sin(Math.PI * cl(u / .72)), peak = 5.5 + f.h * .5 * mix(f.ms, 1, .22);
    let y, sq = 0; if (u < .5) y = mix(f.mini[1], peak, 1 - (1 - u / .5) ** 2.2); else { const v = (u - .5) / .5, b = bounce(v); y = to[1] + (peak - to[1]) * b; sq = .10 * Math.exp(-(((v - .57) / .07) ** 2)) + .035 * Math.exp(-(((v - .83) / .05) ** 2)); }
    const pop = 1 + .10 * Math.sin(Math.PI * cl((u - .40) / .30)), k = 1 - ss(.0, .55, u), d = f.slot[0] > 0 ? 1 : -1;
    put(id, [x, y - sq * f.h * .5, z], [f.tilt[0] * k + air * .22, f.tilt[1] * k + air * .55 * d, f.tilt[2] * k - air * .20 * d], [s * pop * (1 + sq * .5), s * pop * (1 - sq), s * pop], air * .16, red);
  }
  function pose(time) {
    const q = (S.melt - .08) / .84, qi = cl(q), W = 10 * (1 - qi), t = still ? 0 : time, idle = still ? 0 : S.hero, inn = cl(S.intro / .95), fall = inn < 1 ? 15 * bounce(inn) : 0;
    const wet = Math.max(.12, ss(-.05, .10, q)) * (1 - .9 * ss(.05, .9, S.spill)), H = 9.75 * (1 - .10 * qi) * mix(.06, 1, ss(0, .16, 1 - qi)), front = -6.4 + W;
    put(0, [0, 0, 0], [0, 0, 0], 1);
    FILES.forEach((f, i) => { const u = cl((q - f.t0 + .05) / (f.t1 - f.t0 + .075)); if (u <= 0) { const b = Math.sin(t * .7 + i * 1.7) * .05; put(OBJ.file + i, [f.mini[0], f.mini[1] + b + fall, f.mini[2]], [f.tilt[0], f.tilt[1] + b, f.tilt[2]], f.ms); } else { fly(f, u, f.slot, OBJ.file + i, 0); } });
    // a small hop along the row when everything is out
    if (!still && q > 1.02) FILES.forEach((f, i) => { const a = Math.max(0, Math.sin(time * 1.9 - i * .42)) ** 8; M[(OBJ.file + i) * 16 + 13] += a * (f.slot[1] + f.h / 2 > 4.9 ? .30 : 0) * ss(1.02, 1.09, q); });
    // the normal unzip: copies come out, the ice stays. Two fit, the rest have nowhere to go.
    const sp = S.spill, T = [[.05, .36], [.33, .56], [.50, .80], [.62, 1.02], [.68, .93]];
    COPIES.forEach((j, i) => { const f = FILES[j], id = OBJ.copy + i, u = (sp - T[i][0]) / (T[i][1] - T[i][0]); if (u <= 0) return put(id, [0, 0, 0], [0, 0, 0], 0); if (i < 2) return fly(f, cl(u), f.slot, id, 0);
      const v = cl(u), up = 1 - (1 - cl(v / .45)) ** 2.2, dn = Math.max(0, (v - .45) / .55), s = mix(f.ms, .92, ss(.2, .5, v)), red = ss(.42, .62, v) * .62, wob = still ? 0 : Math.sin(time * 2.1 + i) * .02 * ss(.8, 1, v), top = 5.5 + f.h * .42;
      if (i === 2) put(id, [mix(f.mini[0], 5.75, ss(.1, .5, v)), mix(mix(f.mini[1], top + 1.6, up), 7.0, dn * dn * (3 - 2 * dn)), mix(f.mini[2], .4, v)], [.12 * v, -.22 * v, -.86 * ss(.45, .95, v) + wob], s, .05, red); // stuck on top, leaning over the glass
      else if (i === 4) put(id, [mix(f.mini[0], -.4, ss(.1, .5, v)), up < 1 ? mix(f.mini[1], 8.4, up) : mix(8.4, 6.35, dn * dn), mix(f.mini[2], .5, v)], [.10 * v, -.2 * v, .16 * ss(.5, 1, v) - wob], s, .05, red); // left sitting on the ice
      else { const e = [i === 3 ? 10.8 : 9, i === 3 ? -7 : 2, i === 3 ? 3.4 : 2.2], x = mix(f.mini[0], e[0], ss(.12, 1, v)); put(id, [x, up < 1 ? mix(f.mini[1], top + 1.9, up) : mix(top + 1.9, e[1], dn * dn), mix(f.mini[2], e[2], v)], [.35 * dn, -.25 * v, (i === 3 ? -1.9 : -1.1) * dn - .25 * v], s, .05, red); } });
    // zipper: the pull runs ahead of the melting end, or opens the block without melting it
    const pull = mix(front - Math.min(mix(1.0, 1.9, ss(.0, .12, q)), W * .6), -3.6, ss(.03, .55, sp)), shut = ss(.9, 1.7, W), len = Math.max(.001, pull + 6.15), swing = still ? .12 : .12 + .10 * Math.sin(time * 1.6) + .5 * ss(0, .1, qi) * (1 - ss(.85, .95, qi)) * .5;
    const tapeEnd = sp > 0 ? Math.max(len, mix(len, front - 1.0 + 6.15, 1)) : len; put(OBJ.tape, [-6.15, ZY + fall, ZZ], [0, 0, 0], shut > 0 ? [tapeEnd, shut, shut] : 0); put(OBJ.pull, [pull, ZY + fall, ZZ], [0, 0, swing], shut);
    // drops fall from the melting end
    for (let i = 0; i < DROPS; i++) { const a = (t * (.42 + .07 * (i % 3)) + i * .377) % 1, on = !still && fall === 0 && qi < .93 && sp < .05 && i < 2 + 5 * ss(0, .08, q); if (!on) { put(OBJ.drop + i, [0, 0, 0], [0, 0, 0], 0); continue; } const hang = ss(0, .35, a), y0 = 2.2 - 3.0 * ss(0, .1, q) + ((i * .618) % 1 - .5) * 3 * ss(0, .1, q), y = y0 - (4.7 + y0) * Math.max(0, (a - .35) / .65) ** 2, r = ss(0, .3, a) * (1 - ss(.96, 1, a)); put(OBJ.drop + i, [front + .06 + .12 * hang, y, -2.9 + i * .97], [0, 0, 0], [r, r * (1 + .6 * Math.max(0, a - .35)), r]); }
    return { W, H, wet, front, fall, pull, open: ss(.03, .2, sp), gone: ss(.0, .06, q), shut };
  }

  let w = 0, h = 0, maxDpr = 2;
  function size() { const d = Math.min(devicePixelRatio || 1, maxDpr), a = Math.round(canvas.clientWidth * d), b = Math.round(canvas.clientHeight * d); if (a !== w || b !== h) { canvas.width = w = a; canvas.height = h = b; } }
  const HX = 6.62, HY = 5.06, HZ = 4.12, G = .055, rails = []; for (const a of [-1, 1]) for (const b of [-1, 1]) rails.push([[0, a * HY, b * HZ], [HX, G, G]], [[a * HX, 0, b * HZ], [G, HY, G]], [[a * HX, b * HY, 0], [G, G, HZ]]);

  function draw(time, dt) {
    size(); if (!w || !h) return; sceneSize();
    const K = pose(time), asp = w / h, f = 1 / Math.tan(.235), wide = asp > 1.02, dist = Math.max(17.2 / .5, 21.5 / asp) * f * .235 * (wide ? 1.42 : 1.5) * (1 - .07 * S.hero + .05 * ss(.3, .9, S.spill));
    ptr.s += (ptr.on - ptr.s) * Math.min(1, dt * 7);
    const az = .46 - .10 * S.melt + .06 * S.spill + (still ? 0 : .05 * Math.sin(time * .35)) + ptr.x * .16 * ptr.s, el = .27 + .05 * S.spill - ptr.y * .07 * ptr.s, c = [.2, .2 + 1.5 * ss(.3, .9, S.spill) + 1.1 * ss(.04, .2, S.melt) * (1 - ss(.85, 1, S.melt)), 0], eye = [c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist, c[2] + Math.cos(az) * Math.cos(el) * dist], V = look(eye, c), n = 5, z = 260;
    const VP = mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]), V), X = [V[0], V[4], V[8]], Y = [V[1], V[5], V[9]];
    if (ptr.on) { const Z = [V[2], V[6], V[10]], d = norm([0, 1, 2].map(i => X[i] * ptr.x * asp / f + Y[i] * -ptr.y / f - Z[i])), k = (3.5 - eye[2]) / d[2], q = eye.map((v, i) => v + d[i] * k), e = Math.min(1, dt * 9); ptr.p = ptr.p[2] > 50 ? q : ptr.p.map((v, i) => v + (q[i] - v) * e); }
    { const Z = norm(cross(X, Y)), tag = (i, p, a) => { M.set([X[0] * a, X[1] * a, X[2] * a, 0, Y[0] * a, Y[1] * a, Y[2] * a, 0, Z[0] * a, Z[1] * a, Z[2] * a, 0, ...p, 1], (OBJ.tag + i) * 16); }, q = (S.melt - .08) / .84; tag(0, [6.4, .5, -.1], (1 - ss(.05, .16, S.spill)) * (1 - ss(-.09, -.02, q)) * ss(.9, 1.2, S.intro)); tag(1, [-5.62, .4, 4.05], ss(1, 1.05, q)); }
    const warm = still ? 0 : ptr.s * .9, led = [0, 1, 2].map(i => mix(mix([1, .62, .30][i], [.30, 1, .62][i], ss(.90, 1, (S.melt - .08) / .84)), [1, .16, .12][i], S.full));
    const parts = g => { gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.uM, false, M); gl.uniform4fv(g.u.uF, F); gl.uniform4f(g.u.uZip, K.pull, K.open, K.gone, K.shut); gl.uniform3f(g.u.uLed, ...led); gl.uniformMatrix4fv(g.u.uSVP, false, SVP); };
    const things = (g, zipToo) => { gl.uniform1f(g.u.uTri, 0); show(mRound, 1); if (zipToo && K.shut > 0) show(mZip, 1); gl.uniform1f(g.u.uTri, 1); show(mTri, 1); };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tText); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fShadow); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); parts(dark); things(dark, false); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindTexture(gl.TEXTURE_2D, tShadow); gl.clearColor(0, 0, 0, 0);
    const opaque = zipToo => { parts(solid); gl.uniformMatrix4fv(solid.u.uVP, false, VP); gl.uniform3f(solid.u.uEye, ...eye); gl.uniform1i(solid.u.uShadow, 0); gl.uniform4f(solid.u.uGlow, K.front, K.fall ? 0 : Math.min(1, K.W / 2), 0, 0); things(solid, zipToo); };
    const words = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(text.p); gl.uniformMatrix4fv(text.u.uM, false, M); gl.uniformMatrix4fv(text.u.uVP, false, VP); gl.uniform1i(text.u.uText, 2); gl.bindVertexArray(vText); gl.uniform3f(text.u.uCol, 1, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, nFileText); gl.uniform3f(text.u.uCol, ...D.ink); gl.drawArrays(gl.TRIANGLES, nFileText, nDrive); gl.uniform3f(text.u.uCol, 1, 1, 1); gl.drawArrays(gl.TRIANGLES, nFileText + nDrive, nText - nFileText - nDrive); gl.depthMask(true); gl.disable(gl.BLEND); };
    const icy = K.W > .06;
    if (icy) { gl.bindFramebuffer(gl.FRAMEBUFFER, fScene); gl.viewport(0, 0, sw, sh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); opaque(false); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tScene); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); opaque(true);
    if (icy) { gl.useProgram(ice.p); const u = ice.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSVP, false, SVP); gl.uniform4f(u.uIce, K.W, K.H, K.wet, 0); gl.uniform4f(u.uPtr, ...ptr.p, warm); gl.uniform1f(u.uTime, still ? 0 : time); gl.uniform1f(u.uDrop, K.fall); gl.uniform3f(u.uEye, ...eye); gl.uniform3f(u.uRight, ...X); gl.uniform3f(u.uUp, ...Y); gl.uniform3f(u.uBg, ...D.bg); gl.uniform2f(u.uRes, w, h); gl.uniform1i(u.uShadow, 0); gl.uniform1i(u.uScene, 1); gl.uniform1i(u.uText, 2); show(mIce); }
    words();
    const m = (a, b) => mix(a, b, S.full), rail = D.rail.map((v, i) => m(v, D.full[i])); gl.useProgram(pane.p); gl.uniformMatrix4fv(pane.u.uVP, false, VP); gl.uniform3f(pane.u.uEye, ...eye); gl.uniform1i(pane.u.uShadow, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const box = (C, Z, r, col, mode) => { gl.uniform3f(pane.u.uC, ...C); gl.uniform3f(pane.u.uS, ...Z); gl.uniform3f(pane.u.uR, r, r, r); gl.uniform4f(pane.u.uCol, ...col); gl.uniform1f(pane.u.uMode, mode); show(mBox); };
    for (const [C, Z] of rails) box(C, Z, .05, [...rail, m(.55, .95)], 0);
    box([0, 0, HZ], [HX, HY, .05], .04, [...rail, m(D.glass, D.glass + .10)], 1); box([HX, 0, 0], [.05, HY, HZ], .04, [...rail, m(D.glass, D.glass + .10)], 1);
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  const at = e => { const r = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1; ptr.on = Math.abs(ptr.x) < 1.05 && Math.abs(ptr.y) < 1.05 ? 1 : 0; };
  if (!still && matchMedia('(hover:hover)').matches) { addEventListener('pointermove', at, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = 0; }); }
  return { S, draw, lowRes() { maxDpr = Math.max(1, maxDpr * .7); }, gl };
};
