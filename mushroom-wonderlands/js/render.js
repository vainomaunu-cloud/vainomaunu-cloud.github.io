'use strict';
// ============================================================
//  WebGL2-renderöinti: taivas, lohkot, olennot, käsi
// ============================================================

const CHUNK_VS = `#version 300 es
layout(location=0) in vec4 aPos;
layout(location=1) in vec4 aTex;
uniform mat4 uProj, uView, uModel;
uniform vec3 uOffset;
uniform float uTime;
out vec3 vUV; out float vLight; out float vSky; out float vEmis; out float vDist;
void main(){
  vec3 p = (uModel * vec4(aPos.xyz, 1.0)).xyz + uOffset;
  float fl = aPos.w;
  float em = mod(fl, 2.0);
  float sway = mod(floor(fl / 2.0), 2.0);
  if (sway > 0.5 && aTex.y < 0.5) {
    p.x += sin(uTime * 1.8 + p.x * 0.7 + p.z * 0.4) * 0.07;
    p.z += cos(uTime * 1.5 + p.z * 0.6 + p.x * 0.3) * 0.06;
  }
  vec4 vp = uView * vec4(p, 1.0);
  gl_Position = uProj * vp;
  vUV = aTex.xyz; vLight = aTex.w / 255.0; vSky = floor(fl / 4.0) / 63.0; vEmis = em; vDist = length(vp.xyz);
}`;
const CHUNK_FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform vec3 uFog, uTint; uniform vec2 uFogR; uniform float uDay;
in vec3 vUV; in float vLight; in float vSky; in float vEmis; in float vDist;
out vec4 o;
void main(){
  vec4 c = texture(uTex, vUV);
  if (c.a < 0.5) discard;
  vec3 col;
  if (vEmis > 0.5) col = c.rgb * 1.12;
  else col = c.rgb * vLight * (0.17 + 0.83 * vSky * uDay) * uTint;
  float f = smoothstep(uFogR.x, uFogR.y, vDist);
  o = vec4(mix(col, uFog, f), 1.0);
}`;
const ENT_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
uniform mat4 uProj, uView, uModel;
out vec3 vN; out vec3 vL; out float vDist;
void main(){
  vec4 vp = uView * (uModel * vec4(aPos, 1.0));
  gl_Position = uProj * vp;
  vN = mat3(uModel) * aNor; vL = aPos; vDist = length(vp.xyz);
}`;
const ENT_FS = `#version 300 es
precision highp float;
uniform vec3 uColor, uTint, uFog, uPix; uniform vec2 uFogR; uniform float uSky, uDay, uEmis, uHurt;
in vec3 vN; in vec3 vL; in float vDist;
out vec4 o;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 n = normalize(vN);
  float sh = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.55 : (abs(n.x) > abs(n.z) ? 0.72 : 0.86));
  vec3 c = uColor * (0.9 + 0.2 * h(floor((vL + 0.5) * uPix)));
  vec3 col = uEmis > 0.5 ? c : c * sh * (0.17 + 0.83 * uSky * uDay) * uTint;
  col = mix(col, vec3(1.0, 0.12, 0.08), uHurt * 0.65);
  float f = smoothstep(uFogR.x, uFogR.y, vDist);
  o = vec4(mix(col, uFog, f), 1.0);
}`;
const SKY_VS = `#version 300 es
out vec2 vNdc;
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vNdc = p; gl_Position = vec4(p, 0.9999, 1.0);
}`;
const SKY_FS = `#version 300 es
precision highp float;
uniform vec3 uFwd, uRight, uUp, uZen, uHor, uSun, uCam, uCloud;
uniform vec2 uTan; uniform float uNight, uTime, uSunset;
in vec2 vNdc; out vec4 o;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(uFwd + uRight * vNdc.x * uTan.x + uUp * vNdc.y * uTan.y);
  float y = d.y;
  vec3 col = mix(uHor, uZen, smoothstep(-0.02, 0.55, y));
  if (y < 0.0) col = mix(uHor, uHor * 0.55, smoothstep(0.0, -0.35, y));
  float sd = max(dot(d, uSun), 0.0);
  col += vec3(1.0, 0.45, 0.2) * pow(sd, 6.0) * uSunset * 0.7;
  if (uNight > 0.01 && y > 0.0) {
    vec3 sp = floor(d * 230.0);
    float s = fract(sin(dot(sp, vec3(12.98, 78.23, 45.16))) * 43758.55);
    if (s > 0.9972) col += vec3(0.9, 0.9, 1.0) * uNight * smoothstep(0.0, 0.25, y) * (0.6 + 0.4 * sin(uTime * 2.0 + s * 300.0));
  }
  vec3 su = normalize(cross(uSun, vec3(0.0, 0.0, 1.0))); vec3 sv = cross(su, uSun);
  float ds = dot(d, uSun);
  if (ds > 0.0) {
    vec2 q = vec2(dot(d, su), dot(d, sv)) / ds;
    if (max(abs(q.x), abs(q.y)) < 0.075) col = vec3(1.0, 0.97, 0.78);
    else col += vec3(1.0, 0.85, 0.55) * 0.18 * exp(-length(q) * 5.0) * (1.0 - uNight);
  } else {
    vec2 q = vec2(dot(d, su), dot(d, sv)) / -ds;
    if (max(abs(q.x), abs(q.y)) < 0.055) { col = vec3(0.88, 0.9, 0.97); if (length(q - vec2(0.018, 0.012)) < 0.014 || length(q + vec2(0.02, -0.015)) < 0.009) col *= 0.82; }
    else col += vec3(0.5, 0.6, 0.9) * 0.08 * exp(-length(q) * 6.0) * uNight;
  }
  if (y > 0.01) {
    float t = (160.0 - uCam.y) / y;
    if (t > 0.0 && t < 3000.0) {
      vec2 p = uCam.xz + d.xz * t + vec2(uTime * 1.6, 0.0);
      float cn = hh(floor(p / 14.0)), c2 = hh(floor(p / 46.0) + 7.0);
      if (cn > 0.5 && c2 > 0.38) col = mix(col, uCloud, 0.85 * (1.0 - smoothstep(700.0, 3000.0, t)));
    }
  }
  o = vec4(col, 1.0);
}`;

