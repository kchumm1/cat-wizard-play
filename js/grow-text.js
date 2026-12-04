// What each 성장 row says (2026-11-15, the user: the lines under 공격력 and the rest were too hard to read). Every row gets one
// plain sentence about what it does, then lines with a label in front so they line up: 지금 (what it is now), 다음 (what
// the next buy makes it), 최대 (where it stops) and 돌파 (what the levels past the max add). The numbers come from the
// game's own sums (economy.js stats), so they are what the fight uses.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var DATA = (isNode ? require('./data.js') : root.CW).DATA;
  function E() { return isNode ? require('./economy.js') : root.CW; }
  function N() { return isNode ? require('./num.js') : root.CW; }

  function pct(v) { return (Math.round(v * 1000) / 10) + '%'; }
  function x(v) { return '×' + (Math.round(v * 100) / 100).toFixed(2); }
  // 꾸욱 강화할 때 숫자 폭이 흔들리지 않게 (형 2026-11-18 「숫자만 바껴야」): 지금·다음 숫자는 소수 자리를 늘 같게
  // 0.5% → 1% → 1.5% 대신 0.5% → 1.0% → 1.5%, 2.9만 → 3만 대신 2.9만 → 3.0만, +0.2배 → +0.22배 대신 +0.20배 → +0.22배.
  // 100% 이상은 정수(100%에서 멈추는 줄이 「100%」와 비교함). 「최대」 줄은 그대로
  function pctS(v) { var p = v * 100; return (p >= 99.95 ? String(Math.round(p)) : (Math.round(p * 10) / 10).toFixed(1)) + '%'; }
  function fmtS(n) { var t = N().fmt(n); return /^\d+[^\d.,]+$/.test(t) ? t.replace(/^(\d+)/, '$1.0') : t; }
  function bonusS(stat, v) { var t = N().bonusAmount(stat, v); return /배$/.test(t) ? '+' + (v < 1 ? (Math.round(v * 1000) / 1000).toFixed(3) : (Math.round(v * 100) / 100).toFixed(2)) + '배' : '+' + pctS(v); }
  var NAME = { criticalDmg: '크리티컬 피해', superDmg: '테라 크리티컬 피해', hyperDmg: '솔라 크리티컬 피해', megaDmg: '노바 크리티컬 피해', ultimateDmg: '오라 크리티컬 피해',
    alphaDmg: '제로 크리티컬 피해', omegaDmg: '오메가 크리티컬 피해', eternalDmg: '이터널 크리티컬 피해', genesisDmg: '에온 크리티컬 피해', bossDmg: '보스 피해', finalPct: '모든 피해', skillDmg: '스킬 피해', weakDmg: '약점 피해', surgeDmg: '폭주 피해' };
  var OVER_NAME = { finalMul: '모든 피해', finalPct: '모든 피해', critDmg: '치명타 피해', criticalDmg: '크리티컬 피해', superDmg: '테라 피해', ultraDmg: '루나 피해', hyperDmg: '솔라 피해',
    megaDmg: '노바 피해', ultimateDmg: '오라 피해', alphaDmg: '제로 피해', omegaDmg: '오메가 피해', eternalDmg: '이터널 피해', genesisDmg: '에온 피해', bossDmg: '보스 피해', skillDmg: '스킬 피해', weakMul: '약점 피해', surgeMul: '폭주 피해' };
  // the base rows: the plain sentence, the stat it shows, how it reads, where the stat stops (if it does) and, for the
  // crit tiers, the damage that tier does when it lands
  // 갈수록 덜 오르는 줄 (2026-12-02): 숫자가 같아 보여도 다음 레벨 몫을 % 로 — 「×3.61 → ×3.61」 이 안 되게
  function riseText(r) { var p = (r - 1) * 100; return ' (+' + (p >= 0.1 ? (Math.round(p * 100) / 100).toFixed(2) : (Math.round(p * 1000) / 1000).toFixed(3)) + '%)'; }
  var ROW = {
    atk: { about: '모든 공격의 기본이 되는 힘', val: function (s) { return fmtS(s.atk); }, rise: function (a, b) { var r = (b.atk / a.atk - 1) * 100; return ' (+' + (r < 10 ? (Math.round(r * 100) / 100).toFixed(2) : Math.round(r)) + '%)'; } },   // 2026-12-02: 한 레벨 +0.14% 도 보이게
    speed: { about: '스킬을 사용하는 속도', val: function (s) { return x(s.speedMul); }, cap: '×2.00' },
    crit: { about: '공격이 치명타로 적중할 확률', val: function (s) { return pctS(s.critRate); }, cap: '100%', own: pct(DATA.balance.critPerLevel * DATA.upgrades.crit.max) },
    critDmg: { about: '치명타가 적중했을 때의 피해 배율', val: function (s) { return x(s.critDmg); }, rise: function (a, b) { return riseText(b.critDmg / a.critDmg); } },
    // ×10을 넘으면 배수로 (2026-12-03 공개 전 점검: 「+552002% → +552005%」가 읽기 어려웠음) — 「×5,521」
    gold: { about: '몬스터·보스 처치 시 골드 획득량', val: function (s) { return s.goldMul >= 10 ? '×' + (s.goldMul >= 100 ? Math.floor(s.goldMul).toLocaleString('ko-KR') : s.goldMul.toFixed(1)) : '+' + pctS(s.goldMul - 1); }, rise: function (a, b) { return a.goldMul >= 10 ? riseText(b.goldMul / a.goldMul) : ''; } },
    mastery: { about: '모든 스킬에 적용되는 피해 배율', val: function (s) { return x(s.mastery); }, rise: function (a, b) { return riseText(b.mastery / a.mastery); } },
  };
  // the crit tiers' rows (2026-11-16: every tier has a rate row and a damage row; rates stop at 100%)
  DATA.critTiers.forEach(function (t, i) {
    if (!i) return;
    var below = DATA.critTiers[i - 1];
    var from = i === 1 ? '치명타' : below.short, c = from.charCodeAt(from.length - 1) - 0xac00, ga = c >= 0 && c % 28 ? '이' : '가';
    var to = t.short.charCodeAt(t.short.length - 1) - 0xac00, ro = to >= 0 && to % 28 && to % 28 !== 8 ? '으로' : '로';
    // 이미 100% 에서 시작하는 단계 (크리티컬, 2026-11-17): 올리면 넘친 만큼 그 단계 피해가 오름 — 「100% → 크리티컬 피해 +0.4%」
    var base = DATA.balance[t.id + 'RateBase'] || 0;
    ROW[t.rateRow] = { about: from + ga + ' ' + t.short + ro + ' 이어질 확률', val: function (s) { return pctS(s[t.rate]); }, cap: '100%', own: base ? null : pct(DATA.balance[t.id + 'PerLevel'] * DATA.upgrades[t.rateRow].max), dmg: function (s) { return x(s[t.dmg]); },
      over: function (s) { return s[t.dmg + 'Over'] || 0; }, overName: t.short + ' 피해' };
    ROW[t.dmgRow] = { about: '터질 때 피해 배율',   // 이름이 위에 있으니 짧게 (2026-12-04, 갤럭시 폭에서 두 줄)
      val: function (s) { return x(s[t.dmg]); } };
  });
  function withLevel(state, key, lv) { var up = {}; for (var k in state.up) up[k] = state.up[k]; up[key] = lv; var c = {}; for (var j in state) c[j] = state[j]; c.up = up; return c; }
  function overText(key, lv) {
    var u = DATA.upgrades[key], t = E().overInfo({ up: (function () { var o = {}; o[key] = lv; return o; })() }, key);
    // 둘을 키우는 줄(원소 지배)은 둘 다, 위 알약처럼 짧게 — 「약점 +1.0% · 폭주 +1.0%」 (2026-12-02)
    return t && u.max !== null && lv > u.max ? t.stats.map(function (st) { var nm = OVER_NAME[st]; return (t.stats.length > 1 ? nm.replace(/ 피해$/, '') : nm) + ' +' + pctS(t.pct); }).join(' · ') : null;   // 「(최대)」는 버튼 「돌파 최대」가 말함 (2026-12-04)
  }
  // 넘침 사슬 (2026-12-02): 100% 를 넘친 확률이 어디로 가는지 — 다음 열린 단계로, 마지막 열린 단계면 그 단계 피해로
  function ro(name) { var c = name.charCodeAt(name.length - 1) - 0xac00; return c >= 0 && c % 28 && c % 28 !== 8 ? '으로' : '로'; }
  // 이름표가 「넘침」이라 글은 숫자부터 (2026-12-03 공개 전 점검: 「넘침 넘친 70%p」로 같은 말이 겹쳤음)
  function flowText(st, key) {
    var T = DATA.critTiers, i = key === 'crit' ? 0 : T.map(function (t) { return t.rateRow; }).indexOf(key);
    if (key === 'speed') return st.speedRaw > 2 + 1e-12 ? pctS(st.speedRaw - 2) + ' → 폭주 충전 +' + pctS(st.speedOut) : null;
    if (i < 0) return null; var t = T[i], out = st[t.rate + 'Out'] || 0; if (!(out > 1e-12)) return null;
    var pp = (Math.round(out * 1000) / 10).toFixed(1) + '%p';
    if ((st[t.dmg + 'Over'] || 0) > 0) return pp + ' → ' + t.short + ' 피해 +' + pctS(st[t.dmg + 'Over']);
    for (var j = i + 1; j < T.length; j++) if ((st[T[j].rate + 'In'] || 0) > 0) return pp + ' → ' + T[j].short + ro(T[j].short);
    return null;
  }
  // lines: [[label, text], …] in order; n = how many levels the buy button adds now (×1, ×10, ×100)
  function growLines(state, key, n) {
    var econ = E(), u = DATA.upgrades[key], lv = (state.up || {})[key] || 0, to = lv + Math.max(1, Math.min(n || 1, econ.upgradeRoom(state, key)));   // 한계점 넘어선 안 셈 (2026-12-02)
    var lines = [], about, atMax = u.max !== null && lv >= u.max, hasOver = !!econ.overInfo(state, key);
    if (u.adds) {
      var bs = Object.keys(u.adds);
      about = bs.map(function (b) { return NAME[b] || b; }).join('와 ') + '를 키워요'; // every name here ends in 피해
      // a row that grows two things (원소 지배: 약점 · 폭주) names each number, so one can tell which is which (2026-11-15, the
      // user: 원소지배만 표현이 이상하다); a row with one thing reads as before
      var amt = function (L, fix) { return bs.map(function (b) { var v = Math.min(L, u.max) * u.adds[b]; return (bs.length > 1 ? (NAME[b] || b).replace(/ 피해$/, '') + ' ' : '') + (fix ? bonusS(b, v) : N().bonusAmount(b, v)); }).join(' · '); };
      lines.push(['지금', amt(lv, 1)]);
      if (!atMax) lines.push(['다음', amt(to, 1)]);
      lines.push(['최대', amt(u.max) + ' (Lv.' + u.max + ')']);
    } else {
      var R = ROW[key], st = econ.stats(state), nx = econ.stats(withLevel(state, key, to));
      about = R.about;
      lines.push(['지금', R.val(st)]);
      var capped = R.cap && R.val(st) === R.cap;
      if (!atMax && !capped) lines.push(['다음', R.val(nx) + (R.rise ? R.rise(st, nx) : '')]);
      else if (!atMax && capped && R.over && R.over(nx) > R.over(st) + 1e-12) lines.push(['다음', R.overName + ' +' + pct(R.over(nx))]);
      var fl = flowText(st, key); if (fl) lines.push(['넘침', fl]);
      // 최대까지 올렸는데 100% 밑 (2026-12-04 공개 전 점검 C4: 노바 94.9%에서 「돌파 최대」): 「최대」 줄은 화면에서 빠지니 따로 보이게
      if (R.own && atMax && !capped) lines.push(['나머지', '룬·신성력·특성으로']);   // 한 줄에 (아이폰 390에서 「100%까지」가 넘어감)
      if (R.dmg) lines.push(['피해', '터지면 ' + R.dmg(st)]);
      if (R.own) lines.push(['최대', R.own + ' (Lv.' + u.max + ') · 룬·신성력·특성으로 ' + R.cap + '까지']);
      else if (R.cap) lines.push(['최대', R.cap + (u.max !== null ? ' (Lv.' + u.max + ')' : '')]);
      else if (u.max !== null) lines.push(['최대', 'Lv.' + u.max]);
    }
    // 한계 돌파: past the max each level adds 1% to the damage the row is about
    if (hasOver || (atMax && econ.overInfo(withLevel(state, key, u.max + 1), key))) {
      var now = overText(key, lv), next = overText(key, Math.max(to, u.max + 1));
      var oc = econ.overInfo(state, key);
      if (now) lines.push(['돌파', now]);
      if (atMax && !(oc && oc.capped)) lines.push(['다음', next.replace(/^[^·+]+ 피해 \+/, '돌파 +')]);   // 알약 「×2.92 → 돌파 +0.3%」 한 줄에 (2026-12-04)   // 한계점이면 다음 없음 (2026-12-02)
    }
    return { about: about, lines: lines };
  }
  return { growLines: growLines, growFmt: fmtS };
});
