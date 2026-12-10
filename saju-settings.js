/* ═══════════════════════════════════════════════════════════════
   이성효의 명리학 — ⚙ 설정 (v11.7)
   - 상단 우측 ⚙ 설정 버튼 → 비밀번호(PIN)를 먼저 확인한 뒤에만 저장 목록을 연다.
   - 저장 목록·비밀번호는 이 기기 브라우저 localStorage 에만 남고 서버로 보내지 않는다.
   - 기본 비밀번호는 0101, 설정 안에서 바꿀 수 있다(평문 대신 해시로 저장).
   ═══════════════════════════════════════════════════════════════ */
(function (global) {
    'use strict';

    var PIN_KEY = 'saju_settings_pin_v1';
    var RECORDS_KEY = 'saju_saved_records_v1';
    var MIGRATED_KEY = 'saju_saved_records_migrated_v1';
    var LEGACY_KEY = 'lee_saju_data';
    var DEFAULT_PIN = '0101';
    var PIN_MIN = 4;
    var PIN_MAX = 12;
    var PIN_SALT = 'saju.settings.v1';
    var MAX_RECORDS = 100;

    var JASI_LABEL = { jojasi: '조자시', yajasi: '야자시', midnight: '자정분일' };

    /* ─── 저장소 ─── */
    function getStorage() {
        try { return global.localStorage || null; } catch (e) { return null; }
    }
    function readRaw(key) {
        var s = getStorage();
        if (!s) return null;
        try { return s.getItem(key); } catch (e) { return null; }
    }
    function writeRaw(key, value) {
        var s = getStorage();
        if (!s) return false;
        try { s.setItem(key, value); return true; } catch (e) { return false; }
    }

    /* ─── 비밀번호 해시 (평문 저장 금지) ─── */
    function fnv1a(str) {
        var h = 0x811c9dc5;
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        return h >>> 0;
    }
    function hashPin(pin) {
        var h = fnv1a(PIN_SALT + '|' + pin);
        for (var i = 0; i < 20000; i++) {
            h = fnv1a(PIN_SALT + ':' + i + ':' + (h >>> 0).toString(16));
        }
        return ('00000000' + (h >>> 0).toString(16)).slice(-8);
    }
    function normalizePin(pin) {
        return String(pin == null ? '' : pin).replace(/\s+/g, '');
    }
    function isValidPin(pin) {
        var p = normalizePin(pin);
        return new RegExp('^\\d{' + PIN_MIN + ',' + PIN_MAX + '}$').test(p);
    }
    function storedPinHash() {
        var raw = readRaw(PIN_KEY);
        if (!raw) return '';
        try {
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed.hash === 'string' && parsed.hash) return parsed.hash;
        } catch (e) { /* 예전 형식(해시 문자열 그대로) */ }
        return /^[0-9a-f]{8}$/i.test(raw) ? raw : '';
    }
    function hasCustomPin() { return !!storedPinHash(); }
    function verifyPin(pin) {
        if (!isValidPin(pin)) return false;
        var target = storedPinHash() || hashPin(DEFAULT_PIN);
        return hashPin(normalizePin(pin)) === target;
    }
    function setPin(pin) {
        if (!isValidPin(pin)) {
            return { ok: false, error: '비밀번호는 숫자 ' + PIN_MIN + '~' + PIN_MAX + '자리로 정해 주세요.' };
        }
        var saved = writeRaw(PIN_KEY, JSON.stringify({ v: 1, hash: hashPin(normalizePin(pin)), changedAt: Date.now() }));
        if (!saved) return { ok: false, error: '이 브라우저에 저장하지 못했어요. 시크릿 모드에서는 저장이 막힐 수 있어요.' };
        return { ok: true };
    }

    /* ─── 저장 기록 ─── */
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function toInt(v, fallback) {
        var n = parseInt(v, 10);
        return isFinite(n) ? n : fallback;
    }
    function cleanName(name) {
        return String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 20);
    }
    function makeId() {
        return 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    }
    function normalizeRecord(raw) {
        if (!raw || typeof raw !== 'object') return null;
        var year = toInt(raw.year, 0), month = toInt(raw.month, 0), day = toInt(raw.day, 0);
        if (!year || !month || !day) return null;
        var hour = raw.hour == null ? '' : String(raw.hour).trim();
        return {
            id: typeof raw.id === 'string' && raw.id ? raw.id : makeId(),
            name: cleanName(raw.name),
            year: year,
            month: month,
            day: day,
            cal: raw.cal === 'lunar' ? 'lunar' : 'solar',
            leap: !!raw.leap,
            gender: raw.gender === 'female' ? 'female' : 'male',
            hour: hour,
            fullTime: typeof raw.fullTime === 'string' ? raw.fullTime : '',
            jasi: JASI_LABEL[raw.jasi] ? raw.jasi : 'jojasi',
            dst: raw.dst !== false,
            precise: !!raw.precise,
            birthPlace: typeof raw.birthPlace === 'string' ? raw.birthPlace : '',
            savedAt: toInt(raw.savedAt, 0) || Date.now()
        };
    }
    function getRecords() {
        var raw = readRaw(RECORDS_KEY);
        if (!raw) return [];
        var list;
        try { list = JSON.parse(raw); } catch (e) { return []; }
        if (!Array.isArray(list)) return [];
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var rec = normalizeRecord(list[i]);
            if (rec) out.push(rec);
        }
        out.sort(function (a, b) { return (b.savedAt || 0) - (a.savedAt || 0); });
        return out;
    }
    function writeRecords(list) {
        return writeRaw(RECORDS_KEY, JSON.stringify(list));
    }
    function recordKey(rec) {
        return [rec.name, rec.year, rec.month, rec.day, rec.cal, rec.leap ? 'L' : 'S',
            rec.hour, rec.gender, rec.jasi].join('|');
    }
    function addRecord(raw) {
        var rec = normalizeRecord(raw);
        if (!rec) return { ok: false, error: '저장할 생년월일이 없어요.' };
        var list = getRecords();
        var key = recordKey(rec);
        var updated = false;
        for (var i = 0; i < list.length; i++) {
            if (recordKey(list[i]) === key) {
                rec.id = list[i].id;
                list[i] = rec;
                updated = true;
                break;
            }
        }
        if (!updated) list.push(rec);
        list.sort(function (a, b) { return (b.savedAt || 0) - (a.savedAt || 0); });
        if (list.length > MAX_RECORDS) list = list.slice(0, MAX_RECORDS);
        if (!writeRecords(list)) return { ok: false, error: '이 브라우저에 저장하지 못했어요.' };
        return { ok: true, record: rec, updated: updated, count: list.length };
    }
    function deleteRecord(id) {
        var list = getRecords();
        var next = list.filter(function (r) { return r.id !== id; });
        if (next.length === list.length) return { ok: false, error: '해당 저장 정보를 찾지 못했어요.' };
        writeRecords(next);
        return { ok: true, count: next.length };
    }
    function clearRecords() {
        writeRecords([]);
        return { ok: true, count: 0 };
    }
    function displayName(rec) {
        return rec && rec.name ? rec.name : '손님';
    }
    function formatHour(rec) {
        if (!rec || !rec.hour) return '시간 모름';
        if (/^\d{1,2}:\d{2}$/.test(rec.fullTime || '')) return rec.fullTime;
        var f = parseFloat(rec.hour);
        if (!isFinite(f)) return '시간 모름';
        var hh = Math.floor(f);
        var mm = Math.min(59, Math.max(0, Math.round((f - hh) * 60)));
        return pad2(hh) + ':' + pad2(mm);
    }
    function recordDateMeta(rec) {
        if (!rec) return '';
        return [
            rec.year + '-' + pad2(rec.month) + '-' + pad2(rec.day),
            rec.cal === 'lunar' ? ('음력' + (rec.leap ? ' 윤달' : '')) : '양력',
            rec.gender === 'female' ? '여자' : '남자'
        ].join(' · ');
    }
    function recordTimeMeta(rec) {
        if (!rec) return '';
        return [formatHour(rec), JASI_LABEL[rec.jasi] || '조자시'].join(' · ');
    }
    function recordMeta(rec) {
        if (!rec) return '';
        return recordDateMeta(rec) + ' · ' + recordTimeMeta(rec);
    }

    /* ─── 기존 단일 저장(lee_saju_data) → 기록 목록으로 한 번만 옮긴다 ─── */
    function migrateLegacy() {
        if (readRaw(MIGRATED_KEY) === '1') return false;
        if (!writeRaw(MIGRATED_KEY, '1')) return false;
        var raw = readRaw(LEGACY_KEY);
        if (!raw) return false;
        var data;
        try { data = JSON.parse(raw); } catch (e) { return false; }
        if (!data || !data.year || !data.month || !data.day) return false;
        var res = addRecord({
            name: data.name === '손님' ? '' : data.name,
            year: data.year, month: data.month, day: data.day,
            cal: data.cal, leap: !!data.isIntercalation, gender: data.gender,
            hour: data.hour == null ? '' : data.hour, fullTime: data.fullTime,
            jasi: data.jasi, dst: data.dst, precise: data.precise, birthPlace: data.birthPlace
        });
        return !!res.ok;
    }

    /* ─── 현재 입력 폼 → 기록 ─── */
    function collectFromForm(doc) {
        var d = doc || global.document;
        if (!d) return { ok: false, error: 'no-dom' };
        var dateEl = d.getElementById('saju_val_3');
        var dateVal = dateEl ? String(dateEl.value || '').trim() : '';
        var m = dateVal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return { ok: false, error: '생년월일을 YYYY-MM-DD 형식으로 입력해 주세요.' };
        var y = toInt(m[1], 0), mo = toInt(m[2], 0), da = toInt(m[3], 0);
        if (typeof global.isValidDate === 'function' && !global.isValidDate(y, mo, da)) {
            return { ok: false, error: '달력에 없는 날짜예요. 생년월일을 확인해 주세요.' };
        }

        var hourEl = d.getElementById('saju_val_hour');
        var unknownEl = d.getElementById('saju_val_unknown');
        var unknown = !!(unknownEl && unknownEl.checked);
        var rawHour = hourEl ? String(hourEl.value || '').trim() : '';
        var hour = '', fullTime = '';
        if (!unknown && rawHour) {
            var hm = rawHour.match(/^(\d{1,2}):(\d{2})$/);
            if (!hm) return { ok: false, error: '태어난 시간을 HH:MM 형식으로 입력하거나 ‘시간 모름’을 체크해 주세요.' };
            var hh = toInt(hm[1], 0), mm = toInt(hm[2], 0);
            if (hh > 23 || mm > 59) return { ok: false, error: '태어난 시간이 올바르지 않아요.' };
            fullTime = pad2(hh) + ':' + pad2(mm);
            hour = String(hh + mm / 60);
        }

        var nameEl = d.getElementById('saju_val_1');
        var calEl = d.querySelector('#calendarToggle .cal-btn.active');
        var cal = calEl && calEl.dataset.cal === 'lunar' ? 'lunar' : 'solar';
        var genderEl = d.querySelector('#genderToggle .gender-btn.active');
        var jasiEl = d.querySelector('#jasiToggle .cal-btn.active');
        var leapEl = d.getElementById('saju_val_2');
        var dstEl = d.getElementById('saju_val_dst');
        var preciseEl = d.getElementById('saju_val_precise');
        var placeEl = d.getElementById('saju_birth_place');

        return {
            ok: true,
            record: {
                name: cleanName(nameEl ? nameEl.value : ''),
                year: y, month: mo, day: da,
                cal: cal,
                leap: !!(cal === 'lunar' && leapEl && leapEl.checked),
                gender: genderEl && genderEl.dataset.gender === 'female' ? 'female' : 'male',
                hour: hour,
                fullTime: fullTime,
                jasi: jasiEl && JASI_LABEL[jasiEl.dataset.jasi] ? jasiEl.dataset.jasi : 'jojasi',
                dst: !(dstEl && dstEl.checked === false),
                precise: !!(preciseEl && preciseEl.checked),
                birthPlace: placeEl ? placeEl.value : '',
                savedAt: Date.now()
            }
        };
    }
    function saveFromForm() {
        var draft = collectFromForm();
        if (!draft.ok) return draft;
        return addRecord(draft.record);
    }
    function saveResult(result) {
        if (!result || !result.year) return { ok: false, error: '저장할 결과가 없어요.' };
        return addRecord({
            name: result.name === '손님' ? '' : result.name,
            year: result.year, month: result.month, day: result.day,
            cal: result.cal, leap: !!result.isIntercalation, gender: result.gender,
            hour: result.hour == null ? '' : result.hour, fullTime: result.fullTime,
            jasi: result.jasi, dst: result.dst, precise: result.precise, birthPlace: result.birthPlace
        });
    }
    function applyRecord(id) {
        var list = getRecords();
        var rec = null;
        for (var i = 0; i < list.length; i++) if (list[i].id === id) { rec = list[i]; break; }
        if (!rec) return { ok: false, error: '해당 저장 정보를 찾지 못했어요.' };
        if (typeof global.applySavedRecord !== 'function') return { ok: false, error: '앱을 새로 고친 뒤 다시 시도해 주세요.' };
        // applySavedRecord 는 예전 단일 저장(lee_saju_data) 형식을 그대로 읽는다.
        global.applySavedRecord({
            name: rec.name,
            year: rec.year, month: rec.month, day: rec.day,
            cal: rec.cal, isIntercalation: rec.leap, gender: rec.gender,
            hour: rec.hour, fullTime: rec.fullTime,
            jasi: rec.jasi, dst: rec.dst, precise: rec.precise, birthPlace: rec.birthPlace
        });
        return { ok: true, record: rec };
    }

    /* ─── 화면(모달) 연결 ─── */
    function toast(msg, icon) {
        if (typeof global.showToast === 'function') global.showToast(msg, icon || '✓');
    }
    function initUI() {
        var d = global.document;
        if (!d) return;
        var $id = function (id) { return d.getElementById(id); };
        var overlay = $id('settingsOverlay');
        var lockView = $id('settingsLockView');
        var panelView = $id('settingsPanelView');
        var pinInput = $id('settingsPinInput');
        var pinError = $id('settingsPinError');
        var listEl = $id('settingsRecordList');
        var emptyEl = $id('settingsRecordEmpty');
        var countEl = $id('settingsRecordCount');
        var summaryEl = $id('settingsSaveSummary');
        var saveBtn = $id('btnSettingsSave');
        var newPin1 = $id('settingsNewPin');
        var newPin2 = $id('settingsNewPin2');
        var pinFeedback = $id('settingsPinFeedback');
        if (!overlay || !lockView || !panelView || !pinInput) return;

        var lastFocus = null;

        function setView(unlocked) {
            lockView.hidden = !!unlocked;
            panelView.hidden = !unlocked;
            if (unlocked) {
                renderSummary();
                renderRecords();
            }
        }
        function showPinError(msg, isOk) {
            if (!pinError) return;
            pinError.textContent = msg || '';
            pinError.classList.toggle('is-ok', !!isOk);
        }
        function shake() {
            var card = overlay.querySelector('.settings-modal');
            if (!card) return;
            card.classList.remove('shake');
            void card.offsetWidth;
            card.classList.add('shake');
        }
        function open() {
            lastFocus = d.activeElement;
            pinInput.value = '';
            showPinError('');
            if (newPin1) newPin1.value = '';
            if (newPin2) newPin2.value = '';
            if (pinFeedback) { pinFeedback.textContent = ''; pinFeedback.className = 'settings-feedback'; }
            setView(false);
            overlay.classList.add('show');
            overlay.setAttribute('aria-hidden', 'false');
            d.body.classList.add('settings-open');
        }
        function close() {
            overlay.classList.remove('show');
            overlay.setAttribute('aria-hidden', 'true');
            pinInput.value = '';
            setView(false);
            d.body.classList.remove('settings-open');
            if (lastFocus && typeof lastFocus.focus === 'function') {
                try { lastFocus.focus(); } catch (e) { /* noop */ }
            }
        }
        function tryUnlock() {
            var pin = pinInput.value;
            if (!isValidPin(pin)) {
                showPinError('비밀번호는 숫자 ' + PIN_MIN + '~' + PIN_MAX + '자리예요.');
                return;
            }
            if (!verifyPin(pin)) {
                showPinError('비밀번호가 맞지 않아요. 다시 입력해 주세요.');
                pinInput.value = '';
                try { pinInput.focus(); } catch (e) { /* noop */ }
                shake();
                return;
            }
            showPinError('');
            pinInput.value = '';
            setView(true);
        }
        function renderSummary() {
            if (!summaryEl || !saveBtn) return;
            var draft = collectFromForm(d);
            if (draft.ok) {
                summaryEl.textContent = displayName(normalizeRecord(draft.record)) + ' · ' + recordMeta(normalizeRecord(draft.record));
                summaryEl.classList.remove('is-warn');
                saveBtn.disabled = false;
            } else {
                summaryEl.textContent = draft.error === 'no-dom'
                    ? '저장할 입력값을 읽지 못했어요.'
                    : '아직 저장할 정보가 없어요 — 먼저 생년월일을 입력해 주세요.';
                summaryEl.classList.add('is-warn');
                saveBtn.disabled = true;
            }
        }
        function renderRecords() {
            if (!listEl) return;
            var records = getRecords();
            listEl.textContent = '';
            if (countEl) countEl.textContent = '(' + records.length + ')';
            if (emptyEl) emptyEl.hidden = records.length > 0;
            records.forEach(function (rec) {
                var li = d.createElement('li');
                li.className = 'settings-record';
                li.dataset.id = rec.id;

                var main = d.createElement('div');
                main.className = 'settings-record-main';
                var nameEl = d.createElement('span');
                nameEl.className = 'settings-record-name';
                nameEl.textContent = displayName(rec);
                var metaEl = d.createElement('span');
                metaEl.className = 'settings-record-meta';
                metaEl.textContent = recordDateMeta(rec);
                var timeEl = d.createElement('span');
                timeEl.className = 'settings-record-meta sub';
                timeEl.textContent = recordTimeMeta(rec);
                main.appendChild(nameEl);
                main.appendChild(metaEl);
                main.appendChild(timeEl);

                var actions = d.createElement('div');
                actions.className = 'settings-record-actions';
                var loadBtn = d.createElement('button');
                loadBtn.type = 'button';
                loadBtn.className = 'settings-record-btn load';
                loadBtn.textContent = '불러오기';
                loadBtn.addEventListener('click', function () {
                    var res = applyRecord(rec.id);
                    if (!res.ok) { toast(res.error || '불러오지 못했어요.', '⚠️'); return; }
                    close();
                    toast(rec.name ? rec.name + '님의 저장 정보를 불러왔어요.' : '저장된 정보를 불러왔어요.', '📂');
                    try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* noop */ }
                });
                // ★ v12.0: 저장된 사람별 상담 메모 — 잠금을 푼 설정 안에서만 연다.
                var memoBtn = d.createElement('button');
                memoBtn.type = 'button';
                memoBtn.className = 'settings-record-btn memo';
                memoBtn.textContent = '메모';
                if (global.SajuV12 && typeof global.SajuV12.getMemo === 'function' &&
                    global.SajuV12.getMemo({ name: rec.name, year: rec.year, month: rec.month, day: rec.day, cal: rec.cal, isIntercalation: !!rec.leap, hour: rec.hour, gender: rec.gender, jasi: rec.jasi })) {
                    memoBtn.classList.add('has-memo');
                }
                memoBtn.addEventListener('click', function () {
                    if (!global.SajuV12 || typeof global.SajuV12.openMemoForRecord !== 'function') return;
                    close();
                    global.SajuV12.openMemoForRecord(rec);
                });
                var delBtn = d.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'settings-record-btn del';
                delBtn.textContent = '삭제';
                delBtn.addEventListener('click', function () {
                    if (typeof global.confirm === 'function' &&
                        !global.confirm('이 저장 정보를 삭제할까요?\n' + displayName(rec) + ' · ' + recordMeta(rec))) return;
                    var res = deleteRecord(rec.id);
                    renderRecords();
                    renderSummary();
                    toast(res.ok ? '저장 정보를 삭제했어요.' : '삭제하지 못했어요.', res.ok ? '🗑️' : '⚠️');
                });
                actions.appendChild(loadBtn);
                actions.appendChild(memoBtn);
                actions.appendChild(delBtn);

                li.appendChild(main);
                li.appendChild(actions);
                listEl.appendChild(li);
            });
        }

        var btnSettings = $id('btnSettings');
        if (btnSettings) btnSettings.addEventListener('click', open);
        var btnSettingsResult = $id('btnSettingsResult');
        if (btnSettingsResult) btnSettingsResult.addEventListener('click', open);
        var lockClose = $id('settingsLockClose');
        if (lockClose) lockClose.addEventListener('click', close);
        var panelClose = $id('settingsClose');
        if (panelClose) panelClose.addEventListener('click', close);
        var unlockBtn = $id('settingsUnlockBtn');
        if (unlockBtn) unlockBtn.addEventListener('click', tryUnlock);
        pinInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
        });
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) close();
        });
        d.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && overlay.classList.contains('show')) close();
        });

        if (saveBtn) saveBtn.addEventListener('click', function () {
            var res = saveFromForm();
            if (!res.ok) { toast(res.error || '저장하지 못했어요.', '⚠️'); return; }
            renderRecords();
            renderSummary();
            toast(res.updated ? '같은 정보가 이미 있어 최신으로 저장했어요.' : '현재 입력값을 저장했어요.', '💾');
        });

        var changeBtn = $id('btnChangePin');
        if (changeBtn) changeBtn.addEventListener('click', function () {
            var p1 = newPin1 ? newPin1.value : '';
            var p2 = newPin2 ? newPin2.value : '';
            var fail = function (msg) {
                if (pinFeedback) { pinFeedback.textContent = msg; pinFeedback.className = 'settings-feedback is-error'; }
            };
            if (!isValidPin(p1)) return fail('새 비밀번호는 숫자 ' + PIN_MIN + '~' + PIN_MAX + '자리로 정해 주세요.');
            if (normalizePin(p1) !== normalizePin(p2)) return fail('두 비밀번호가 서로 달라요. 다시 확인해 주세요.');
            var res = setPin(p1);
            if (!res.ok) return fail(res.error || '비밀번호를 바꾸지 못했어요.');
            if (newPin1) newPin1.value = '';
            if (newPin2) newPin2.value = '';
            if (pinFeedback) { pinFeedback.textContent = '비밀번호를 바꿨어요. 다음부터 새 비밀번호로 열려요.'; pinFeedback.className = 'settings-feedback is-ok'; }
            toast('비밀번호를 바꿨어요.', '🔑');
        });

        var clearBtn = $id('btnSettingsClearAll');
        if (clearBtn) clearBtn.addEventListener('click', function () {
            if (getRecords().length === 0) { toast('삭제할 저장 정보가 없어요.', 'ℹ️'); return; }
            if (typeof global.confirm === 'function' &&
                !global.confirm('저장된 정보를 모두 삭제할까요? 되돌릴 수 없어요.')) return;
            clearRecords();
            renderRecords();
            renderSummary();
            toast('저장된 정보를 모두 삭제했어요.', '🗑️');
        });

        // 모달을 열 때마다 비밀번호를 다시 묻는다(잠금 유지).
        setView(false);
    }

    var api = {
        DEFAULT_PIN: DEFAULT_PIN,
        PIN_MIN: PIN_MIN,
        PIN_MAX: PIN_MAX,
        isValidPin: isValidPin,
        hasCustomPin: hasCustomPin,
        verifyPin: verifyPin,
        setPin: setPin,
        getRecords: getRecords,
        addRecord: addRecord,
        deleteRecord: deleteRecord,
        clearRecords: clearRecords,
        displayName: displayName,
        recordMeta: recordMeta,
        recordDateMeta: recordDateMeta,
        recordTimeMeta: recordTimeMeta,
        collectFromForm: collectFromForm,
        saveFromForm: saveFromForm,
        saveResult: saveResult,
        applyRecord: applyRecord,
        migrateLegacy: migrateLegacy
    };
    global.SajuSettings = api;

    function boot() {
        migrateLegacy();
        initUI();
    }
    if (global.document) {
        if (global.document.readyState === 'loading') {
            global.document.addEventListener('DOMContentLoaded', boot);
        } else {
            boot();
        }
    }
})(typeof window !== 'undefined' ? window : this);
