'use strict';
/* ★ v12.7: 명리 용어를 일반인 눈높이로 풀고 용어는 괄호에 남겼다 — 캐시를 올린다
   ★ v12.6: 상담 전체의 반복 문구·낱말을 전수 감사해 표현을 돌려 쓰도록 다시 썼다(타고난 결·글자·올해·먼저 …) — 캐시 이름을 올린다
   (v11.1 방식 유지: 모든 요청을 HTTP 캐시(max-age 600초)까지 건너뛰어 네트워크에서 새로 받는다).
   네트워크가 실패하면 마지막으로 저장된 사본으로 동작한다(오프라인 지원 유지). */
const CACHE = 'saju-pwa-20261211-v22';
const ASSETS = ['./', './index.html', './styles.css', './saju-pwa-share.css',
    './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './calendar.svg',
    './vendor-kor-lunar.min.js', './vendor-lunar-adapter.js', './pinch-zoom.js',
    './saju-engine.js', './saju-insight-data.js', './script.js', './saju-settings.js', './saju-v12.js', './saju-pwa-share.js',
    './myeongri-cheonganJiji.js', './myeongri-ohaeng.js', './myeongri-sipsung.js',
    './myeongri-janggan.js', './myeongri-hapChung.js', './myeongri-sinsal.js',
    './myeongri-daewunSeun.js', './myeongri-myeongri-insight.js', './saju-voice.js'];
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await Promise.all(ASSETS.map(async url => {
            try {
                const res = await fetch(new Request(url, { cache: 'reload' }));
                if (res && res.ok) await cache.put(url, res.clone());
            } catch (err) { /* 오프라인 설치: 건너뛰고 다음 접속에서 채운다 */ }
        }));
        await self.skipWaiting();
    })());
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('saju-pwa-') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
    event.respondWith((async () => {
        try {
            const fresh = await fetch(req.url, { cache: 'reload', credentials: 'same-origin' });
            if (fresh && fresh.ok) return fresh;
            throw new Error('network response not ok');
        } catch (err) {
            const cached = await caches.match(req, { ignoreSearch: true });
            return cached || (req.mode === 'navigate' ? await caches.match('./index.html') : Response.error());
        }
    })());
});
