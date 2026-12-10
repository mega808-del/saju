/* v11.7 검증 — ⚙ 설정: 비밀번호(기본 0101) 잠금 · 비밀번호 변경 · 저장/불러오기/삭제 · 빈 이름 → 손님
   사용: node _verify-settings.js
   전제: 개인정보 0건(모든 표본은 임의 값) */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;

let pass = 0, fail = 0;
const logs = [];
function ok(cond, label) { cond ? (pass++, logs.push('PASS ' + label)) : (fail++, logs.push('FAIL ' + label)); }

/* ─── 가짜 localStorage ─── */
function makeStorage(seed) {
    const map = new Map(Object.entries(seed || {}));
    return {
        _map: map,
        getItem(k) { return map.has(k) ? map.get(k) : null; },
        setItem(k, v) { map.set(k, String(v)); },
        removeItem(k) { map.delete(k); },
        clear() { map.clear(); }
    };
}

/* ─── 앱 모듈 로드 (문서 없이 순수 로직만) ─── */
function loadModule(seed) {
    const store = makeStorage(seed);
    const ctx = {
        console, Date, Math, JSON, Number, String, Object, Array, RegExp,
        isFinite, isNaN, parseInt, parseFloat,
        localStorage: store
    };
    ctx.window = ctx;
    ctx.global = ctx;
    // script.js 의 날짜 검증과 같은 규칙
    ctx.isValidDate = (y, m, d) => {
        if (!(y >= 1900 && y <= 2100)) return false;
        if (!(m >= 1 && m <= 12)) return false;
        const dt = new Date(y, m - 1, d);
        return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
    };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'saju-settings.js'), 'utf8'), ctx, { filename: 'saju-settings.js' });
    return { S: ctx.SajuSettings, store, ctx };
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const settingsSrc = fs.readFileSync(path.join(root, 'saju-settings.js'), 'utf8');
const scriptSrc = fs.readFileSync(path.join(root, 'script.js'), 'utf8');

/* ══════════ 1. 기본 비밀번호 0101 잠금 ══════════ */
{
    const { S, store } = loadModule();
    ok(S.DEFAULT_PIN === '0101', '기본 비밀번호 상수 0101');
    ok(store.getItem('saju_settings_pin_v1') === null, '바꾸기 전에는 localStorage에 비밀번호를 쓰지 않음(기본값 0101)');
    ok(S.verifyPin('0101') === true, '기본 0101 입력 → 잠금 해제');
    ok(S.verifyPin('1234') === false, '틀린 비밀번호 1234 → 거부');
    ok(S.verifyPin('') === false, '빈 비밀번호 → 거부');
    ok(S.verifyPin('010') === false, '3자리 비밀번호 → 거부(4~12자리 규칙)');
    ok(S.verifyPin('0101 ') === true, '끝 공백은 무시하고 0101로 통과');
    ok(S.hasCustomPin() === false, '처음에는 사용자 지정 비밀번호 없음');
}

/* ══════════ 2. 비밀번호 변경 ══════════ */
{
    const { S, store } = loadModule();
    const bad = S.setPin('12');
    ok(bad.ok === false && /4~12/.test(bad.error), '비밀번호 변경: 2자리는 거부하고 안내 문구 반환');
    const changed = S.setPin('2468');
    ok(changed.ok === true, '비밀번호 변경 2468 저장 성공');
    ok(S.hasCustomPin() === true, '변경 뒤 사용자 지정 비밀번호 있음');
    ok(S.verifyPin('2468') === true, '새 비밀번호 2468 통과');
    ok(S.verifyPin('0101') === false, '이전 기본 비밀번호 0101 거부');
    const raw = String(store.getItem('saju_settings_pin_v1'));
    ok(!raw.includes('2468'), 'localStorage에 새 비밀번호 평문이 남지 않음(해시 저장)');
    ok(/^[0-9a-f]{8}$/.test((JSON.parse(raw) || {}).hash || ''), '저장 형식: 8자리 해시 문자열');
}

