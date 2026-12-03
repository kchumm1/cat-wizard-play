// 월드 보스 동료 냥법사 (2026-12-03, 계획 Task 7, 설계 5장, 형: 「사람이 많게 참여해서 멀티 느낌으로」): up to three wizards stand
// beside mine in the world boss fight — today's real players first (their costume, name and best run of the day), the empty
// seats 「원정대 ○○」. Each one is a single flat picture of its costume's side-view spell frames (js/hero-frames.js view '2'
// cast, else its first walk frame; only the sheets of the mates shown are fetched — never all 29 looks), a name tag, one
// light bolt now and then and a damage number with its name.
// Everything here is for the eyes only: a real mate's damage is already in the boss's health (it was taken when that player
// hit), and the 원정대 share is taken by the server together with my run's record. tick() returns the 원정대 damage shown so
// far this tick, so the band (모두의 체력 n%) can count it down until the record is sent.
//   CW.wbMatePlaces(n) → [{ dx, dz }]          the first n seats: dx across the screen (+ right), dz away from the camera (≥ 0:
//                                              beside or behind my wizard as seen, never in front of it), field units from my wizard
//   CW.wbMateBeat(dmg, sec, dt)               this tick's share of a run of dmg spread over sec seconds
//   CW.wbVirtBeat(myDps, plain30, seatsFree)  one 원정대 a second: min(my dps, plain30 × 2.5 / 30) × 0.25 (server virtOf, a seat)
//   CW.wbHpPct(wb, mine, virt, killed) → 0..100 | null,  CW.wbPctText(p),  CW.wbVirtMates(day, n),  CW.wbMateName(mate)
//   CW.createWbMates({ sc, T, vfx, loadFrames, friend, frames, artOf, fmt, label, box, aimY }) → { show(mates), tick(dt, boss, myDps, plain30), hide() }
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var SEC = 30, VIRT_MUL = 0.25, SLACK = 2.5;   // server/wboss-core.cjs WB_CONF: sec · virtMul · slack
  // 원정대 of a day when the server has not answered (same as server/wboss-core.cjs virtMates — test virtSame)
  var VIRT_NAMES = ['원정대 바람이', '원정대 별토리', '원정대 솜뭉치', '원정대 호박', '원정대 꼬마달', '원정대 단풍'];
  var VIRT_COS = ['basic', 'blossom', 'forest', 'cheese', 'midnight'];
  // 자리 (최종 검토 B11): 화면에서 보아 내 냥법사의 옆이나 뒤 (카메라와 내 냥법사 사이에는 절대 안 섬), 이름표가 내 냥법사·서로와 겹치지
  // 않게 한 걸음 넘게 떨어져서. 앞에서부터 고름 — 오른쪽·왼쪽 옆(조금 뒤), 그 바깥, 뒤 비스듬히. 그 자리가 화면의 판(box: 오른쪽 버튼
  // 줄·아래 줄·보스 발밑 밖) 밖이면 다음 자리로 (dx 화면 오른쪽 +, dz 카메라에서 멀어지는 쪽 +)
  var SEATS = [{ dx: 1.35, dz: 0.2 }, { dx: -1.35, dz: 0.2 }, { dx: 2.6, dz: 0.45 }, { dx: -2.6, dz: 0.45 }, { dx: 0.95, dz: 1.15 }, { dx: -0.95, dz: 1.15 }];
  var MATES = 3;
  // the point each seat's bolts and numbers land on (across the boss's picture, up it in its heights): never one spot for all
  var AIM = [{ u: 0.5, y: 0.34 }, { u: -0.5, y: 0.44 }, { u: 0.05, y: 0.56 }];
  // a spell: six frames in CAST seconds, the bolt leaves at frame RELEASE and flies FLY seconds; one every GAP seconds
  var CAST = 0.6, RELEASE = 3, FLY = 0.32, GAP = 1.35;
  var COL = [0xffd27a, 0x9fd8ff, 0xc9a2ff], CSS_REAL = '#ffe08a', CSS_VIRT = '#bfe6ff';
  // the field the mates keep to (검토 R9, measured at iPhone 393×852·375×667 and Galaxy 412×915·360×780): clear of the
  // buttons down the right side and of the quest line and skill row at the bottom (o.box(): main's for the screen in use)
  var BOX = { x0: -2.2, x1: 1.45, z0: -3.0, z1: 1.7 };

  function wbMatePlaces(n) {
    n = Math.max(0, Math.min(MATES, Math.floor(+n) || 0));
    return SEATS.slice(0, n).map(function (p) { return { dx: p.dx, dz: p.dz }; });
  }
  function wbMateBeat(dmg, sec, dt) { return dmg > 0 && sec > 0 && dt > 0 ? dmg * dt / sec : 0; }
  function wbVirtBeat(myDps, plain30, seatsFree) {
    if (!(seatsFree > 0) || !(myDps > 0) || !(plain30 > 0)) return 0;
    return Math.min(myDps, plain30 * SLACK / SEC) * VIRT_MUL;
  }
  // 모두의 체력: what the server said was left, less my run and the 원정대 shown (neither is sent yet); a beaten boss is 0
  // (the server can answer killed with left > 0 after a later player's share grew the health)
  function wbHpPct(wb, mine, virt, killed) {
    if (killed || (wb && wb.killed)) return 0;
    if (!wb || !(wb.hp > 0) || typeof wb.left !== 'number' || !isFinite(wb.left)) return null;
    return Math.max(0, Math.min(100, (wb.left - (mine || 0) - (virt || 0)) / wb.hp * 100));
  }
  // whole numbers, a tenth below 1 % (a boss still standing never reads 0 %), like the stage boss bar (js/ui.js)
  function wbPctText(p) {
    if (p === null || p === undefined || !isFinite(p)) return '—';
    return (p >= 1 ? Math.floor(p) : p > 0 ? Math.max(0.1, Math.floor(p * 10) / 10) : 0) + '%';
  }
  function wbVirtMates(day, n) {
    var h = 0, i, out = []; day = String(day || '');
    for (i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) % 100003;
    for (i = 0; i < n && i < VIRT_NAMES.length; i++) out.push({ nick: VIRT_NAMES[(h + i) % VIRT_NAMES.length], cos: VIRT_COS[(h + i) % VIRT_COS.length], virt: true });
    return out;
  }
  // a 원정대 name tag always says 원정대 (설계 2장: never looks like a real person)
  function wbMateName(m) {
    var n = String((m && m.nick) || '').trim() || '냥법사';
    return m && m.virt && n.indexOf('원정대 ') !== 0 ? '원정대 ' + n : n;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // the name tag: a small canvas (dark pill, the game's Jua letters), gold for a real player, sky blue for 원정대
  function canvasLabel(text, virt) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas'), g = c.getContext('2d'), F = '400 34px Jua, sans-serif';
    g.font = F; var w = Math.min(512, Math.ceil(g.measureText(text).width) + 30), H = 50;
    c.width = w; c.height = H; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle';
    var r = H / 2; g.fillStyle = 'rgba(20,12,40,0.72)';
    g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, H); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); g.fill();
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#2a1030'; g.strokeText(text, w / 2, H / 2 + 1);
    g.fillStyle = virt ? CSS_VIRT : CSS_REAL; g.fillText(text, w / 2, H / 2 + 1);
    return c;
  }

  function createWbMates(o) {
    o = o || {};
    var sc = o.sc, T = o.T, vfx = o.vfx || null, friend = !!o.friend;
    var frames = o.frames || (root && root.CW && root.CW.HERO_FRAMES) || {};
    var artOf = o.artOf || function (cos) {
      var W = isNode ? require('./wboss.js') : root.CW;
      return W && W.wbMateArt ? W.wbMateArt(cos, friend, frames) : 'hero';
    };
    var fmt = o.fmt || (root && root.CW && root.CW.fmt) || function (n) { return String(Math.round(n)); };
    var label = o.label || canvasLabel, load = o.loadFrames;
    // 발열 (2026-12-03 측정: 동료 셋이 그리기 호출 ~9번을 더함): 낮은 품질에서는 두 명만
    var most = o.max || function () { return sc && sc.getQuality && sc.getQuality() === 'low' ? 2 : MATES; };
    var list = [], sheets = {}, key = '', gen = 0;
    // where the mates stand: round this spot of my wizard — moved only when it has walked off (or a mate is too near it)
    var anchor = { on: false, x: 0, z: 0 };
    var spot = [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }];
    // kept and reused: no new objects a frame (a bolt or a number at most every GAP seconds a mate)
    var from = { x: 0, y: 0, z: 0 }, vel = { x: 0, y: 0, z: 0 }, at = { x: 0, y: 0, z: 0 };
    var bolt = { sys: 'add', pos: from, vel: vel, frame: 'streak', color: 0xffffff, size: [0.3, 0.22], stretch: 0.13, life: FLY, ease: 0, fadeOut: 0.85, rot: 0 };
    var flash = { sys: 'add', pos: at, frame: 'glow', color: 0xffffff, size: [0.55, 0.15], life: 0.2, ease: 1, fadeOut: 0.3 };

    // side spell frames of a look, else its first walk frame, else the plain wizard's spell frames
    function sheetOf(art) {
      var v = frames[art] && frames[art]['2'];
      if (v && v.cast) return { L: v.cast, n: v.cast.n || 1 };
      if (v && v.walk) return { L: v.walk, n: 1 };
      var h = frames.hero && frames.hero['2'];
      return h && h.cast ? { L: h.cast, n: h.cast.n || 1 } : null;
    }
    // one texture a sheet, shared by the mates who wear the same look; let go in hide() (a sheet still on its way when the
    // mates are hidden is let go as soon as it comes)
    function sheetTex(pic) {
      var s = sheets[pic];
      if (s) return s.p;
      s = sheets[pic] = { tex: null, dead: false, p: null };
      s.p = Promise.resolve(load ? load(pic) : null).then(function (img) {
        if (!img) return null;
        var t = new T.Texture(img); t.needsUpdate = true; t.minFilter = T.LinearMipmapLinearFilter; if (T.sRGBEncoding) t.encoding = T.sRGBEncoding;
        if (s.dead) { t.dispose(); return null; }
        s.tex = t; return t;
      }, function () { return null; });
      return s.p;
    }
    function keyOf(mates) { return mates.map(function (m) { return (m && m.virt ? 'v' : 'r') + '|' + (m && m.nick) + '|' + (m && m.cos); }).join('/'); }

    function show(mates) {
      mates = (Array.isArray(mates) ? mates : []).filter(Boolean).slice(0, Math.min(MATES, most()));
      var k = keyOf(mates);
      if (k === key && list.length === mates.length) {   // the same mates (a fresh state answer): only their runs
        mates.forEach(function (m, i) { if (!list[i].virt) list[i].dmg = Math.max(0, +m.dmg || 0); });
        return;
      }
      // the sheets still worn are kept (the same looks back in another order: no texture let go and sent to the GPU again)
      var keep = {};
      mates.forEach(function (m) { var S0 = sheetOf(artOf(m.cos)); if (S0) keep[S0.L.pic] = 1; });
      clear(keep); key = k;
      var my = gen, places = wbMatePlaces(mates.length);
      mates.forEach(function (m, i) {
        var S = sheetOf(artOf(m.cos)), virt = !!m.virt;
        var mate = { name: wbMateName(m), virt: virt, dmg: virt ? 0 : Math.max(0, +m.dmg || 0), p: places[i], seat: i, aim: AIM[i % AIM.length], shot: 0, h: null, S: S,
          x: NaN, z: 0, face: 0, cast: -1, fired: false, shotT: 0.6 + i * 0.43, gapT: GAP + i * 0.07, acc: 0, fly: 0, flyAmt: 0, hx: 0, hy: 0, hz: 0,
          col: COL[i % COL.length], css: virt ? CSS_VIRT : CSS_REAL };
        list.push(mate);
        if (!S || !sc || !sc.addMate) return;
        sheetTex(S.L.pic).then(function (tex) {
          if (my !== gen || !tex) return;
          mate.h = sc.addMate(tex, S.L, { label: label(mate.name, virt), scale: 0.9 });
          if (isFinite(mate.x)) mate.h.setPos(mate.x, mate.z);
          mate.h.setFrame(0);
        });
      });
    }

    function clear(keep) {
      gen++; key = ''; anchor.on = false;
      list.forEach(function (m) { if (m.h) m.h.remove(); m.h = null; });
      list = [];
      Object.keys(sheets).forEach(function (pic) {
        if (keep && keep[pic]) return;
        var s = sheets[pic]; s.dead = true; if (s.tex) { s.tex.dispose(); s.tex = null; }
        delete sheets[pic];
      });
    }
    function hide() { clear(null); }

    function fire(m, boss) {
      var h = boss.h > 0 ? boss.h : 2.4, k = Math.min(1, h / 3.3), j = (m.shot++ % 2 ? 1 : -1) * 0.1;
      from.x = m.x + 0.22 * m.face; from.y = 0.72; from.z = m.z - 0.3;
      // this seat's own point on the boss's picture (it leans back), a little to one side and the other shot by shot
      // aimY (main): sideways 세로처럼 the boss stands just under the 「n/30」 stage text, so the numbers rise from lower on it (수정 C5)
      var u = (m.aim.u + j) * k, y = (m.aim.y + j * 0.3) * (o.aimY ? o.aimY() : 1), lean = h * y * 0.6;
      m.hx = boss.x + R.x * u + F.x * lean; m.hy = h * y; m.hz = boss.z + R.z * u + F.z * lean;
      vel.x = (m.hx - from.x) / FLY; vel.y = (m.hy - from.y) / FLY; vel.z = (m.hz - from.z) / FLY;
      if (vfx) { bolt.color = m.col; vfx.emit(bolt); }
      m.fly = FLY; m.flyAmt = m.acc; m.acc = 0;
    }
    function land(m) {
      at.x = m.hx; at.y = m.hy; at.z = m.hz;
      if (vfx) { flash.color = m.col; vfx.emit(flash); }
      if (m.flyAmt >= 1 && sc && sc.damageText) sc.damageText(at, '<small>' + esc(m.name) + '</small>' + esc(fmt(m.flyAmt)), 0, m.css);
      var shown = m.virt ? m.flyAmt : 0; m.flyAmt = 0;
      return shown;
    }

    // the screen's right (R) and the way away from the camera (F) on the field, for the camera's usual turn (sideways 옆에서 it
    // is turned a quarter) — js/scene.js scrX · bbPt
    var R = { x: 1, z: 0 }, F = { x: 0, z: -1 };
    function axes() { var y = sc && sc.homeYaw ? sc.homeYaw() : 0, c = Math.cos(y), s = Math.sin(y); R.x = c; R.z = -s; F.x = -s; F.z = -c; }
    function inBox(x, z, B) { return x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1; }
    // the seats for this spot of my wizard: the first ones inside the box, shared out so that the mates walk the least in all
    // (every way of sharing n ≤ 3 seats is tried: nobody walks across the others to a seat on the far side)
    function seatUp(B) {
      var n = list.length, got = [], used = {}, i, pass;
      for (i = 0; i < SEATS.length && got.length < n; i++) {
        var q = SEATS[i], x = anchor.x + R.x * q.dx + F.x * q.dz, z = anchor.z + R.z * q.dx + F.z * q.dz;
        if (inBox(x, z, B)) { got.push({ x: x, z: z }); used[i] = 1; }
      }
      // too little room (a corner or the front edge of a short screen, or 가로 옆에서 where the field's back is cut off under the
      // band): the seats not taken yet, kept inside, the side ones first (수정 C2) — never a seat already chosen, nor one that
      // lands within 1.1 of a chosen one (수정 C1: two mates on one spot, their name tags one on the other); only if nothing else
      // is left, such a spot anyway
      for (pass = 0; pass < 2; pass++) {
        for (i = 0; got.length < n && i < SEATS.length; i++) {
          if (used[i]) continue;
          var r = SEATS[i], px = Math.max(B.x0, Math.min(B.x1, anchor.x + R.x * r.dx + F.x * r.dz)), pz = Math.max(B.z0, Math.min(B.z1, anchor.z + R.z * r.dx + F.z * r.dz)), clash = false;
          for (var g = 0; g < got.length; g++) if (Math.hypot(got[g].x - px, got[g].z - pz) < 1.1) clash = true;
          if (clash && pass === 0) continue;
          got.push({ x: px, z: pz }); used[i] = 1;
        }
      }
      var bestSum = Infinity, pick = null;
      (function share(i, sum, used) {
        if (sum >= bestSum) return;
        if (i === n) { bestSum = sum; pick = used.slice(); return; }
        var m = list[i];
        for (var k = 0; k < got.length; k++) {
          if (used.indexOf(k) >= 0) continue;
          var dx = got[k].x - m.x, dz = got[k].z - m.z, dd = isFinite(m.x) ? dx * dx + dz * dz : k;   // a new mate: the seats in order
          used.push(k); share(i + 1, sum + dd, used); used.pop();
        }
      })(0, 0, []);
      for (i = 0; i < n; i++) { spot[i].x = got[pick[i]].x; spot[i].z = got[pick[i]].z; }
    }

    // boss: { x, z, h } (null: no boss — nothing is fired); myDps, plain30: for the 원정대 share. → 원정대 damage shown this tick
    function tick(dt, boss, myDps, plain30) {
      if (!list.length || !(dt > 0)) return 0;
      var H = sc.heroPos ? sc.heroPos() : sc.heroState(), B = (o.box && o.box()) || BOX;   // main gives the box for this screen
      // the seats move with my wizard only once it has walked off (or too near a mate) — not with every step it takes
      var ax = H.x - anchor.x, az = H.z - anchor.z, near = false, j;
      for (j = 0; j < list.length; j++) { var ox = list[j].x - H.x, oz = list[j].z - H.z; if (ox * ox + oz * oz < 0.6) near = true; }
      if (!anchor.on || ax * ax + az * az > 0.36 || near) { anchor.on = true; anchor.x = H.x; anchor.z = H.z; axes(); seatUp(B); }
      var free = 0, out = 0, i;
      for (i = 0; i < list.length; i++) if (list[i].virt) free++;
      for (i = 0; i < list.length; i++) {
        var m = list[i], tx = spot[i].x, tz = spot[i].z;
        if (!isFinite(m.x)) { m.x = tx; m.z = tz; } else { var k = Math.min(1, dt * 3.5); m.x += (tx - m.x) * k; m.z += (tz - m.z) * k; }
        // what this mate shows over the fight
        m.acc += m.virt ? wbVirtBeat(myDps, plain30, free) * dt : wbMateBeat(m.dmg, SEC, dt);
        var idx = 0;
        if (m.h && boss) {
          m.shotT -= dt;
          if (m.cast < 0 && m.shotT <= 0) { m.cast = 0; m.fired = false; m.shotT = m.gapT; }
          if (m.cast >= 0) {
            m.cast += dt;
            idx = Math.min(m.S.n - 1, Math.floor(m.cast / CAST * m.S.n));
            if (!m.fired && idx >= Math.min(RELEASE, m.S.n - 1)) { m.fired = true; fire(m, boss); }
            if (m.cast >= CAST) { m.cast = -1; idx = 0; }
          }
        }
        if (m.fly > 0) { m.fly -= dt; if (m.fly <= 0) out += land(m); }
        if (m.h) {
          var f = boss ? (sc.scrX(boss.x - m.x, boss.z - m.z) >= 0 ? 1 : -1) : (m.face || 1);
          if (f !== m.face) { m.face = f; m.h.setFace(f); }
          m.h.setPos(m.x, m.z); m.h.setFrame(idx);
        }
      }
      return out;
    }
    return { show: show, tick: tick, hide: hide, count: function () { return list.length; } };
  }

  return { wbMatePlaces: wbMatePlaces, wbMateBeat: wbMateBeat, wbVirtBeat: wbVirtBeat, wbHpPct: wbHpPct, wbPctText: wbPctText,
    wbVirtMates: wbVirtMates, wbMateName: wbMateName, createWbMates: createWbMates };
});
