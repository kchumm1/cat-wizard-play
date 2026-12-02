// 겨울 이벤트 「눈꽃 축제」 (2026-12-02, 형: 이벤트에서만 하는 것 — 보스 + 상점, 한정 펫·코스튬 둘 다, 더 세게 밸런스 맞게).
// spec docs/superpowers/specs/2026-12-02-winter-event-design.md. Rules only, run by both the server (js/wallet-actions.js
// winterRun · winterSweep · winterBuy) and the phone; js/winter-ui.js draws them, js/main.js runs the boss fight.
//   state.winterEvent = { snow, day, used, best, got, bought: { <shop id>: n } }   ← the server's (js/wallet-fields.js)
// Days are Korean days worked out from the time given (now + 9h), so the server (UTC) and the phone agree.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function mod(file) { return isNode ? require(file) : root.CW; }
  // pets live on the phone only: the server has no pets.js (like economy.js dep('pets')) → null there
  function petsMod() { if (isNode) { try { return require('./pets.js'); } catch (e) { return null; } } return root.CW && root.CW.petAdd ? root.CW : null; }
  var DAY = 24 * 3600e3;

  // ---------- 설정표 (형이 바꿀 수 있게 여기 한 곳에) ----------
  // start: 보스·상점이 열리는 날. bossDays 19 → 12/25까지, shopDays 22 → 상점만 12/28까지.
  // 보스: 하루 tickets번, 단계 × snowPerLv 눈송이(단계 상한 lvCap). 단계 체력은 싸움을 시작할 때의 내 보스 피해 30초치(plain)에
  // 맞춤: k단계 체력 = plain × lvGrowth^(k − lvPlain + 0.5) → 계산상 맨몸 피해면 lvPlain단계(실제 싸움은 약 85%라 한 단계 아래),
  // 물약·순록 버프·폭주로 끌어올린 만큼 더. (2026-12-02 dev/winter-balance.cjs: 진행 체력·지역 보스 체력 기준은 진행·난이도마다
  // 10억 배씩 벌어져 공평하지 않아서 — 형 저장은 0단계, 6차 시뮬은 20단계였음)
  var WINTER_EVENT = {
    id: 'winter1', start: '2026-12-07', bossDays: 19, shopDays: 22, tickets: 3, lvCap: 20, snowPerLv: 5,
    lvGrowth: 1.12, lvPlain: 14,
    shop: [
      { id: 'cos', costume: 'winterNoel', price: 2000, max: 1 },
      { id: 'pet', pet: 'reindeer', price: 1500, max: 1 },
      { id: 'frag', petFrag: 'reindeer', price: 80, max: 10, need: 'pet' },
      { id: 'gems', give: { gems: 100 }, price: 60, max: 20 },
      { id: 'pulls', give: { pulls: 10 }, price: 120, max: 5 },
      { id: 'rune', give: { runeStone: 1000 }, price: 40, max: 20 },
      { id: 'sigil', give: { sigilStone: 1000 }, price: 40, max: 20 },
      { id: 'mana', give: { mana: 20000 }, price: 30, max: 30 }
    ]
  };
  var W = WINTER_EVENT;

  // ---------- 날짜 ----------
  function weDay(now) { return new Date(now + 9 * 3600e3).toISOString().slice(0, 10); }
  function startMs() { return Date.parse(W.start + 'T00:00:00+09:00'); }
  function weIndex(now) { return Math.floor((now - startMs()) / DAY); }
  function weOn(now) { var i = weIndex(now); return i >= 0 && i < W.bossDays; }
  function weShopOn(now) { var i = weIndex(now); return i >= 0 && i < W.shopDays; }
  function weEnd() { return weDay(startMs() + (W.bossDays - 1) * DAY); }
  function weShopEnd() { return weDay(startMs() + (W.shopDays - 1) * DAY); }

  // ---------- 저장 칸 ----------
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function whole(v) { v = Math.floor(Number(v)); return isFinite(v) && v > 0 ? v : 0; }
  function weBox(state) {
    var b = obj(state.winterEvent) ? state.winterEvent : (state.winterEvent = {});
    b.snow = whole(b.snow); b.used = whole(b.used); b.best = Math.min(W.lvCap, whole(b.best)); b.got = whole(b.got);
    if (typeof b.day !== 'string') b.day = '';
    if (!obj(b.bought)) b.bought = {};
    for (var k in b.bought) b.bought[k] = whole(b.bought[k]);
    return b;
  }
  function itemById(id) { for (var i = 0; i < W.shop.length; i++) if (W.shop[i].id === id) return W.shop[i]; return null; }

  // ---------- 보스 ----------
  function weTicketsLeft(state, now) { var b = weBox(state); return Math.max(0, W.tickets - (b.day === weDay(now) ? b.used : 0)); }
  function useTicket(b, now) { var d = weDay(now); if (b.day !== d) { b.day = d; b.used = 0; } b.used += 1; }
  // 맨몸 보스 피해 30초치: 켜져 있는 물약은 빼고 잼 (economy.stats는 물약을 넣음 — 검토 #1, 2026-12-02). 펫 버프는 js/main.js가
  // stats 뒤에 곱하므로 원래 빠짐. 그래서 물약·순록 버프를 켜고 싸운 판이 그만큼 단계가 오름.
  function wePlain(state) {
    var E = mod('./economy.js'), bare = Object.assign({}, state, { alch: Object.assign({}, state.alch || {}, { until: {} }) });
    return E.bossDps(bare, E.stats(bare)) * 30;
  }
  // plain: 싸움을 시작할 때 잰 값 (js/main.js dun.plain) — 없으면 지금 잼
  function weBossHp(state, lv, plain) { var p = plain === undefined ? wePlain(state) : plain; return p > 0 ? p * Math.pow(W.lvGrowth, lv - W.lvPlain + 0.5) : Infinity; }
  function weLevel(state, dmg, plain) { var p = plain === undefined ? wePlain(state) : plain, L = 0; while (L < W.lvCap && dmg >= weBossHp(state, L, p)) L++; return L; }
  // what one run brings: level × snowPerLv, cut so the whole taken never passes tickets × lvCap × snowPerLv a day so far —
  // the server cannot replay a 30-second fight, so a phone that lies still gets no more than an honest best day
  function grant(b, now, lv) {
    var cap = W.tickets * W.lvCap * W.snowPerLv * (weIndex(now) + 1);
    var snow = Math.min(lv * W.snowPerLv, Math.max(0, cap - b.got));
    b.snow += snow; b.got += snow; b.best = Math.max(b.best, lv);
    return { ok: true, snow: snow, level: lv };
  }
  function weRun(state, now, level) {
    if (!weOn(now)) return { ok: false, code: 'over' };
    if (!(typeof level === 'number' && Number.isInteger(level) && level >= 0)) return { ok: false, code: 'nope' };
    if (weTicketsLeft(state, now) < 1) return { ok: false, code: 'ticket' };
    var b = weBox(state); useTicket(b, now);
    return grant(b, now, Math.min(level, W.lvCap));
  }
  function weSweep(state, now) {
    if (!weOn(now)) return { ok: false, code: 'over' };
    var b = weBox(state); if (!b.best) return { ok: false, code: 'nope' };
    if (weTicketsLeft(state, now) < 1) return { ok: false, code: 'ticket' };
    useTicket(b, now);
    return grant(b, now, b.best);
  }

  // ---------- 상점 ----------
  // why an item cannot be bought now ('' when it can)
  function whyNot(state, b, x, now) {
    if (!weShopOn(now)) return 'over';
    if ((b.bought[x.id] || 0) >= x.max) return 'sold';
    if (x.costume && state.costume && state.costume.owned && state.costume.owned[x.costume]) return 'have';
    if (x.need && !(b.bought[x.need] > 0)) return 'nopet';
    if (b.snow < x.price) return 'snow';
    return '';
  }
  // pets: undefined → found here (phone: the game's pets; server: none), null → leave the pet fields alone (tests)
  function weBuy(state, now, id, rng, spill, pets) {
    if (!weShopOn(now)) return { ok: false, code: 'over' };
    var x = itemById(id); if (!x) return { ok: false, code: 'nope' };
    var b = weBox(state), why = whyNot(state, b, x, now); if (why) return { ok: false, code: why };
    b.snow -= x.price; b.bought[x.id] = (b.bought[x.id] || 0) + 1;
    var got = null;
    if (x.costume) {
      if (!obj(state.costume)) state.costume = { owned: {}, wear: 'basic' };
      if (!obj(state.costume.owned)) state.costume.owned = {};
      state.costume.owned[x.costume] = 1;
    }
    if (x.pet || x.petFrag) {
      var P = pets === undefined ? petsMod() : pets;
      if (P && P.petAdd) got = P.petAdd(state, x.pet || x.petFrag, now);
    }
    if (x.give) got = mod('./packs.js').giveApply(state, x.give, rng, now, spill);
    return { ok: true, item: x.id, give: x.give || null, got: got };
  }

  // ---------- 화면이 읽는 값 ----------
  function weView(state, now, friend) {
    var b = weBox(state), on = weOn(now), shopOn = weShopOn(now), tickets = on ? weTicketsLeft(state, now) : 0;
    var shop = W.shop.map(function (x) {
      var why = whyNot(state, b, x, now);
      return { id: x.id, price: x.price, max: x.max, left: Math.max(0, x.max - (b.bought[x.id] || 0)), can: !why, why: why,
        costume: x.costume || null, pet: x.pet || null, petFrag: x.petFrag || null, give: x.give || null };
    });
    return { on: on, shopOn: shopOn, day: weDay(now), idx: weIndex(now), start: W.start, end: weEnd(), shopEnd: weShopEnd(), snow: b.snow,
      tickets: tickets, maxTickets: W.tickets, best: b.best, lvCap: W.lvCap, snowPerLv: W.snowPerLv, shop: shop, friend: !!friend,
      dot: on && tickets > 0 };
  }

  return { WINTER_EVENT: WINTER_EVENT, weDay: weDay, weIndex: weIndex, weOn: weOn, weShopOn: weShopOn, weEnd: weEnd, weShopEnd: weShopEnd,
    weBox: weBox, weTicketsLeft: weTicketsLeft, wePlain: wePlain, weBossHp: weBossHp, weLevel: weLevel, weRun: weRun, weSweep: weSweep, weBuy: weBuy, weView: weView };
});
