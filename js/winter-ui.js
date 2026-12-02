// 겨울 이벤트 「눈꽃 축제」 창 (2026-12-02, 형: 이벤트에서만 하는 것 — 보스 + 상점, 세련되게).
// 탭 둘: 보스 도전(하루 3번·소탕) · 눈송이 상점(한정 코스튬·한정 펫·순록 조각·자원). 규칙은 js/winter-event.js,
// 도전·소탕·사기는 js/main.js (CW.weG = G: weView · winterStart · winterSweep · winterBuy).
//   CW.winterOpen(tab 'boss'|'shop', onClose) · CW.winterClose() · CW.winterIsOpen() · CW.winterSeenToday(day, mark)
//   CW.winterHtml(view, tab) (시험용) · CW.WE_ART (그림 이름: GPT 그림이 오기 전엔 있는 그림을 빌려 씀)
// 모양: 성운·겨울 테마와 상관없이 깊은 남색 + 서리 유리 + 은빛 테두리 + 샴페인 골드 (겨울 이벤트라서).
(function (root, f) { var m = f(root); if (typeof module !== 'undefined' && module.exports) module.exports = m; else { root.CW = root.CW || {}; Object.assign(root.CW, m); } })(this, function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function CWo() { return (!isNode && root && root.CW) || {}; }
  function DATA() { return isNode ? require('./data.js').DATA : CWo().DATA; }
  function A() { return CWo().ART_BASE || 'art/'; }
  // 그림 이름 (Task 7에서 GPT 그림으로: card → we-card, icon → we-icon, snow → ic-snow, boss → xmasBoss)
  var WE_ART = { card: 'we-card', icon: 'we-icon', snow: 'ic-snow', boss: 'xmasBoss' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function md(day) { var m = /^\d{4}-(\d{2})-(\d{2})$/.exec(day || ''); return m ? (+m[1]) + '월 ' + (+m[2]) + '일' : ''; }
  function img(id, cls) { return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + A() + id + '.webp" alt="" draggable="false">'; }
  function snowIco() { return img(WE_ART.snow, 'wesi'); }
  function ico(k) { var C = CWo(); return (C.giveIco && C.giveIco(k)) || ''; }
  var WHY = { snow: '눈송이가 모자라요', sold: '다 샀어요', nopet: '순록을 먼저 데려와요', have: '이미 가졌어요', over: '이벤트가 끝났어요',
    ticket: '오늘 도전을 다 했어요', busy: '지금은 다른 싸움 중이에요', net: '인터넷 연결이 필요해요', nope: '지금은 할 수 없어요' };

  // ---------- 칸 이름 ----------
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function itemName(x) {
    var D = DATA();
    if (x.costume) { var c = byId(D.costumes, x.costume); return c ? c.name : x.costume; }
    if (x.pet) { var p = byId(D.pets, x.pet); return p ? p.name : x.pet; }
    if (x.petFrag) { var q = byId(D.pets, x.petFrag); return (q ? q.short : '') + ' 조각'; }
    var g = x.give || {};
    if (g.gems) return '다이아 ' + num(g.gems);
    if (g.pulls) return '장비 뽑기 ' + g.pulls + '회';
    if (g.runeStone) return '룬석 ' + num(g.runeStone);
    if (g.sigilStone) return '신성석 ' + num(g.sigilStone);
    if (g.mana) return '마력석 ' + num(g.mana);
    return x.id;
  }
  function itemIco(x) {
    var D = DATA(), g = x.give || {};
    if (x.costume) {
      // 코스튬 목록과 같은 그림 (흰 바탕을 지운 것): CW.ICO.cosArt → 없으면 게임이 오려 둔 작은 그림
      var C = CWo(), c = byId(D.costumes, x.costume), u = (C.ICO && C.ICO.cosArt && C.ICO.cosArt(x.costume, true)) || (C.weG && C.weG.costumeThumb && C.weG.costumeThumb(x.costume));
      return u ? '<img class="weart" src="' + u + '" alt="" draggable="false">' : img(c ? c.art : 'hero', 'weart');
    }
    if (x.pet || x.petFrag) { var p = byId(D.pets, x.pet || x.petFrag); return img((p ? p.art : 'pet-egg') + (x.petFrag ? '-s' : ''), 'weart'); }
    var k = g.gems ? 'gem' : g.pulls ? 'pull' : g.runeStone ? 'runeStone' : g.sigilStone ? 'sigilStone' : g.mana ? 'mana' : '';   // CW.giveIco 이름 (js/notice-pages.js)
    return ico(k);
  }
  var BIG_LINE = { cos: '눈꽃의 가호 · 모든 피해 ×1.03 → 강화하면 ×1.15', pet: '눈꽃 축복 · 보스 피해 +30% · 모든 피해 +23%' };

  // ---------- 그리기 ----------
  function head(v) {
    return '<div class="wehead">' + img(WE_ART.card, 'wecardpic') +
      '<div class="wetitle"><b>눈꽃 축제</b><span>' + md(v.start) + ' ~ ' + md(v.end) + '</span></div>' +
      '<div class="wesnow" aria-label="가진 눈송이">' + snowIco() + '<b>' + num(v.snow) + '</b></div></div>';
  }
  function bossHtml(v) {
    if (!v.on) return '<div class="weboss off"><p class="weend">보스 도전은 끝났어요</p><p>눈송이 상점은 ' + md(v.shopEnd) + '까지 열려 있어요.</p></div>';
    var none = v.tickets < 1;
    return '<div class="weboss">' +
      '<div class="webpic">' + img(WE_ART.boss, 'webossimg') + '</div>' +
      '<h3>눈보라 대왕 눈사람</h3>' +
      '<p class="weinfo"><span>최고 기록 ' + v.best + '단계</span><span>오늘 남은 도전 ' + v.tickets + '/' + v.maxTickets + '</span></p>' +
      '<p class="wehint">30초 동안 준 피해만큼 단계가 올라요 · 단계마다 눈송이 ' + v.snowPerLv + '개 (최대 ' + v.lvCap + '단계)</p>' +
      (none ? '<p class="wehint strong">내일 다시 도전할 수 있어요</p>' : '') +
      '<div class="webtns"><button class="webtn pri" data-werun="1"' + (none ? ' disabled' : '') + '>도전</button>' +
      '<button class="webtn" data-wesweep="1"' + (none || !v.best ? ' disabled' : '') + '>소탕</button></div>' +
      '<p class="wehint">소탕은 도전 한 번으로 최고 기록의 눈송이를 바로 받아요</p></div>';
  }
  function buyBtn(x) {
    return '<button class="webuy" data-webuy="' + esc(x.id) + '"' + (x.can ? '' : ' disabled') + '>' + snowIco() + num(x.price) + '</button>';
  }
  function shopHtml(v) {
    var W = isNode ? require('./winter-event.js').WINTER_EVENT : CWo().WINTER_EVENT, src = {};
    ((W && W.shop) || []).forEach(function (x) { src[x.id] = x; });
    var big = v.shop.filter(function (x) { return x.costume || x.pet; }), rest = v.shop.filter(function (x) { return !x.costume && !x.pet; });
    var why = function (x) { return x.can ? '<small>남은 ' + x.left + '/' + x.max + '</small>' : '<small class="no">' + (WHY[x.why] || WHY.nope) + '</small>'; };
    return '<div class="weshop">' +
      big.map(function (x) {
        var s = src[x.id] || x;
        return '<div class="webig' + (x.can ? '' : ' off') + '"><div class="webigpic">' + itemIco(s) + '<em>한정</em></div>' +
          '<div class="webigtx"><b>' + esc(itemName(s)) + '</b><span>' + BIG_LINE[x.id] + '</span>' + why(x) + '</div>' + buyBtn(x) + '</div>';
      }).join('') +
      '<ul class="welist">' + rest.map(function (x) {
        var s = src[x.id] || x;
        return '<li class="' + (x.can ? '' : 'off') + '"><i class="weico">' + itemIco(s) + '</i><div><b>' + esc(itemName(s)) + '</b>' + why(x) + '</div>' + buyBtn(x) + '</li>';
      }).join('') + '</ul></div>';
  }
  function winterHtml(v, tab) {
    tab = tab === 'shop' ? 'shop' : 'boss';
    return head(v) +
      '<div class="wetabs" role="tablist"><button role="tab" data-wetab="boss" aria-selected="' + (tab === 'boss') + '">보스 도전</button>' +
      '<button role="tab" data-wetab="shop" aria-selected="' + (tab === 'shop') + '">눈송이 상점</button></div>' +
      '<div class="webody">' + (tab === 'boss' ? bossHtml(v) : shopHtml(v)) + '</div>';
  }

  // ---------- 창 ----------
  var fx = null, tab = 'boss', onClose = null, busy = false, downX = 0, downY = 0, moved = false;
  function G() { return CWo().weG; }
  function toast(m) { var C = CWo(); if (C.toast) C.toast(m); }
  function sound(k) { var g = G(); if (g && g.sound) g.sound(k); }
  function store(k, v) { try { if (v === undefined) return root.localStorage.getItem(k); root.localStorage.setItem(k, v); } catch (e) { return null; } }
  function view() { return G().weView(); }
  function css() {
    if (root.document.getElementById('we-css')) return;
    var s = root.document.createElement('style'); s.id = 'we-css';
    s.textContent = [
      '#weFx{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 10px calc(env(safe-area-inset-bottom,0px) + 10px);background:rgba(6,10,28,.72);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;word-break:keep-all}',
      '#weFx[hidden]{display:none}#weFx img{-webkit-touch-callout:none;pointer-events:none}',
      '#weFx .wecard{position:relative;width:min(94vw,440px);max-height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;border-radius:22px;color:#eef4ff;',
      'background:linear-gradient(180deg,rgba(28,40,78,.97),rgba(12,18,44,.98));box-shadow:0 0 0 1.5px rgba(214,228,255,.55),0 0 0 4px rgba(120,150,220,.18),0 18px 50px rgba(0,0,0,.55)}',
      '#weFx .wecard::-webkit-scrollbar{display:none}',
      '#weFx .wex{position:absolute;right:6px;top:6px;z-index:3;width:44px;height:44px;border:0;border-radius:50%;background:rgba(10,16,40,.55);color:#fff;font:400 26px/1 var(--display,inherit)}',
      '#weFx .wehead{position:relative;height:168px;overflow:hidden;border-radius:22px 22px 0 0}',
      '#weFx .wecardpic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
      '#weFx .wehead::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,16,40,0) 35%,rgba(12,18,44,.92))}',
      '#weFx .wetitle{position:absolute;left:16px;bottom:12px;z-index:1;display:flex;flex-direction:column;gap:2px}',
      '#weFx .wetitle b{font:400 28px/1.1 var(--display,inherit);color:#fff;text-shadow:0 0 12px rgba(160,200,255,.7),0 2px 4px rgba(0,0,0,.6)}',
      '#weFx .wetitle span{font:400 13px/1.2 var(--display,inherit);color:#dfe9ff;opacity:.9}',
      '#weFx .wesnow{position:absolute;right:58px;top:12px;z-index:1;display:flex;align-items:center;gap:4px;height:32px;padding:0 12px 0 6px;border-radius:999px;background:rgba(10,16,40,.6);box-shadow:inset 0 0 0 1px rgba(214,228,255,.5);font:400 16px/1 var(--display,inherit);color:#fff}',
      '#weFx .wesi{width:22px;height:22px;object-fit:contain;flex:none}',
      '#weFx .wetabs{position:sticky;top:0;z-index:2;display:flex;gap:6px;padding:10px 12px;background:rgba(14,22,52,.96)}',
      '#weFx .wetabs button{flex:1;min-height:44px;border:0;border-radius:12px;background:rgba(255,255,255,.07);color:#c9d6f5;font:400 16px/1 var(--display,inherit);box-shadow:inset 0 0 0 1px rgba(214,228,255,.18)}',
      '#weFx .wetabs button[aria-selected=true]{background:linear-gradient(180deg,#f6e7c6,#e2c58e);color:#2a2340;box-shadow:0 0 12px rgba(243,223,176,.45)}',
      '#weFx .webody{padding:4px 14px 16px}',
      '#weFx .weboss{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px}',
      '#weFx .webpic{width:170px;height:170px;display:flex;align-items:flex-end;justify-content:center;border-radius:50%;background:radial-gradient(circle at 50% 60%,rgba(160,200,255,.28),rgba(160,200,255,0) 70%)}',
      '#weFx .webossimg{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}',
      '#weFx .weboss h3{margin:0;font:400 20px/1.2 var(--display,inherit);color:#fff}',
      '#weFx .weinfo{display:flex;gap:8px;margin:0;flex-wrap:wrap;justify-content:center}',
      '#weFx .weinfo span{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(214,228,255,.28);font:400 14px/1.2 var(--display,inherit)}',
      '#weFx .wehint{margin:0;font-size:12.5px;line-height:1.45;color:#b9c7e8}#weFx .wehint.strong{color:#f3dfb0;font-size:14px}',
      '#weFx .webtns{display:flex;gap:10px;width:100%;margin-top:4px}',
      '#weFx .webtn{flex:1;min-height:52px;border:0;border-radius:14px;font:400 19px/1 var(--display,inherit);background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 0 0 1px rgba(214,228,255,.35)}',
      '#weFx .webtn.pri{background:linear-gradient(180deg,#f8ecd0,#e0c084);color:#2a2340;box-shadow:0 0 14px rgba(243,223,176,.4)}',
      '#weFx button:disabled{opacity:.42;filter:saturate(.4)}#weFx button:not(:disabled):active{transform:scale(.96)}',
      '#weFx .weboss.off{padding:28px 6px}#weFx .weend{margin:0;font:400 20px/1.3 var(--display,inherit);color:#fff}',
      '#weFx .weshop{display:flex;flex-direction:column;gap:10px}',
      '#weFx .webig{display:flex;align-items:center;gap:10px;padding:10px;border-radius:16px;background:linear-gradient(135deg,rgba(120,150,220,.2),rgba(243,223,176,.1));box-shadow:inset 0 0 0 1px rgba(243,223,176,.45)}',
      '#weFx .webigpic{position:relative;flex:none;width:76px;height:76px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:rgba(10,16,40,.5)}',
      '#weFx .webigpic em{position:absolute;left:-4px;top:-6px;padding:2px 7px;border-radius:999px;background:linear-gradient(180deg,#f8ecd0,#e0c084);color:#3a2a1a;font:400 11px/1.3 var(--display,inherit);font-style:normal}',
      '#weFx .weart{max-width:100%;max-height:100%;object-fit:contain}',
      '#weFx .webigtx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}',
      '#weFx .webigtx b,#weFx .welist b{font:400 15.5px/1.25 var(--display,inherit);color:#fff}#weFx .webigtx span{font-size:12px;line-height:1.35;color:#d4def5}',
      '#weFx small{font-size:11.5px;color:#9fb0d6}#weFx small.no{color:#f3c9a0}',
      '#weFx .webuy{flex:none;min-width:84px;min-height:44px;display:flex;align-items:center;justify-content:center;gap:3px;border:0;border-radius:12px;padding:0 10px;background:linear-gradient(180deg,#f8ecd0,#e0c084);color:#2a2340;font:400 15px/1 var(--display,inherit)}',
      '#weFx .welist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}',
      '#weFx .welist li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(214,228,255,.2)}',
      '#weFx .welist li>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
      '#weFx .weico{flex:none;width:40px;height:40px;display:flex;align-items:center;justify-content:center}#weFx .weico>*{max-width:100%;max-height:100%}',
      '#weFx .wegot{position:sticky;bottom:8px;margin:0 14px 10px;padding:10px 12px;border-radius:12px;background:rgba(20,30,64,.97);box-shadow:0 0 0 1px #f3dfb0;text-align:center;font:400 14px/1.4 var(--display,inherit);color:#f3dfb0;opacity:0;transform:translateY(8px);transition:.25s;pointer-events:none}',
      '#weFx .wegot.on{opacity:1;transform:none}',
      '#weFx .weask{position:fixed;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(6,10,28,.72)}',
      '#weFx .weask>div{width:82%;padding:18px;border-radius:16px;background:#1c2850;box-shadow:0 0 0 1.5px #f3dfb0;text-align:center;font:400 17px/1.45 var(--display,inherit)}',
      '#weFx .weask p{display:flex;gap:10px;margin:14px 0 0}#weFx .weask button{flex:1;min-height:46px;border:0;border-radius:12px;font:400 16px/1 var(--display,inherit);background:rgba(255,255,255,.12);color:#fff}',
      '#weFx .weask button.yes{background:linear-gradient(180deg,#f8ecd0,#e0c084);color:#2a2340}',
      // 가로 화면 (아이폰): 창은 화면 높이에 맞추고 위 그림을 낮게
      '@media (orientation:landscape) and (max-height:540px){#weFx .wecard{width:min(92vw,640px)}#weFx .wehead{height:86px}#weFx .wetitle b{font-size:22px}#weFx .wetabs{padding:6px 12px}#weFx .wetabs button{min-height:44px}',
      '#weFx .weboss{display:grid;grid-template-columns:150px 1fr;column-gap:16px;row-gap:6px;align-items:center;text-align:left;justify-items:start}#weFx .webpic{grid-row:1/span 6;width:150px;height:150px}#weFx .weboss>*:not(.webpic){grid-column:2}#weFx .weinfo{justify-content:flex-start}#weFx .webtn{min-height:46px}#weFx .weboss.off{display:block;text-align:center}}',
      '@media (prefers-reduced-motion:reduce){#weFx *{transition:none!important;animation:none!important}}'
    ].join('\n');
    root.document.head.appendChild(s);
  }
  function render() {
    var v = view();
    if (!v.shopOn) { winterClose(); return; }
    if (!v.on && tab === 'boss' && !v.shopOn) tab = 'shop';
    var top = fx.querySelector('.wecard'), y = top ? top.scrollTop : 0;
    fx.innerHTML = '<div class="wecard"><button class="wex" data-weclose="1" aria-label="닫기">×</button>' + winterHtml(v, tab) + '<p class="wegot"></p></div>';
    fx.querySelector('.wecard').scrollTop = y;
  }
  function got(msg) {
    var g = fx && fx.querySelector('.wegot'); if (!g) return;
    g.textContent = msg; g.classList.add('on'); clearTimeout(got.t); got.t = setTimeout(function () { g.classList.remove('on'); }, 2400);
  }
  function after(p, ok) {
    busy = true;
    Promise.resolve(p).then(function (r) {
      busy = false;
      if (!r || r.walletFail) return;
      if (!r.ok) { toast(WHY[r.code] || WHY.nope); if (winterIsOpen()) render(); return; }
      if (winterIsOpen()) { render(); ok(r); }
    }, function () { busy = false; });
  }
  function run() {
    var r = G().winterStart();
    if (r === 'ok' || r === 'loading') { winterClose(); return; }
    toast(WHY[r] || WHY.nope);
  }
  function askBuy(id) {
    var v = view(), x = null; v.shop.forEach(function (s) { if (s.id === id) x = s; });
    if (!x) return;
    if (!x.can) { toast(WHY[x.why] || WHY.nope); return; }
    var W = CWo().WINTER_EVENT, src = null; (W ? W.shop : []).forEach(function (s) { if (s.id === id) src = s; });
    var d = root.document.createElement('div'); d.className = 'weask';   // 창 전체에 고정 (상점을 내려 둔 채 눌러도 보이게)
    d.innerHTML = '<div>눈송이 ' + num(x.price) + '개로<br><b>' + esc(itemName(src || x)) + '</b>을(를) 살까요?<p><button data-weno="1">다음에</button><button class="yes" data-weyes="' + esc(id) + '">살게요</button></p></div>';
    fx.appendChild(d);
  }
  function buy(id) {
    var W = CWo().WINTER_EVENT, src = null; (W ? W.shop : []).forEach(function (s) { if (s.id === id) src = s; });
    after(G().winterBuy(id), function () { got((src ? itemName(src) : '') + ' 받았어요!'); });
  }
  function onClick(e) {
    if (moved) { moved = false; return; }
    var t = e.target.closest('[data-wetab],[data-weclose],[data-werun],[data-wesweep],[data-webuy],[data-weyes],[data-weno]'); if (!t || t.disabled) return;
    var d = t.dataset;
    if (d.weclose) { sound('click'); winterClose(); return; }
    if (d.wetab) { if (d.wetab !== tab) { tab = d.wetab; sound('click'); render(); fx.querySelector('.wecard').scrollTop = 0; } return; }
    if (busy) return;
    if (d.weno) { t.closest('.weask').remove(); return; }
    if (d.weyes) { var id = d.weyes; t.closest('.weask').remove(); buy(id); return; }
    if (d.werun) { sound('click'); run(); return; }
    if (d.wesweep) { after(G().winterSweep(), function (r) { got('눈송이 +' + num(r.snow) + ' (' + r.level + '단계 소탕)'); }); return; }
    if (d.webuy) { askBuy(d.webuy); }
  }
  function winterOpen(t, close) {
    var C = CWo(); if (!C.weG || !root.document) { if (close) close(); return false; }
    if (!view().shopOn) { if (close) close(); return false; }
    css();
    if (!fx) {
      fx = root.document.createElement('div'); fx.id = 'weFx'; fx.setAttribute('role', 'dialog'); fx.setAttribute('aria-label', '눈꽃 축제');
      root.document.body.appendChild(fx);
      fx.addEventListener('click', onClick);
      fx.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      fx.addEventListener('selectstart', function (e) { e.preventDefault(); });
      fx.addEventListener('pointerdown', function (e) { downX = e.clientX; downY = e.clientY; moved = false; });
      fx.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') { if (Math.abs(e.clientX - downX) > 8 || Math.abs(e.clientY - downY) > 8) moved = true; } });
    }
    tab = t === 'shop' || !view().on ? 'shop' : 'boss'; onClose = close || null; busy = false;
    fx.hidden = false; render(); sound('click');
    return true;
  }
  function winterClose() {
    if (!fx || fx.hidden) return;
    fx.hidden = true; fx.innerHTML = '';
    var c = onClose; onClose = null; if (c) c();
  }
  function winterIsOpen() { return !!fx && !fx.hidden; }
  // 오늘 창을 이미 저절로 보여 줬는지 (하루 한 번, 폰에만 기억)
  function winterSeenToday(day, mark) { if (mark) store('cw-we-seen', day); return store('cw-we-seen') === day; }
  return { WE_ART: WE_ART, winterHtml: winterHtml, winterOpen: winterOpen, winterClose: winterClose, winterIsOpen: winterIsOpen, winterSeenToday: winterSeenToday };
});
