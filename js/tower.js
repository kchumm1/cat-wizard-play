// 무한의 탑 (2026-11-25, 형: 유적 보물 지도 잠깐 빼고 무한의 탑 만들어 보자)
// Floor after floor with no tickets: a floor is won by beating every monster in it before the time runs out, and the
// climb goes on to the next floor until one is lost. Floor n stands at a fixed place of the whole game (난이도 × 310 +
// 스테이지, STEP places a floor), so the same floor is as hard for everyone — a record that can later be ranked.
// Rewards come once, the first time a floor is cleared (gold every floor, 마력석 every boss floor, 룬석 every 10th), and
// every 10 floors give 탑의 가호, 모든 피해 +1% for good. No diamonds here: the server wallet owns those.
// 층 종류 (2026-11-25, 형: 탑 안 진행 방식 바꾸기): every ten floors go 일반 · 정예 · 일반 · 저주 · 보스 · 일반 · 정예 ·
// 저주 · 일반 · 큰 보스. hp is a share of one stage monster (a normal tower monster = 1/DUN_CROWD of it).
// 더 세게·보상 크게 (2026-11-25, 형: 「무한의 탑이 너무 약하던데」 → 몬스터·보상 둘 다). 형 저장(435층)으로 재 보니
// 436~476층이 한 층에 3~10초라 41층을 막힘 없이 올라감 → 층마다 C.hard(2.5%)씩 더 단단하게 쌓임(1층 1.03배, 100층
// 12배, 200층 140배, 435층 4.6만 배): 형은 436층부터 실제로 싸우고 445층 근처에서 막힘. 보상은 그 사람이 지금 던전 한 판에서
// 받는 양(골드·룬석은 300마리 기준, 마력석은 마력의 탑 기록)의 몫(C.share)이라 진행이 올라가도 계속 쓸 만함.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; root.CW.tower = m; root.CW.towerStats = m.towerStats; } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function dep(file) { return isNode ? require('./' + file + '.js') : root.CW; }
  var DATA = dep('data').DATA;
  var name = '무한의 탑';
  // hard: each floor's monsters are this much tougher again on top of the place they stand at (piles up floor after floor)
  // runKills: 「던전 한 판」 for gold·룬석; share: how much of one run a first clear pays, by kind of floor
  // firstSpawn · spawnGap · eliteGap · pause: how a floor runs on the phone (js/main.js) — the first monster comes after
  // firstSpawn, the next ones every spawnGap (a 정예 every eliteGap), and the next floor starts pause after the last one
  // falls; the ranking server reads them for the quickest real fight of a floor (minSec)
  var C = { step: 3, span: 310, ratio: [[1, 0.3], [430, 0.42], [470, 0.62], [1034, 1]], beyond: 1.02, runKills: 300, blessEvery: 10, bless: 0.01, blessMax: 0.1, blessK: 30, quickMax: 300,
    firstSpawn: 0.2, spawnGap: 0.22, eliteGap: 0.45, pause: 1.1,
    share: { normal: { gold: 0.3 }, curse: { gold: 0.4 }, elite: { gold: 0.5 }, boss: { gold: 0.5, mana: 0.3 }, big: { gold: 1, mana: 0.6, runeStone: 1 } } };
  // count: monsters on the floor; hp: each one's health in normal tower monsters; sec: the time; quick: how many ordinary
  // hits of the player one may take and still count as an easy floor for 바로 깨기
  var KINDS = {
    normal: { id: 'normal', label: '일반', count: 8, hp: 1, sec: 30, quick: 1, help: '몬스터 8마리' },
    elite: { id: 'elite', label: '정예', count: 3, hp: 4, sec: 30, quick: 2, elite: true, help: '단단한 정예 3마리' },
    curse: { id: 'curse', label: '저주', count: 8, hp: 1, sec: 20, quick: 1, curse: true, help: '시간 20초' },
    boss: { id: 'boss', label: '보스', count: 1, hp: 12, sec: 30, quick: 8, boss: true, help: '지역 보스' },
    // 형 (2026-11-25): 「큰 보스」 말고 그냥 「보스」 — 10층마다 오는 더 센 보스도 이름은 보스, 설명에 탑의 가호
    big: { id: 'big', label: '보스', count: 1, hp: 30, sec: 40, quick: 8, boss: true, big: true, help: '탑의 가호' }
  };
  var PATTERN = ['big', 'normal', 'elite', 'normal', 'curse', 'boss', 'normal', 'elite', 'curse', 'normal'];   // by floor % 10
  // 탑 그림 (2026-11-25, GPT art-src/ai-review/2026-11-25-tower): each kind of floor has its own room (art/bg-tower-<kind>.webp)
  // and its own monsters (js/bestiary.js tn·te·tc·tb·tg). sky: the room's tone for effects (a light floor is 'bright').
  var LOOK = {
    normal: { bg: 'bg-tower-normal', sky: 0x3a2a4a, mobs: ['tn01', 'tn02', 'tn03', 'tn04', 'tn05', 'tn06', 'tn07', 'tn08', 'tn09', 'tn10'] },
    elite: { bg: 'bg-tower-elite', sky: 0xb08a64, mobs: ['te01', 'te02', 'te03', 'te04', 'te05'] },
    curse: { bg: 'bg-tower-curse', sky: 0x2a1a3a, mobs: ['tc01', 'tc02', 'tc03', 'tc04', 'tc05'] },
    boss: { bg: 'bg-tower-boss', sky: 0x4a1a1a, mobs: ['tb01', 'tb02', 'tb03', 'tb04', 'tb05'] },
    big: { bg: 'bg-tower-big', sky: 0xc8a07a, mobs: ['tg01', 'tg02', 'tg03', 'tg04', 'tg05'] }
  };
  Object.keys(LOOK).forEach(function (k) { KINDS[k].bg = LOOK[k].bg; KINDS[k].sky = LOOK[k].sky; KINDS[k].mobs = LOOK[k].mobs; });
  // the monsters of a floor: a boss floor has one, taking turns floor after floor (5층 tb01, 15층 tb02 … 10층 tg01, 20층 tg02 …);
  // the others draw from their kind's list
  function monstersOf(floor) {
    var k = kind(floor);
    if (k.big) return [k.mobs[(Math.floor(floor / 10) - 1) % k.mobs.length]];
    if (k.boss) return [k.mobs[Math.floor(floor / 10) % k.mobs.length]];
    return k.mobs;
  }

  function data(state) {
    if (!state.tower || typeof state.tower !== 'object' || Array.isArray(state.tower)) state.tower = {};
    var t = state.tower;
    if (!(t.best >= 0)) t.best = 0;
    t.best = Math.floor(t.best);
    return t;
  }
  function best(state) { return data(state).best; }
  function open(state) { return dep('dungeon').dungeonOpen(state); }
  // where floor n stands: the difficulty and the stage in it (past the last difficulty its stages just go on)
  function place(floor) {
    var p = (Math.max(1, floor) - 1) * C.step, last = DATA.difficulties.length - 1, d = Math.min(last, Math.floor(p / C.span));
    return { diff: d, stage: p - d * C.span };
  }
  function regionOf(floor) { var at = place(floor); return { diff: at.diff, region: Math.min(9, Math.floor(at.stage / 31)) }; }
  function kind(floor) { return KINDS[PATTERN[floor % 10]]; }
  function isBoss(floor) { return !!kind(floor).boss; }
  // one normal tower monster of this floor, and one monster of the floor as it really is (정예·보스 are tougher)
  // 층 체력 (2026-12-05 밸런스·움직임 정비, 형: 갑자기 쉬워지거나 막히는 곳 없게): 예전엔 그 자리 필드 몬스터 × hard^층 이라
  // 104층은 같은 자리 지역 보스의 1/125, 1034층은 1000배, 콘텐츠 끝(1034층) 뒤로는 옛 체력 구조가 튀어나와 층마다 ×1.31 폭발.
  // 이제 큰 보스(10층마다) = 그 자리 지역 보스 수준 × ratio(층) — 앞 지역 보스 → 이 지역 보스로 매끄럽게, ratio 는 처음 0.3 에서
  // 형이 막히던 층(447)의 값을 지나 디바인 끝 1.0 까지 천천히, 콘텐츠 끝 뒤로는 3스테이지(한 층)마다 beyond 배
  function bossLevel(at) {
    var E = dep('economy'), last = DATA.difficulties.length - 1, d = at.diff, s = at.stage;
    if (s > C.span - 1) return E.regionBossHp(last, 9) * Math.pow(C.beyond, (s - (C.span - 1)) / C.step);
    var r = Math.min(9, Math.floor(s / 31)), k = d * 10 + r, f = Math.min(1, (s - r * 31) / 31);
    var b = E.regionBossHp(d, r), a = k > 0 ? E.regionBossHp(Math.floor((k - 1) / 10), (k - 1) % 10) : b * 0.5;
    return Math.pow(10, Math.log10(a) + f * (Math.log10(b) - Math.log10(a)));
  }
  function ratioAt(floor) {
    var R = C.ratio; if (floor <= R[0][0]) return R[0][1];
    for (var k = 1; k < R.length; k++) if (floor <= R[k][0]) { var a = R[k - 1], b = R[k], t = (floor - a[0]) / (b[0] - a[0]); return Math.exp(Math.log(a[1]) + t * (Math.log(b[1]) - Math.log(a[1]))); }
    return R[R.length - 1][1];
  }
  function mobHp(floor) { floor = Math.max(1, floor); return bossLevel(place(floor)) * ratioAt(floor) / KINDS.big.hp; }
  function unitHp(floor) { return mobHp(floor) * kind(floor).hp; }
  // 던전 한 판: what this player gets from one run of each dungeon right now (gold·룬석 for runKills monsters, 마력석 from
  // their 마력의 탑 record, or its first level when there is none). Worked out once and handed to reward() for many floors.
  function runs(state) {
    var D = dep('dungeon'), b = (state.dungeon && state.dungeon.best) || {};
    return { gold: D.dungeonReward(state, 'gold', { kills: C.runKills }).gold || 0,
      mana: D.dungeonReward(state, 'mana', b.mana || { dmg: D.golemHp(state, 0) }).mana || 0,
      runeStone: D.dungeonReward(state, 'rune', { kills: C.runKills }).runeStone || 0 };
  }
  // a floor's first-clear reward: its kind's share of one run (일반 0.3 · 저주 0.4 · 정예 0.5 판 골드, 보스는 마력석 0.3 판도,
  // 10층마다 큰 보스는 골드·룬석 한 판 + 마력석 0.6 판)
  function reward(state, floor, run) {
    var s = C.share[kind(floor).id], r = {}; run = run || runs(state);
    Object.keys(s).forEach(function (k) { var v = Math.round(run[k] * s[k]); if (v > 0) r[k] = v; });
    return r;
  }
  function addTo(total, r) { Object.keys(r).forEach(function (k) { total[k] = (total[k] || 0) + r[k]; }); return total; }
  function give(state, r) { state.gold = (state.gold || 0) + (r.gold || 0); state.mana = (state.mana || 0) + (r.mana || 0); state.runeStone = (state.runeStone || 0) + (r.runeStone || 0); }
  // the next floor was won: it becomes the record and pays its first-clear reward (an old floor pays nothing)
  function clear(state, floor, run) {
    var t = data(state);
    if (floor !== t.best + 1) return null;
    var r = reward(state, floor, run); give(state, r); t.best = floor;
    if (floor % C.blessEvery === 0) r.bless = true;
    return r;
  }
  // the hit 바로 깨기 measures by: the strongest equipped skill's ordinary hit with the average crit (랭킹 서버도 같은 식)
  function hit(state, st) {
    var E = dep('economy'), top = 0;
    st = st || E.stats(state);
    (state.slots || []).forEach(function (id) {
      var sk = E.skillById(id); if (!sk) return;
      var d = E.hitDamage(st, sk, { boss: false, critTier: 0 }) * E.critFactor(st);
      if (d > top) top = d;
    });
    return top;
  }
  // the quickest a floor can really go: every monster has come out, and the breath before the next floor
  function minSec(floor) { var k = kind(floor); return C.firstSpawn + (k.count - 1) * (k.elite ? C.eliteGap : C.spawnGap) + C.pause; }
  // 바로 깨기: floors whose every monster falls to one ordinary hit (a 정예 to two, a boss to eight) are climbed at once
  function easy(floor, hit) { return hit > 0 && unitHp(floor) <= hit * kind(floor).quick; }
  function quickTo(state, hit) {
    var f = best(state), n = 0;
    while (n < C.quickMax && easy(f + 1, hit)) { f++; n++; }
    return f;
  }
  function quickClimb(state, hit) {
    var from = best(state), to = quickTo(state, hit), total = {}, bless = 0, run = to > from ? runs(state) : null;
    for (var f = from + 1; f <= to; f++) { var r = clear(state, f, run); if (!r) break; if (r.bless) bless++; delete r.bless; addTo(total, r); }
    return to > from ? { from: from, to: best(state), reward: total, bless: bless } : null;
  }
  // 탑의 가호 (2026-12-02 성장 예산표): 10층마다 오르지만 갈수록 덜, 최대 blessMax
  function blessPct(state) { return C.blessMax * (1 - Math.exp(-Math.floor(best(state) / C.blessEvery) / C.blessK)); }
  function towerStats(state) { var b = state && state.tower ? blessPct(state) : 0; return b ? { finalPct: b } : {}; }
  return { name: name, conf: C, kinds: KINDS, data: data, best: best, open: open, place: place, regionOf: regionOf, kind: kind, isBoss: isBoss, monstersOf: monstersOf,
    mobHp: mobHp, unitHp: unitHp, runs: runs, reward: reward, clear: clear, quickTo: quickTo, quickClimb: quickClimb, hit: hit, minSec: minSec, blessPct: blessPct, towerStats: towerStats };
});