/* ══════════ 3. 빈 이름 → 손님 저장 ══════════ */
{
    const { S } = loadModule();
    const res = S.addRecord({
        name: '   ', year: 1993, month: 4, day: 17, cal: 'solar', leap: false,
        gender: 'female', hour: '9.5', fullTime: '09:30', jasi: 'jojasi', dst: true
    });
    ok(res.ok === true, '빈 이름 기록 저장 성공');
    const list = S.getRecords();
    ok(list.length === 1, '저장 목록에 1건');
    const rec = list[0];
    ok(rec.name === '', '빈 이름은 빈 값으로 저장(표시할 때 손님)');
    ok(S.displayName(rec) === '손님', '빈 이름 표시 라벨 = 손님');
    ok(rec.year === 1993 && rec.month === 4 && rec.day === 17, '빈 이름이어도 생년월일은 그대로 저장');
    ok(rec.gender === 'female' && rec.cal === 'solar' && rec.jasi === 'jojasi', '성별·달력·자시 기준 저장');
    ok(S.recordMeta(rec) === '1993-04-17 · 양력 · 여자 · 09:30 · 조자시', '표시 문구: 날짜·달력·성별·시간·자시');
    ok(/^\d{4}-\d{2}-\d{2} · /.test(S.recordMeta(rec)), '표시 문구에 생년월일 포함');
    const named = S.addRecord({ name: '홍길동', year: 1988, month: 1, day: 2, gender: 'male' });
    ok(named.ok && S.getRecords().length === 2, '이름 있는 기록 추가 → 2건');
    ok(S.getRecords().some(r => r.name === '홍길동' && S.displayName(r) === '홍길동'), '이름 있는 기록은 이름으로 표시');
}

/* ══════════ 4. 시간 모름·음력 윤달 저장 ══════════ */
{
    const { S } = loadModule();
    S.addRecord({ name: '', year: 1977, month: 12, day: 3, cal: 'lunar', leap: true, hour: '', fullTime: '', gender: 'male' });
    const rec = S.getRecords()[0];
    ok(rec.hour === '' && S.recordMeta(rec).includes('시간 모름'), '시간 모름 기록은 시간 모름으로 표시');
    ok(rec.leap === true && S.recordMeta(rec).includes('음력 윤달'), '음력 윤달 표시');
}

/* ══════════ 5. 같은 정보는 중복 저장하지 않고 갱신 ══════════ */
{
    const { S } = loadModule();
    const a = S.addRecord({ name: '', year: 2001, month: 7, day: 7, gender: 'male', hour: '13', fullTime: '13:00' });
    const firstId = a.record.id;
    const b = S.addRecord({ name: '', year: 2001, month: 7, day: 7, gender: 'male', hour: '13', fullTime: '13:00' });
    ok(b.ok && b.updated === true, '같은 입력은 새 항목이 아니라 갱신');
    ok(S.getRecords().length === 1 && S.getRecords()[0].id === firstId, '중복 없이 1건·id 유지');
}

