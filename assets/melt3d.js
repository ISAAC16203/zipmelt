// ZipMelt's 3D drive. Plain WebGL2, no libraries.
// The drive is a glass box that holds 26 GB: 13 columns of 80 cubes, 2 GB per column.
// The archive is 10 columns (20 GB), the files are 11 columns (22 GB).
// Everything is a pure function of three numbers (hero, spill, melt), so scrolling back plays it backwards.
window.Melt3D = function (canvas, opts) {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const NX = 13, NY = 10, NZ = 8, COL = NY * NZ, ARCH = 10 * COL, FILES = 11 * COL, DUR = 0.16;
  let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pos = (x, y, z) => [x - (NX - 1) / 2, y - (NY - 1) / 2, z - (NZ - 1) / 2];

  /* ---------- where every cube starts and ends ---------- */
  // Archive cubes leave from the right end, top first. File cubes land from the right wall, bottom first.
  const layer = () => { const a = [...Array(NZ).keys()]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const from = [], to = [];
  for (let x = 9; x >= 0; x--) for (let y = NY - 1; y >= 0; y--) for (const z of layer()) from.push([x, y, z]);
  for (let x = NX - 1; x >= 2; x--) for (let y = 0; y < NY; y++) for (const z of layer()) to.push([x, y, z]);
  // The files, as uneven runs of cubes with their own shade of green.
  const shades = [[.365, .792, .647], [.29, .69, .57], [.47, .86, .73], [.235, .60, .53], [.41, .80, .60]], fileOf = [];
  for (let i = 0, f = 0; i < FILES; f++) { const n = 34 + Math.floor(rnd() * 90); for (let k = 0; k < n && i < FILES; k++, i++) fileOf.push(shades[f % shades.length]); }

  // The zipper on the front of the archive, drawn in cubes.
  const CORAL = [.941, .60, .482], CREAM = [1, .945, .85], INK = [.13, .105, .115];
  const skin = (x, y, z) => {
    if (z === NZ - 1 && (x === 4 || x === 5)) { if (y >= 3 && y <= 5) return (y === 4 && x === 4) || (y === 4 && x === 5) ? INK : CREAM; return (x + y) % 2 ? INK : CREAM; }
    const j = .93 + rnd() * .1; return CORAL.map(c => c * j);
  };
  // kind 0 = archive cube that becomes a file cube, 1 = extra cube (22 GB comes out of 20), 2 = copy made by a normal unzip that fits, 3 = one that doesn't
  const data = [], add = (a, b, c0, c1, t0, kind) => data.push(...a, t0, ...b, kind, ...c0, rnd(), ...c1, rnd());
  for (let j = 0; j < FILES; j++) {
    const k = Math.min(ARCH - 1, Math.floor(j * ARCH / FILES)), extra = j > 0 && Math.floor((j - 1) * ARCH / FILES) === k;
    add(pos(...from[k]), pos(...to[j]), skin(...from[k]), fileOf[j], j / FILES * (1 - DUR), extra ? 1 : 0);
  }
  const FIT = 3 * COL, SPILL = 400;
  for (let j = 0; j < FIT + SPILL; j++) {
    const s = from[Math.floor(rnd() * 200)], a = pos(s[0], s[1], s[2]), t0 = j / (FIT + SPILL) * (1 - DUR);
    if (j < FIT) add(a, pos(...to[j]), CORAL, fileOf[j], t0, 2);
    else { const an = -.5 + rnd() * 2.3, r = 9 + rnd() * 10; add(a, [6 + Math.cos(an) * r * .8, -15 - rnd() * 12, 3 + Math.sin(an) * r], CORAL, [.957, .40, .37], t0, 3); }
  }
  const COUNT = data.length / 16;

  /* ---------- cube with bevelled edges ---------- */
  const verts = [], idx = [];
  (function () {
    const h = .47, b = .075, i = h - b, P = [];
    const ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    const push = (p, n) => { verts.push(...p, ...n); return verts.length / 6 - 1; };
    const quad = (ps, n) => { const s = ps.map((p, q) => push(p, Array.isArray(n[0]) ? n[q] : n)); const [A, B, C] = ps, u = B.map((v, q) => v - A[q]), w = C.map((v, q) => v - A[q]); const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = Array.isArray(n[0]) ? n[0] : n;
      const ok = c[0] * m[0] + c[1] * m[1] + c[2] * m[2] > 0; if (s.length === 4) idx.push(...(ok ? [s[0], s[1], s[2], s[0], s[2], s[3]] : [s[0], s[2], s[1], s[0], s[3], s[2]])); else idx.push(...(ok ? s : [s[0], s[2], s[1]])); };
    for (const [a, u, v] of ax) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const r = [0, 0, 0]; r[a] = s * h; r[u] = p * i; r[v] = q * i; return r; }), n); }
    for (const [a, u, v] of ax) for (const p of [-1, 1]) for (const q of [-1, 1]) { const nu = [0, 0, 0], nv = [0, 0, 0]; nu[u] = p; nv[v] = q; const mk = (w, top) => { const r = [0, 0, 0]; r[a] = w * i; r[u] = p * (top ? i : h); r[v] = q * (top ? h : i); return r; }; quad([mk(-1, 0), mk(1, 0), mk(1, 1), mk(-1, 1)], [nu, nu, nv, nv]); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) quad([[x * h, y * i, z * i], [x * i, y * h, z * i], [x * i, y * i, z * h]], [[x, 0, 0], [0, y, 0], [0, 0, z]]);
  })();

  /* ---------- shaders ---------- */
  const MOVE = `
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iD;
  uniform float uMelt, uSpill, uIntro, uHero, uTime; uniform vec4 uPtr;
  const float DUR = ${DUR.toFixed(3)};
  mat3 rot(vec3 a){ vec3 s=sin(a), c=cos(a); return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z-c.x*s.z, s.x*s.y*s.z+c.x*c.z, s.x*c.y, c.x*s.y*c.z+s.x*s.z, c.x*s.y*s.z-s.x*c.z, c.x*c.y); }
  float hop(float u){ return 4.*u*(1.-u); }
  void place(out vec3 w, out vec3 n, out vec3 col, out float glow){
    float kind = iB.w, p = kind < 1.5 ? uMelt : uSpill, t = clamp((p - iA.w) / DUR, 0., 1.);
    float across = smoothstep(.12, .88, t), size = 1.; vec3 a = iA.xyz, b = iB.xyz, c = mix(a, b, across), ang = vec3(0.); glow = 0.; col = iC.rgb;
    float air = sin(3.14159 * t), hot = kind < .5 && p > .001 ? smoothstep(iA.w - .075, iA.w, p) * (1. - smoothstep(.0, .5, t)) : 0.;
    if (kind < 2.5) {
      float top = max(a.y, b.y); c.y = mix(a.y, b.y, smoothstep(.25, .95, t)) + (7.2 - top * .62 + 3. * iC.w) * pow(air, .8);
      c.z += (iD.w - .5) * 5. * air; c.x += (iC.w - .5) * 2.4 * air;
      ang = (vec3(iC.w, iD.w, iC.w * iD.w) * 9. - 2.) * (t < 1. ? t * (1. - t) * 2.4 : 0.); size = 1. - .34 * pow(air, .6);
      if (kind > .5) size *= smoothstep(0., .25, t);
      col = mix(iC.rgb, iD.rgb, smoothstep(.35, .72, t)); glow = air * (kind < 1.5 ? .55 : .2) + hot * .9; col = mix(col, vec3(1., .64, .32), hot * .8); c.y -= hot * .22 * (1. - t) * iC.w; c.x += hot * .25 * (1. - t) * iD.w;
    } else {
      float u = t, rise = smoothstep(0., .4, u), fall = max(0., u - .38) / .62;
      vec3 lip = vec3(2.5 + iC.w * 4.5, 8.2 + iD.w * 2.5, (iC.w - .3) * 5.);
      c = mix(a, lip, rise); c = mix(c, vec3(b.x, lip.y + (b.y - lip.y) * fall * fall, b.z), step(.0001, fall) * smoothstep(0., .55, fall));
      ang = vec3(iC.w, iD.w, iC.w - iD.w) * 9. * u; size = smoothstep(0., .12, u) * (1. - smoothstep(.82, 1., u)) * .92; col = mix(iC.rgb, iD.rgb, smoothstep(.2, .45, u)); glow = .35 * step(.001, u);
    }
    // cubes drop into place when the page opens
    if (kind < .5) { float d = (a.x + 6.) * .022 + (a.y + 4.5) * .045 + iC.w * .12, q = clamp((uIntro - d) / .42, 0., 1.), e = 1. - pow(1. - q, 3.); c.y += (1. - e) * 17.; ang += (1. - e) * vec3(iC.w - .5, iD.w - .5, .3) * 3.; size *= smoothstep(0., .15, q); }
    // the pointer pushes them apart
    vec3 away = c - uPtr.xyz; float near = uPtr.w * exp(-dot(away, away) / 7.); c += normalize(away + vec3(0., .001, .6)) * near * 2.1; ang += vec3(iC.w, iD.w, .5) * near * 1.6;
    c.y += uHero * .10 * sin(uTime * 1.1 + a.x * .55 + a.z * .4) * step(kind, .5);
    mat3 r = rot(ang); w = r * (aP * size) + c; n = r * aN;
  }`;
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const LIT = `uniform highp sampler2DShadow uShadow; uniform vec3 uEye; const vec3 L = normalize(vec3(-.42, 1., .62));
  float shade(vec4 s, float b){ vec3 q = s.xyz / s.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.; float v = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) v += texture(uShadow, vec3(q.xy + vec2(x, y) * 1.3 / 1536., q.z - b)); return v / 9.; }
  vec3 lin(vec3 c){ return pow(c, vec3(2.2)); } vec3 out3(vec3 c){ c = c / (1. + max(c - .75, 0.) * .55); return pow(c, vec3(1. / 2.2)); }`;
  const cube = prog(MOVE + `uniform mat4 uVP, uSVP; out vec3 vN, vC, vW; out vec4 vS; out float vG; void main(){ vec3 w, n, c; float g; place(w, n, c, g); vN = n; vC = c; vW = w; vG = g; vS = uSVP * vec4(w, 1.); gl_Position = uVP * vec4(w, 1.); }`,
    `in vec3 vN, vC, vW; in vec4 vS; in float vG; out vec4 o; ` + LIT + ` void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW), h = normalize(L + v); float d = max(dot(n, L), 0.), s = shade(vS, .0022); vec3 a = lin(vC);
    vec3 amb = mix(vec3(.10, .085, .10), vec3(.40, .43, .52), n.y * .5 + .5); float rim = pow(1. - max(dot(n, v), 0.), 3.); vec3 c = a * (amb + vec3(1.55, 1.46, 1.36) * d * s) + pow(max(dot(n, h), 0.), 46.) * .34 * s + a * rim * .35 + a * vG * .8; o = vec4(out3(c), 1.); }`);
  const dark = prog(MOVE + `uniform mat4 uSVP; void main(){ vec3 w, n, c; float g; place(w, n, c, g); gl_Position = uSVP * vec4(w, 1.); }`, `void main(){}`);
  // simple boxes: the drive's base, its frame and its glass
  const box = prog(`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP, uSVP; uniform vec3 uC, uS; uniform float uB; out vec3 vN, vW; out vec4 vS; void main(){ vec3 w = sign(aP) * (uS - (.47 - abs(aP)) * uB) + uC; vN = aN; vW = w; vS = uSVP * vec4(w, 1.); gl_Position = uVP * vec4(w, 1.); }`,
    `in vec3 vN, vW; in vec4 vS; uniform vec4 uCol; uniform float uMode; out vec4 o; ` + LIT + ` void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW);
    if (uMode > 1.5) { float f = pow(1. - abs(dot(n, v)), 2.); o = vec4(uCol.rgb, 1.) * (uCol.a * (.35 + f)); return; }
    if (uMode > .5) { o = vec4(uCol.rgb * uCol.a, uCol.a); return; }
    float d = max(dot(n, L), 0.) * shade(vS, .002); vec3 c = lin(uCol.rgb) * (.55 + 1.7 * d) + pow(max(dot(n, normalize(L + v)), 0.), 24.) * .05; o = vec4(out3(c), 1.); }`);

  /* ---------- buffers ---------- */
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const mesh = inst => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, nb); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(2 + i, 1); } } return a; };
  const cubes = mesh(true), plain = mesh(false), SH = 1536;
  const st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- maths ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, t) => { const z = norm(e.map((v, i) => v - t[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  const SVP = mul(ortho(17, 1, 70), look([-.42 * 30, 30, .62 * 30], [0, -1, 0]));

  const D = Object.assign({ base: [.17, .195, .235], rail: [.62, .70, .80], full: [.96, .42, .38], glass: .10 }, opts && opts.drive); // colours of the drive itself
  const ptr = { x: 0, y: 0, on: 0, s: 0, p: [0, 0, 99] };
  const S = { hero: 1, spill: 0, melt: 0, intro: opts && opts.still ? 9 : 0, full: 0 };
  let w = 0, h = 0, maxDpr = 2;
  function size() { const d = Math.min(devicePixelRatio || 1, maxDpr), W = Math.round(canvas.clientWidth * d), H = Math.round(canvas.clientHeight * d); if (W !== w || H !== h) { canvas.width = w = W; canvas.height = h = H; } }
  const HX = NX / 2 + .12, HY = NY / 2 + .12, HZ = NZ / 2 + .12, G = .055;
  const rails = []; for (const a of [-1, 1]) for (const b of [-1, 1]) rails.push([[0, a * HY, b * HZ], [HX, G, G]], [[a * HX, 0, b * HZ], [G, HY, G]], [[a * HX, b * HY, 0], [G, G, HZ]]);

  function draw(time, dt) {
    size(); if (!w || !h) return;
    const asp = w / h, F = 1 / Math.tan(.235), wide = asp > 1.02;
    // far enough back to show the box and the cubes above it, at any shape of canvas
    const dist = Math.max(17.2 / .5, 21.5 / asp) * F * .235 * (wide ? 1.42 : 1.5) * (1 - .07 * S.hero);
    ptr.s += (ptr.on - ptr.s) * Math.min(1, dt * 7);
    const still = opts && opts.still, az = .56 - .16 * S.melt + .10 * S.spill + (still ? 0 : .05 * Math.sin(time * .35)) + ptr.x * .16 * ptr.s, el = .40 + .05 * S.spill - ptr.y * .07 * ptr.s;
    const c = [0, .9 - 1.4 * S.spill, 0], eye = [c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist, c[2] + Math.cos(az) * Math.cos(el) * dist], V = look(eye, c), n = 5, f = 260;
    const P = new Float32Array([F / asp, 0, 0, 0, 0, F, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), VP = mul(P, V);
    if (ptr.on) { // where the pointer meets the front of the block
      const X = [V[0], V[4], V[8]], Y = [V[1], V[5], V[9]], Z = [V[2], V[6], V[10]], d = norm([0, 1, 2].map(i => X[i] * ptr.x * asp / F + Y[i] * -ptr.y / F - Z[i])), k = (3.6 - eye[2]) / d[2], q = eye.map((v, i) => v + d[i] * k), e = Math.min(1, dt * 14); ptr.p = ptr.p[2] > 50 ? q : ptr.p.map((v, i) => v + (q[i] - v) * e); }
    const setMove = g => { gl.useProgram(g.p); gl.uniform1f(g.u.uMelt, S.melt); gl.uniform1f(g.u.uSpill, S.spill); gl.uniform1f(g.u.uIntro, S.intro); gl.uniform1f(g.u.uHero, still ? 0 : S.hero); gl.uniform1f(g.u.uTime, time); gl.uniform4f(g.u.uPtr, ...ptr.p, still ? 0 : ptr.s * .75); gl.uniformMatrix4fv(g.u.uSVP, false, SVP); };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    setMove(dark); gl.bindVertexArray(cubes); gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, COUNT); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st);
    setMove(cube); gl.uniformMatrix4fv(cube.u.uVP, false, VP); gl.uniform3f(cube.u.uEye, ...eye); gl.uniform1i(cube.u.uShadow, 0); gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, COUNT);
    const solid = (C, Z, col, mode) => { gl.uniform3f(box.u.uC, ...C); gl.uniform3f(box.u.uS, ...Z); gl.uniform4f(box.u.uCol, ...col); gl.uniform1f(box.u.uMode, mode); gl.uniform1f(box.u.uB, mode ? .3 : 1.7); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); };
    gl.useProgram(box.p); gl.bindVertexArray(plain); gl.uniformMatrix4fv(box.u.uVP, false, VP); gl.uniformMatrix4fv(box.u.uSVP, false, SVP); gl.uniform3f(box.u.uEye, ...eye); gl.uniform1i(box.u.uShadow, 0);
    solid([0, -HY - .5, 0], [HX + .55, .42, HZ + .55], [...D.base, 1], 0);
    const m = (a, b) => a + (b - a) * S.full, rail = D.rail.map((v, i) => m(v, D.full[i]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const [C, Z] of rails) solid(C, Z, [...rail, m(.55, .95)], 1);
    gl.cullFace(gl.BACK); solid([0, 0, 0], [HX, HY, HZ], [...rail, m(D.glass, D.glass + .1)], 2);
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  const at = e => { const r = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1; ptr.on = Math.abs(ptr.x) < 1.05 && Math.abs(ptr.y) < 1.05 ? 1 : 0; };
  if (!(opts && opts.still) && matchMedia('(hover:hover)').matches) { addEventListener('pointermove', at, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = 0; }); }
  return { S, draw, lowRes() { maxDpr = Math.max(1, maxDpr * .7); }, gl };
};
