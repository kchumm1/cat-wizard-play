// 옛 주소(cat-wizard-play)의 일꾼 — 게임은 새 주소 nyang-astra로 이사함 (2026-12-08, tools/old-address/README.md)
// 홈 화면에 깔린 예전 앱의 일꾼이 이 파일로 바뀌면: 예전 판을 더는 내주지 않고, 이 자리에 그리는 새 주소 게임의 파일은
// 새 주소 일꾼이 받아 둔 것(같은 사이트라 저장소를 같이 씀)에서 먼저 찾고, 없으면 인터넷에서 받음.
const STUB = 'moved-stub';
const PAGES = ['./', 'index.html', 'friend.html'];
const NEW = '/nyang-astra/';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STUB).then((c) => c.addAll(PAGES.map((u) => new Request(u, { cache: 'no-cache' })))).catch(() => {}).then(() => self.skipWaiting()));
});
// 예전 판 캐시(cw-…)는 지우지 않음: 새 주소 일꾼이 쓰는 이름과 같아서 — 새 주소 일꾼이 자기 판을 켤 때 알아서 정리함
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
// 예전 판 화면이 「너 몇 판이야」 물으면 다른 판이라고 답해서, 그 화면이 한 번 다시 열리게 함
self.addEventListener('message', (e) => {
  if (e.data && e.data.cw === 'ver' && e.ports && e.ports[0]) e.ports[0].postMessage({ cw: 'ver', ver: '', built: '' });
});
// 새 주소 일꾼이 다 받아 둔 판(cw-sums.json이 있는 캐시)에서 찾기
function fromNewCache(bare) {
  return caches.keys().then((keys) => {
    const names = keys.filter((k) => k.startsWith('cw-'));
    const look = (i) => (i >= names.length ? Promise.resolve(null) : caches.open(names[i]).then((c) => c.match(NEW + 'cw-sums.json').then((done) => (done ? c.match(bare) : null)).then((hit) => hit || look(i + 1))));
    return look(0);
  }).catch(() => null);
}
// 다시 열면 바로 새 판 (2026-12-08, 형: 바로 반영이 안 돼): 사이트가 파일마다 10분 보관(max-age=600)을 달아 보내서, 새 판으로
// 다시 연(location.reload) 뒤에도 폰 브라우저가 화면 메모리에 들고 있던 예전 js를 그대로 다시 씀(시험: 저장소·인터넷 모두 새 판인데
// 게임은 예전 판). 코드 파일(js·html·css·json)은 내줄 때 「쓰기 전에 다시 물어보기」(no-cache)로 바꿔 달아서 늘 여기를 거치게 함.
// 그림·소리는 그대로(바뀌는 일이 드물고, 같은 그림을 여러 번 쓸 때 메모리에서 바로 쓰게)
const CODE = /\.(js|html|css|json|webmanifest)$|\/$/;
function ask(r) {
  if (!r || r.type === 'opaque' || !r.ok) return r;
  const h = new Headers(r.headers); h.set('cache-control', 'no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const bare = url.origin + url.pathname;
  if (url.pathname.startsWith(NEW)) {
    // 새 판 바로 받기 (2026-12-08, 형: 바로 반영이 안 돼): 게임 페이지가 새 판을 확인하고 바뀐 파일을 받을 때(?cwfresh)는
    // 받아 둔 것 말고 늘 사이트에서 — 새 주소 일꾼의 같은 규칙과 같음
    if (url.searchParams.has('cwfresh')) { e.respondWith(fetch(req.url, { cache: 'no-store' })); return; }
    // 새 주소 게임 페이지 자체는 늘 새로 (없으면 받아 둔 것)
    if (/\/(index\.html|friend\.html)?$/.test(url.pathname)) { e.respondWith(fetch(req).catch(() => fromNewCache(bare).then((hit) => hit || Response.error()))); return; }
    e.respondWith(fromNewCache(bare).then((hit) => hit || fetch(req)).then((r) => (CODE.test(url.pathname) ? ask(r) : r)));
    return;
  }
  // 옛 주소 자체(넘겨주기 페이지): 인터넷 먼저, 안 되면 받아 둔 것
  e.respondWith(fetch(req).catch(() => caches.open(STUB).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error())));
});
