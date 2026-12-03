// Dungeons: three tickets a day each; 30-second runs for gold, mana stones or diamonds; sweep repeats the best run.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var DATA = (isNode ? require('./data.js') : root.CW).DATA;
  function dep(f) { return isNode ? require('./' + f + '.js') : root.CW; }
  var C = DATA.dungeonConf;
  function dayKey(now) { var d = new Date(now); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dstate(state, now) {
    if (!state.dungeon) state.dungeon = { day: '', used: {}, best: {} };
    if (!state.dungeon.bonus) state.dungeon.bonus = {};
    if (now === undefined) return state.dungeon;   // 기록 남기기: 날짜는 넘기지 않음 (2026-12-03, 되돌린 폰 시계로 입장권이 다시 차던 길)
    var k = dayKey(now); if (state.dungeon.day !== k) { state.dungeon.day = k; state.dungeon.used = {}; }
    return state.dungeon;
  }
  function dungeonOpen(state) { return (state.tier || 1) >= C.unlockTier; }
  function kindOpen(state, kind) { var d = DATA.dungeons.filter(function (x) { return x.id === kind; })[0]; return !!d && (state.tier || 1) >= (d.unlockTier || C.unlockTier); }
  // bonus: extra tickets from the mailbox (운영자 선물), kept apart from the daily three and used after them
  function bonusOf(state, kind) { return (state.dungeon && state.dungeon.bonus && state.dungeon.bonus[kind]) || 0; }
  function ticketsLeft(state, kind, now) { return Math.max(0, C.tickets - (dstate(state, now).used[kind] || 0)) + bonusOf(state, kind); }
  function useTicket(state, kind, now) {
    if (!dungeonOpen(state) || !kindOpen(state, kind) || ticketsLeft(state, kind, now) <= 0) return false;
    var d = dstate(state, now);
    if ((d.used[kind] || 0) < C.tickets) d.used[kind] = (d.used[kind] || 0) + 1; else d.bonus[kind] = bonusOf(state, kind) - 1;
    return true;
  }
  function at(state) { return { stage: Math.max(0, state.best), diff: state.diff || 0, best: state.best, up: state.up }; }
  function golemHp(state, lv) { return dep('economy').stageMonsterHp(at(state)) * C.golemHpMul * Math.pow(C.golemGrowth, lv); }
  // 마력의 탑 (2026-12-03, 형: 가장 많이 받는 쪽으로): 골렘 체력은 난이도의 진행으로, 마력석은 스테이지로만 셌기 때문에 다음 난이도로
  // 넘어가면 오히려 줄었음. 이제 열린 난이도마다(지금 고른 것은 지금 진행, 다른 것은 diffBest) 이 피해로 받는 양을 셈해 가장 많은 곳으로.
  // 싸움 중 「골렘 Lv」(golemLevel)도 같은 곳의 단계.
  function levelOn(hp0, dmg) { var L = 0; while (L < 200 && dmg >= hp0 * Math.pow(C.golemGrowth, L)) L++; return L; }
  function manaOn(best, L) { return L ? Math.round(dep('training').manaForBoss(Math.max(0, best), false) * L * (1 + C.manaLvMul * L)) : 0; }
  function manaBest(state, dmg) {
    var cur = state.diff || 0, top = Math.max(cur, Math.floor(+state.diffUnlocked) || 0), out = null;
    for (var d = 0; d <= top; d++) {
      var db = state.diffBest && state.diffBest[d], best = d === cur ? state.best : db && typeof db.best === 'number' && isFinite(db.best) ? db.best : null;
      if (best === null || best === undefined || !isFinite(best)) continue;
      var hp0 = dep('economy').stageMonsterHp({ stage: Math.max(0, best), diff: d, best: best, up: state.up }) * C.golemHpMul;
      var L = levelOn(hp0, dmg || 0), m = manaOn(best, L);
      if (!out || m > out.mana || (m === out.mana && L > out.level)) out = { mana: m, level: L };
    }
    return out || { mana: 0, level: 0 };
  }
  function golemLevel(state, dmg) { return manaBest(state, dmg).level; }
  function dungeonReward(state, kind, res) {
    var E = dep('economy');
    if (kind === 'gold') return { gold: (res.kills || 0) * E.stageGold(at(state), undefined, E.stats(state).goldMul) * E.stats(state).goldMul * C.goldPerKill };
    if (kind === 'gem') return { gems: Math.min(C.gemCap, Math.floor((res.kills || 0) * C.gemPerKill)) };
    if (kind === 'rune') { var rr = { runeStone: Math.round((res.kills || 0) * DATA.runeConf.dungeonPerKill * (1 + Math.floor(Math.max(0, state.best) / 31) * 0.4) * (1 + (state.diff || 0))) }, nr = Math.floor((res.kills || 0) / DATA.runeConf.dungeonPerRune); if (nr) rr.runes = nr; return rr; }
    return manaBest(state, res.dmg || 0);
  }
  function value(r) { return (r.gold || 0) + (r.gems || 0) + (r.mana || 0) + (r.runeStone || 0); }
  function recordBest(state, kind, res) {
    var d = dstate(state), old = d.best[kind];
    if (!old || value(dungeonReward(state, kind, res)) > value(dungeonReward(state, kind, old))) { d.best[kind] = { kills: res.kills || 0, dmg: res.dmg || 0, dv: dep('state').DMG_VER }; if(res.finds)d.best[kind].finds=res.finds; }
  }
  function applyReward(state, r) { state.gold += r.gold || 0; state.gems += r.gems || 0; state.mana = (state.mana || 0) + (r.mana || 0); state.runeStone = (state.runeStone || 0) + (r.runeStone || 0); if (r.runes) { r.got = dep('runes').runeGive(state, r.runes); r.overflow = r.got.overflow; } }
  function sweep(state, kind, now) {
    var b = state.dungeon && state.dungeon.best && state.dungeon.best[kind];
    if (!b || !useTicket(state, kind, now)) return null;
    var r = dungeonReward(state, kind, b);
    var expedition = isNode ? require('./expeditions.js') : root.CW.expeditions;
    expedition.finish(state,kind,b,r);
    applyReward(state,r);
    return r;
  }
  return { dungeonOpen: dungeonOpen, kindOpen: kindOpen, ticketsLeft: ticketsLeft, useTicket: useTicket, golemHp: golemHp, golemLevel: golemLevel, dungeonReward: dungeonReward, recordBest: recordBest, applyReward: applyReward, sweep: sweep };
});
