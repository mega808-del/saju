'use strict';
const CACHE = 'saju-pwa-20261205-v3';
const ASSETS = ['./', './index.html', './styles.css', './saju-pwa-share.css',
    './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './calendar.svg',
    './vendor-kor-lunar.min.js', './vendor-lunar-adapter.js', './pinch-zoom.js',
    './saju-engine.js', './saju-insight-data.js', './script.js', './saju-pwa-share.js',
    './myeongri-cheonganJiji.js', './myeongri-ohaeng.js', './myeongri-sipsung.js',
    './myeongri-janggan.js', './myeongri-hapChung.js', './myeongri-sinsal.js',
    './myeongri-daewunSeun.js', './myeongri-myeongri-insight.js', './saju-voice.js'];
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('saju-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
    const req=event.request;
    if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)) return;
    event.respondWith(fetch(req).catch(async()=>{
        const cached=await caches.match(req,{ignoreSearch:true});
        return cached || (req.mode==='navigate' ? await caches.match('./index.html') : Response.error());
    }));
});
