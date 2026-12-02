// 길잡이 「갈피」 (2026-12-02, 형: 이야기·퀘스트 → GPT 그림 6장 → 애니메이션화 해). The bookmark spirit of the rainbow
// spellbook, drawn with the pets' puppet shader (js/pet-rig.js): the half-open pages flap slowly like wings, the cat-ear corners
// flick now and then, the rainbow ribbon sways in two bends and the gold star at its end swings behind, it bobs in the air,
// blinks, and squints happily when glad. One picture per mood (art/galpi.webp = G1, galpi-e1..e4 = G4 기본·기쁨·걱정·놀람);
// a change of mood cross-fades with a little pop so the swap is never seen.
// CW.galpi(host) → { set(mood), cheer(), jump(), stop() }: a WebGL canvas filling host; the picture <img> is a fallback.
(function (root) {
  var CW = root.CW = root.CW || {};
  // picture coordinates: x right, y down, 0..1 (measured on the cut pictures, tools/cut-story-quest.py, 2026-12-02)
  var BODY = { face: -1, move: 'fly', flapHz: 1.05, flapA: 0.17, top: 0.04, foot: 0.97, cx: 0.5, belly: 0.42 };
  function rig(eyes, parts) { var r = {}; for (var k in BODY) r[k] = BODY[k]; r.eyes = eyes; r.parts = parts; return r; }
  var RIGS = {
    galpi: rig([[0.506, 0.319, 0.037, 0.026], [0.648, 0.29, 0.034, 0.026]], [
      ['wingL', 0.19, 0.41, 0.15, 0.21, 0.29, 0.42, 1], ['wingR', 0.85, 0.32, 0.12, 0.22, 0.745, 0.34, 1],
      ['earL', 0.37, 0.1, 0.05, 0.05, 0.39, 0.15, 1], ['earR', 0.7, 0.07, 0.05, 0.05, 0.68, 0.13, 1],
      ['tail', 0.57, 0.73, 0.22, 0.14, 0.52, 0.6, 1], ['tail', 0.68, 0.81, 0.14, 0.1, 0.62, 0.73, 1.4],
      ['dangle', 0.61, 0.935, 0.06, 0.06, 0.62, 0.885, 1.2]]),
    'galpi-e1': rig([[0.49, 0.3, 0.035, 0.025], [0.63, 0.265, 0.033, 0.025]], [
      ['wingL', 0.18, 0.36, 0.12, 0.17, 0.3, 0.36, 1], ['wingR', 0.8, 0.27, 0.1, 0.16, 0.72, 0.3, 1],
      ['earL', 0.34, 0.09, 0.05, 0.05, 0.36, 0.14, 1], ['earR', 0.66, 0.06, 0.05, 0.05, 0.64, 0.12, 1],
      ['tail', 0.55, 0.66, 0.16, 0.12, 0.5, 0.52, 1], ['tail', 0.63, 0.76, 0.1, 0.08, 0.6, 0.68, 1.4],
      ['dangle', 0.585, 0.885, 0.05, 0.05, 0.59, 0.83, 1.2]]),
    'galpi-e2': rig(null, [
      ['wingL', 0.17, 0.32, 0.15, 0.2, 0.3, 0.33, 1.2], ['wingR', 0.84, 0.27, 0.13, 0.18, 0.74, 0.3, 1.2],
      ['earL', 0.34, 0.09, 0.05, 0.05, 0.36, 0.14, 1], ['earR', 0.67, 0.05, 0.05, 0.05, 0.65, 0.11, 1],
      ['tail', 0.62, 0.66, 0.22, 0.1, 0.5, 0.52, 1], ['tail', 0.72, 0.72, 0.12, 0.08, 0.66, 0.66, 1.4],
      ['dangle', 0.6, 0.86, 0.06, 0.06, 0.62, 0.8, 1.2]]),
    'galpi-e3': rig([[0.47, 0.33, 0.035, 0.025], [0.63, 0.31, 0.033, 0.025]], [
      ['wingL', 0.14, 0.4, 0.07, 0.15, 0.2, 0.4, 0.5], ['wingR', 0.8, 0.35, 0.06, 0.14, 0.76, 0.35, 0.5],
      ['earL', 0.34, 0.1, 0.05, 0.05, 0.36, 0.15, 1], ['earR', 0.67, 0.06, 0.05, 0.05, 0.65, 0.12, 1],
      ['tail', 0.55, 0.72, 0.1, 0.16, 0.5, 0.56, 0.7], ['dangle', 0.62, 0.94, 0.05, 0.05, 0.62, 0.9, 1]]),
    'galpi-e4': rig([[0.49, 0.31, 0.036, 0.034], [0.64, 0.28, 0.034, 0.034]], [
      ['wingL', 0.17, 0.38, 0.13, 0.18, 0.29, 0.38, 1.1], ['wingR', 0.83, 0.32, 0.1, 0.18, 0.75, 0.33, 1.1],
      ['earL', 0.34, 0.1, 0.05, 0.05, 0.36, 0.15, 1], ['earR', 0.67, 0.06, 0.05, 0.05, 0.65, 0.12, 1],
      ['tail', 0.62, 0.72, 0.2, 0.12, 0.5, 0.56, 1], ['tail', 0.7, 0.8, 0.12, 0.09, 0.64, 0.72, 1.4],
      ['dangle', 0.555, 0.935, 0.06, 0.06, 0.57, 0.88, 1.2]])
  };
  function addRigs() { if (CW.PET_RIG) for (var k in RIGS) CW.PET_RIG[k] = RIGS[k]; }
  addRigs();
  var MOODS = ['galpi', 'galpi-e1', 'galpi-e2', 'galpi-e3', 'galpi-e4'];

  var G = CW.PET_GLSL;
  var VS = 'attribute vec2 uv; uniform vec2 uRes; uniform vec4 uPlace;\n' + (G ? G.VS_HEAD : '') +
    'void main() { vUv = uv; vec2 a = petDeform(uv);\n' +
    '  vec2 l = vec2((a.x - 0.5) * uFlip, 1.0 - a.y) * uPlace.z, c0 = vec2(0.0, 0.5 * uPlace.z), r = l - c0;\n' +
    '  float cs = cos(uPlace.w), sn = sin(uPlace.w); l = c0 + vec2(r.x * cs - r.y * sn, r.x * sn + r.y * cs);\n' +
    '  vec2 px = vec2(uPlace.x + l.x, uPlace.y - l.y);\n' +
    '  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0); }';
  var FS = 'precision mediump float; uniform float uA;\n' + (G ? G.FS_HEAD : '') + 'void main() { vec4 c = petColor(); gl_FragColor = vec4(c.rgb, c.a * uA); }';

  function Galpi(host, opts) {
    opts = opts || {};
    this.host = host; this.mood = opts.mood || 'galpi'; this.pad = opts.pad === undefined ? 0.04 : opts.pad;
    this.cv = document.createElement('canvas'); this.cv.className = 'gpcv'; this.cv.setAttribute('aria-hidden', 'true');
    host.appendChild(this.cv);
    this.texs = {}; this.cur = null; this.old = null; this.mix = 1; this.pop = 0; this.raf = 0; this.last = 0; this.dead = false;
    var me = this;
    this.cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); me.gl = null; me.texs = {}; });
    if (!this.init()) { this.fallback(); return; }
    this.set(this.mood, true);
    this.raf = requestAnimationFrame(function f(ts) { me.frame(ts, f); });
  }
  Galpi.prototype.fallback = function () {
    var im = document.createElement('img'); im.className = 'gpimg'; im.alt = ''; im.draggable = false;
    im.src = (CW.ART_BASE || 'art/') + this.mood + '.webp'; this.host.appendChild(im); this.img = im;
  };
  Galpi.prototype.init = function () {
    var gl = null;
    try { gl = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true }); } catch (e) { gl = null; }
    if (!gl || !G || !CW.createPetPose) return false;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (root.console) console.warn('galpi shader', gl.getShaderInfoLog(s)); return null; } return s; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); if (!v || !f) return false;
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'uv'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    var N = 22, uv = [], idx = [];
    for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++) uv.push(i / N, j / N);
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    var L = {}; ['uRes', 'uPlace', 'uE', 'uP', 'uBody', 'uSq', 'uWave', 'uFlip', 'map', 'uGlow', 'uEye', 'uLid', 'uA'].forEach(function (n) { L[n] = gl.getUniformLocation(p, n); });
    this.gl = gl; this.p = p; this.vb = vb; this.ib = ib; this.n = idx.length; this.L = L;
    return true;
  };
  Galpi.prototype.tex = function (mood, done) {
    var me = this, t = this.texs[mood];
    if (t) { if (t.ok) done(t.t); else t.wait.push(done); return; }
    t = this.texs[mood] = { ok: false, wait: [done] };
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      var gl = me.gl; if (!gl) return;
      var c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(im, 0, 0, 512, 512);
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      t.ok = true; t.t = tx; t.wait.forEach(function (f) { f(tx); }); t.wait = [];
    };
    im.src = (CW.ART_BASE || 'art/') + mood + '.webp';
  };
  // a new mood: the next picture with its own puppet joints; the old one fades out under it while both pop a little
  Galpi.prototype.set = function (mood, first) {
    if (MOODS.indexOf(mood) < 0) mood = 'galpi';
    if (this.cur && this.cur.mood === mood) return;
    addRigs();
    var me = this, next = { mood: mood, pose: CW.createPetPose(mood), t: null };
    if (this.cur && this.cur.pose) next.pose.update(0.001, {});
    this.tex(mood, function (tx) {
      if (me.dead) return;
      next.t = tx;
      if (me.cur && !first) { me.old = me.cur; me.mix = 0; me.pop = 1; } else me.mix = 1;
      me.cur = next;
      if (mood === 'galpi-e2') next.pose.cheer(2.2);
      if (mood === 'galpi-e4') { next.pose.flutter(1.2); next.pose.jump(0.12, 0.42); }
    });
    if (this.img) this.img.src = (CW.ART_BASE || 'art/') + mood + '.webp';
  };
  Galpi.prototype.cheer = function (s) { if (this.cur) { this.cur.pose.cheer(s || 1.6); this.cur.pose.flutter(1); } };
  Galpi.prototype.jump = function (h) { if (this.cur) this.cur.pose.jump(h || 0.18, 0.5); };
  Galpi.prototype.stop = function () {
    this.dead = true; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0;
    var gl = this.gl; if (gl) { for (var k in this.texs) if (this.texs[k].t) gl.deleteTexture(this.texs[k].t); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    if (this.cv.parentNode) this.cv.parentNode.removeChild(this.cv);
    if (this.img && this.img.parentNode) this.img.parentNode.removeChild(this.img);
  };
  Galpi.prototype.frame = function (ts, f) {
    if (this.dead) return;
    if (!this.cv.isConnected) { this.stop(); return; }
    this.raf = requestAnimationFrame(f);
    if (document.hidden || !this.gl) { this.last = 0; return; }
    var dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 1 / 60; this.last = ts;
    if (!this.cur || !this.cur.t) return;
    var d = Math.min(root.devicePixelRatio || 1, 2.5), W = this.cv.offsetWidth || 120, H = this.cv.offsetHeight || 120;
    var w = Math.round(W * d), h = Math.round(H * d);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.mix = Math.min(1, this.mix + dt / 0.2); this.pop = Math.max(0, this.pop - dt / 0.35);
    var gl = this.gl, L = this.L;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(L.map, 0); gl.uniform2f(L.uRes, W, H); gl.uniform1f(L.uFlip, 1); gl.uniform1f(L.uGlow, 0);
    var S = Math.min(W, H) * (1 - this.pad * 2) * (1 + 0.05 * Math.sin(this.pop * Math.PI)), me = this;
    function draw(c, a) {
      var ps = c.pose.update(dt, {}), u = c.pose.u;
      // it floats: the lift is in its own heights; keep it inside the box (S is a little smaller than the box)
      var bottom = H / 2 + S / 2 - ps.lift * S * 0.9;
      gl.bindTexture(gl.TEXTURE_2D, c.t);
      gl.uniform4f(L.uPlace, W / 2, bottom, S, ps.roll * 0.5);
      gl.uniform4fv(L.uE, u.E); gl.uniform4fv(L.uP, u.P); gl.uniform4fv(L.uBody, u.body); gl.uniform4fv(L.uSq, u.sq); gl.uniform4fv(L.uWave, u.wave);
      gl.uniform4fv(L.uEye, u.eye); gl.uniform4fv(L.uLid, u.lid); gl.uniform1f(L.uA, a);
      gl.drawElements(gl.TRIANGLES, me.n, gl.UNSIGNED_SHORT, 0);
    }
    if (this.old && this.mix < 1) draw(this.old, 1 - this.mix); else this.old = null;
    draw(this.cur, this.mix);
  };
  CW.galpi = function (host, opts) { return new Galpi(host, opts); };
})(this);