/* ══════════ 6. 폼 입력값 읽기 (빈 이름 → 손님) ══════════ */
{
    const { S } = loadModule();
    const el = (props) => Object.assign({ value: '', checked: false, dataset: {} }, props);
    const doc = {
        getElementById(id) {
            return {
                saju_val_1: el({ value: '  ' }),
                saju_val_3: el({ value: '1995-05-15' }),
                saju_val_hour: el({ value: '06:25' }),
                saju_val_unknown: el({ checked: false }),
                saju_val_2: el({ checked: false }),
                saju_val_dst: el({ checked: true }),
                saju_val_precise: el({ checked: false }),
                saju_birth_place: el({ value: '' })
            }[id] || null;
        },
        querySelector(sel) {
            if (sel === '#calendarToggle .cal-btn.active') return { dataset: { cal: 'solar' } };
            if (sel === '#genderToggle .gender-btn.active') return { dataset: { gender: 'male' } };
            if (sel === '#jasiToggle .cal-btn.active') return { dataset: { jasi: 'jojasi' } };
            return null;
        }
    };
    const draft = S.collectFromForm(doc);
    ok(draft.ok === true, '폼 입력값 읽기 성공');
    ok(draft.record.name === '', '빈 이름 입력은 빈 이름으로');
    ok(S.displayName(draft.record) === '손님', '빈 이름 입력 → 라벨 손님');
    ok(draft.record.year === 1995 && draft.record.month === 5 && draft.record.day === 15, '생년월일 읽기');
    ok(draft.record.hour === '6.416666666666667' || Math.abs(parseFloat(draft.record.hour) - 6.4167) < 0.001, '시간 06:25 → 분수 시각');
    ok(draft.record.fullTime === '06:25', '시간 표시용 HH:MM 보존');

    const noDate = {
        getElementById: () => el({ value: '' }),
        querySelector: () => null
    };
    const badDraft = S.collectFromForm(noDate);
    ok(badDraft.ok === false && /생년월일/.test(badDraft.error), '생년월일이 비면 저장하지 않고 안내');
}

/* ══════════ 7. 불러오기(적용) · 개별 삭제 · 전체 삭제 ══════════ */
{
    const { S, ctx } = loadModule();
    let applied = null;
    ctx.applySavedRecord = (data) => { applied = data; };
    S.addRecord({ name: '', year: 1999, month: 9, day: 9, cal: 'lunar', leap: false, gender: 'female', hour: '23', fullTime: '23:00', jasi: 'yajasi' });
    const rec = S.getRecords()[0];

    const loaded = S.applyRecord(rec.id);
    ok(loaded.ok === true, '저장 기록 불러오기 호출 성공');
    ok(applied && applied.year === 1999 && applied.month === 9 && applied.day === 9, '불러오기 → 폼 복원용 데이터 전달');
    ok(applied && applied.cal === 'lunar' && applied.isIntercalation === false, '불러오기 → 달력·윤달 전달');
    ok(applied && applied.gender === 'female' && applied.jasi === 'yajasi', '불러오기 → 성별·자시 기준 전달');
    ok(applied && applied.name === '', '불러오기 → 빈 이름은 빈 값(손님)으로 전달');

    ok(S.applyRecord('없는-id').ok === false, '없는 id 불러오기 → 실패');

    const before = S.getRecords().length;
    const del = S.deleteRecord(rec.id);
    ok(del.ok === true && S.getRecords().length === before - 1, '개별 삭제 동작');
    ok(S.deleteRecord(rec.id).ok === false, '이미 지운 기록 재삭제 → 실패');

    S.addRecord({ name: 'A', year: 1980, month: 2, day: 2 });
    S.addRecord({ name: 'B', year: 1981, month: 3, day: 3 });
    ok(S.getRecords().length === 2, '전체 삭제 전 2건');
    S.clearRecords();
    ok(S.getRecords().length === 0, '전체 삭제 후 0건');
}

/* ══════════ 8. 기존 단일 저장(lee_saju_data) 이전 ══════════ */
{
    const legacy = JSON.stringify({ name: '손님', year: 1985, month: 8, day: 5, gender: 'male', cal: 'solar', hour: '', jasi: 'jojasi' });
    const { S, store } = loadModule({ lee_saju_data: legacy });
    S.migrateLegacy();
    const list = S.getRecords();
    ok(list.length === 1 && S.displayName(list[0]) === '손님', '예전 단일 저장 → 손님으로 목록에 편입');
    S.migrateLegacy();
    ok(S.getRecords().length === 1, '이전은 한 번만 실행(중복 없음)');
    S.clearRecords();
    S.migrateLegacy();
    ok(S.getRecords().length === 0, '전체 삭제 뒤 다시 살아나지 않음');
    ok(store.getItem('lee_saju_data') === legacy, '예전 저장 원본은 지우지 않음');
}

