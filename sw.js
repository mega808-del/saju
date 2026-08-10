/* ================================================================
* 이성효의 명리학 — 서비스 워커 (최소 구성)
* - 설치 시 즉시 활성화(skipWaiting), 페이지 제어(clients.claim)
* - 캐시 정책이나 데이터 처리에 일절 영향을 주지 않음 (캐시 없음)
* - fetch 핸들러는 Chrome PWA 설치 인식(installability)을 위한 최소
*   등록이며, 요청을 가로채지 않고 네트워크 그대로 통과시킵니다.
* ================================================================ */
'use strict';

self.addEventListener('install', function () {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(self.clients.claim());
});

/* 요청 가로채지 않음 (네트워크 그대로 통과) */
self.addEventListener('fetch', function () {});
