// 랭킹 화면 (2026-12-02, 형: 무한의 탑 주간 · 전투력 순위, 형꺼만 — docs/superpowers/specs/2026-12-02-ranking-design.md 7장).
// 더보기 › 랭킹 (js/ui.js morePanel). The boards come from the Edge Function rank through G.rank.board (js/rank.js);
// the panel is drawn from what was last received, so the menu's 0.3초 redraw shows a new answer by itself, and a board
// is asked for again only when it is over a minute old (or 다시 시도). Nicknames only — the server sends nothing else.
//   rankPanel(G)        the panel (asks for the open board when it is old)
//   rankHtml(view, now) the same, from a view { tab, data: { tower, power, wboss }, err, loading, noid } (tests)
//   rankTab(name) · rankRetry() · rankLeft(ends, now) · rankList(ans, score) · rankCss() (the rows and their look, also for js/wboss-ui.js)
// 세 번째 탭 「월드 보스」 (2026-12-03, 월드 보스 계획 Task 8): 월드 보스 창의 순위와 같은 내용 (js/wboss-ui.js wbBoardHtml),
// 답은 G.wboss.board('this') (js/wboss.js). 랭킹 판은 그대로 형꺼만 (js/ui.js morePanel) — 친구는 월드 보스 창에서 봄.
// Local only: ?rkdemo=1 on localhost shows made-up boards (35명, 나는 33등) to check the screen.
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function fmt(n) { return (isNode ? require('./num.js') : root.CW).fmt(n); }
  function wbBoard(ans, now) { var W = isNode ? require('./wboss-ui.js') : root.CW; return W.wbBoardHtml ? W.wbBoardHtml(ans, now) : ''; }
  var TABS = [['tower', '탑 주간'], ['power', '전투력'], ['wboss', '월드 보스']];
  function tabOf(name) { return name === 'power' || name === 'wboss' ? name : 'tower'; }
  var AGE = 60000;
  var V = { tab: 'tower', data: {}, err: {}, loading: {}, at: {} };

  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function rankLeft(ends, now) {
    var m = Math.floor((ends - now) / 60000);
    if (!(m > 0)) return '곧 끝나요';
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? d + '일 ' + h + '시간' : h ? h + '시간 ' + mm + '분' : mm + '분';
  }
  function row(r, score, extra) {
    var medal = r.rank <= 3 ? ' rk' + r.rank : '';
    return '<div class="row rkr' + medal + (extra || '') + (r.me ? ' me"' : '"') + '><b class="rkn">' + r.rank + '</b>' +
      '<div class="info"><div class="name">' + esc(r.nick) + '</div></div><b class="rksc">' + score(r) + '</b></div>';
  }
  function list(ans, score) {
    var h = '<div class="list rkl">' + ans.rows.map(function (r) { return row(r, score); }).join('') + '</div>';
    var inTop = ans.rows.some(function (r) { return r.me; });
    if (ans.me && !inTop) h += '<div class="rkgap">⋮</div><div class="list rkl rkmine">' + row(ans.me, score) + '</div>';
    return h;
  }
  function towerHtml(t, now, noid) {
    var score = function (r) { return won(r.score) + '층'; };
    var h = '<div class="rkinfo"><span>무한의 탑 · 이번 주에 오른 층</span><b>남은 시간 ' + rankLeft(t.ends, now) + '</b></div>';
    h += t.rows.length ? list(t, score) : '<p class="rknote">아직 이번 주에 오른 사람이 없어요. 첫 번째가 되어 보세요!</p>';
    if (!t.me && !noid && t.rows.length) h += '<p class="rknote">이번 주에 탑을 한 층 오르면 순위에 올라가요.</p>';
    var rw = t.rewards || { table: [], climbed: 0 }, from = 1;
    h += '<div class="subh">이번 주 보상 (다이아, 운영자 확인 뒤 우편으로)</div><div class="rkrw">' +
      rw.table.map(function (x) { var s = (from === x.to ? x.to + '등' : from + '~' + x.to + '등'); from = x.to + 1; return '<span><em>' + s + '</em><i class="gem"></i>' + won(x.gems) + '</span>'; }).join('') +
      '<span><em>' + from + '등부터</em><i class="gem"></i>' + won(rw.climbed) + '</span></div>' +
      '<p class="rksmall">한 층이라도 오른 사람은 모두 받아요.</p>';
    if (t.last) h += '<p class="rknote rklast">지난 주 내 결과 · <b>' + t.last.rank + '등</b> (' + won(t.last.score) + '층) · 다이아 ' + won(t.last.gems) + ' · <b>' + (t.last.sent ? '보냄 — 우편함을 확인해 주세요' : '확인 중') + '</b></p>';
    return h;
  }
  function powerHtml(p) {
    var h = '<div class="rkinfo"><span>지금 전투력 (서버에 저장된 진행으로 계산)</span></div>';
    h += p.rows.length ? list(p, function (r) { return fmt(r.power); }) : '<p class="rknote">아직 전투력을 잰 사람이 없어요.</p>';
    return h + '<p class="rknote">펫 버프·물약처럼 잠깐 붙는 힘은 빼고 재요. 전투력 순위는 보상이 없어요.</p>';
  }
  function rankHtml(view, now) {
    var tab = tabOf(view.tab), ans = view.data && view.data[tab];
    var tabs = '<div class="jump three rkjump" role="tablist">' + TABS.map(function (x) {
      return '<button role="tab" aria-selected="' + (x[0] === tab) + '" data-rk-tab="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    var h = '<h3>랭킹</h3>' + tabs;
    if (view.noid) h += '<p class="rknote">아이디를 만들면 순위에 올라가요. (설정 › 로그아웃 뒤 「아이디 만들기」)</p>';
    if (ans) h += tab === 'power' ? powerHtml(ans) : tab === 'wboss' ? wbBoard(ans, now) : towerHtml(ans, now, view.noid);
    else if (view.loading && view.loading[tab]) h += '<div class="rkstate">순위를 불러오는 중…</div>';
    else if (view.err && view.err[tab] === 'off') h += '<div class="rkstate">여기서는 순위를 볼 수 없어요.</div>';
    else h += '<div class="rkstate">순위를 불러오지 못했어요.<br><button class="btn" data-rk-retry="1">다시 시도</button></div>';
    return h;
  }

  // ---- the game page
  function demo() {
    try { return /^(localhost|127\.0\.0\.1)$/.test(root.location.hostname) && /[?&]rkdemo=1/.test(root.location.search); } catch (e) { return false; }
  }
  function demoBoard(tab, now) {
    var rows = [], names = ['귤귤귤귤귤', '별빛냥', '<b>굵게</b>', '아주긴닉네임여덟', '냥', '마법고양이'];
    for (var i = 0; i < 35; i++) rows.push({ rank: i + 1, nick: names[i % names.length] + (i > 5 ? i : ''), score: 60 - i, power: 3e48 / (i + 1), me: i === 32 });
    var mine = rows[32];
    if (tab === 'power') return { code: 'ok', board: 'power', rows: rows.slice(0, 30), me: mine };
    if (tab === 'wboss') {
      rows.forEach(function (r, i) { r.dmg = 9.5e8 / (i + 1); });
      return { code: 'ok', week: '', ends: now + (3 * 24 + 4) * 3600e3 + 60e3, rows: rows.slice(0, 30), me: mine,
        rewards: { table: [{ to: 1, gems: 3000 }, { to: 3, gems: 2000 }, { to: 10, gems: 1000 }], hit: 200 }, last: { rank: 7, dmg: 3.2e7, gems: 1000, sent: true } };
    }
    return { code: 'ok', board: 'tower', week: '', ends: now + (3 * 24 + 4) * 3600e3 + 60e3, rows: rows.slice(0, 30), me: mine,
      rewards: { table: [{ to: 1, gems: 3000 }, { to: 3, gems: 2000 }, { to: 10, gems: 1000 }], climbed: 200 }, last: { rank: 5, score: 12, gems: 1000, sent: false } };
  }
  function want(G, tab, now) {
    if (V.loading[tab] || (V.at[tab] && now - V.at[tab] < AGE)) return;
    if (demo()) { V.data[tab] = demoBoard(tab, now); V.at[tab] = now; return; }
    var wb = tab === 'wboss';   // 월드 보스 순위는 월드 보스 함수에서 (js/wboss.js board)
    if (wb ? !(G.wboss && G.wboss.board) : !G.rank) { V.err[tab] = 'off'; V.at[tab] = now; return; }
    V.loading[tab] = true;
    Promise.resolve(wb ? G.wboss.board('this') : G.rank.board(tab, 'this')).then(function (j) {
      V.loading[tab] = false; V.at[tab] = Date.now();
      if (j && j.code === 'ok') { V.data[tab] = j; V.err[tab] = ''; } else V.err[tab] = (j && j.code) || 'net';
    }, function () { V.loading[tab] = false; V.at[tab] = Date.now(); V.err[tab] = 'net'; });
  }
  function css() {
    var d = root.document;
    if (!d || d.getElementById('rk-css')) return;
    var s = d.createElement('style'); s.id = 'rk-css';
    s.textContent = '#panel .rkjump{position:static;background:none;margin:2px 0 10px;padding:0}' +
      '#panel .rkjump button{min-height:44px}' +
      '.rkl{gap:6px}.rkl .rkr{min-height:54px;padding:8px 12px}' +
      '.rkr .rkn{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:800 15px var(--display);background:rgba(255,255,255,.12);color:#fff}' +
      '.rkr.rk1 .rkn{background:linear-gradient(160deg,#ffe58a,#d6a12c);color:#4d3300;box-shadow:0 0 10px rgba(255,214,120,.55)}' +
      '.rkr.rk2 .rkn{background:linear-gradient(160deg,#f6f8fc,#a7afbf);color:#2f3646}' +
      '.rkr.rk3 .rkn{background:linear-gradient(160deg,#f3bf92,#ad6a38);color:#3d1d06}' +
      '.rkr .info .name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.rkr .rksc{flex:none;font:800 15px var(--display);font-variant-numeric:tabular-nums}' +
      '.rkr.me{box-shadow:inset 0 0 0 2px rgba(255,214,120,.9),0 0 12px rgba(255,214,120,.25)!important}' +
      '.rkinfo{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:13px;margin:2px 2px 8px;color:rgba(255,255,255,.8);text-shadow:0 1px 2px rgba(0,0,0,.35)}.rkinfo b{color:#ffe08a;font-weight:800}' +
      '.rkgap{text-align:center;opacity:.55;line-height:1;margin:4px 0}' +
      '.rknote{padding:10px 12px;border-radius:14px;background:rgba(14,18,48,.5);color:#f3f4ff;font-size:13px;line-height:1.55;margin:8px 0}.rknote b{color:#ffe08a}' +
      '.rksmall{font-size:12px;margin:6px 2px 0;color:rgba(255,255,255,.75);text-shadow:0 1px 2px rgba(0,0,0,.35)}' +
      // 밝은 칸에 진한 글씨 — 어두운 성운 바탕 위에서도 읽히게 (2026-12-03 공개 전 점검: 글자가 배경에 묻혀 빈 화면처럼 보였음)
      '.rkstate{padding:18px 14px;margin:12px 4px;text-align:center;font-size:14px;line-height:1.6;color:#30364d;background:rgba(255,255,255,.9);border-radius:16px;box-shadow:0 4px 14px rgba(20,16,60,.18)}.rkstate .btn{margin-top:10px;min-height:44px;padding:0 22px}' +
      '.rkrw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' +
      '.rkrw span{display:flex;align-items:center;gap:5px;padding:9px 10px;border-radius:12px;background:rgba(14,18,48,.5);color:#fff;font-weight:800;font-variant-numeric:tabular-nums}' +
      '.rkrw em{font-style:normal;font-weight:700;color:#dfe3ff;margin-right:auto;white-space:nowrap}';
    d.head.appendChild(s);
  }
  function rankPanel(G) {
    var now = Date.now();
    css();
    want(G, V.tab, now);
    var noid = !demo() && !!(G.loginGate && !G.loginGate.loginId());
    return rankHtml({ tab: V.tab, data: V.data, err: V.err, loading: V.loading, noid: noid }, now);
  }
  function rankTab(name) { V.tab = tabOf(name); }
  function rankRetry() { V.at[V.tab] = 0; V.err[V.tab] = ''; }
  return { rankPanel: rankPanel, rankHtml: rankHtml, rankTab: rankTab, rankRetry: rankRetry, rankLeft: rankLeft, rankList: list, rankCss: css };
});
