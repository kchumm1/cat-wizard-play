// Player level 1..800: monsters give experience, each level adds attack, every 10th level gives diamonds.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var DATA = (isNode ? require('./data.js') : root.CW).DATA;
  var B = DATA.balance;
  function xpNeed(lv) { return Math.round(B.levelXpBase * Math.pow(lv, B.levelXpPow)); }
  // a harder difficulty counts as levelXpPerDiff more stages for experience (100: about 1.5x each; was 310 = 3.4x, 2026-11-15)
  // 이어지게 (2026-12-05 밸런스·움직임 정비): 다음 난이도 1-1 은 앞 난이도 끝(309 + perDiff × (d-1))에서 시작해 그 난이도 끝은 309 + perDiff × d (perDiff 85라 예전 100일 때보다 약 6% 적음) —
  // 예전엔 난이도를 올리면 사냥 경험치가 37%로 뚝 떨어졌음
  function effStage(state) {
    var s = state.stage || 0, d = state.diff || 0, P = B.levelXpPerDiff;
    return d ? 309 + P * (d - 1) + s * P / 309 : s;
  }
  function killXp(state) { var e = effStage(state); return (3 + e / 10) * Math.pow(B.levelXpStage, e); }
  function bossXp(state) { return killXp(state) * B.levelBossXp; }
  // returns { levels, gems } gained
  function gainXp(state, amount) {
    var out = { levels: 0, gems: 0 };
    if (!(amount > 0) || state.level >= B.levelMax) { if (state.level >= B.levelMax) state.xp = 0; return out; }
    state.xp = (state.xp || 0) + amount;
    while (state.level < B.levelMax && state.xp >= xpNeed(state.level)) {
      state.xp -= xpNeed(state.level); state.level += 1; out.levels++;
      if (state.level % 10 === 0) { var g = B.levelGems * (1 + Math.floor(state.level / 100)); state.gems += g; out.gems += g; }
    }
    if (state.level >= B.levelMax) state.xp = 0;
    return out;
  }
  return { xpNeed: xpNeed, killXp: killXp, bossXp: bossXp, gainXp: gainXp };
});
