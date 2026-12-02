// 이야기 · 가이드 퀘스트 규칙 (2026-12-02, docs/superpowers/specs/2026-12-02-story-quest-design.md). Rules only: the words and
// tables are js/story-data.js, the screen js/story-ui.js. The counts are js/goals.js state.count (main.js goalCount); this reads them.
//   state.story = { v:1, ch:'d0r0', qi:0, at:'', base:0, need:0, seen:{}, box:{} }
// 장 (chapter) = a difficulty d and a region r: 'd<d>r<r>'. The quest line shows one quest of one chapter at a time; claiming moves
// on, the chapter box comes last, and then the line goes to the FRONT chapter — the first region whose boss is not beaten yet on the
// furthest difficulty reached — so chapters already passed (by playing ahead, offline, auto retry) are skipped without rewards.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function cw() { return isNode ? null : root.CW; }
  function mod(name, key) { if (isNode) { try { return require('./' + name + '.js'); } catch (e) { return null; } } var C = root.CW; return C && C[key] ? C : null; }
  function DATA() { return (isNode ? require('./data.js') : root.CW).DATA; }
  function SD() { return (isNode ? require('./story-data.js') : root.CW).STORY; }
  var PER = 31, BOSS_AT = 30;

  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function whole(v) { v = Math.floor(Number(v)); return isFinite(v) && v > 0 ? v : 0; }
  function nDiffs() { var D = DATA(); return (D.difficulties || [0]).length; }
  function parse(id) { var m = /^d(\d+)r(\d)$/.exec(id || ''); if (!m) return null; var d = +m[1], r = +m[2]; return d < nDiffs() ? { d: d, r: r, id: id } : null; }
  function idOf(d, r) { return 'd' + d + 'r' + r; }
  function bestOf(state, d) {
    if ((state.diff || 0) === d) return typeof state.best === 'number' ? state.best : -1;
    var b = state.diffBest && state.diffBest[d]; return b && typeof b.best === 'number' ? b.best : -1;
  }
  // 앞쪽 장: the furthest difficulty reached, its first region with the boss not beaten (all beaten: its 10장, done)
  function storyFront(state) {
    var F = Math.min(nDiffs() - 1, Math.max(state.diffUnlocked || 0, state.diff || 0)), b = bestOf(state, F);
    for (var r = 0; r < 10; r++) if (b < r * PER + BOSS_AT) return { d: F, r: r, id: idOf(F, r), done: false };
    return { d: F, r: 9, id: idOf(F, 9), done: true };
  }
  function storyBox(state) {
    var B = obj(state.story) ? state.story : (state.story = {});
    B.v = 1;
    if (!obj(B.seen)) B.seen = {};
    if (!obj(B.box)) B.box = {};
    if (!parse(B.ch)) { B.ch = storyFront(state).id; B.qi = 0; B.at = ''; }
    // a chapter whose box was taken is done for good: move on to the front (a broken ch pointing back at it, or the end of the
    // story when a new front appears later), or stay at its end when it is still the front
    if (B.box[B.ch]) {
      var F = storyFront(state);
      if (F.id !== B.ch && !B.box[F.id]) { B.ch = F.id; B.qi = 0; B.at = ''; }
      else B.qi = list(state, parse(B.ch)).length + 1;
    }
    var n = list(state, parse(B.ch)).length;
    B.qi = Math.min(n + 1, whole(B.qi));
    if (typeof B.at !== 'string') B.at = '';
    B.base = whole(B.base); B.need = Math.min(SD().reward.killsMax, whole(B.need));
    return B;
  }

  // ---- the quests of a chapter ----
  function list(state, c) { var S = SD(); return c.d === 0 ? S.quests1[c.r] : S.questsN; }
  function isOpen(open, ctx, state) {
    if (!open) return true;
    var D = DATA(), t = ctx.tier || state.tier || 1;
    if (open === 'potion') return !!ctx.potionOpen;
    if (open === 'dungeon') return !!ctx.dungeonOpen;
    if (open === 'rune') return t >= D.runeConf.unlockTier;
    if (open === 'divine') return t >= D.divineConf.unlockTier;
    if (open === 'sigil') return t >= D.sigilConf.unlockTier;
    return true;
  }
  function killsNeed(ctx) {
    var R = SD().reward, G = mod('goals', 'goalNice'), v = Math.max(1, (ctx.killsPerSec || 0.3) * R.killsSec);
    v = G ? G.goalNice(v) : Math.round(v);
    return Math.max(R.killsMin, Math.min(R.killsMax, v));
  }
  function regionName(c) { var P = mod('progress', 'regionAt'); var R = P ? P.regionAt(c.d, c.r) : null; return R ? R.name : ''; }
  function bossName(c) { var P = mod('progress', 'regionAt'); var R = P ? P.regionAt(c.d, c.r) : null; if (!R) return '지역 보스'; return typeof R.boss === 'string' ? R.boss : (R.boss && R.boss.name) || '지역 보스'; }
  function stageText(c, at) { return (c.r + 1) + '-' + (at + 1) + ' 보스 쓰러뜨리기'; }
  function countOf(state, key) { return whole(state.count && state.count[key]); }
  function haveNow(state, what) {
    if (what === 'sigil') { var S = mod('sigil', 'equipped'); return S && S.equipped ? S.equipped(state).length > 0 : false; }
    return false;
  }
  // the quest a chapter's slot really is now (a feature not open yet is a 「몬스터 N마리」)
  function resolve(state, ctx, c, qi) {
    var q = list(state, c)[qi];
    if (!q) return null;
    if ((q.t === 'count' || q.t === 'have') && !isOpen(q.open, ctx, state)) q = { t: 'count', key: 'kills', needFn: 'kills3m' };
    return q;
  }
  function textOf(c, q, need) {
    if (q.t === 'stage') return stageText(c, q.at);
    if (q.t === 'boss') return bossName(c) + ' 쓰러뜨리기';
    if (q.t === 'have') return q.text;
    if (q.key === 'kills' && !q.text) return '몬스터 ' + need.toLocaleString('ko-KR') + '마리 잡기';
    return q.text;
  }
  function rewardOf(ctx, kind, c) {
    var R = SD().reward, gps = ctx.goldPerSec || 0, D = DATA();
    function g(sec) { return Math.max(1, Math.round(gps * sec)); }
    if (kind === 'quest') return { gold: g(R.questSec) };
    if (kind === 'boss') return { gold: g(R.bossSec), mana: Math.max(1, Math.round(ctx.manaUnit || 1)) };
    var rw = { gold: g(R.boxSec), mana: Math.max(1, Math.round((ctx.manaUnit || 1) * R.boxMana)) };
    if ((ctx.tier || 1) >= D.runeConf.unlockTier) rw.runeStone = Math.max(1, Math.round((ctx.runeUnit || 0.5) * R.boxRune));
    rw.food = R.boxFood + (c.d > 0 ? (D.difficulties[c.d].gemMul || 0) : 0);
    rw.eggs = R.boxEggs;
    return rw;
  }
  // what the line shows now: { ch, qi, kind:'q'|'box'|'end', text, have, need, ready, rw, tag }
  function storyQuest(state, ctx) {
    ctx = ctx || {};
    var B = storyBox(state), c = parse(B.ch), L = list(state, c), n = L.length;
    var tag = { n: c.r + 1, name: regionName(c), d: c.d };
    if (B.qi === n) return { ch: B.ch, qi: B.qi, kind: 'box', text: c.r + 1 + '장 마무리 상자', have: 1, need: 1, ready: true, rw: rewardOf(ctx, 'box', c), tag: tag };
    if (B.qi > n) return { ch: B.ch, qi: B.qi, kind: 'end', text: '다음 이야기를 기다려요', have: 0, need: 0, ready: false, rw: null, tag: tag };
    var q = resolve(state, ctx, c, B.qi), key = B.ch + '/' + B.qi;
    if (B.at !== key) {   // shown for the first time: a count starts here, its size is fixed here
      B.at = key; B.base = q.t === 'count' ? countOf(state, q.key) : 0;
      B.need = q.t === 'count' ? (q.needFn ? killsNeed(ctx) : q.need) : 1;
    }
    var have, need = B.need || 1, best = bestOf(state, c.d);
    if (q.t === 'stage') { need = 1; have = best >= c.r * PER + q.at ? 1 : 0; }
    else if (q.t === 'boss') { need = 1; have = best >= c.r * PER + BOSS_AT ? 1 : 0; }
    else if (q.t === 'have') { need = 1; have = haveNow(state, q.what) ? 1 : 0; }
    else { if (countOf(state, q.key) < B.base) B.base = countOf(state, q.key); have = Math.min(need, countOf(state, q.key) - B.base); }
    return { ch: B.ch, qi: B.qi, kind: 'q', text: textOf(c, q, need), have: have, need: need, ready: have >= need,
      rw: rewardOf(ctx, q.t === 'boss' ? 'boss' : 'quest', c), tag: tag };
  }
  function give(state, rw) { var G = mod('goals', 'goalGive'); if (G) G.goalGive(state, rw); else if (rw.gold) state.gold = (state.gold || 0) + rw.gold; }
  // 받기: pays and moves on in one go (so the same reward is never given twice); null when there is nothing ready
  function storyClaim(state, ctx) {
    var q = storyQuest(state, ctx || {}), B = storyBox(state);
    if (!q.ready || q.kind === 'end') return null;
    give(state, q.rw);
    if (q.kind === 'box') {
      B.box[B.ch] = 1;
      var f = storyFront(state);
      if (f.id === B.ch) B.qi = list(state, parse(B.ch)).length + 1;   // nothing further yet (the very last chapter)
      else { B.ch = f.id; B.qi = 0; }
    } else B.qi += 1;
    B.at = '';
    return q.rw;
  }

  // ---- 이야기 일 (spec 6-8): what to show when the play reaches somewhere. Marked seen at once; js/story-ui.js shows them in turn.
  // Only where the story is new — a region of that difficulty whose boss is not beaten yet; farming beaten regions is silent.
  var PAGE1 = ['fire', 'bolt', 'ice', 'star', 'moon', 'sun', 'void', 'blank'];
  var PAGE2 = { d2r4: 'wood', d2r9: 'water', d3r9: 'wind' };   // 10·11·12차; 엘리멘탈 10-31 (13차 태풍) is 준비 중: no page yet
  var PAGE2_IDS = ['wood', 'water', 'wind', 'storm'], PAGE2_TIER = { wood: 10, water: 11, wind: 12, storm: 13 };
  function pageOf(d, r, friend) {
    if (d === 0) return r < PAGE1.length ? PAGE1[r] : null;
    return friend ? null : PAGE2[idOf(d, r)] || null;
  }
  function fresh(state, d, r) { return bestOf(state, d) < r * PER + BOSS_AT; }
  function storyOnArea(state) {
    var B = storyBox(state), d = state.diff || 0, r = Math.max(0, Math.min(9, Math.floor((state.stage || 0) / PER))), out = [];
    if (!B.seen.pro) { B.seen.pro = 1; out.push({ kind: 'pro' }); }
    if (!fresh(state, d, r)) return out;
    if (d > 0 && !B.seen['act' + d]) { B.seen['act' + d] = 1; out.push({ kind: 'act', d: d }); }
    for (var i = 0; i < r; i++) B.seen[idOf(d, i) + 's'] = 1;   // passed by while away: only the latest one is told
    if (!B.seen[idOf(d, r) + 's']) { B.seen[idOf(d, r) + 's'] = 1; out.push({ kind: 'start', d: d, r: r }); }
    return out;
  }
  function storyOnBossStart(state, stage, diff) {
    if (stage % PER !== BOSS_AT) return [];
    var B = storyBox(state), d = diff || 0, r = Math.floor(stage / PER), k = idOf(d, r) + 'b';
    if (B.seen[k] || !fresh(state, d, r)) return [];
    B.seen[k] = 1; return [{ kind: 'boss', d: d, r: r }];
  }
  // first: this win is the first clear of that boss (main.js knows: best < stage before CW.onBossResult)
  function storyOnBossWin(state, stage, diff, first, friend) {
    if (stage % PER !== BOSS_AT || !first) return [];
    var B = storyBox(state), d = diff || 0, r = Math.floor(stage / PER), k = idOf(d, r) + 'a';
    if (B.seen[k]) return [];
    B.seen[k] = 1; B.seen[idOf(d, r) + 'b'] = 1;
    var out = [], p = pageOf(d, r, !!friend);
    if (p) out.push({ kind: 'page', d: d, r: r, page: p });
    out.push({ kind: 'after', d: d, r: r });
    return out;
  }
  function storyPages(state, friend) {
    var t = state.tier || 1;
    return { p1: PAGE1.map(function (id, i) { return { id: id, got: t - 1 > i }; }),
      p2: friend ? [] : PAGE2_IDS.map(function (id) { return { id: id, got: t >= PAGE2_TIER[id] }; }) };
  }

  // the words of a beat: [who, text] lines; a 'boss' line gets [ 'boss', text, boss name, boss picture id ]
  function bossOf(d, r) {
    var P = mod('progress', 'regionAt'), R = P ? P.regionAt(d, r) : null;
    if (!R) return { name: '보스', art: '' };
    return typeof R.boss === 'string' ? { name: R.boss, art: R.bossArt || '' } : { name: R.boss.name, art: R.boss.art };
  }
  function storyLines(beat, friend) {
    var LN = SD().lines, d = beat.d || 0, r = beat.r || 0, key = idOf(d, r), sky = d >= 5, out;
    if (beat.kind === 'pro') out = LN.pro;
    else if (beat.kind === 'act') out = LN.act[d] || [];
    else if (d === 0) out = (LN.part1[r] || {})[beat.kind === 'start' ? 'start' : beat.kind] || [];
    else if (beat.kind === 'start') out = (sky ? LN.sky : LN.ground)[r] || [];
    else {
      var k = beat.kind, late = !friend && LN.late[key] && LN.late[key][k], sp = LN.special[key] && LN.special[key][k];
      out = late || sp || (sky ? LN.gen3 : LN.gen2)[k] || [];
    }
    var b = null;
    return out.map(function (l) {
      if (l[0] !== 'boss') return l.slice();
      b = b || bossOf(d, r); return ['boss', l[1], b.name, b.art];
    });
  }

  // ---- 줄 세우기 (최종 검토 2026-12-02): kept here so Node tests can run them; js/story-ui.js uses them ----
  function late(b) { return !!b && (b.kind === 'page' || b.kind === 'after') && !b.replay; }
  function before(a, b) { return a.d < b.d || (a.d === b.d && a.r < b.r); }
  function same(a, b) { return a.d === b.d && a.r === b.r; }
  // a first boss win drops that chapter's (and older) waiting start/boss words; a new chapter start drops older chapters' words
  // — what was passed by while away is not told in a pile (the 이야기 창 can show it again)
  function storyQueuePush(queue, beats) {
    (beats || []).forEach(function (b) {
      if (!b.replay && b.d !== undefined) {
        for (var i = queue.length - 1; i >= 0; i--) {
          var q = queue[i]; if (q.replay || q.d === undefined || q.kind === 'act') continue;
          var drop = b.kind === 'start' ? before(q, b) : late(b) ? (q.kind === 'start' || q.kind === 'boss') && (same(q, b) || before(q, b)) : false;
          if (drop) queue.splice(i, 1);
        }
      }
      queue.push(b);
    });
    return queue;
  }
  // which beat to show next: while a celebration is owed (hold) only the page/after may go (they come before it)
  function storyNext(queue, hold) {
    if (!queue.length) return -1;
    if (!hold) return 0;
    for (var i = 0; i < queue.length; i++) if (late(queue[i])) return i;
    return -1;
  }

  // the beats still waiting are kept in the save (state.story.q), so closing the app before they show does not lose them
  var KINDS = { pro: 1, act: 1, start: 1, boss: 1, page: 1, after: 1 };
  function storyQueueSave(state, queue) {
    storyBox(state).q = (queue || []).filter(function (b) { return b && !b.replay && KINDS[b.kind]; }).slice(0, 12).map(function (b) {
      var o = { kind: b.kind }; if (b.d !== undefined) o.d = b.d; if (b.r !== undefined) o.r = b.r; if (b.page) o.page = b.page; return o;
    });
  }
  function storyQueueLoad(state) {
    var q = storyBox(state).q;
    return Array.isArray(q) ? q.filter(function (b) { return obj(b) && KINDS[b.kind]; }).map(function (b) { var o = {}; for (var k in b) o[k] = b[k]; return o; }) : [];
  }

  return { storyQueueSave: storyQueueSave, storyQueueLoad: storyQueueLoad, storyQueuePush: storyQueuePush, storyNext: storyNext, storyLines: storyLines, storyBox: storyBox, storyFront: storyFront, storyQuest: storyQuest, storyClaim: storyClaim, storyParse: parse,
    storyOnArea: storyOnArea, storyOnBossStart: storyOnBossStart, storyOnBossWin: storyOnBossWin, storyPages: storyPages, storyPageOf: pageOf, storyBestOf: bestOf };
});
