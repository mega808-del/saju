/* ═══════════════════════════════════════════════════════════════
   이성효의 명리학 - 신규 PWA 앱 설치 & 공유 모듈 (v1.0)
   ─────────────────────────────────────────────────────────────
   - 기존 사주 JavaScript(script.js 등)와 완전 독립된 신규 모듈
   - 신규 변수/함수 접두사: SAJU_PWA_ (앱 설치) / SAJU_SHARE_ (공유)
   - 신규 HTML ID: saju-pwa-* / saju-share-*
   - 참고: 날짜 계산기 프로그램의 앱 설치/공유 "동작 방식과 구현 구조" 이식
   - 기존 함수·변수·이벤트를 덮어쓰지 않습니다.
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    /* ═══════════════════════════════════════════
       공유 데이터 (고정)
       ═══════════════════════════════════════════ */
    var SAJU_SHARE_URL = 'https://mega808-del.github.io/saju/';
    var SAJU_SHARE_TITLE = '이성효의 명리학';
    var SAJU_SHARE_TEXT = '이성효의 명리학 사주팔자 프로그램을 확인해 보세요.';
    var SAJU_SHARE_DATA = { title: SAJU_SHARE_TITLE, text: SAJU_SHARE_TEXT, url: SAJU_SHARE_URL };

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
    var SAJU_SHARE_btn = document.getElementById('saju-share-btn');
    var SAJU_SHARE_sheet = document.getElementById('saju-share-sheet');
    var SAJU_SHARE_kakaoBtn = document.getElementById('saju-share-kakao');
    var SAJU_SHARE_smsBtn = document.getElementById('saju-share-sms');
    var SAJU_SHARE_copyBtn = document.getElementById('saju-share-copy');
    var SAJU_SHARE_sheetCloseBtn = document.getElementById('saju-share-sheet-close');
    var SAJU_PWA_fab = document.getElementById('saju-pwa-fab');

    /* ═══════════════════════════════════════════
       신규 토스트 (기존 showToast 와 독립 — 동일 디자인)
       ═══════════════════════════════════════════ */
    function SAJU_SHARE_toast(msg, icon) {
        var container = document.getElementById('toastContainer');
        if (!container) return;
        var el = document.createElement('div');
        el.className = 'toast saju-share-toast';
        el.innerHTML = (icon ? '<span>' + icon + '</span> ' : '') + msg;
        container.appendChild(el);
        setTimeout(function () {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 2500);
    }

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
    if (SAJU_SHARE_sheet) {
        SAJU_SHARE_sheet.addEventListener('click', function (e) {
            if (e.target === SAJU_SHARE_sheet) SAJU_PWA_hideModal(SAJU_SHARE_sheet);
        });
    }
    /* Escape 키로 모든 신규 모달 닫기 */
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            SAJU_PWA_hideModal(SAJU_PWA_installModal);
            SAJU_PWA_hideModal(SAJU_SHARE_sheet);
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
        SAJU_PWA_hideModal(SAJU_SHARE_sheet);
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
       [SHARE] 공유하기 — Native Web Share API 우선,
       미지원/차단 시 모바일 Custom Share Sheet (카카오톡/문자/링크 복사)
       ═══════════════════════════════════════════ */
    function SAJU_SHARE_openSheet() {
        SAJU_PWA_showModal(SAJU_SHARE_sheet);
    }
    function SAJU_SHARE_closeSheet() {
        SAJU_PWA_hideModal(SAJU_SHARE_sheet);
    }

    /* ─── 링크 복사 (복사 성공 시에만 토스트 표시) ─── */
    function SAJU_SHARE_legacyCopy(url, msg) {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        if (ok) SAJU_SHARE_toast(msg || '링크가 복사되었습니다!', '✓');
        /* 실패 시 성공 메시지를 표시하지 않음 */
    }
    function SAJU_SHARE_copyLink(url, msg) {
        if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(function () {
                SAJU_SHARE_toast(msg || '링크가 복사되었습니다!', '✓');
            }, function () {
                SAJU_SHARE_legacyCopy(url, msg);
            });
        } else {
            SAJU_SHARE_legacyCopy(url, msg);
        }
    }

    /* ─── 카카오톡으로 공유 — 카카오톡 앱 딥링크 우선, 실패 시 링크 복사 폴백 ─── */
    function SAJU_SHARE_shareKakao() {
        SAJU_SHARE_closeSheet();
        var started = Date.now();
        var deepLink = 'kakaolink://send?url=' + encodeURIComponent(SAJU_SHARE_URL) + '&text=' + encodeURIComponent(SAJU_SHARE_TITLE);
        try {
            window.location.href = deepLink;
        } catch (err) {
            SAJU_SHARE_copyLink(SAJU_SHARE_URL);
            return;
        }
        /* 1.5초 내에 카카오톡 앱이 열리지 않으면 링크 복사로 폴백 */
        var check = setInterval(function () {
            if (document.visibilityState === 'hidden') { clearInterval(check); return; }
            if (Date.now() - started > 1500) {
                clearInterval(check);
                SAJU_SHARE_copyLink(SAJU_SHARE_URL, '카카오톡 앱이 열리지 않아 링크를 복사했어요. 카카오톡에 붙여넣어 주세요.');
            }
        }, 200);
    }

    /* ─── 문자로 공유 — Android SMS 호출 (sms:?body=공유문구: URL) ─── */
    function SAJU_SHARE_shareSms() {
        SAJU_SHARE_closeSheet();
        var body = encodeURIComponent(SAJU_SHARE_TEXT + ': ' + SAJU_SHARE_URL);
        try {
            window.location.href = 'sms:?body=' + body;
        } catch (err) {
            try { window.location.href = 'sms:;?&body=' + body; } catch (err2) { SAJU_SHARE_copyLink(SAJU_SHARE_URL); }
        }
    }

    /* ─── 공유 버튼: Native Web Share API 우선, 미지원/차단 시 Custom Share Sheet ─── */
    function SAJU_SHARE_handleShareClick() {
        /* 1. navigator.share 존재 여부 확인 */
        if (navigator.share) {
            /* 2. navigator.canShare 존재 여부 확인 */
            var canShare = true;
            if (navigator.canShare) {
                try { canShare = !!navigator.canShare(SAJU_SHARE_DATA); }
                catch (err) { canShare = true; }
            }
            /* 3. 공유 데이터 유효성 확인 (공유 대상 URL 존재) */
            if (canShare && SAJU_SHARE_URL) {
                /* 4. navigator.share() 실행 → Android/iOS 네이티브 공유 시트 */
                try {
                    navigator.share(SAJU_SHARE_DATA).catch(function (err) {
                        /* AbortError = 사용자가 공유창을 취소 → 아무 동작도 하지 않음
                           (링크 복사 / 오류 메시지 표시 금지, 기존 화면 유지) */
                        if (err && err.name === 'AbortError') return;
                        /* 실제 공유 오류 → Custom Share Sheet 표시 (자동 링크 복사 없음) */
                        SAJU_SHARE_openSheet();
                    });
                    return;
                } catch (err) {
                    SAJU_SHARE_openSheet();
                    return;
                }
            }
        }
        /* Web Share API 미지원/차단 환경 → Custom Share Sheet 표시 (카카오톡/문자/링크 복사) */
        SAJU_SHARE_openSheet();
    }

    if (SAJU_SHARE_btn) {
        SAJU_SHARE_btn.addEventListener('click', SAJU_SHARE_handleShareClick);
    }
    if (SAJU_SHARE_kakaoBtn) {
        SAJU_SHARE_kakaoBtn.addEventListener('click', SAJU_SHARE_shareKakao);
    }
    if (SAJU_SHARE_smsBtn) {
        SAJU_SHARE_smsBtn.addEventListener('click', SAJU_SHARE_shareSms);
    }
    if (SAJU_SHARE_copyBtn) {
        SAJU_SHARE_copyBtn.addEventListener('click', function () {
            SAJU_SHARE_closeSheet();
            SAJU_SHARE_copyLink(SAJU_SHARE_URL);
        });
    }
    if (SAJU_SHARE_sheetCloseBtn) {
        SAJU_SHARE_sheetCloseBtn.addEventListener('click', SAJU_SHARE_closeSheet);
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
