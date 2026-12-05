// 보스 스킬 싸움 (2026-12-05, 형: 체력 넣고 보스마다 스킬 — 던전 보스·월드 보스도): 표와 모양은 js/boss-skills.js, 여기는
// 화면 쪽 — 바닥의 빨간 예고(차오름) → 터짐(보스 기운의 입자) → 냥법사가 그 안이면 체력이 깎임, 머리 위 체력 막대.
// js/main.js 가 보스전(스테이지 보스 · 던전 골렘 · 겨울 눈사람 · 월드 보스) 동안 start / tick / stop 을 부름.
(function (root) {
  var CW = root.CW = root.CW || {};
  function createBossFight(sc, fx, opts) {
    var T = sc.THREE || root.THREE, scene = sc.scene, vx = fx.vfx;
    opts = opts || {};
    var E = function (o) { if (vx) vx.emit(o); };
    function V(x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); }
    function rr(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

    // ---------- 예고 그림 (바닥에 눕힌 판) ----------
    function canvasTex(draw) {
      var c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d'));
      var t = new T.CanvasTexture(c); t.needsUpdate = true; return t;
    }
    var TEX = {
      // 테두리가 진한 원 (안은 옅게)
      disc: canvasTex(function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.22)'); r.addColorStop(0.82, 'rgba(255,255,255,0.32)'); r.addColorStop(0.9, 'rgba(255,255,255,1)'); r.addColorStop(0.97, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }),
      fill: canvasTex(function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(0.9, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }),
      // 긴 띠: 양 옆 테두리가 진함
      rect: canvasTex(function (g) { var l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.06, 'rgba(255,255,255,1)'); l.addColorStop(0.14, 'rgba(255,255,255,0.3)'); l.addColorStop(0.86, 'rgba(255,255,255,0.3)'); l.addColorStop(0.94, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }),
      rfill: canvasTex(function (g) { var l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.1, 'rgba(255,255,255,0.7)'); l.addColorStop(0.9, 'rgba(255,255,255,0.7)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); })
    };
    var WARN = 0xff2a3a, Y = 0.045;
    function mat(tex, op) { return new T.MeshBasicMaterial({ map: tex || null, color: WARN, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }); }
    var PLANE = new T.PlaneGeometry(1, 1);
    function lay(mesh) { mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 3; mesh.position.y = Y; scene.add(mesh); return mesh; }
    // 한 예고: 테두리(out)와 차오르는 속(fill); 보스 쪽에서 냥법사 쪽으로 차오름
    function warnShape(sh) {
      var g = { out: null, fill: null, sh: sh, extra: [] };
      if (sh.k === 'circle') {
        g.out = lay(new T.Mesh(PLANE, mat(TEX.disc, 0.85))); g.out.position.set(sh.x, Y, sh.z); g.out.scale.set(sh.r * 2, sh.r * 2, 1);
        g.fill = lay(new T.Mesh(PLANE, mat(TEX.fill, 0.42))); g.fill.position.set(sh.x, Y + 0.002, sh.z); g.fill.scale.set(0.01, 0.01, 1);
        g.grow = function (f) { g.fill.scale.set(sh.r * 2 * f, sh.r * 2 * f, 1); };
      } else if (sh.k === 'line') {
        var dx = sh.x2 - sh.x1, dz = sh.z2 - sh.z1, L = Math.sqrt(dx * dx + dz * dz) || 0.01, ang = Math.atan2(dz, dx);
        g.out = lay(new T.Mesh(PLANE, mat(TEX.rect, 0.8))); g.out.position.set((sh.x1 + sh.x2) / 2, Y, (sh.z1 + sh.z2) / 2); g.out.rotation.z = -ang; g.out.scale.set(L, sh.w, 1);
        g.fill = lay(new T.Mesh(PLANE, mat(TEX.rfill, 0.4))); g.fill.rotation.z = -ang;
        g.grow = function (f) { var l = Math.max(0.01, L * f); g.fill.scale.set(l, sh.w, 1); g.fill.position.set(sh.x1 + dx / L * l / 2, Y + 0.002, sh.z1 + dz / L * l / 2); };
      } else if (sh.k === 'ring') {
        g.out = lay(new T.Mesh(new T.RingGeometry(Math.max(0.01, sh.r0), sh.r1, 64), mat(null, 0.22))); g.out.position.set(sh.x, Y, sh.z); g.own = true;
        var e1 = lay(new T.Mesh(new T.RingGeometry(Math.max(0.01, sh.r1 - 0.06), sh.r1, 64), mat(null, 0.95))), e0 = sh.r0 > 0.1 ? lay(new T.Mesh(new T.RingGeometry(sh.r0, sh.r0 + 0.06, 64), mat(null, 0.95))) : null;
        e1.position.set(sh.x, Y + 0.002, sh.z); if (e0) { e0.position.set(sh.x, Y + 0.002, sh.z); g.extra.push(e0); } g.extra.push(e1);
        g.grow = function (f) { g.out.material.opacity = 0.18 + 0.4 * f; };
      } else if (sh.k === 'fan') {
        // 판을 눕히면 판의 각도 a 는 바닥에서 -a: 부채의 시작을 -(dir + ang/2) 로
        var geo = new T.CircleGeometry(sh.r, 32, -(sh.dir + sh.ang / 2), sh.ang);
        g.out = lay(new T.Mesh(geo, mat(null, 0.2))); g.out.position.set(sh.x, Y, sh.z); g.own = true;
        g.fill = lay(new T.Mesh(geo, mat(null, 0.32))); g.fill.position.set(sh.x, Y + 0.002, sh.z); g.fill.scale.set(0.01, 0.01, 1);
        var edge = lay(new T.Mesh(new T.RingGeometry(sh.r - 0.07, sh.r, 32, 1, -(sh.dir + sh.ang / 2), sh.ang), mat(null, 0.95))); edge.position.set(sh.x, Y + 0.003, sh.z); g.extra.push(edge);
        g.grow = function (f) { g.fill.scale.set(f, f, 1); };
      }
      return g;
    }
    function dropShape(g) {
      [g.out, g.fill].concat(g.extra).forEach(function (m) {
        if (!m) return; scene.remove(m); if (m.material) m.material.dispose(); if (m.geometry && m.geometry !== PLANE) m.geometry.dispose();
      });
    }

    // ---------- 터짐: 보스 기운의 입자 ----------
    var MOTIF = {
      petal: { f: ['crescent', 'dot'], c: [0xffffff, 0xffc8dc] }, thorn: { f: ['shard', 'streak'], c: [0x3a5a1a, 0x8aba4a] }, sting: { f: ['streak', 'dot'], c: [0xffe070, 0x3a2a10] },
      leaf: { f: ['crescent', 'fluff'], c: [0x8ae06a, 0x3a8a3a] }, feather: { f: ['crescent', 'fluff'], c: [0xffffff, 0xd8e8ff] }, wind: { f: ['crescent', 'streak'], c: [0xffffff, 0xc8f0ff] },
      fire: { f: ['flame', 'flame', 'dot'], c: [0xffe080, 0xff7a1a, 0xc8301a] }, ice: { f: ['frost', 'shard'], c: [0xffffff, 0xbfefff] }, crystal: { f: ['shard', 'star'], c: [0xffffff, 0x9fe8ff] },
      poison: { f: ['circle', 'smoke', 'dot'], c: [0xb0ff6a, 0x7a3ab0] }, gold: { f: ['star', 'dot'], c: [0xfff0a0, 0xffc21a] }, sand: { f: ['smoke', 'dot'], c: [0xf0d8a0, 0xc8a060] },
      water: { f: ['circle', 'dot', 'streak'], c: [0xffffff, 0x7fd8ff] }, bubble: { f: ['circle', 'glow'], c: [0xffffff, 0xd8f4ff] }, ink: { f: ['smoke', 'circle'], c: [0x2a1a4a, 0x6a4aaa] },
      star: { f: ['star', 'glow'], c: [0xffffff, 0xd0b8ff] }, moon: { f: ['crescent', 'glow'], c: [0xffffff, 0xe0e0ff] }, sun: { f: ['flare', 'glow', 'star'], c: [0xffffff, 0xffe08a] },
      shadow: { f: ['smoke', 'crescent'], c: [0x2a1a3a, 0x8a5ac8] }, bolt: { f: ['streak', 'flare'], c: [0xffffff, 0xd8f0ff] }, gear: { f: ['ring', 'shard'], c: [0xe8d0a0, 0xa88a5a] },
      ghost: { f: ['smoke', 'glow'], c: [0xe0f0ff, 0x8aa0c8] }, rock: { f: ['shard', 'smoke'], c: [0x8a7a6a, 0x5a4a3a] }, light: { f: ['flare', 'star'], c: [0xffffff, 0xfff4c0] },
      cloud: { f: ['smoke', 'fluff'], c: [0xffffff, 0xe8f0ff] }, rainbow: { f: ['star', 'glow'], c: [0xff9a9a, 0xffe08a, 0x9affb0, 0x9ad8ff, 0xd09aff] }, paper: { f: ['shard', 'crescent'], c: [0xfff4e0, 0xd8c8a0] },
      chain: { f: ['ring', 'streak'], c: [0xd0d0e0, 0x7a7a90] }, time: { f: ['ring', 'star'], c: [0xfff0c0, 0xd8b870] }, blood: { f: ['dot', 'crescent'], c: [0xff4a5a, 0x8a0a1a] }
    };
    function burst(x, z, r, skill, big) {
      var m = MOTIF[skill.motif] || MOTIF.star, col = skill.col, n = Math.round((big ? 14 : 9) * (vx && vx.quality ? vx.quality() : 1)) || 4;
      var G = V(x, 0.04, z);
      E({ sys: 'gadd', pos: G, frame: 'shock', color: col, size: [r * 0.3, Math.min(r * 1.25, 6)], ease: 1, life: 0.45, fadeOut: 0.3, rot: 0, alpha: 0.85 });
      E({ sys: 'gadd', pos: G, frame: 'glow', color: col, size: [Math.min(r * 1.6, 4), Math.min(r * 1.9, 4.6)], life: 0.35, fadeOut: 0.25, alpha: 0.7 });
      E({ pos: V(x, 0.5, z), frame: 'glow', color: [0xffffff, col], size: [Math.min(1.6 * r, 3.2), 0.2], ease: 1, life: 0.25 });
      for (var i = 0; i < n; i++) {
        var a = Math.random() * 6.283, sp = rr(1.2, 3.2) * Math.min(1.6, 0.6 + r * 0.4);
        E({ pos: V(x + Math.cos(a) * r * 0.4, rr(0.1, 0.5), z + Math.sin(a) * r * 0.4), vel: V(Math.cos(a) * sp, rr(1.5, 4.2), Math.sin(a) * sp), frame: pick(m.f), color: m.c.concat([col]),
          size: [rr(0.18, 0.32), 0.04], life: rr(0.45, 0.8), grav: 6, drag: 1.5, spin: rr(-4, 4), stretch: 0.06, fadeOut: 0.3 });
      }
    }
    function lineBurst(sh, skill) {
      var dx = sh.x2 - sh.x1, dz = sh.z2 - sh.z1, L = Math.sqrt(dx * dx + dz * dz) || 1, k = Math.max(3, Math.min(9, Math.round(L / 1.1)));
      for (var i = 0; i < k; i++) (function (i) { setTimeout(function () { var t = (i + 0.5) / k; burst(sh.x1 + dx * t, sh.z1 + dz * t, sh.w * 0.7, skill, false); }, i * 22); })(i);
    }
    function zoneBurst(sh, skill) {
      if (sh.k === 'circle') burst(sh.x, sh.z, sh.r, skill, sh.r > 1.4);
      else if (sh.k === 'line') lineBurst(sh, skill);
      else if (sh.k === 'ring') {
        E({ sys: 'gadd', pos: V(sh.x, 0.04, sh.z), frame: 'shock', color: skill.col, size: [Math.max(0.2, sh.r0), Math.min(sh.r1, 10)], ease: 1, life: 0.5, fadeOut: 0.3, rot: 0, alpha: 0.85 });
        for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, rm = (sh.r0 + sh.r1) / 2; burst(sh.x + Math.cos(a) * rm, sh.z + Math.sin(a) * rm * 0.85, 0.5, skill, false); }
      } else if (sh.k === 'fan') {
        for (var j = 0; j < 7; j++) { var fa = sh.dir - sh.ang / 2 + sh.ang * (j + 0.5) / 7, fr = sh.r * rr(0.45, 0.9); burst(sh.x + Math.cos(fa) * fr, sh.z + Math.sin(fa) * fr, 0.6, skill, false); }
      }
    }

    // ---------- 냥법사 체력 막대 (머리 위) ----------
    var bar = null;
    function barEl() {
      if (bar) return bar;
      var ov = document.getElementById('ov'); if (!ov) return null;
      bar = document.createElement('div'); bar.className = 'herohp'; bar.innerHTML = '<i></i><b></b>'; bar.hidden = true; ov.appendChild(bar);
      return bar;
    }
    function drawBar(hp, max, hurt) {
      var b = barEl(); if (!b) return;
      b.hidden = false;
      var f = Math.max(0, Math.min(1, hp / max)), p = sc.screenPos(sc.heroCenter().add(V(0, 1.05, 0)));
      b.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px) translate(-50%,-100%)';
      var w = Math.round(f * 1000) / 10 + '%'; if (b.firstChild.style.width !== w) b.firstChild.style.width = w;
      b.classList.toggle('low', f < 0.3);
      var txt = CW.fmt ? CW.fmt(Math.max(0, Math.ceil(hp))) : String(Math.ceil(hp)); if (b.lastChild.textContent !== txt) b.lastChild.textContent = txt;
      if (hurt) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
    }

    // ---------- 싸움 ----------
    var cur = null;
    // o: { key (그림 번호 · 'wb:' + 월드 보스), kind 'mini'|'region'|'world'|'dungeon', p (전체 스테이지 번호), timeLimit, mob,
    //      hpMax, onDown (체력 0) }
    function start(o) {
      stop();
      var set = CW.bossSkillsOf(o.key); if (!set || !(o.hpMax > 0)) return false;
      var B = CW.DATA.balance.bossSkill;
      cur = { o: o, set: set, hp: o.hpMax, max: o.hpMax, t: -B.firstAt, n: 0, zones: [], dmg: CW.bossCastDamage(o.p, o.kind, o.timeLimit), down: false };
      drawBar(cur.hp, cur.max);
      return true;
    }
    function stop() {
      if (cur) cur.zones.forEach(function (z) { if (z.g) dropShape(z.g); });
      cur = null; if (bar) bar.hidden = true;
    }
    function cast() {
      var m = cur.o.mob, list = cur.set.skills, sk = list[cur.n % list.length]; cur.n++;
      var H = sc.heroState();
      var Z = CW.bossZones(sk.pat, { x: H.x, z: H.z }, { x: m.x, z: m.z });
      var wm = CW.DATA.balance.bossSkill.warnMul || 1;
      Z.forEach(function (z) { cur.zones.push({ at: z.at * wm, warn: z.warn * wm, shape: z.shape, hit: z.hit, t: 0, sk: sk, g: null }); });
      // 스킬 이름: 보스 머리 위에, 보스 색으로
      var top = sc.mobTop ? sc.mobTop(m) : V(m.x, 2, m.z);
      sc.damageText(top.clone().add(V(0, 0.5, 0)), sk.name, 0, '#' + ('00000' + sk.col.toString(16)).slice(-6));
      if (opts.onCast) opts.onCast(sk);
    }
    function heal(frac) { if (!cur || cur.down) return; cur.hp = Math.min(cur.max, cur.hp + cur.max * frac); drawBar(cur.hp, cur.max); }
    // 체력이 끝(최대 체력)을 바꾸면 (물약 · 펫 버프) 남은 비율 그대로
    function setMax(m) { if (!cur || !(m > 0) || m === cur.max) return; cur.hp = cur.hp / cur.max * m; cur.max = m; }
    function tick(dt) {
      if (!cur) return;
      var m = cur.o.mob;
      if (!m || !m.alive) { stop(); return; }
      if ((m.arrived || cur.o.always) && !cur.down) {
        cur.t += dt;
        var every = CW.bossSkillEvery(cur.o.kind);
        if (cur.t >= 0) { cur.t -= every; cast(); }
      }
      var H = sc.heroState();
      for (var i = cur.zones.length - 1; i >= 0; i--) {
        var z = cur.zones[i]; z.t += dt;
        if (z.t < z.at) continue;
        if (!z.g) z.g = warnShape(z.shape);
        var f = Math.min(1, (z.t - z.at) / z.warn); z.g.grow(f);
        if (f < 1) continue;
        dropShape(z.g); cur.zones.splice(i, 1);
        zoneBurst(z.shape, z.sk);
        if (z.hit > 0 && !cur.down) {
          if (CW.inBossZone(z.shape, H.x, H.z)) { hurt(cur.dmg * z.hit, z.sk); if (!cur) return; if (cur.down) break; }   // 쓰러지면 main.js 가 싸움을 끝내며 stop()(스테이지) 또는 시간을 0으로(던전) — 여기서 멈춤
          else sc.damageText(sc.heroCenter().add(V(0, 0.4, 0)), '회피!', 0, '#ffffff');   // 냥법사가 몸을 피해 예고 밖으로 나갔음
        }
      }
      drawBar(cur.hp, cur.max);
    }
    function hurt(d, sk) {
      d = Math.min(d, cur.max * (CW.DATA.balance.bossSkill.maxHit || 1));   // 한 번에는 최대 체력의 maxHit 까지
      cur.hp -= d;
      var c = sc.heroCenter();
      sc.damageText(c.clone().add(V(0, 0.4, 0)), '-' + (CW.fmt ? CW.fmt(d) : Math.round(d)), 0, '#ff4a5a');
      sc.flash('rgba(255,40,60,0.28)', 0.16); sc.shake(0.22);
      drawBar(cur.hp, cur.max, true);
      if (cur.hp <= 0) { cur.hp = 0; cur.down = true; cur.zones.forEach(function (z) { if (z.g) dropShape(z.g); }); cur.zones = []; var od = cur.o.onDown; if (od) od(); }
    }
    return { start: start, stop: stop, tick: tick, heal: heal, setMax: setMax, on: function () { return !!cur; }, hp: function () { return cur ? cur.hp : 0; }, max: function () { return cur ? cur.max : 0; },
      // 시험용: 지금 깔린 예고 수
      zones: function () { return cur ? cur.zones.length : 0; } };
  }
  CW.createBossFight = createBossFight;
})(this);
