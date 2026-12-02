// 랭킹 기록 보내기 (2026-12-02, 형: 무한의 탑 주간 순위 — 방법 B, 형꺼만). Every tower floor won (and every 바로 깨기)
// goes into a queue on the phone (cw-rank-q) and is sent to the Edge Function rank in the background, in order, 50 at
// a time: the fight never waits for the network, and with no network the queue simply waits (30초, 1분, … 10분).
// The server answers how many it took and its best floor; floors it already has (another device) leave the queue.
// friend · noid · ops · suspended: this account is not on the boards — the queue empties and nothing more is kept.
// The queue is kept per login (cw-rank-q:<id>): floors won under one id never go out with another (남긴 것 5); each
// record carries a number n so the ones the server took leave exactly, even if the queue was cut meanwhile.
//   createRankSync({ enabled, store, fetch, now, later, sync (player-sync: authed()), who, build })
//     → { add(rec), flush({ keepalive }) → Promise, board(kind, week) → Promise<answer | { code: 'off'|'net'|'noauth' }>, size() }
// enabled: !CW.FRIEND on the real site (js/main.js); who: the login id ('' = none, js/login-gate.js); keepalive: the send
// made as the app goes away (the browser finishes it after the page is hidden).
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function () {
  var URL = 'https://ifqlrmenlyzmxojwspya.supabase.co/functions/v1/rank';
  var ANON = 'sb_publishable_SOyPUpNNkACwLWJbUX-H_A_p-Y-Iwbe';
  var KEY = 'cw-rank-q', MAX = 1000, BATCH = 50, WAIT0 = 30000, WAIT_MAX = 600000, TIMEOUT = 20000;
  var STOP = { friend: 1, noid: 1, ops: 1, suspended: 1 };

  function createRankSync(o) {
    o = o || {};
    var store = o.store || null, now = o.now || function () { return Date.now(); };
    var later = o.later || function (fn, ms) { return setTimeout(fn, ms); };
    var stopped = false, busy = null, waitUntil = 0, backoff = 0, timer = null;
    function on() { return !!o.enabled && !!o.fetch && !stopped; }
    function who() { try { var w = o.who && o.who(); return typeof w === 'string' ? w : ''; } catch (e) { return ''; } }
    function idOk() { return !!who(); }
    function keyOf(id) { return KEY + ':' + id; }
    function read(key) { try { var a = JSON.parse((store && store.getItem(key || keyOf(who()))) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function write(a, key) { try { if (!store) return; key = key || keyOf(who()); if (a.length) store.setItem(key, JSON.stringify(a)); else store.removeItem(key); } catch (e) { /* full or blocked */ } }
    function size() { return idOk() ? read().length : 0; }
    function add(rec) {
      try {
        if (!on() || !idOk() || !rec) return;
        var q = read(), last = q.length ? q[q.length - 1].n : 0;
        q.push({ k: rec.k, from: rec.from, to: rec.to, ms: rec.ms, n: (typeof last === 'number' && isFinite(last) ? last : q.length) + 1 });
        if (q.length > MAX) q = q.slice(q.length - MAX);
        write(q);
        if (!timer) timer = later(function () { timer = null; flush(); }, 1000);
      } catch (e) { /* the climb goes on */ }
    }
    function post(body, keepalive) {
      return Promise.resolve(o.sync && o.sync.authed ? o.sync.authed() : null).then(function (auth) {
        if (!auth || !auth.access) return { code: 'noauth' };
        var opts = { method: 'POST', headers: { 'content-type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + auth.access }, body: JSON.stringify(body) }, id = null;
        if (keepalive) opts.keepalive = true;
        if (typeof AbortController !== 'undefined') { var ac = new AbortController(); opts.signal = ac.signal; id = setTimeout(function () { ac.abort(); }, TIMEOUT); }
        return Promise.resolve().then(function () { return o.fetch(URL, opts); }).then(function (res) {
          if (id) clearTimeout(id);
          return res.json().then(function (j) { j = j && typeof j === 'object' ? j : {}; if (!j.code) j.code = res.ok ? 'ok' : 'net'; return j; }, function () { return { code: 'net' }; });
        }, function () { if (id) clearTimeout(id); return { code: 'net' }; });
      }, function () { return { code: 'noauth' }; });
    }
    function step(keepalive) {
      var key = keyOf(who()), part = read(key).slice(0, BATCH);
      if (!part.length) return Promise.resolve({ code: 'empty' });
      var recs = part.map(function (r) { return { k: r.k, from: r.from, to: r.to, ms: r.ms }; });
      return post({ act: 'rec', recs: recs, sent: now(), build: o.build }, keepalive).then(function (j) {
        var code = j.code;
        if (code === 'ok' || code === 'bad') {
          // the ones the server took (and a bad one, which it never will) leave — by their number, as add() may have put
          // more at the end and cut the oldest meanwhile
          var drop = Math.max(0, Math.min(part.length, (j.done | 0) + (code === 'bad' ? 1 : 0)));
          var upTo = drop ? part[drop - 1].n : -Infinity;
          var rest = read(key).filter(function (r) { return !(r.n <= upTo); });
          if (typeof j.best === 'number') rest = rest.filter(function (r) { return r.to > j.best; });
          write(rest, key); backoff = 0; waitUntil = 0;
          return rest.length && drop > 0 ? step(keepalive) : { code: code };
        }
        if (STOP[code]) { stopped = true; write([], key); return { code: code }; }
        // no network, a busy server, 서버 점검, no login yet: try again later
        backoff = backoff ? Math.min(WAIT_MAX, backoff * 2) : WAIT0;
        waitUntil = now() + backoff;
        return { code: code || 'net', wait: backoff };
      });
    }
    function flush(how) {
      if (busy) return busy;
      if (!on() || !idOk()) return Promise.resolve({ skip: 'off' });
      if (now() < waitUntil) return Promise.resolve({ skip: 'wait' });
      busy = step(!!(how && how.keepalive)).then(function (r) { busy = null; return r; }, function () { busy = null; return { code: 'net' }; });
      return busy;
    }
    // the boards (js/rank-ui.js): no id needed to look
    function board(kind, week) {
      if (!o.enabled || !o.fetch) return Promise.resolve({ code: 'off' });
      return post({ act: 'board', board: kind, week: week || 'this', build: o.build });
    }
    return { add: add, flush: flush, board: board, size: size };
  }
  return { createRankSync: createRankSync, RANK_URL: URL };
});
