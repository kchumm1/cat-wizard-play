(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var DATA = (isNode ? require('./data.js') : root.CW).DATA;
  var econ = isNode ? require('./economy.js') : root.CW;
  var lvl = isNode ? require('./level.js') : root.CW;
  var KEY = 'cw-save';

  function newState() {
    return {
      version: 2, nick: '', stage: 0, best: -1, kills: 0, tier: 1, farming: false, bossTry: false, diff: 0, diffUnlocked: 0, diffBest: {}, level: 1, xp: 0,
      gold: 0, gems: DATA.balance.startGems,
      up: { atk: 0, speed: 0, crit: 0, critDmg: 0, gold: 0, mastery: 0, criticalCrit: 0, criticalDmg: 0, superCrit: 0, ultraCrit: 0, hyperCrit: 0, megaCrit: 0, megaDmg: 0, ultimateCrit: 0, ultimateDmg: 0, alphaCrit: 0, alphaDmg: 0,
        superDmg: 0, ultraDmg: 0, hyperDmg: 0, omegaCrit: 0, omegaDmg: 0, eternalCrit: 0, eternalDmg: 0, genesisCrit: 0, genesisDmg: 0,
        catEye: 0, manaBurst: 0, resonance: 0, rift: 0, arcane: 0, judge: 0, origin: 0, haste: 0, doomClaw: 0, elemRule: 0 },
      slots: ['starShot', 'magicClaw', 'furBomb', 'sparkRing'], skillLv: {}, relics: {}, preset: 0, presets: [null, null, null],
      costume: { owned: { basic: 1 }, wear: 'basic' },
      talents: {}, marks: {}, rank: 0, circle: 0, mana: 0, runes: {}, runeGrade: {}, runeStone: 0, runeDust: 0, sigilDust: 0, awakenShard: 0, packs: {}, dailyGems: { left: 0, last: '' }, sigil: { items: [], seq: 0, sets: [[], [], []], aw: [null, null], cur: 0, lv: 0, stone: 0 }, alch: { brews: 0, until: {} }, codex: {}, dungeon: { day: '', used: {}, best: {}, bonus: {} },
      divine: { staff: { lv: 0, star: 0 }, robe: { lv: 0, star: 0 }, charm: { lv: 0, star: 0 }, shards: 0 },
      inv: [], bag: {}, equip: { hat: null, staff: null, robe: null, belt: null, necklace: null, ear: null, ring: null },
      pulls: 0, pity: 0, uidSeq: 0, firstBuy: {}, firstClear: {}, dex: {},
      settings: { sound: true, pixel: false, quality: 'auto', autoBoss: true, shake: true, dmgSize: 60, dmgAlpha: 85, fpsCap: 60 },
      goldScale2: 0,
      lastSeen: Date.now()
    };
  }
  function fill(base, saved) {
    for (var k in base) {
      if (!(k in saved)) saved[k] = base[k];
      else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && saved[k] && typeof saved[k] === 'object') fill(base[k], saved[k]);
    }
    return saved;
  }
  // 저장 시각 (2026-12-03, 공개 전 막힘 3): the game page writes it only while its clock agrees with the site's (js/clock.js) —
  // null keeps the old one (a clock set back while offline would give more 오프라인 보상 later)
  var seenClock = null;
  function setSeenClock(fn) { seenClock = typeof fn === 'function' ? fn : null; }
  function save(state, storage) {
    try {
      if (!storage || root.CW_NOSAVE) return false;
      var t = seenClock ? seenClock() : Date.now();
      if (typeof t === 'number' && isFinite(t)) state.lastSeen = t;
      storage.setItem(KEY, JSON.stringify(state)); return true;
    } catch (e) { return false; }
  }
  // 2체인/3체인 were replaced by 약점 피해 / 폭주 피해: sigils change their stat (their value is worked out from it),
  // gear potential lines keep their roll but move to the new range (ten times the old numbers)
  function migrateChain(s) {
    var MAP = { chain2: 'weakDmg', chain3: 'surgeDmg' };
    ((s.sigil && s.sigil.items) || []).forEach(function (it) { if (MAP[it.stat]) it.stat = MAP[it.stat]; });
    var bag = s.bag || {};
    Object.keys(bag).forEach(function (k) { (bag[k] && bag[k].pot || []).forEach(function (p) { if (p.stat === 'chain2') { p.stat = 'weakDmg'; p.val = (p.val || 0) * 10; } }); });
    return s;
  }
  // the 10th job became 나무 냥법사 (2026-11-16): the phoenix skills' slots, presets and levels move to the wood skill that
  // took each one's place (the higher level when a save somehow has both)
  var WOOD = { phoenixWings: 'rootSpikes', featherRain: 'leafBlades', rebirthFlame: 'flytrap', phoenixDive: 'worldTree' };
  function migrateWood(s) {
    var to = function (id) { return WOOD[id] || id; };
    if (Array.isArray(s.slots)) s.slots = s.slots.map(to);
    if (Array.isArray(s.presets)) s.presets = s.presets.map(function (p) { return Array.isArray(p) ? p.map(to) : p; });
    var lv = s.skillLv;
    if (lv && typeof lv === 'object') Object.keys(WOOD).forEach(function (old) {
      if (!(old in lv)) return;
      lv[WOOD[old]] = Math.max(lv[WOOD[old]] || 0, lv[old] || 0); delete lv[old];
    });
    return s;
  }
  // 판 2 (2026-12-02 성장 예산표): 대미지 숫자가 10^50 → 수억으로 바뀌어, 저장에 대미지 절대값이 든 칸만 새 숫자로 —
  // 보스 기록의 전투력(자동 재도전이 비교)은 지우고(다음 판에 새로 잼), 마력 던전 최고 대미지(소탕·원정이 골렘 레벨을 셈)는
  // 지금 보스 DPS × 30초로. 진행·아이템·골드(골드 경제는 그대로)는 손대지 않음.
  // 새 판이 쓴 두 기록에는 dv(대미지 판) = DMG_VER 표시 (2026-12-02): 옛 판 화면(앱이 새 판으로 바뀌기 전)이 판 2 저장에
  // 옛 숫자로 기록을 다시 쓰면 표시가 없어지므로, 열 때마다 표시 없는 기록만 다시 잼 — 판 1 저장은 둘 다 표시가 없어 예전과 같음
  var DMG_VER = 2;
  function migrateV2(s) {
    if (s.bossResult && s.bossResult.dv !== DMG_VER) s.bossResult = null;
    var b = s.dungeon && s.dungeon.best && s.dungeon.best.mana;
    if (b && b.dv !== DMG_VER && econ.bossDps) { var d = econ.bossDps(s); b.dmg = isFinite(d) && d > 0 ? d * 30 : 0; b.dv = DMG_VER; }
    if (!(s.version >= 2)) s.version = 2;
    return s;
  }
  function load(storage) {
    try {
      if (!storage) return null;
      var raw = storage.getItem(KEY); if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || typeof obj.stage !== 'number') return null;
      return migrateV2(migrateWood(migrateChain(fill(newState(), obj))));
    } catch (e) { return null; }
  }
  // save code: the whole progress as one copy-and-paste text, to move it between phones without a server
  function b64enc(str) { return isNode ? Buffer.from(str, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(str))); }
  function b64dec(b) { return isNode ? Buffer.from(b, 'base64').toString('utf8') : decodeURIComponent(escape(atob(b))); }
  function exportCode(state) { return 'CW1:' + b64enc(JSON.stringify(state)); }
  // Forgiving: the code may arrive with words before or after it (a memo, a chat message), line breaks or spaces inside,
  // invisible characters, the URL-safe base64 letters, a missing "CW1:" or missing "=" at the end.
  function importCode(code) {
    try {
      var c = String(code || '').replace(/[\s​-‍﻿]+/g, '');
      var at = c.indexOf('CW1:'); c = at >= 0 ? c.slice(at + 4) : c;
      var m = /[A-Za-z0-9+/\-_]{40,}={0,2}/.exec(c); if (!m) return null;
      var b = m[0].replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
      while (b.length % 4) b += '=';
      var json = b64dec(b); return load({ getItem: function () { return json; } });
    } catch (e) { return null; }
  }
  function clear(storage) { try { storage && storage.removeItem(KEY); } catch (e) { } }
  function offlineReward(state, now) {
    var sec = Math.floor(((now || Date.now()) - (state.lastSeen || now)) / 1000);
    sec = Math.max(0, Math.min(DATA.balance.offlineCapSec, isFinite(sec) ? sec : 0));
    if (sec < 1) return { seconds: 0, gold: 0, gems: 0, xp: 0 };
    var gold = econ.goldPerSecond(state) * sec * DATA.balance.offlineRate;
    // no diamonds while away any more (2026-11-17): the two dusts instead (DATA.balance.dust)
    var gems = 0, dust = Math.floor(sec / 1800) * DATA.balance.dust.awayPer30 * dustScale(state), sp = dustSpecial(Math.floor(Math.max(0, state.best || 0) / 31));
    var xp = econ.killsPerSecond(state) * sec * DATA.balance.offlineRate * lvl.killXp(state) * (econ.stats(state).xpMul || 1) * DATA.balance.killPay;
    return { seconds: sec, gold: gold, gems: gems, xp: xp, runeDust: dust * sp.rune, sigilDust: dust * sp.sigil };
  }
  // the dusts grow with the region reached and the difficulty (as boss diamonds do)
  function dustScale(state) {
    var D = DATA.difficulties && DATA.difficulties[state.diff || 0];
    return (1 + Math.floor(Math.max(0, state.best || 0) / 31)) * ((D && D.gemMul) || 1);
  }
  // region r (0-9, either world) is good for 룬 가루 when even, 신성력 가루 when odd: the multipliers for each
  function dustSpecial(r) { var m = DATA.balance.dust.specialMul || 1, rune = (r % 2) === 0; return { key: rune ? 'rune' : 'sigil', rune: rune ? m : 1, sigil: rune ? 1 : m }; }
  // a stage kill in the field: both dusts (the region's specialty more), kept with fractions so slow kills still add up
  function addKillDust(state, n) {
    var a = (n || 1) * DATA.balance.dust.killPer * dustScale(state), sp = dustSpecial(Math.floor(Math.max(0, state.stage || 0) / 31));
    var out = { runeDust: a * sp.rune, sigilDust: a * sp.sigil };
    state.runeDust = (state.runeDust || 0) + out.runeDust; state.sigilDust = (state.sigilDust || 0) + out.sigilDust;
    return out;
  }
  function buy(state, i) {
    var p = DATA.shop[i]; if (!p) return 0;
    var n = state.firstBuy[i] ? p.gems : p.gems * 2;
    state.firstBuy[i] = true; state.gems += n;
    return n;
  }
  return { DMG_VER: DMG_VER, newState: newState, save: save, setSeenClock: setSeenClock, load: load, exportCode: exportCode, importCode: importCode, clearSave: clear, offlineReward: offlineReward, addKillDust: addKillDust, dustScale: dustScale, dustSpecial: dustSpecial, buy: buy };
});
