/* ═══════════════════════════════════════════════════
   명리안 - 안드로이드 모바일 UI 스크립트 v4.2
   (직접 텍스트 타이핑 + 노란색 달력 버튼 듀얼 기능)
   ═══════════════════════════════════════════════════ */

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

const YEAR_COUNT = 15;

let selectedGender = 'male';
let selectedCal = 'solar';
let selectedHour = '';          // ★ v5.6: 시간 직접 입력(type=time)의 시(HH) 문자열, ''=시간 모름
let selectedFullTime = '';      // ★ v5.6: HH:MM 전체 (기록용, 사주 계산에는 시만 사용)
let selectedBirthPlace = '';    // ★ v5.6: 출생지 (정밀 진태양시를 켜면 경도 보정에 사용)

let isCompatibilityMode = false;
let selectedGender2 = 'male';
let selectedHour2 = '';
let selectedFullTime2 = '';

// ★ v11.1: 자시 기준 — 기본값은 조자시(23시부터 다음날 일주·시주)
let selectedJasi = 'jojasi';
let selectedDst = true;         // ★ v7.6: 서머타임 자동 보정
// ★ v11.0: 기본은 동경 127.5° −30분 보정(균시차 미적용). 켜면 출생지 경도+균시차.
let selectedPrecise = false;

let _lastResult = null;

/* ═══════════════════════════════════════════
★ v5.5: 공용 계산 헬퍼 (제출·자동 만세력 양쪽에서 사용)
*/

function isValidDate(y, m, d) {
    // 날짜 유효성 검사 (예: 2023-02-30 방지)
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

// v5.1: 공통 사주 계산 헬퍼 (유효성 검사 + 오류 처리 단일화)
// v5.2: jasiRule(야자시분일/자정분일) 8번째 파라미터 전달
function computeSaju(y, m, d, hour, gender, cal, leap, jasiRule) {
    if (cal === 'lunar' ? (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > 30) : !isValidDate(y, m, d)) return { ok: false, reason: 'invalid-date' };
    if (cal === 'lunar' && typeof KoreanLunarCalendar === 'undefined') return { ok: false, reason: 'no-lunar-lib' };
    // ★ v11.6(B12/B13): 음력 변환 한계(2050년)와 아직 오지 않은 생년월일을 먼저 친절히 안내한다.
    if (cal === 'lunar' && y > 2050) return { ok: false, reason: 'lunar-range' };
    const _today = new Date(); _today.setHours(23, 59, 59, 999);
    if (new Date(y, m - 1, d) > _today) return { ok: false, reason: 'future-date' };
    try {
        // ★ v11.0: 기본은 동경 127.5° −30분 보정(균시차 미적용).
        // 진태양시 옵션을 켜면 출생지 경도와 계절 균시차까지 반영한다.
        return { ok: true, result: window.calculateSaju(y, m, d, String(hour), gender, cal, !!leap, jasiRule || 'jojasi', {
            birthPlace: selectedBirthPlace || 'seoul_gg',
            applyDst: selectedDst,
            precise: !!selectedPrecise
        }) };
    } catch (err) {
        console.error('사주 계산 오류:', err);
        return { ok: false, reason: 'calc-error' };
    }
}

/* ═══════════════════════════════════════════
★ v5.5: 자동 만세력 (생년월일시 입력 시 운세 보기 없이 즉시 표시)
- 시각 규칙: 동경 127.5° −30분(균시차 미적용) · 정밀 절기 입절 · 조자시 기본
- 입력이 완전하지 않으면 조용히 숨김 (토스트/에러 없음)
*/

let _mansePreviewTimer = null;

/* ★ v5.6.1: 24시간 HH:MM 시간 입력 도우미 (오전/오후 없음)
   - formatTimeField : 타이핑 중 숫자만 수집, 4자리 초과 억제, 중간에 자동 콜론 삽입 (13:00 / 06:25)
   - finalizeTimeField: 입력 완료(blur/change) 시 시 0~23 · 분 0~59로 클램프 + 2자리 패딩 */
function formatTimeField(el) {
    const v = (el.value || '').replace(/[^0-9]/g, '').slice(0, 4);
    if (!v) { el.value = ''; return; }
    if (v.length <= 2) { el.value = v; return; }
    el.value = v.slice(0, 2) + ':' + v.slice(2);
}

function finalizeTimeField(el) {
    const v = (el.value || '').replace(/[^0-9]/g, '').slice(0, 4);
    if (!v) { el.value = ''; return; }
    const hh = Math.min(parseInt(v.slice(0, 2), 10) || 0, 23);
    const mm = Math.min(parseInt(v.slice(2, 4) || '0', 10) || 0, 59);
    el.value = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function parseBirthDate(val) {
    const m = String(val || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
}

function updateMansePreview() {
    const wrap = $('#mansePreview');
    const table = $('#mansePreviewTable');
    if (!wrap || !table) return;
    clearTimeout(_mansePreviewTimer);
    _mansePreviewTimer = setTimeout(() => {
        const date = parseBirthDate($('#saju_val_3') ? $('#saju_val_3').value : '');
        if (!date) { wrap.style.display = 'none'; return; }
        const leap = !!(selectedCal === 'lunar' && $('#saju_val_2') && $('#saju_val_2').checked);
        const c = computeSaju(date.y, date.m, date.d, selectedHour, selectedGender, selectedCal, leap, selectedJasi);
        if (!c.ok) { wrap.style.display = 'none'; return; }
        table.innerHTML = window.buildManseHTML(c.result, { hourKnown: String(selectedHour) !== '' }) + '<p class="manse-help">표 읽는 법 — 천간은 겉으로 드러나는 글자, 지지는 속에 깔린 글자, 지장간은 속에 숨은 글자예요. 성향 열 가지(십성)는 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인이고, 12운성은 기운의 열두 단계, 12신살은 기질이 드러나는 살이에요.</p>';
        wrap.style.display = 'block';
    }, 200);
}

function hideMansePreview() {
    if (_mansePreviewTimer) clearTimeout(_mansePreviewTimer);
    const wrap = $('#mansePreview');
    if (wrap) wrap.style.display = 'none';
}

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Pinch Zoom Engine
    const pinchEngine = new window.PinchZoomEngine('#pinchContainer', {
        minScale: 0.8,
        maxScale: 3.5
    });

    // Toolbar Buttons
    $('#btnZoomIn').addEventListener('click', () => pinchEngine.zoomIn(0.25));
    $('#btnZoomOut').addEventListener('click', () => pinchEngine.zoomOut(0.25));
    // ★ v5.4: ↺ 리셋 = 줌 리셋 + 입력 폼 초기화 (+ 결과 화면이면 입력 폼으로 복귀)
    $('#btnZoomReset').addEventListener('click', () => {
        pinchEngine.resetZoom();
        resetFormInputs();
        const resSec = $('#resultSection');
        if (resSec && resSec.style.display !== 'none') {
            resSec.style.display = 'none';
            $('#formSection').style.display = 'flex';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });
    $('#btnFontInc').addEventListener('click', () => pinchEngine.changeFontSize(0.1));
    $('#btnFontDec').addEventListener('click', () => pinchEngine.changeFontSize(-0.1));

    createParticles();
    setupFormEvents();
    setupDualDatePickers();
});

function createParticles() {
    const container = $('#bgParticles');
    if (!container) return;
    for (let i = 0; i < 25; i++) {
        const p = document.createElement('div');
        p.className = 'bg-particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.top = Math.random() * 100 + '%';
        p.style.width = (Math.random() * 2 + 1) + 'px';
        p.style.height = p.style.width;
        p.style.opacity = Math.random() * 0.3 + 0.1;
        container.appendChild(p);
    }
}

/* ═══════════════════════════════════════════
   생년월일 직접입력 & 노란색 달력 버튼 듀얼 연동
   ═══════════════════════════════════════════ */

function setupDualDatePickers() {
    setupSingleDualPicker('#saju_val_3', '#btnOpenCalPicker', '#saju_val_4');
    setupSingleDualPicker('#saju_val_6', '#btnOpenCalPicker2', '#saju_val_7');
}

function setupSingleDualPicker(textInputSel, btnCalSel, hiddenPickerSel) {
    const textInput = $(textInputSel);
    const btnCal = $(btnCalSel);
    const hiddenPicker = $(hiddenPickerSel);

    if (!textInput || !hiddenPicker) return;

    // 1. Direct Typing Auto Formatting (e.g. 19950515 -> 1995-05-15)
    textInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val.length >= 8) {
            val = val.substring(0, 8);
            const formatted = `${val.substring(0, 4)}-${val.substring(4, 6)}-${val.substring(6, 8)}`;
            textInput.value = formatted;
            hiddenPicker.value = formatted;
        }
    });

    // 2. Yellow Calendar Button Click Handler
    if (btnCal) {
        btnCal.addEventListener('click', () => {
            try {
                if (hiddenPicker.showPicker) {
                    hiddenPicker.showPicker();
                } else {
                    hiddenPicker.focus();
                    hiddenPicker.click();
                }
            } catch (err) {
                hiddenPicker.focus();
                hiddenPicker.click();
            }
        });
    }

    // 3. Hidden Date Picker Selection Sync
    hiddenPicker.addEventListener('change', () => {
        if (hiddenPicker.value) {
            textInput.value = hiddenPicker.value;
        }
    });
}

