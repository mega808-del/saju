/* ═══════════════════════════════════════════════════════════════
   이성효의 명리학 - 신규 PWA 앱 설치 모듈 (v1.1)
   ─────────────────────────────────────────────────────────────
   - 기존 사주 JavaScript(script.js 등)와 완전 독립된 신규 모듈
   - 신규 변수/함수 접두사: SAJU_PWA_ (앱 설치)
   - 신규 HTML ID: saju-pwa-*
   - 참고: 날짜 계산기 프로그램의 앱 설치/공유 "동작 방식과 구현 구조" 이식
   - 기존 함수·변수·이벤트를 덮어쓰지 않습니다.
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    /* ═══════════════════════════════════════════
       외부 브라우저에서 열 URL (인앱 브라우저 → 설치 안내용)
       ═══════════════════════════════════════════ */
    var SAJU_SHARE_URL = 'https://mega808-del.github.io/saju/';

    /* ═══════════════════════════════════════════
       브라우저 감지 (카카오톡 등 인앱 브라우저)
       ═══════════════════════════════════════════ */
    var SAJU_PWA_ua = navigator.userAgent || '';
    var SAJU_PWA_isAndroid = /Android/i.test(SAJU_PWA_ua);
    var SAJU_PWA_isIOS = /iPhone|iPad|iPod/i.test(SAJU_PWA_ua);
    var SAJU_PWA_isInAppBrowser = /KAKAOTALK|KakaoTalk/i.test(SAJU_PWA_ua)
        || /inapp|NAVER|Daum|Whale/i.test(SAJU_PWA_ua)
        || /FBAN|FBAV|Instagram/i.test(SAJU_PWA_ua);

    /* ═══════════════════════════════════════════
       신규 요소 참조 (body 최하단에 추가된 요소)
       ═══════════════════════════════════════════ */
    var SAJU_PWA_installBtn = document.getElementById('saju-pwa-install-btn');
    var SAJU_PWA_installModal = document.getElementById('saju-pwa-install-modal');
    var SAJU_PWA_installDesc = document.getElementById('saju-pwa-install-desc');
    var SAJU_PWA_installExt = document.getElementById('saju-pwa-install-ext');
    var SAJU_PWA_installGuide = document.getElementById('saju-pwa-install-guide');
    var SAJU_PWA_installCloseBtn = document.getElementById('saju-pwa-install-close');
    var SAJU_PWA_openBrowserBtn = document.getElementById('saju-pwa-open-browser');
    var SAJU_PWA_fab = document.getElementById('saju-pwa-fab');

    /* ═══════════════════════════════════════════
       모달 공통 열기/닫기
       ═══════════════════════════════════════════ */
    function SAJU_PWA_showModal(el) {
        if (!el) return;
        el.classList.add('show');
        if (SAJU_PWA_fab) SAJU_PWA_fab.style.visibility = 'hidden';
    }
    function SAJU_PWA_hideModal(el) {
        if (!el) return;
        el.classList.remove('show');
        if (SAJU_PWA_fab) SAJU_PWA_fab.style.visibility = 'visible';
    }
    /* 오버레이(배경) 클릭 시 닫기 */
    if (SAJU_PWA_installModal) {
        SAJU_PWA_installModal.addEventListener('click', function (e) {
            if (e.target === SAJU_PWA_installModal) SAJU_PWA_hideModal(SAJU_PWA_installModal);
        });
    }
    /* Escape 키로 설치 모달 닫기 */
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            SAJU_PWA_hideModal(SAJU_PWA_installModal);
        }
    });

    /* ═══════════════════════════════════════════
       [PWA] 앱 설치
       ═══════════════════════════════════════════ */
    var SAJU_PWA_deferredPrompt = null;
    var SAJU_PWA_isInstalled = false;

    /* 이미 홈 화면에서 실행 중(standalone)이면 설치 버튼 숨김 */
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        SAJU_PWA_isInstalled = true;
    }
    function SAJU_PWA_refreshInstallBtn() {
        if (SAJU_PWA_isInstalled && SAJU_PWA_installBtn) {
            SAJU_PWA_installBtn.style.display = 'none';
        }
    }
    SAJU_PWA_refreshInstallBtn();

    /* 설치 프롬프트 준비 (Chromium 계열 — Android Chrome / 삼성 인터넷 / PC Chrome/Edge) */
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        SAJU_PWA_deferredPrompt = e;
    });
    /* 설치 완료 */
    window.addEventListener('appinstalled', function () {
        SAJU_PWA_deferredPrompt = null;
        SAJU_PWA_isInstalled = true;
        SAJU_PWA_refreshInstallBtn();
    });

    /* ─── 설치 안내 모달 (iOS Safari / 인앱 브라우저 / 미지원 환경) ─── */
    function SAJU_PWA_showInstallModal() {
        if (!SAJU_PWA_installModal) return;
        var desc = '브라우저 주소창의 설치 아이콘 또는 메뉴(⋮)에서 "앱 설치" 또는 "홈 화면에 추가"를 선택하면 앱처럼 사용할 수 있습니다.';
        var showExt = false;
        var showGuide = false;

        if (SAJU_PWA_isAndroid && SAJU_PWA_isInAppBrowser) {
            /* 카카오톡 등 인앱 브라우저: 외부 브라우저에서 열도록 안내 */
            desc = '앱 설치를 위해 Chrome 또는 삼성 인터넷에서 열어주세요.';
            showExt = true;
            showGuide = true;
        } else if (SAJU_PWA_isIOS) {
            desc = "Safari 하단(또는 상단)의 '공유' 버튼(□↑)을 누른 뒤, '홈 화면에 추가'를 선택하면 스마트폰 앱으로 설치할 수 있습니다.";
        } else if (SAJU_PWA_isAndroid) {
            desc = '브라우저 주소창(또는 메뉴 ⋮)의 "앱 설치" 또는 "홈 화면에 추가"를 누르면 앱처럼 설치할 수 있습니다.';
        }

        if (SAJU_PWA_installDesc) SAJU_PWA_installDesc.textContent = desc;
        if (SAJU_PWA_installExt) SAJU_PWA_installExt.style.display = showExt ? 'block' : 'none';
        if (SAJU_PWA_installGuide) {
            SAJU_PWA_installGuide.style.display = showGuide ? 'block' : 'none';
            if (showGuide) {
                SAJU_PWA_installGuide.textContent = '※ 자동으로 열리지 않으면 카카오톡 우측 상단 ⋮ 메뉴 → "다른 브라우저에서 열기"를 선택해 주세요.';
            }
        }
        SAJU_PWA_showModal(SAJU_PWA_installModal);
    }

    if (SAJU_PWA_installBtn) {
        SAJU_PWA_installBtn.addEventListener('click', function () {
            /* beforeinstallprompt 로 저장된 프롬프트가 있을 때만 공식 설치 대화상자 실행
               (미지원 환경에서 prompt() 를 강제 실행하지 않음) */
            if (SAJU_PWA_deferredPrompt) {
                try {
                    SAJU_PWA_deferredPrompt.prompt();
                    SAJU_PWA_deferredPrompt.userChoice.then(function (choice) {
                        SAJU_PWA_deferredPrompt = null;
                        if (choice && choice.outcome === 'accepted') {
                            SAJU_PWA_isInstalled = true;
                            SAJU_PWA_refreshInstallBtn();
                        }
                    }).catch(function () {
                        SAJU_PWA_deferredPrompt = null;
                        SAJU_PWA_showInstallModal();
                    });
                } catch (err) {
                    SAJU_PWA_deferredPrompt = null;
                    SAJU_PWA_showInstallModal();
                }
            } else {
                SAJU_PWA_showInstallModal();
            }
        });
    }
    if (SAJU_PWA_installCloseBtn) {
        SAJU_PWA_installCloseBtn.addEventListener('click', function () {
            SAJU_PWA_hideModal(SAJU_PWA_installModal);
        });
    }

    /* ─── 인앱 브라우저 → 외부 브라우저에서 열기 (삼성 인터넷 우선, Chrome 폴백) ─── */
    function SAJU_PWA_openExternalBrowser() {
        SAJU_PWA_hideModal(SAJU_PWA_installModal);
        /* Android 가 아닌 환경(데스크톱 등)에서는 intent 방식이 동작하지 않으므로 새 탭으로 대체 */
        if (!SAJU_PWA_isAndroid) {
            window.open(SAJU_SHARE_URL, '_blank');
            return;
        }
        var started = Date.now();
        var samsungIntent = 'intent://mega808-del.github.io/saju/#Intent;scheme=https;package=com.sec.android.app.sbrowser;end';
        var chromeIntent = 'intent://mega808-del.github.io/saju/#Intent;scheme=https;package=com.android.chrome;end';
        try {
            window.location.href = samsungIntent;
        } catch (err) {
            try { window.location.href = chromeIntent; } catch (err2) { window.open(SAJU_SHARE_URL, '_blank'); }
            return;
        }
        /* 1.5초 내에 삼성 인터넷이 열리지 않으면 Chrome intent 로 폴백 */
        var check = setInterval(function () {
            if (document.visibilityState === 'hidden') { clearInterval(check); return; }
            if (Date.now() - started > 1500) {
                clearInterval(check);
                try { window.location.href = chromeIntent; } catch (err3) { window.open(SAJU_SHARE_URL, '_blank'); }
            }
        }, 200);
    }
    if (SAJU_PWA_openBrowserBtn) {
        SAJU_PWA_openBrowserBtn.addEventListener('click', SAJU_PWA_openExternalBrowser);
    }

    /* ═══════════════════════════════════════════
       [PWA] 서비스 워커 등록
       - HTTPS 또는 localhost 에서만 등록 (file:// 더블클릭은 건너뜀)
       ═══════════════════════════════════════════ */
    if ('serviceWorker' in navigator
        && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('./sw.js').catch(function (err) {
                console.warn('[PWA] 서비스 워커 등록 실패:', err);
            });
        });
    }
})();
