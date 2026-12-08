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
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const bare = url.origin + url.pathname;
  if (url.pathname.startsWith(NEW)) {
    // 새 주소 게임 페이지 자체는 늘 새로 (없으면 받아 둔 것)
    if (/\/(index\.html|friend\.html)?$/.test(url.pathname)) { e.respondWith(fetch(req).catch(() => fromNewCache(bare).then((hit) => hit || Response.error()))); return; }
    e.respondWith(fromNewCache(bare).then((hit) => hit || fetch(req)));
    return;
  }
  // 옛 주소 자체(넘겨주기 페이지): 인터넷 먼저, 안 되면 받아 둔 것
  e.respondWith(fetch(req).catch(() => caches.open(STUB).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error())));
});