const R = {
  gl: null, canvas: null, texArr: null, ibo: null,
  proj: M4.create(), view: M4.create(), pv: M4.create(), ident: M4.create(), tmp: M4.create(),
  planes: new Float32Array(24),
  fog: [0.7, 0.8, 1], fogR: [60, 100], day: 1, tint: [1, 1, 1], time: 0,
  itemMeshes: new Map(),

  init(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 ei ole käytettävissä tällä selaimella.');
    this.gl = gl;
    this.pChunk = this.program(CHUNK_VS, CHUNK_FS);
    this.pEnt = this.program(ENT_VS, ENT_FS);
    this.pSky = this.program(SKY_VS, SKY_FS);
    this.emptyVao = gl.createVertexArray();
    // jaettu indeksipuskuri neliöille
    const idx = new Uint32Array(MAXQ * 6);
    for (let q = 0; q < MAXQ; q++) { const b = q * 4, i = q * 6; idx[i] = b; idx[i + 1] = b + 1; idx[i + 2] = b + 2; idx[i + 3] = b; idx[i + 4] = b + 2; idx[i + 5] = b + 3; }
    this.ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    // kuutio olennoille
    const cube = [];
    for (let f = 0; f < 6; f++) {
      const n = FNORM[f], cr = FCORN[f];
      for (const k of [0, 1, 2, 0, 2, 3]) cube.push(cr[k][0] - 0.5, cr[k][1] - 0.5, cr[k][2] - 0.5, n[0], n[1], n[2]);
    }
    this.cubeVao = gl.createVertexArray(); gl.bindVertexArray(this.cubeVao);
    const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  },
  program(vs, fs) {
    const gl = this.gl;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  },
  uploadTextures(data, n) {
    const gl = this.gl;
    this.texArr = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texArr);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, TS, TS, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 3);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  },
  makeVao(data, bytes) {
    const gl = this.gl;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, bytes), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, false, 8, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 8, 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bindVertexArray(null);
    return { vao, vbo };
  },
  uploadChunk(ch, quads) {
    const gl = this.gl;
    if (!quads) { this.freeChunk(ch); ch.mesh = { vao: null, vbo: null, quads: 0 }; return; }
    if (ch.mesh && ch.mesh.vbo) {
      gl.bindBuffer(gl.ARRAY_BUFFER, ch.mesh.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, MBUF.subarray(0, quads * 32), gl.STATIC_DRAW);
      ch.mesh.quads = quads;
    } else {
      const m = this.makeVao(MBUF, quads * 32);
      m.quads = quads; ch.mesh = m;
    }
  },
  freeChunk(ch) {
    const gl = this.gl;
    if (ch.mesh && ch.mesh.vbo) { gl.deleteBuffer(ch.mesh.vbo); gl.deleteVertexArray(ch.mesh.vao); }
    ch.mesh = null;
  },
  itemMesh(id) {
    let m = this.itemMeshes.get(id);
    if (!m) { const buf = new Uint8Array(6 * 32); const q = meshItem(id, buf); m = this.makeVao(buf, q * 32); m.quads = q; this.itemMeshes.set(id, m); }
    return m;
  },
  resize(scale) {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.max(1, Math.floor(c.clientWidth * dpr)), h = Math.max(1, Math.floor(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, w, h);
  },

  // ---------- kamera ----------
  setCamera(cam, fov, far) {
    const asp = this.canvas.width / this.canvas.height;
    this.fovY = fov * Math.PI / 180; this.asp = asp;
    M4.persp(this.proj, this.fovY, asp, 0.05, far);
    const v = this.view; M4.ident(v);
    M4.rotX(v, v, -cam.pitch); M4.rotY(v, v, -cam.yaw); M4.translate(v, v, -cam.x, -cam.y, -cam.z);
    M4.mul(this.pv, this.proj, this.view);
    this.cam = cam;
    // frustumin tasot
    const m = this.pv, P = this.planes;
    const rows = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]];
    const r0 = rows(0), r1 = rows(1), r2 = rows(2), r3 = rows(3);
    const set = (k, s, r) => { for (let j = 0; j < 4; j++) P[k * 4 + j] = r3[j] + s * r[j]; };
    set(0, 1, r0); set(1, -1, r0); set(2, 1, r1); set(3, -1, r1); set(4, 1, r2); set(5, -1, r2);
  },
  boxVisible(x0, y0, z0, x1, y1, z1) {
    const P = this.planes;
    for (let k = 0; k < 6; k++) {
      const a = P[k * 4], b = P[k * 4 + 1], c = P[k * 4 + 2], d = P[k * 4 + 3];
      if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + d < 0) return false;
    }
    return true;
  },

  // ---------- piirto ----------
  drawSky(env) {
    const gl = this.gl, s = this.pSky, cam = this.cam;
    gl.useProgram(s.p);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    gl.uniform3f(s.u.uFwd, -sy * cp, sp, -cy * cp);
    gl.uniform3f(s.u.uRight, cy, 0, -sy);
    gl.uniform3f(s.u.uUp, sy * sp, cp, cy * sp);
    const tY = Math.tan(this.fovY / 2);
    gl.uniform2f(s.u.uTan, tY * this.asp, tY);
    gl.uniform3fv(s.u.uZen, env.zenith); gl.uniform3fv(s.u.uHor, env.horizon); gl.uniform3fv(s.u.uSun, env.sunDir);
    gl.uniform3f(s.u.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(s.u.uCloud, env.cloud);
    gl.uniform1f(s.u.uNight, env.night); gl.uniform1f(s.u.uTime, this.time); gl.uniform1f(s.u.uSunset, env.sunset);
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  },
  beginChunks() {
    const gl = this.gl, s = this.pChunk;
    gl.useProgram(s.p);
    gl.uniformMatrix4fv(s.u.uProj, false, this.proj);
    gl.uniformMatrix4fv(s.u.uView, false, this.view);
    gl.uniformMatrix4fv(s.u.uModel, false, this.ident);
    gl.uniform1f(s.u.uTime, this.time);
    gl.uniform3fv(s.u.uFog, this.fog); gl.uniform2fv(s.u.uFogR, this.fogR);
    gl.uniform1f(s.u.uDay, this.day); gl.uniform3fv(s.u.uTint, this.tint);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texArr);
    gl.uniform1i(s.u.uTex, 0);
  },
  drawChunks(world) {
    const gl = this.gl, s = this.pChunk;
    this.beginChunks();
    let n = 0;
    for (const ch of world.chunks.values()) {
      const m = ch.mesh;
      if (!m || !m.quads) continue;
      const x0 = ch.cx * CS, z0 = ch.cz * CS;
      if (!this.boxVisible(x0, 0, z0, x0 + CS, ch.maxY + 2, z0 + CS)) continue;
      gl.uniform3f(s.u.uOffset, x0, 0, z0);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.quads * 6, gl.UNSIGNED_INT, 0);
      n++;
    }
    gl.uniform3f(s.u.uOffset, 0, 0, 0);
    this.drawnChunks = n;
  },
  // Palikka/esine annetulla mallimatriisilla (chunk-varjostin)
  drawItem(id, model, proj, view) {
    const gl = this.gl, s = this.pChunk;
    const m = this.itemMesh(id);
    if (proj) gl.uniformMatrix4fv(s.u.uProj, false, proj);
    if (view) gl.uniformMatrix4fv(s.u.uView, false, view);
    gl.uniformMatrix4fv(s.u.uModel, false, model);
    const cf = itemDef(id).isItem || itemDef(id).cross;
    if (cf) gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.quads * 6, gl.UNSIGNED_INT, 0);
    if (cf) gl.enable(gl.CULL_FACE);
    gl.uniformMatrix4fv(s.u.uModel, false, this.ident);
  },
  beginEnt(proj, view) {
    const gl = this.gl, s = this.pEnt;
    gl.useProgram(s.p);
    gl.uniformMatrix4fv(s.u.uProj, false, proj || this.proj);
    gl.uniformMatrix4fv(s.u.uView, false, view || this.view);
    gl.uniform3fv(s.u.uFog, this.fog); gl.uniform2fv(s.u.uFogR, this.fogR);
    gl.uniform1f(s.u.uDay, this.day); gl.uniform3fv(s.u.uTint, this.tint);
    gl.uniform1f(s.u.uHurt, 0); gl.uniform1f(s.u.uEmis, 0); gl.uniform1f(s.u.uSky, 1);
    gl.bindVertexArray(this.cubeVao);
  },
  entLight(sky, hurt) { const s = this.pEnt; this.gl.uniform1f(s.u.uSky, sky); this.gl.uniform1f(s.u.uHurt, hurt || 0); },
  // m: mallimatriisi ilman skaalausta; sx,sy,sz koko; c väri
  box(m, sx, sy, sz, c, emis) {
    const gl = this.gl, s = this.pEnt;
    M4.scale(this.tmp, m, sx, sy, sz);
    gl.uniformMatrix4fv(s.u.uModel, false, this.tmp);
    gl.uniform3f(s.u.uColor, c[0], c[1], c[2]);
    gl.uniform3f(s.u.uPix, Math.max(1, sx * 12), Math.max(1, sy * 12), Math.max(1, sz * 12));
    if (emis) gl.uniform1f(s.u.uEmis, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    if (emis) gl.uniform1f(s.u.uEmis, 0);
  },
};

// Mallin osien apuri: kopioi matriisin, siirtää ja kiertää
const MSTACK = [];
for (let i = 0; i < 32; i++) MSTACK.push(M4.create());
let MSP = 0;
function mpush(src) { const m = MSTACK[MSP++]; m.set(src); return m; }
function mpop(n) { MSP -= n || 1; }