function setupFormEvents() {
    const form = $('#fortuneForm');


    // v5.5: 날짜·윤달 입력 → 자동 만세력 즉시 갱신
    ['#saju_val_3', '#saju_val_4'].forEach(sel => {
        const el = $(sel);
        if (el) el.addEventListener('input', updateMansePreview);
        if (el) el.addEventListener('change', updateMansePreview);
    });
    const leapCb = $('#saju_val_2');
    if (leapCb) leapCb.addEventListener('change', updateMansePreview);

    // Calendar Toggle (v5.1: 음력 선택 시 윤달 입력란 표시)
    $('#calendarToggle').addEventListener('click', (e) => {
        const btn = e.target.closest('.cal-btn');
        if (!btn) return;
        $$('#calendarToggle .cal-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedCal = btn.dataset.cal;
        const calHint = $('#calHint');
        if (calHint) {
            calHint.textContent = selectedCal === 'solar' ? '※ 직접 타이핑(예: 19950515) 또는 달력 이미지 클릭 선택' : '※ 음력 생년월일 입력 (동일 사주로 양력 자동 변환)';
        }
        const leapGroup = $('#intercalationGroup');
        if (leapGroup) leapGroup.style.display = selectedCal === 'lunar' ? 'block' : 'none';
        const leapGroup2 = $('#intercalationGroup2');
        if (leapGroup2) leapGroup2.style.display = selectedCal === 'lunar' ? 'block' : 'none';
        updateMansePreview();
    });

    // Gender Toggle
    $('#genderToggle').addEventListener('click', (e) => {
        const btn = e.target.closest('.gender-btn');
        if (!btn) return;
        $$('#genderToggle .gender-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedGender = btn.dataset.gender;
        updateMansePreview(); // 대운수 기산에 성별 반영
    });

    // ★ v5.6: 시간 직접 입력 + 시간 모름 체크박스 (구 12지지 버튼 그리드 대체)
    const timeInput1 = $('#saju_val_hour');
    const unknownCb1 = $('#saju_val_unknown');
    const syncTimeState1 = () => {
        const digits = (timeInput1.value || '').replace(/[^0-9]/g, '');
        if (digits === '') {
            selectedFullTime = '';
            selectedHour = ''; // 빈 값 → 시간 모름
        } else {
            selectedFullTime = timeInput1.value || '';
            const d1 = (timeInput1.value || '').match(/^(\d{1,2}):(\d{2})$/);
            // ★ v5.7: 시+분을 분수 시각 문자열로 저장 (예: 11:00→"11", 11:30→"11.5", 23:45→"23.75")
            // ★ v11.6(A6): "13"·"13:0"처럼 입력 도중에는 match가 null이라 예외가 났다. 완성된 값만 반영한다.
            if (d1) selectedHour = String((parseInt(d1[1], 10) || 0) + (parseInt(d1[2], 10) || 0) / 60);
            else selectedHour = '';
            if (unknownCb1 && unknownCb1.checked) unknownCb1.checked = false;
        }
        updateMansePreview();
    };
    if (timeInput1) {
        timeInput1.addEventListener('input', () => { formatTimeField(timeInput1); syncTimeState1(); });
        timeInput1.addEventListener('change', () => { finalizeTimeField(timeInput1); syncTimeState1(); });
        timeInput1.addEventListener('blur', () => { finalizeTimeField(timeInput1); syncTimeState1(); });
    }
    if (unknownCb1) {
        unknownCb1.addEventListener('change', () => {
            if (unknownCb1.checked) {
                selectedHour = '';
                selectedFullTime = '';
                if (timeInput1) { timeInput1.value = ''; timeInput1.disabled = true; }
            } else if (timeInput1) {
                timeInput1.disabled = false;
            }
            updateMansePreview();
        });
    }

    // ★ v5.6: 출생지(지역) 선택 — 사주 계산 시각 표준은 KST(동경 135°) 고정, 이 값은 기록/확장용
    const placeSel = $('#saju_birth_place');
    if (placeSel) {
        placeSel.addEventListener('change', () => { selectedBirthPlace = placeSel.value; });
    }

    // ★ v7.6: 서머타임 보정 체크박스
    const dstCb = $('#saju_val_dst');
    if (dstCb) {
        dstCb.addEventListener('change', () => { selectedDst = dstCb.checked; updateMansePreview(); });
    }

    // ★ v11.0: 정밀 진태양시(출생지 경도+균시차) 옵션 — 기본 꺼짐
    const preciseCb = $('#saju_val_precise');
    if (preciseCb) {
        preciseCb.addEventListener('change', () => { selectedPrecise = preciseCb.checked; updateMansePreview(); });
    }

    // ★ v11.0: 자시 기준 토글 (야자시 / 조자시 / 자정분일)
    if ($('#jasiToggle')) {
        $('#jasiToggle').addEventListener('click', (e) => {
            const btn = e.target.closest('.cal-btn');
            if (!btn) return;
            $$('#jasiToggle .cal-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedJasi = btn.dataset.jasi;
            updateMansePreview(); // 야자시분일/자정분일 규칙 즉시 반영
        });
    }

    // Compatibility Mode Toggle
    $('#compatModeToggle').addEventListener('click', (e) => {
        const btn = e.target.closest('.toggle-btn');
        if (!btn) return;
        isCompatibilityMode = btn.dataset.mode === 'couple';
        $$('#compatModeToggle .toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const compatFields = $('#compatFields');
        if (compatFields) {
            compatFields.style.display = isCompatibilityMode ? 'block' : 'none';
        }
        const submitText = $('#btnSubmit .btn-submit-text');
        if (submitText) {
            submitText.textContent = isCompatibilityMode ? '💑 궁합 보기' : '🔮 운세 보기';
        }
    });

    // Person 2 Events
    $('#genderToggle2').addEventListener('click', (e) => {
        const btn = e.target.closest('.gender-btn');
        if (!btn) return;
        $$('#genderToggle2 .gender-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedGender2 = btn.dataset.gender;
    });

    // ★ v5.6: 상대방 시간 직접 입력 + 시간 모름 체크박스
    const timeInput2 = $('#saju_val_hour2');
    const unknownCb2 = $('#saju_val_unknown2');
    const syncTimeState2 = () => {
        const digits = (timeInput2.value || '').replace(/[^0-9]/g, '');
        if (digits === '') {
            selectedFullTime2 = '';
            selectedHour2 = '';
        } else {
            selectedFullTime2 = timeInput2.value || '';
            const d2 = (timeInput2.value || '').match(/^(\d{1,2}):(\d{2})$/);
            // ★ v11.6(A6): 상대방 시간도 입력 도중 null match로 예외가 나지 않게 한다.
            if (d2) selectedHour2 = String((parseInt(d2[1], 10) || 0) + (parseInt(d2[2], 10) || 0) / 60);
            else selectedHour2 = '';
            if (unknownCb2 && unknownCb2.checked) unknownCb2.checked = false;
        }
    };
    if (timeInput2) {
        timeInput2.addEventListener('input', () => { formatTimeField(timeInput2); syncTimeState2(); });
        timeInput2.addEventListener('change', () => { finalizeTimeField(timeInput2); syncTimeState2(); });
        timeInput2.addEventListener('blur', () => { finalizeTimeField(timeInput2); syncTimeState2(); });
    }
    if (unknownCb2) {
        unknownCb2.addEventListener('change', () => {
            if (unknownCb2.checked) {
                selectedHour2 = '';
                selectedFullTime2 = '';
                if (timeInput2) { timeInput2.value = ''; timeInput2.disabled = true; }
            } else if (timeInput2) {
                timeInput2.disabled = false;
            }
        });
    }

    // 날짜 유효성 검사·사주 계산 헬퍼는 v5.5부터 전역(isValidDate/computeSaju)으로 이동 — 아래 참조

    function sajuErrorMessage(reason, who) {
        const prefix = who ? who + ' ' : '';
        if (reason === 'invalid-date') return prefix + '생년월일이 존재하지 않는 날짜예요. 확인해주세요.';
        if (reason === 'no-lunar-lib') return '음력 변환 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인해주세요.';
        if (reason === 'lunar-range') return prefix + '음력 변환은 2050년생까지 지원해요. 2051년 이후 출생은 양력 생년월일로 입력해주세요.';
        if (reason === 'future-date') return prefix + '아직 오지 않은 날짜예요. 오늘까지의 생년월일만 계산할 수 있어요.';
        return prefix + '사주 계산 중 오류가 생겼어요. 입력값을 확인해주세요.';
    }

    // ★ v11.8: '운세 보기'를 누르면 입력값을 ⚙ 설정의 저장 목록에 자동으로 남긴다.
    //   빈 이름은 '손님'으로 저장되고, 같은 입력은 새 항목 대신 최신 시각으로 갱신된다.
    //   저장에 실패해도 사주 풀이 화면은 그대로 진행한다(토스트·오류 표시 없음).
    function autoSaveEnteredInput() {
        try {
            const settings = window.SajuSettings;
            if (settings && typeof settings.saveResult === 'function' && _lastResult) {
                settings.saveResult(_lastResult);
            }
        } catch (err) {
            console.warn('입력값 자동 저장을 건너뛰었어요:', err);
        }
    }

    // Form Submit (v5.1: 사전 검증 후 계산 - 부분 상태 방지 + 윤달 연동)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        // ★ v5.5.2: 이름 선택사항 — 미입력 시 '손님'으로 표시되고 레이블/계산은 생년월일(시) 기준으로 진행
        const rawName = $('#saju_val_1').value.trim();
        const name = rawName || '손님';
        const birthVal = $('#saju_val_3').value.trim();

        if (!birthVal || birthVal.length < 10) { showToast('생년월일을 YYYY-MM-DD (예: 19950515) 형식으로 입력 혹은 달력에서 선택해주세요.', '⚠️'); return; }

        const [y, m, d] = birthVal.split('-').map(Number);
        const isIntercalation = !!(selectedCal === 'lunar' && $('#saju_val_2') && $('#saju_val_2').checked);

        // 1. 궁합 모드: 상대방 입력 사전 검증 (검증 통과 전에는 아무 상태도 변경하지 않음)
        let name2 = '', y2 = 0, m2 = 0, d2 = 0, isIntercalation2 = isIntercalation, c2 = null;
        if (isCompatibilityMode) {
            name2 = $('#saju_val_5').value.trim() || '상대';
            const birth2 = $('#saju_val_6').value.trim();
            if (!birth2 || birth2.length < 10) {
                showToast('궁합 모드예요. 상대방 생년월일도 입력해주세요. (이름은 선택)', '⚠️');
                return;
            }
            [y2, m2, d2] = birth2.split('-').map(Number);
            isIntercalation2 = !!(selectedCal === 'lunar' && $('#saju_val_8') && $('#saju_val_8').checked);
            c2 = computeSaju(y2, m2, d2, selectedHour2, selectedGender2, selectedCal, isIntercalation2, selectedJasi);
            if (!c2.ok) {
                showToast(sajuErrorMessage(c2.reason, '상대방'), '⚠️');
                return;
            }
        }

        // 2. 본인 사주 계산
        const c1 = computeSaju(y, m, d, selectedHour, selectedGender, selectedCal, isIntercalation, selectedJasi);
        if (!c1.ok) {
            showToast(sajuErrorMessage(c1.reason, ''), '⚠️');
            return;
        }
        const result = c1.result;
        _lastResult = { name, year: y, month: m, day: d, gender: selectedGender, cal: selectedCal, hour: selectedHour, fullTime: selectedFullTime, birthPlace: selectedBirthPlace, isIntercalation, jasi: selectedJasi, dst: selectedDst, precise: selectedPrecise, result };

        // ★ v11.8: 운세 보기가 성공하면 입력값을 ⚙ 설정 저장 목록에 자동 저장한다.
        autoSaveEnteredInput();

        displayResults(name, y, m, d, result);

        // 3. 궁합 결과 표시
        if (isCompatibilityMode && c2) {
            const result2 = c2.result;
            const compat = window.calculateCompatibility(result, result2);
            _lastResult.compat = { name2, year: y2, month: m2, day: d2, gender: selectedGender2, hour: selectedHour2, fullTime: selectedFullTime2, isIntercalation: isIntercalation2, result: result2, compat };
            renderCompatibility(name, result, name2, result2, compat);
            const label1 = name !== '손님' ? name + '님과 ' : '';
            const label2 = name2 !== '상대' ? name2 + '님의' : '두 분의';
            showToast(`${label1}${label2} 궁합을 분석했어요!`, '💑');
        } else {
            $('#compatResultContainer').style.display = 'none';
        }

        $('#formSection').style.display = 'none';
        const resSec = $('#resultSection');
        resSec.style.display = 'flex';
        resSec.classList.add('visible');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        showToast(name !== '손님' ? `${name}님의 사주를 분석했어요!` : '사주를 분석했어요!', '🔮');
    });

    // Back, Save, Print
    $('#btnBack').addEventListener('click', () => {
        $('#resultSection').style.display = 'none';
        $('#formSection').style.display = 'flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ★ v11.7: 결과 저장은 설정(⚙)의 저장 목록으로도 함께 남긴다. 불러오기는 비밀번호를 거친 설정 안에서만.
    $('#btnSaveResult').addEventListener('click', () => {
        if (!_lastResult) return;
        const settings = window.SajuSettings;
        if (settings && settings.saveResult) {
            const res = settings.saveResult(_lastResult);
            if (res && res.ok) {
                showToast(res.updated ? '같은 정보가 이미 있어 최신으로 저장했어요!' : '설정에 저장했어요! ⚙ 설정에서 불러올 수 있어요.', '💾');
                return;
            }
        }
        showToast('결과를 저장하지 못했어요.', '⚠️');
    });

    // ★ v12.0: 인쇄는 saju-v12.js 가 A4 상담 리포트를 만들어 처리한다(모듈이 없을 때만 기본 인쇄).
    $('#btnPrintResult').addEventListener('click', () => {
        if (window.SajuV12 && typeof window.SajuV12.printReport === 'function') return;
        window.print();
    });
}

/* ═══════════════════════════════════════════
   입력 폼 초기화 (v5.4: ↺ 리셋 버튼)
   - 이름/생년월일/시간/성별/달력/윤달/궁합/자시 기준 전부 기본값으로 복원
   - localStorage 저장 데이터는 지우지 않음
   ═══════════════════════════════════════════ */
function resetFormInputs() {
    // 상태 변수 기본값
    selectedGender = 'male';
    selectedCal = 'solar';
    selectedHour = '';
    selectedJasi = 'jojasi';
    selectedPrecise = false;
    if ($('#saju_val_precise')) $('#saju_val_precise').checked = false;
    isCompatibilityMode = false;
    selectedGender2 = 'male';
    selectedHour2 = '';
    _lastResult = null;

    // 입력 필드 초기화
    $('#saju_val_1').value = '';
    $('#saju_val_3').value = '';
    $('#saju_val_4').value = '';
    $('#saju_val_5').value = '';
    $('#saju_val_6').value = '';
    $('#saju_val_7').value = '';

    // 토글 활성 상태 기본값
    setActiveToggle('#genderToggle .gender-btn', 'male', 'gender');
    setActiveToggle('#genderToggle2 .gender-btn', 'male', 'gender');
    setActiveToggle('#calendarToggle .cal-btn', 'solar', 'cal');
    if ($('#jasiToggle')) setActiveToggle('#jasiToggle .cal-btn', 'jojasi', 'jasi');
    // ★ v5.6: 시간 직접 입력·출생지 초기화
    selectedFullTime = '';
    selectedFullTime2 = '';
    selectedBirthPlace = '';
    ['#saju_val_hour', '#saju_val_hour2', '#saju_birth_place'].forEach(sel => {
        const el = $(sel);
        if (el) { el.value = ''; el.disabled = false; }
    });
    ['#saju_val_unknown', '#saju_val_unknown2'].forEach(sel => {
        const el = $(sel);
        if (el) el.checked = false;
    });
    setActiveToggle('#compatModeToggle .toggle-btn', 'single', 'mode');

    // 달력 힌트·윤달·궁합 UI 복원
    const calHint = $('#calHint');
    if (calHint) calHint.textContent = '※ 직접 타이핑(예: 19950515) 또는 달력 이미지 클릭 선택';
    ['#intercalationGroup', '#intercalationGroup2'].forEach(sel => {
        const g = $(sel);
        if (g) g.style.display = 'none';
    });
    const it1 = $('#saju_val_2'); if (it1) it1.checked = false;
    const it2 = $('#saju_val_8'); if (it2) it2.checked = false;
    const compatFields = $('#compatFields');
    if (compatFields) compatFields.style.display = 'none';
    const submitText = $('#btnSubmit .btn-submit-text');
    if (submitText) submitText.textContent = '🔮 운세 보기';

    hideMansePreview();

    showToast('입력 내용을 초기화했어요.', '↺');
}

/* ═══════════════════════════════════════════
   결과 표시 (순서 엄격 정렬 & 오류 방지 완료)
   ═══════════════════════════════════════════ */

function displayResults(name, year, month, day, result) {
    const { yearPillar, monthPillar, dayPillar, hourPillar, pillars, ohaengCount, sipseongs, dayGan, daewoon, solarDate, lunarDate } = result;

    // Profile Card
    $('#profileName').textContent = name;

    // ★ v7.0: 전통나이(세는나이) — 입춘 기준 명리학 올해로 계산
    const now = new Date();
    const currentYear = (typeof window.getMyeongriYear === 'function')
        ? window.getMyeongriYear(now)
        : now.getFullYear();
    const koreanAge = now.getFullYear() - solarDate.year + 1;
    $('#profileGender').textContent = `${selectedGender === 'male' ? '♂ 남자' : '♀ 여자'} · 전통나이(세는나이) ${koreanAge}세`;
    
    let birthStr = `양력 ${solarDate.year}년 ${solarDate.month}월 ${solarDate.day}일`;
    if (lunarDate) {
        const leapMark = lunarDate.intercalation ? '(윤)' : '';
        birthStr += ` (음력 ${lunarDate.year}년 ${lunarDate.month}월${leapMark} ${lunarDate.day}일)`;
    }
    $('#profileBirth').textContent = birthStr;
    $('#profileInitials').textContent = name.charAt(0);

    // 1. 사주팔자 카드 — v5.6 만세력 표와 중복되어 제거 (만세력 표가 년~시 주 + 지장간 + 신살을 모두 표시)
    const pillarNames = ['년주', '월주', '일주', '시주'];
    const pillarsData = [yearPillar, monthPillar, dayPillar, hourPillar];

    // 2. 용신 및 격국 분석 (v5.0: 개인별 동적 해설 포함)
    const yd = result.yongshinData;
    $('#yongshinSection').innerHTML = `
        <div style="font-size: 1.05rem; font-weight: 800; color: var(--gold-bright); margin-bottom: 6px;">
            ${yd.strengthText} (${yd.score}점)
        </div>
        <div style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 12px;">
            나를 나타내는 글자 <strong>${dayGan.hangul}(${dayGan.name})</strong>의 힘을 종합해 고른 도움 기운이에요.
        </div>
        <div class="sipseong-detail-grid">
            ${result.gyeokguk ? `<div class="sipseong-detail-item">
                <span class="sipseong-detail-label">🎯 격국</span>
                <span class="sipseong-detail-text">${result.gyeokguk}</span>
            </div>` : ''}
            <div class="sipseong-detail-item">
                <span class="sipseong-detail-label">🔑 도움 기운(용신)</span>
                <span class="sipseong-detail-text">${yd.yongshin}</span>
            </div>
            <div class="sipseong-detail-item">
                <span class="sipseong-detail-label">✨ 받쳐 주는 기운(희신)</span>
                <span class="sipseong-detail-text">${yd.heeshin}</span>
            </div>
        </div>
        ${(result.gyeokgukDesc || (window.warmGyeokgukDesc && window.warmGyeokgukDesc(result.gyeokguk))) ? `<div style="margin-top:8px; font-size:0.82rem; color:var(--text-secondary); line-height:1.6;">🎯 ${result.gyeokguk} — ${(window.warmGyeokgukDesc && window.warmGyeokgukDesc(result.gyeokguk)) || result.gyeokgukDesc}</div>` : ''}
        ${(yd.desc || (window.warmYongshinDesc && window.warmYongshinDesc(result))) ? `<div style="margin-top:12px; padding:12px 14px; border-left:3px solid var(--gold-bright); background:rgba(241,196,15,0.06); border-radius:8px; font-size:0.85rem; line-height:1.7; color:var(--text-primary);">${(window.warmYongshinDesc && window.warmYongshinDesc(result)) || yd.desc}</div>` : ''}
        ${result.isYajasi ? `<div style="margin-top:8px; font-size:0.78rem; color:#f9a8d4;">🌙 야자시 판정 — 밤 11시~12시 출생은 일주를 그날로 두고 시주만 다음날 자시로 계산했어요(야자시 선택 시).</div>` : ''}
        ${result.isJoJasi ? `<div style="margin-top:8px; font-size:0.78rem; color:#f9a8d4;">🌙 조자시 판정 — 밤 11시부터 다음날 일주·시주로 계산했어요(조자시 기본).</div>` : ''}
    `;

    // 3. 대운 (Daewoon)
    renderDaewoon(daewoon);

    // 4. 오행 분석 (Ohaeng)
    renderOhaeng(ohaengCount, dayGan);

    // 5. 십성 분석 (Sipseong)
    renderSipseong(result);

    // 6. 성격 및 특성 — v7.1: 일간·일주·십성·오행·신살 축이 통변 ①③④⑥과 같은 사전을 쓰므로 중복 제거(통변으로 통합).

    // 7. 12운성 & 12신살 & 형충파해 심화
    renderExtraAnalysis(result);

    // ★ v7.5: 정통 명리 데이터 심화 (음양오행·십성·지장간·합충형해파·신살·대운·세운)
    renderMyeongriDeep(result);

    // 8. 연도별 세운 (입춘 기준 명리학 올해부터 15년) - v5.3
    const fortunes = window.generateAllFortunes(pillarsData, dayPillar.ganIdx, dayPillar.jiIdx, solarDate.year, currentYear, YEAR_COUNT, result.hourKnown !== false, result.daewoon.daewoons);
    renderBaseDateTime(now, currentYear, fortunes.length ? fortunes[0].ganjiKor : '');
    renderYearNav(fortunes);
    renderYearlyFortune(fortunes);

    // ★ v7.3: 폼의 '운세 보기' 한 번으로 통변까지 즉시 표시 (게이트 없음)
    renderMasterReading(result, fortunes[0], currentYear);
    // ★ v7.0: 월운 (양력) — 절기 월주 12개월
    renderMonthly(result, now.getMonth() === 0 && now < window.findSolarTermTime(now.getFullYear(), 285) ? now.getFullYear() - 1 : now.getFullYear());
    const manseEl = $('#manseResultSection');
    if (manseEl && window.buildManseHTML) {
        manseEl.innerHTML = window.buildManseHTML(result, { hourKnown: String(selectedHour) !== '' }) + '<p class="manse-help">표 읽는 법 — 천간은 겉으로 드러나는 글자, 지지는 속에 깔린 글자, 지장간은 속에 숨은 글자예요. 성향 열 가지(십성)는 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인이고, 12운성은 기운의 열두 단계, 12신살은 기질이 드러나는 살이에요.</p>';
    }

    // ★ v12.0: 3중 교차·용신 입체·공망·신살·격국 성패·일진 카드 (계산값은 엔진 그대로)
    if (window.SajuV12 && typeof window.SajuV12.renderAll === 'function') {
        try {
            window.SajuV12.renderAll(result, {
                name, year, month, day, gender: selectedGender, cal: selectedCal,
                hour: String(selectedHour), jasi: selectedJasi,
                isIntercalation: !!(selectedCal === 'lunar' && $('#saju_val_2') && $('#saju_val_2').checked),
                birthPlace: selectedBirthPlace, dst: selectedDst, precise: selectedPrecise
            });
        } catch (err) {
            console.warn('v12 카드를 건너뛰었어요:', err);
        }
    }
}

/* ─── 운세 조회 기준일시 표시 (v5.3) ─── */
function renderBaseDateTime(now, myeongriYear, myeongriGanjiKor) {
    const el = $('#baseDateTime');
    if (!el) return;
    const pad = n => String(n).padStart(2, '0');
    const dateStr = `${now.getFullYear()}년 ${pad(now.getMonth() + 1)}월 ${pad(now.getDate())}일 ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const ganji = myeongriGanjiKor ? ` (${myeongriGanjiKor})` : '';
    el.innerHTML = `<span class="base-dt-icon">🕐</span> 운세 조회 기준일시: <strong>${dateStr}</strong>`
        + `<span class="base-dt-divider">·</span><span class="base-dt-year">명리학 기준 올해 ${myeongriYear}년${ganji}</span>`;
}

/* ─── 대운 렌더링 (★ v6.0: 대운수 산출 근거 + 대운별 10년 세운 1:1 배열) ─── */
function renderDaewoon(daewoon) {
    const section = $('#daewoonSection');
    // ★ v6.7: 이미 끝난 대운은 표시하지 않는다 (현재 + 미래 구간만)
    const nowYear = (typeof window.getMyeongriYear === 'function') ? window.getMyeongriYear() : new Date().getFullYear();
    const shown = daewoon.daewoons.filter(d => d.endYear >= nowYear);
    const list = shown.length ? shown : [daewoon.daewoons[daewoon.daewoons.length - 1]];
    const first = list[0];
    const last = list[list.length - 1];
    // ★ 패치 1순위: isForward(불리언)를 1차 근거로 쓴다. '역행(逆行)'에서 괄호만 지우면
    // '역행逆行'이 되어 dirKor === '역행' 비교가 항상 거짓이 되던 모순을 고친다.
    const dirKor = (daewoon.isForward === false || String(daewoon.direction || '').indexOf('역') >= 0) ? '역행' : '순행';
    // ★ v11.1: 절입일과 출생일의 날짜 수(시각 제외) ÷ 3, 첫 대운은 소수점 표기
    const firstAgeLabel = (daewoon.startAgeLabel !== undefined) ? daewoon.startAgeLabel : daewoon.startAge;
    const calcDetail = typeof daewoon.diffDays === 'number'
        ? `첫 10년 흐름(대운)은 ${firstAgeLabel}세에 시작 · ${Math.round(daewoon.diffDays * 100) / 100}일을 3으로 나눠 ${daewoon.startAgeExact.toFixed(2)}년${daewoon.daewoons[1] ? ` · 두 번째 10년 흐름은 ${daewoon.daewoons[1].startAge}세부터` : ''}`
        : '절입 시각을 낼 수 없어 첫 10년 흐름을 1세로 잡았어요';
    let html = `
        <div class="daewoon-header">
            <div class="daewoon-info">
                <span class="daewoon-direction">${daewoon.direction.indexOf('역') >= 0 ? '역행(뒤로 세는 방식)' : '순행(앞으로 세는 방식)'}</span>
                <span class="daewoon-start">${Math.min(Math.max(first.startYear, nowYear), last.endYear)}년 ~ ${last.endYear}년</span>
            </div>
            <div class="daewoon-calc">${dirKor === '역행' ? '뒤로 세는 방식(역행)' : '앞으로 세는 방식(순행)'} · ${calcDetail}</div>
        </div>
        <div class="daewoon-timeline">
    `;

    list.forEach(dw => {
        const active = dw.isCurrent ? ' active' : '';
        // ★ v12.0: 대운마다 용신·희신·기신 판정을 붙이고, 카드를 누르면 3중 교차 상세가 열린다.
        const v12fit = (window.SajuV12 && typeof window.SajuV12.dwFit === 'function')
            ? window.SajuV12.dwFit(_lastResult ? _lastResult.result : null, dw) : null;
        html += `
            <div class="daewoon-item${active}" data-dw="${dw.index}" role="button" tabindex="0" aria-label="${dw.index}대운 ${dw.ganjiKor} 상세 보기">
                <div class="daewoon-age">
                    <div class="daewoon-age-dot"></div>
                    <span class="daewoon-age-num">${(dw.startAgeLabel !== undefined ? dw.startAgeLabel : dw.startAge)}~${dw.endAge}세</span>
                </div>
                <div class="daewoon-content">
                    <div class="daewoon-content-header">
                        <span class="daewoon-ganji">${dw.ganjiKor} (${dw.ganji})</span>
                        <span class="daewoon-range">${dw.startYear}년 ~ ${dw.endYear}년</span>
                    </div>
                    <div class="daewoon-title">${dw.index}대운 · ${dw.title} · ${typeof sipType === 'function' ? sipType(dw.sipseong) : dw.sipseong} · ${dw.wunseong} · ${dw.sinsal}</div>
                    ${v12fit ? `<div class="v12-fit-row"><span class="v12-fit ${v12fit.key}">${typeof fitTagText === 'function' ? fitTagText(v12fit.key) : v12fit.label}</span><span class="v12-tap-hint">눌러서 상세 통변 보기 ›</span></div>` : ''}
                    <div class="daewoon-desc">${dw.desc}</div>
                    <div class="daewoon-years">
                        ${(dw.years || []).filter(y => y.year >= nowYear).map(y => `<span class="daewoon-year${y.isCurrent ? ' now' : ''}"><em>${y.year}</em><b>${y.ganjiKor}</b><i>${typeof sipType === 'function' ? sipType(y.sipseong) : y.sipseong} · ${y.wunseong}</i></span>`).join('')}
                    </div>
                </div>
            </div>
        `;
    });
    html += '</div>';
    section.innerHTML = html;
}

/* ─── 오행 렌더링 ─── */
function renderOhaeng(ohaengCount, dayGan) {
    const OHAENG_CYCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
    let html = '<div class="ohaeng-bars">';
    OHAENG_CYCLE.forEach(oh => {
        const count = ohaengCount[oh] || 0;
        const percentage = (count / 8) * 100;
        html += `
            <div class="ohaeng-row">
                <span class="ohaeng-label ${oh}">${window.OHAENG_KOR[oh]}</span>
                <div class="ohaeng-bar-track">
                    <div class="ohaeng-bar ${oh}" style="width: ${percentage}%"></div>
                </div>
                <span class="ohaeng-count">${count}</span>
            </div>
        `;
    });
    html += '</div>';

    // ★ v7.1: 오행 보충 조언은 통변 ④항목과 중복되므로 막대 그래프만 표시한다.

    $('#ohaengSection').innerHTML = html;

    setTimeout(() => {
        $$('.ohaeng-bar').forEach(bar => {
            const w = bar.style.width;
            bar.style.width = '0%';
            setTimeout(() => { bar.style.width = w; }, 100);
        });
    }, 200);
}

/* ─── 십성 렌더링 ─── */
function renderSipseong(result) {
    // ★ v7.1: 위치별 십성 나열은 만세력 표와 중복되므로 제거 — 해설만 남긴다.
    let html = '';

    // ★ v6.2: 원국(천간4+지지 본기4)에 실제로 있는 주(主) 십성만 해설한다.
    //    기존 sipseongs[2]는 '일간 vs 일간'이라 어떤 명식이든 항상 '비견'이었다(버그).
    const primary = window.pickPrimarySipseong ? window.pickPrimarySipseong(result) : null;
    const reading = (primary && window.buildSipseongReading) ? window.buildSipseongReading(result, primary) : null;
    if (reading) {
        html += `
            <div class="sipseong-detail-box">
                <div class="sipseong-detail-title">💡 ${reading.sipseong} ${reading.count}자 — ${reading.where.join('·')}</div>
                <div class="sipseong-detail-grid">
                    ${reading.items.map(it => `<div class="sipseong-detail-item"><span class="sipseong-detail-label">${it.label}</span><span class="sipseong-detail-text">${it.text}</span></div>`).join('')}
                </div>
            </div>`;
    }
    $('#sipseongSection').innerHTML = html;
}

/* ─── 12운성 / 12신살 렌더링 (v5.0: 개인별 의미 해설 동적 조합) ─── */
function renderExtraAnalysis(result) {
    const pillarNames = ['년주', '월주', '일주', '시주'];
    const hourKnown = result.hourKnown !== false;   // ★ v11.6(A3/A4): 시간 모름이면 시주 카드를 만들지 않는다
    // ★ v7.2: 같은 운성·신살이 두 자리에 겹쳐도 문장이 같아지지 않도록 자리별 꼬리를 붙인다.
    const palaceTail = [
        ' 집안과 초년의 인상으로 남아요.',
        ' 부모와 직장 환경에서 드러나요.',
        ' 배우자와 내 몸에서 반복돼요.',
        ' 자식과 노후로 그대로 이어져요.'
    ];
    const withTail = (txt, i) => (i === 3 && !hourKnown) ? txt : (palaceTail[i]
        ? String(txt).replace(/[.!?]\s*$/, '') + ' —' + palaceTail[i]
        : txt);
    // ★ v7.1: 위치별 12운성·12신살 나열은 만세력 표와 중복되므로 제거 — 해설만 남긴다.
    let html = '';

    // 12운성 의미 해설
    if (result.wunseongDetails) {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">🌱 기운의 열두 단계(12운성) 해설</div>';
        html += '<div class="sipseong-detail-grid">';
        result.wunseongDetails.forEach((w, i) => {
            if (i === 3 && !hourKnown) return;
            html += `
                <div class="sipseong-detail-item">
                    <span class="sipseong-detail-label">${pillarNames[i]} · ${w.name}</span>
                    <span class="sipseong-detail-text">${withTail((window.warmWunseong && window.warmWunseong(w.name)) || w.meaning, i)}</span>
                </div>
            `;
        });
        html += '</div></div>';
    }

    // 12신살 의미 해설
    if (result.sinsalDetails) {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">⚡ 기질이 드러나는 살(12신살) 해설</div>';
        html += '<div class="sipseong-detail-grid">';
        result.sinsalDetails.forEach((s, i) => {
            if (i === 3 && !hourKnown) return;
            html += `
                <div class="sipseong-detail-item">
                    <span class="sipseong-detail-label">${pillarNames[i]} · ${s.name}</span>
                    <span class="sipseong-detail-text">${withTail((window.warmSinsal && window.warmSinsal(s.name)) || s.meaning, i)}</span>
                </div>
            `;
        });
        html += '</div></div>';
    }

    // ★ v5.2: 12신살 전체표 (년지 기준 12지지)
    if (result.allSinsal) {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">🗺️ 살(12신살) 전체표 — 집안·초년 자리(년지) 기준</div>';
        html += '<div class="sinsal-full-grid">';
        result.allSinsal.forEach(s => {
            html += `
                <div class="sinsal-full-item">
                    <div class="sinsal-full-ji">${s.jiHangul}(${s.ji})</div>
                    <div class="sinsal-full-name">${s.sal}</div>
                    <div class="sinsal-full-mean">${(window.warmSinsal && window.warmSinsal(s.sal)) || s.meaning}</div>
                </div>
            `;
        });
        html += '</div></div>';
    }

    // ★ v5.2: 형·충·파·해·합 상세
    if (result.hyeongchungDetails && result.hyeongchungDetails.length > 0) {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">⚔️ 서로 맺고 부딪히는 관계(합·충·형·파·해)</div>';
        result.hyeongchungDetails.forEach(d => {
            html += `<div class="sipseong-detail-item" style="margin-top:8px;"><span class="sipseong-detail-label">${d.a} ↔ ${d.b}</span><span class="sipseong-detail-text">${(window.warmHyeongchung && window.warmHyeongchung(d)) || d.text}</span></div>`;
        });
        html += '</div>';
    } else {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">⚔️ 서로 맺고 부딪히는 관계(합·충·형·파·해)</div>';
        html += '<div class="sipseong-detail-text">타고난 원국 안에 특별한 합·충·형·파·해가 없어요. 흔들림이 적은 대신, 새 판을 만들 때 스스로 움직여야 일이 열려요.</div></div>';
    }

    // ★ v5.2: 육친관계
    if (result.yukchinDetails) {
        html += '<div class="sipseong-detail-box" style="margin-top:14px;">';
        html += '<div class="sipseong-detail-title">👨‍👩‍👧‍👦 가족과 인연의 자리(육친)</div>';
        html += '<div class="sipseong-detail-grid">';
        result.yukchinDetails.forEach((y, i) => {
            html += `
                <div class="sipseong-detail-item">
                    <span class="sipseong-detail-label">${pillarNames[i]} · ${typeof sipType === 'function' ? sipType(y.sipseong) : y.sipseong}</span>
                    <span class="sipseong-detail-text"><strong>${y.yukchin}</strong> — ${(window.warmYukchin && window.warmYukchin(y)) || y.desc}</span>
                </div>
            `;
        });
        html += '</div></div>';
    }
    $('#extraAnalysisSection').innerHTML = html;
}

/* ─── ★ v7.5: 정통 명리 데이터 심화 렌더링 (myeongri/*) ─── */
function renderMyeongriDeep(result) {
    const el = $('#myeongriDeepSection');
    if (!el) return;
    el.innerHTML = (typeof window.buildMyeongriDeepReading === 'function')
        ? window.buildMyeongriDeepReading(result)
        : '';
}

/* ─── 궁합 표시 ─── */
function renderCompatibility(name1, result1, name2, result2, compat) {
    const container = $('#compatResultContainer');
    const section = $('#compatResultSection');
    container.style.display = 'block';

    let jiDetailsHtml = '';
    if (compat.jiDetails.length > 0) {
        jiDetailsHtml = compat.jiDetails.map(d => `<div class="compatibility-item"><div class="compatibility-item-text">🔗 ${d}</div></div>`).join('');
    } else {
        jiDetailsHtml = '<div class="compatibility-item"><div class="compatibility-item-text">특별한 지지 관계가 없어요. 무난한 조합이에요.</div></div>';
    }

    section.innerHTML = `
        <div class="compatibility-header">
            <div class="compatibility-score">${compat.totalScore}</div>
            <div class="compatibility-score-label">${compat.grade} 궁합 · 두 사람의 결 맞춤 100점 만점</div>
            <div class="compatibility-score-desc">${compat.desc}</div>
        </div>

        <div class="compatibility-compare">
            <div class="compared-person">
                <div class="compared-name" style="color: #8fc3f5;">${escHtml(name1)}</div>
                <div class="compared-title">나를 뜻하는 글자(일간): ${result1.dayGan.hangul}(${result1.dayGan.name}) · ${window.OHAENG_KOR[result1.dayGan.ohaeng]}</div>
            </div>
            <div class="compared-vs">♥</div>
            <div class="compared-person">
                <div class="compared-name" style="color: #f9a8d4;">${escHtml(name2)}</div>
                <div class="compared-title">나를 뜻하는 글자(일간): ${result2.dayGan.hangul}(${result2.dayGan.name}) · ${window.OHAENG_KOR[result2.dayGan.ohaeng]}</div>
            </div>
        </div>

        <div class="compatibility-bars">
            <div class="compatibility-bar-row">
                <span class="compatibility-bar-label">오행(나무·불·흙·쇠·물) 조화</span>
                <div class="compatibility-bar-track">
                    <div class="compatibility-bar-fill" style="width: ${compat.ohaengScore}%"></div>
                </div>
                <span class="compatibility-bar-score">${compat.ohaengScore}</span>
            </div>
            <div class="compatibility-bar-row">
                <span class="compatibility-bar-label">속 글자(지지)의 관계</span>
                <div class="compatibility-bar-track">
                    <div class="compatibility-bar-fill" style="width: ${compat.jiRelationScore}%"></div>
                </div>
                <span class="compatibility-bar-score">${compat.jiRelationScore}</span>
            </div>
            <div class="compatibility-bar-row">
                <span class="compatibility-bar-label">오행이 서로 살려 주는 정도</span>
                <div class="compatibility-bar-track">
                    <div class="compatibility-bar-fill" style="width: ${compat.elementCompat}%"></div>
                </div>
                <span class="compatibility-bar-score">${compat.elementCompat}</span>
            </div>
        </div>

        <div class="compatibility-items" style="margin-top: 16px;">
            <div class="compatibility-item" style="border-left-color: #ec4899;">
                <div class="compatibility-item-label">💕 두 사람의 글자 관계 — ${typeof sipType === 'function' ? sipType(compat.sipseongCompat) : compat.sipseongCompat}</div>
                <div class="compatibility-item-text">${compat.sipseongDesc}</div>
            </div>
            ${jiDetailsHtml}
        </div>
    `;

    setTimeout(() => {
        $$('.compatibility-bar-fill').forEach(bar => {
            const w = bar.style.width;
            bar.style.width = '0%';
            setTimeout(() => { bar.style.width = w; }, 100);
        });
    }, 300);
}

/* ─── 15년 세운 버튼 탭 및 최상단 배치 ─── */
function renderYearNav(fortunes) {
    const nav = $('#yearNav');
    let html = '';
    fortunes.forEach((f, i) => {
        const active = i === 0 ? ' active' : '';
        html += `<button type="button" class="year-nav-btn${active}" data-index="${i}">${f.year}년</button>`;
    });
    nav.innerHTML = html;

    // v5.1: onclick 재할당으로 중복 리스너 누적 방지 (재제출 시에도 1개만 동작)
    // ★ v5.3 수정: 위치 인덱스(cards[index]) 대신 카드의 data-year 속성으로 대상 카드 탐색
    //   - insertBefore로 카드 순서가 바뀐 뒤에도 클릭한 연도의 카드를 정확히 맨 위로 이동
    // ★ v5.3-3 수정: 스크롤 대상을 '연도별 운세' 라벨(nav 바로 위)로 지정
    //   - 고정 툴바(리셋/100% 바)에 라벨이 가려지지 않도록 툴바 높이를 실측해 아래 10px 간격으로 정렬
    //   - 화면에 '연도별 운세' 라벨 → 15개 연도 버튼 → 클릭한 연도 운세 순서로 모두 표시됨
    nav.onclick = (e) => {
        const btn = e.target.closest('.year-nav-btn');
        if (!btn) return;
        $$('.year-nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const index = parseInt(btn.dataset.index);
        const container = $('#yearlyFortune');
        // 버튼은 항상 fortunes 배열에서 생성되므로 fortunes[index]는 항상 존재
        const targetYear = String(fortunes[index].year);
        const target = Array.from(container.querySelectorAll('.fortune-year-card'))
            .find(c => c.dataset.year === targetYear);

        if (target) {
            // ★ v5.4: 클릭한 연도부터 다음 해 순서로 전체 카드 순환 정렬
            //   예) 2027 클릭 → [2027, 2028, 2029, …, 2040, 2026]
            const start = parseInt(targetYear);
            const count = fortunes.length || 15;
            const cards = Array.from(container.querySelectorAll('.fortune-year-card'));
            cards.sort((a, b) => {
                const aOff = (((parseInt(a.dataset.year) - start) % count) + count) % count;
                const bOff = (((parseInt(b.dataset.year) - start) % count) + count) % count;
                return aOff - bOff;
            });
            cards.forEach(c => container.appendChild(c)); // appendChild로 기존 노드 이동 (재렌더링 없음)
            $$('.fortune-year-card').forEach(c => c.classList.remove('highlight-card'));
            target.classList.add('highlight-card');
            // '연도별 운세' 라벨(연도 버튼 바로 위)을 툴바 아래 간격을 두고 보이도록 스크롤
            const toolbar = $('#zoomToolbar');
            const label = nav.previousElementSibling;
            if (label && label.classList.contains('section-label')) {
                const gap = 10;
                const offset = (toolbar ? toolbar.getBoundingClientRect().bottom : 50) + gap;
                label.style.scrollMarginTop = offset + 'px';
                label.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                nav.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    };
}

function renderYearlyFortune(fortunes) {
    const container = $('#yearlyFortune');
    let html = '';
    fortunes.forEach((f, i) => {
        // ★ v12.0: 세운 카드에도 용신·기신 판정을 붙이고, 머리를 누르면 그 해 상세가 열린다.
        const v12yf = (window.SajuV12 && typeof window.SajuV12.yearFit === 'function') ? window.SajuV12.yearFit(_lastResult ? _lastResult.result : null, f.year) : null;
        // ★ 패치 2순위 C: 주(主) 배지는 표준 총운 등급(길/반길반흉/평/흉)으로, 용신·희신·기신 판정은
        // '처방: 희신(받침)' 같은 부라벨로만 보인다. 두 라벨이 다르면 이유 문장(f.gradeReason)이 연결한다.
        const gradeFitKey = { gil: 'yong', ban: 'gi_weak', pyeong: 'jung', hyung: 'gi' }[f.grade] || 'jung';
        const fitTag = (typeof fitTagText === 'function' && v12yf) ? fitTagText(v12yf.key) : (v12yf ? v12yf.label : '');
        html += `
            <div class="fortune-year-card show" data-year="${f.year}">
                <div class="fortune-year-header" role="button" tabindex="0" aria-label="${f.year}년 ${f.ganjiKor} 상세 보기">
                    <div class="fortune-year-title">
                        <span class="fortune-year-num">${f.year}년</span>
                        <span class="fortune-year-ganji">${f.ganjiKor}(${f.ganji}) · ${typeof sipType === 'function' ? sipType(f.sipseong) : f.sipseong} · ${f.wunseong} · ${f.sinsal}</span>
                        <span class="v12-fit ${gradeFitKey}">총운 ${f.gradeLabel || ''}</span>${v12yf ? `<span class="v12-fit ${v12yf.key}">처방: ${fitTag}</span>` : ''}<span class="v12-tap-hint">상세 ›</span>
                    </div>
                    <span class="fortune-age">세는나이 ${f.age}세</span>
                </div>
                ${f.gradeReason ? `<p class="fortune-year-reason">${typeof escHtml === 'function' ? escHtml(f.gradeReason) : f.gradeReason}</p>` : ''}
                <div class="fortune-year-body">
                    <div class="fortune-categories">
                        <div class="fortune-cat" style="border-left-color: var(--gold-bright);">
                            <div class="fortune-cat-label">🔮 총운</div>
                            <div class="fortune-cat-text">${f.total}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #e74c3c;">
                            <div class="fortune-cat-label">💰 재물운</div>
                            <div class="fortune-cat-text">${f.wealth}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #ec4899;">
                            <div class="fortune-cat-label">💕 애정운</div>
                            <div class="fortune-cat-text">${f.love}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #27ae60;">
                            <div class="fortune-cat-label">💪 건강운</div>
                            <div class="fortune-cat-text">${f.health}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #5dade2;">
                            <div class="fortune-cat-label">🏢 직장운</div>
                            <div class="fortune-cat-text">${f.career}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #9b59b6;">
                            <div class="fortune-cat-label">📚 학업운</div>
                            <div class="fortune-cat-text">${f.academic}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #f39c12;">
                            <div class="fortune-cat-label">💵 금전운</div>
                            <div class="fortune-cat-text">${f.money}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: #16a085;">
                            <div class="fortune-cat-label">🤝 인덕운</div>
                            <div class="fortune-cat-text">${f.luck}</div>
                        </div>
                        <div class="fortune-cat" style="border-left-color: var(--gold-light); background: rgba(241, 196, 15, 0.08);">
                            <div class="fortune-cat-label">📌 조언</div>
                            <div class="fortune-cat-text">${f.advice}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

/* ═══════════════════════════════════════════
   ★ v7.3: 50년 명리학자 통변 — '운세 보기' 한 번에 바로 생성
   - 폼 제출(운세 보기) 시 게이트 없이 통변과 전체 풀이를 바로 펼친다.
   ═══════════════════════════════════════════ */
function renderMasterReading(result, fortune, currentYear) {
    const el = $('#expertReadingSection');
    if (!el || typeof window.buildMasterReading !== 'function') return;
    el.innerHTML = window.buildMasterReading(result, { currentFortune: fortune, year: currentYear });
    const rb = $('#readingBody');
    if (rb) rb.style.display = 'block';
    const copyBtn = el.querySelector('#copyPromptBtn');
    if (copyBtn) copyBtn.addEventListener('click', () => copyReadingPrompt(result, currentYear));
}

/* ★ v10.0: 챗GPT용 프롬프트 + 계산 데이터를 한 번에 복사한다. */
async function copyReadingPrompt(result, currentYear) {
    if (!result || typeof window.buildMasterReadingPrompt !== 'function') return;
    const prompt = window.buildMasterReadingPrompt(result, { year: currentYear });
    const text = '[시스템 프롬프트]\n' + prompt.system + '\n\n[사주 데이터]\n' + prompt.user;
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        showToast('프롬프트와 사주 데이터를 복사했어요. 챗GPT에 붙여 넣어 보세요.', '📋');
    } catch (e) {
        showToast('복사가 막혔어요. 브라우저 주소창의 권한을 확인해 주세요.', '⚠️');
    }
}

/* ═══════════════════════════════════════════
   ★ v7.0: 월운 (양력) — 절기 월주 12개월
   ═══════════════════════════════════════════ */
let _monthlyState = null;

function renderMonthly(result, year) {
    _monthlyState = { result, year };
    renderMonthlyNav();
    renderMonthlyGrid();
}

function renderMonthlyNav() {
    const nav = $('#monthlyNav');
    if (!nav || !_monthlyState) return;
    const { year } = _monthlyState;
    const curYear = new Date().getFullYear();
    nav.innerHTML = `
        <button type="button" class="month-nav-btn" data-dir="-1">‹ ${year - 1}년</button>
        <span class="month-nav-label">${year}년 월운 · 양력 1월~12월${year === curYear ? ' · 올해' : ''}</span>
        <button type="button" class="month-nav-btn" data-dir="1">${year + 1}년 ›</button>`;

    nav.onclick = (e) => {
        const btn = e.target.closest('.month-nav-btn');
        if (!btn || !_monthlyState) return;
        const next = _monthlyState.year + parseInt(btn.dataset.dir, 10);
        if (next < 1900 || next > 2100) return;
        _monthlyState.year = next;
        renderMonthlyNav();
        renderMonthlyGrid();
    };
}

function renderMonthlyGrid() {
    const grid = $('#monthlyGrid');
    if (!grid || !_monthlyState) return;
    if (typeof window.getMonthlyFortunes !== 'function') return;
    const { result, year } = _monthlyState;
    const list = window.getMonthlyFortunes(result, year);

    grid.innerHTML = list.map(m => `
        <div class="month-card${m.isCurrent ? ' current' : ''}">
            <div class="month-card-head">
                <span class="month-num">${m.month}월${m.isCurrent ? ' · 이번 달' : ''}</span>
                <span class="month-ganji">${m.ganjiKor}<em>${m.ganji}</em></span>
            </div>
            <div class="month-card-meta">
                <span>${typeof sipType === 'function' ? sipType(m.sipseong) : m.sipseong}</span>
                <span>${m.wunseong}</span>
                <span class="month-fit ${m.fit === '용신' ? 'yong' : (m.fit === '기신' ? 'gi' : '')}">${m.fit === '용신' ? '용신(도움)' : m.fit === '기신' ? '기신(거슬림)' : m.fit === '희신' ? '희신(받침)' : m.fit}</span>
            </div>
            <div class="month-card-ipjeol">절기 시작 ${m.ipjeol || '—'} · 속(지지) ${typeof sipType === 'function' ? sipType(m.jiSipseong) : m.jiSipseong}</div>
            <p class="month-card-text">${m.text}</p>
        </div>`).join('');

    const note = $('#monthlyNote');
    if (note) {
        note.textContent = `※ ${year}년 양력 1월~12월을 절기(節氣) 월주 기준으로 본 것이에요. 합·충·형·파·해는 타고난 여덟 글자(원국) 안에서 자리끼리 맺는 관계예요. 년지는 집안·초년, 월지는 직장·사회, 일지는 나·배우자, 시지는 자녀·말년을 봐요.`;
    }
}

function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}

function showToast(msg, icon = '✓') {
    const container = $('#toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${icon}</span> ${escHtml(msg)}`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2500);
}

function setActiveToggle(selector, value, dataKey) {
    $$(selector).forEach(b => {
        b.classList.toggle('active', String(b.dataset[dataKey]) === String(value));
    });
}

// ★ v5.6: 저장된 시간 데이터(구 버튼 형식 '14', 신규 'HH:MM' 또는 분수 시각 '23.5')를 time입력 필드로 복원
function restoreTimeInput(sel, hour, fullTime) {
    const el = $(sel);
    if (!el) return;
    let val = (fullTime && /^\d{1,2}:\d{2}$/.test(fullTime))
        ? fullTime
        : (/^\d+$/.test(hour) ? `${String(hour).padStart(2, '0')}:00` : '');
    // ★ v5.7: 분수 시각("11.5"=11:30, "23.75"=23:45) 복원 보정
    if (!val && /^\d+(\.\d+)?$/.test(hour)) {
        const f = parseFloat(hour);
        const hh = Math.floor(f);
        const mm = Math.min(59, Math.max(0, Math.round((f - hh) * 60)));
        val = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
    if (val) { el.value = val; el.disabled = false; }
}

/* ★ v11.7: 저장 기록(설정의 저장 목록)을 입력 폼에 되살린다.
   localStorage 읽기는 saju-settings.js 가 맡고, 여기서는 화면 복원만 한다. */
function applySavedRecord(data) {
    if (!data) return;

    $('#saju_val_1').value = data.name || '';
    if (data.year && data.month && data.day) {
        const formatted = `${data.year}-${String(data.month).padStart(2, '0')}-${String(data.day).padStart(2, '0')}`;
        $('#saju_val_3').value = formatted;
        $('#saju_val_4').value = formatted;
    }

    // v5.1: 성별/달력/시간/윤달까지 저장된 값 그대로 복원 (재조회 결과 불일치 방지)
    if (data.gender) { selectedGender = data.gender; setActiveToggle('#genderToggle .gender-btn', data.gender, 'gender'); }
    if (data.cal) {
        selectedCal = data.cal;
        setActiveToggle('#calendarToggle .cal-btn', data.cal, 'cal');
        const leapGroup = $('#intercalationGroup');
        if (leapGroup) leapGroup.style.display = selectedCal === 'lunar' ? 'block' : 'none';
        const calHint = $('#calHint');
        if (calHint) calHint.textContent = selectedCal === 'solar' ? '※ 직접 타이핑(예: 19950515) 또는 달력 이미지 클릭 선택' : '※ 음력 생년월일 입력 (동일 사주로 양력 자동 변환)';
    }
    if (data.hour !== undefined && data.hour !== null && data.hour !== '') {
        selectedHour = String(data.hour);
        restoreTimeInput('#saju_val_hour', String(data.hour), data.fullTime);
    } else {
        // ★ v11.6(A9): 저장 당시 '시간 모름'이었으면 체크·비활성 상태까지 그대로 되살린다.
        selectedHour = '';
        selectedFullTime = '';
        const ti = $('#saju_val_hour');
        if (ti) { ti.value = ''; ti.disabled = true; }
        const ucb = $('#saju_val_unknown');
        if (ucb) ucb.checked = true;
    }
    if (data.birthPlace) {
        selectedBirthPlace = data.birthPlace;
        const ps = $('#saju_birth_place');
        if (ps) ps.value = data.birthPlace;
    }
    if (data.isIntercalation && $('#saju_val_2')) {
        $('#saju_val_2').checked = !!data.isIntercalation;
    }
    // ★ v5.2: 자시 기준 복원
    if (data.jasi) {
        selectedJasi = data.jasi;
        if ($('#jasiToggle')) setActiveToggle('#jasiToggle .cal-btn', data.jasi, 'jasi');
    }
    if (data.dst !== undefined && $('#saju_val_dst')) {
        selectedDst = !!data.dst;
        $('#saju_val_dst').checked = selectedDst;
    }
    if (data.precise !== undefined && $('#saju_val_precise')) {
        selectedPrecise = !!data.precise;
        $('#saju_val_precise').checked = selectedPrecise;
    }

    // 궁합 모드 복원
    if (data.compat && data.compat.name2) {
        isCompatibilityMode = true;
        setActiveToggle('#compatModeToggle .toggle-btn', 'couple', 'mode');
        const compatFields = $('#compatFields');
        if (compatFields) compatFields.style.display = 'block';
        const submitText = $('#btnSubmit .btn-submit-text');
        if (submitText) submitText.textContent = '💑 궁합 보기';
        $('#saju_val_5').value = data.compat.name2 || '';
        if (data.compat.year && data.compat.month && data.compat.day) {
            const f = `${data.compat.year}-${String(data.compat.month).padStart(2, '0')}-${String(data.compat.day).padStart(2, '0')}`;
            $('#saju_val_6').value = f;
            $('#saju_val_7').value = f;
        }
        if (data.compat.gender) { selectedGender2 = data.compat.gender; setActiveToggle('#genderToggle2 .gender-btn', data.compat.gender, 'gender'); }
        if (data.compat.hour !== undefined && data.compat.hour !== null && data.compat.hour !== '') {
            selectedHour2 = String(data.compat.hour);
            restoreTimeInput('#saju_val_hour2', String(data.compat.hour), data.compat.fullTime);
        } else {
            // ★ v11.6(A9): 상대방 시간 모름도 체크·비활성 상태로 복원한다.
            selectedHour2 = '';
            selectedFullTime2 = '';
            const ti2 = $('#saju_val_hour2');
            if (ti2) { ti2.value = ''; ti2.disabled = true; }
            const ucb2 = $('#saju_val_unknown2');
            if (ucb2) ucb2.checked = true;
        }
        if (data.compat.isIntercalation && $('#saju_val_8')) {
            $('#saju_val_8').checked = !!data.compat.isIntercalation;
        }
        const leapGroup2 = $('#intercalationGroup2');
        if (leapGroup2) leapGroup2.style.display = selectedCal === 'lunar' ? 'block' : 'none';
    } else {
        // ★ v11.7: 저장 기록은 본인 입력만 담는다. 상대방 정보가 없으면 궁합 모드도 함께 닫는다.
        isCompatibilityMode = false;
        setActiveToggle('#compatModeToggle .toggle-btn', 'single', 'mode');
        const compatFieldsOff = $('#compatFields');
        if (compatFieldsOff) compatFieldsOff.style.display = 'none';
        const submitLabel = $('#btnSubmit .btn-submit-text');
        if (submitLabel) submitLabel.textContent = '🔮 운세 보기';
    }

    // 사주 미리보기·만세력도 되살린 입력값으로 다시 그린다.
    if (typeof updateMansePreview === 'function') updateMansePreview();
}

// saju-settings.js(⚙ 설정)에서 호출할 수 있게 전역에 연결
window.applySavedRecord = applySavedRecord;
