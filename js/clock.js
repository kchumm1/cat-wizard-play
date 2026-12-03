// 믿을 수 있는 시계 (2026-12-03, 공개 전 막힘 3 — 형: 막힘 4개 고쳐). 폰 시계를 앞당기거나 되돌리면 던전 입장권·미션·7일 다이아·
// 오프라인 보상을 다시 받던 것: 게임 안의 Date.now()를 사이트 서버 시계(HTTP Date 헤더, 서비스 워커는 HEAD를 안 건드림)에 맞춘다.
// 정직한 폰은 차이가 1초 안이라 아무것도 안 바뀜(2초 안 차이는 그대로 둠). 마지막으로 맞춘 차이는 기억해서 다음에 켤 때 바로 씀.
// 맞추기 전·인터넷 없을 때는 synced()가 거짓 — 시간이 곧 보상인 것(rewardNow)은 마지막 저장 시각에서 멈추고, 오프라인 보상은
// 맞춘 뒤에만 준다 (js/main.js giveOffline). 저장 시각도 맞췄을 때만 씀 (js/state.js setSeenClock).
//   clockOffset(dateHeader, sentAt, gotAt)  서버 시계 - 폰 시계 (ms) | null
//   createClock({ realNow, fetch, url, store })  → { now, sync() → Promise<bool>, synced, drop, offset }
//   rewardNow(clock, state)  시간이 보상인 것의 지금
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var KEY = 'cw-clock', KEEP = 2000, FAR = 400 * 864e5;
  // the header has whole seconds: the server's time was somewhere in that second (+0.5 s), at about the middle of the request
  function clockOffset(header, sentAt, gotAt) {
    var t = header ? Date.parse(header) : NaN;
    if (!isFinite(t) || !isFinite(sentAt) || !isFinite(gotAt)) return null;
    return Math.round(t + 500 - (sentAt + gotAt) / 2);
  }
  function createClock(o) {
    o = o || {};
    var realNow = o.realNow || function () { return Date.now(); }, store = o.store || null;
    var off = 0, ok = false, busy = null;
    try { var v = store ? Number(store.getItem(KEY)) : NaN; if (isFinite(v) && Math.abs(v) < FAR) off = v; } catch (e) { /* no storage */ }
    function now() { return realNow() + off; }
    function sync() {
      if (busy) return busy;
      if (typeof o.fetch !== 'function') return Promise.resolve(false);
      var t0 = realNow();
      busy = Promise.resolve().then(function () { return o.fetch(o.url ? o.url() : '', { method: 'HEAD', cache: 'no-store' }); }).then(function (r) {
        var x = clockOffset(r && r.headers && r.headers.get('date'), t0, realNow());
        busy = null;
        if (x === null || Math.abs(x) >= FAR) return false;
        if (Math.abs(x - off) >= KEEP) { off = x; try { if (store) store.setItem(KEY, String(off)); } catch (e) { /* full */ } }
        ok = true;
        return true;
      }, function () { busy = null; return false; });
      return busy;
    }
    return { now: now, sync: sync, synced: function () { return ok; }, drop: function () { ok = false; }, offset: function () { return off; } };
  }
  function rewardNow(clock, state) {
    if (clock.synced()) return clock.now();
    var seen = state && state.lastSeen;
    return typeof seen === 'number' && isFinite(seen) && seen > 0 ? seen : clock.now();
  }
  // the game page: every Date.now() of the game goes through the site's clock from here on (the page's first game script)
  var isNode = typeof module !== 'undefined' && module.exports;
  if (!isNode && root.document && !root.CW_CLOCK) {
    var nativeNow = Date.now.bind(Date), store = null;
    try { store = root.localStorage; } catch (e) { /* blocked */ }
    var clock = createClock({ realNow: nativeNow, store: store, fetch: root.fetch ? root.fetch.bind(root) : null, url: function () { return root.location.href.split('#')[0]; } });
    root.CW_CLOCK = clock;
    Date.now = clock.now;
  }
  return { clockOffset: clockOffset, createClock: createClock, rewardNow: rewardNow };
});