/* ══════════ 9. 화면 구조 — 잠금이 먼저, 저장 목록은 잠금 뒤 ══════════ */
{
    ok(html.includes('id="btnSettings"'), 'index.html: ⚙ 설정 버튼 존재');
    ok(html.includes('id="btnSettingsResult"'), '결과 화면에도 ⚙ 설정 버튼');
    ok(/⚙<\/span><span class="settings-label">설정<\/span>/.test(html), '버튼 라벨이 "⚙ 설정"');
    const lockAt = html.indexOf('id="settingsLockView"');
    const panelAt = html.indexOf('id="settingsPanelView"');
    ok(lockAt > 0 && panelAt > lockAt, '잠금 화면이 설정 본문보다 먼저 온다');
    const panelTag = html.slice(panelAt - 200, panelAt + 40);
    ok(/id="settingsPanelView"\s+hidden/.test(html.slice(panelAt - 20, panelAt + 40)) || /hidden/.test(panelTag), '설정 본문은 숨김(hidden) 상태로 시작');
    ok(/id="settingsPinInput"[^>]*type="password"|type="password"[^>]*id="settingsPinInput"/.test(html), '비밀번호 입력은 password 타입');
    ok(html.includes('id="btnSettingsSave"') && html.includes('id="btnChangePin"'), '설정 안에 저장·비밀번호 변경 버튼');
    ok(html.includes('id="settingsRecordList"') && html.includes('id="btnSettingsClearAll"'), '설정 안에 저장 목록·전체 삭제');
    ok(!html.includes('id="savedDataLink"') && !html.includes('btnLoadSaved'), '비밀번호 없이 열리던 기존 "저장된 운세 불러오기" 링크 제거');
    ok(html.includes('src="saju-settings.js?v=12.0.1"'), 'index.html: saju-settings.js?v=12.0.1 로드');
    ok(html.includes('styles.css?v=12.0.1') && html.includes('script.js?v=12.0.1'), 'index.html: v12.0.1 쿼리 갱신');
    ok(html.includes('id="settingsRecordEmpty"'), '저장 정보 없음 안내 존재');
    ok(css.includes('.settings-overlay') && css.includes('.btn-settings') && css.includes('.header-corner-actions'), 'styles.css: 설정 UI 스타일 추가');
    ok(css.includes('.settings-modal {') && css.includes('max-height: 88vh'), '모달은 화면 높이 안에서 스크롤');
    ok(swSrc.includes("saju-pwa-20261210-v13") && swSrc.includes("'./saju-settings.js'"), 'sw.js: 캐시 v13 + saju-settings.js 포함');
    ok(scriptSrc.includes('applySavedRecord') && scriptSrc.includes('window.applySavedRecord'), 'script.js: applySavedRecord 전역 연결');
    ok(!scriptSrc.includes('checkSavedData'), 'script.js: 잠금 없는 저장 확인 코드 제거');
    ok(!/(fetch|XMLHttpRequest|sendBeacon)\s*\(/.test(settingsSrc), 'saju-settings.js: 바깥으로 보내는 요청 없음(이 기기에만 저장)');
    ok(settingsSrc.includes("var DEFAULT_PIN = '0101'"), '기본 비밀번호 0101');
}

/* ══════════ 10. 개인정보 0건 ══════════ */
{
    const files = ['index.html', 'styles.css', 'script.js', 'saju-settings.js', 'sw.js', '_verify-settings.js'];
    // 검사 문자열 자체가 파일에 평문으로 남지 않도록 숫자를 계산해 만든다.
    const Y = String(1900 + 66);
    const phoneMid = String(5000 + 663);
    const banned = [
        Y + '-11-15', Y + '1115', Y + '년 11월 15일',
        '0' + '8:25', '0' + '8:20',
        '010-' + phoneMid + '-0101', phoneMid + '-0101', 'tose' + 'u1'
    ];
    const hits = [];
    files.forEach(f => {
        const text = fs.readFileSync(path.join(root, f), 'utf8');
        banned.forEach(b => { if (text.includes(b)) hits.push(f + ':' + b); });
    });
    ok(hits.length === 0, '개인정보(생년월일·시각·전화번호) 0건' + (hits.length ? ' → ' + hits.join(', ') : ''));
}

/* ══════════ 11. '운세보기' 제출 시 입력값 자동 저장 ══════════ */
{
    // (1) script.js 제출 핸들러: 계산 성공 뒤 autoSaveEnteredInput() → saveResult(_lastResult)
    const submitAt = scriptSrc.indexOf("form.addEventListener('submit'");
    const okAt = scriptSrc.indexOf('if (!c1.ok)', submitAt);
    const autoAt = scriptSrc.indexOf('autoSaveEnteredInput();', submitAt);
    const helperAt = scriptSrc.indexOf('function autoSaveEnteredInput()');
    ok(submitAt > 0 && helperAt > 0, 'script.js: 제출 핸들러와 자동 저장 도우미 존재');
    ok(okAt > submitAt && autoAt > okAt, 'script.js: 본인 사주 계산이 성공한 뒤에만 자동 저장');
    const helperBody = helperAt > 0 ? scriptSrc.slice(helperAt, scriptSrc.indexOf('// Form Submit', helperAt)) : '';
    ok(/settings\.saveResult\(_lastResult\)/.test(helperBody), '자동 저장은 방금 계산한 입력(_lastResult)을 저장 목록에 넣는다');
    ok(/catch\s*\(/.test(helperBody) && !/showToast/.test(helperBody), '자동 저장 실패는 풀이를 막지도, 오류 토스트를 띄우지도 않는다');
    ok(!/alert\s*\(|confirm\s*\(/.test(helperBody), '자동 저장은 확인 창을 띄우지 않는다');

    // (2) 저장 경로: saveResult 는 빈 이름 → 손님, 같은 입력은 갱신(중복 0), 이름이 있으면 새 항목
    const { S } = loadModule();
    const blank = {
        name: '손님', year: 1996, month: 3, day: 21, cal: 'solar', isIntercalation: false,
        gender: 'female', hour: '8.5', fullTime: '08:30', jasi: 'jojasi', dst: true, precise: false, birthPlace: ''
    };
    const r1 = S.saveResult(blank);
    ok(r1.ok === true && r1.updated === false, '빈 이름으로 운세보기 → 새 기록 저장');
    ok(S.getRecords().length === 1, '설정 저장 목록에 1건');
    ok(S.displayName(S.getRecords()[0]) === '손님', '빈 이름 자동 저장 라벨 = 손님');
    ok(S.recordMeta(S.getRecords()[0]) === '1996-03-21 · 양력 · 여자 · 08:30 · 조자시', '자동 저장된 생년월일·시간·성별·자시 그대로');
    const r2 = S.saveResult(blank);
    ok(r2.ok === true && r2.updated === true && S.getRecords().length === 1, '같은 입력으로 다시 운세보기 → 중복 없이 최신으로 갱신');
    const r3 = S.saveResult(Object.assign({}, blank, { name: '테스트' }));
    ok(r3.ok === true && S.getRecords().length === 2, '이름을 넣고 운세보기 → 2건');
    ok(S.getRecords().some(r => r.name === '테스트' && r.year === 1996 && r.month === 3 && r.day === 21), '이름 있는 기록의 생년월일 보존');
    S.saveResult(Object.assign({}, blank, { name: '무명', hour: '', fullTime: '' }));
    ok(S.getRecords().some(r => r.name === '무명' && r.hour === '' && S.recordMeta(r).includes('시간 모름')), '시간 모름 입력도 자동 저장');
    ok(S.saveResult({ name: '손님' }).ok === false, '생년월일이 없으면 저장하지 않음');
    ok(S.getRecords().length === 3, '실패한 저장은 목록을 늘리지 않음');
}

console.log(logs.join('\n'));
console.log(`\nPASS ${pass} / FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
