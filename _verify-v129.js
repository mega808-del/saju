/* ══════════════════════════════════════════════════════════════════════
   명리안 v13.0 Pro 검증 — ① 만세력·전 화면 글자 겹침/넘침 0
                              ② 28명식 모호·부정확 문장 0
   실행: node _verify-v129.js
   (겹침 실측 증거는 먼저 python3 _audit-overlap-v129.py 로 만들어 두어야 한다.
    실제 브라우저에서 모든 글자 조각의 사각형을 재서 겹침·칸 넘침·가로 스크롤을 센 결과 파일
    _audit-overlap-v129.json 을 읽어 0건을 확인한다.)

   사용자 지적: "사주팔자 만세력에 글자들이 겹쳐 보인다. 글자가 잘 보이게 배열해 달라.
                사주풀이가 정확하지 않거나 모호한 표현을 전체 문장 모두 분석해 수정해 달라."

   ① 겹침 원인: 이름표('천간(겉으로 드러나는 글자)' 등)를 44~50px 열에 nowrap으로 넣어
      첫 열(시주)의 한자·십성 위로 52~90px 넘쳐 겹쳤다 → 이름표를 행 전체 폭(colspan=4)으로 옮기고
      4주 열을 25%씩 나눠 어떤 폭·글자 크기에서도 겹치지 않게 했다.
   ② 문장: 모호·양다리 표현 0, 문장 ↔ 계산값 교차 확인, 치환 오류('미리예요') 0, 조사 불일치 0.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['vendor-kor-lunar.min.js', 'vendor-lunar-adapter.js', 'saju-engine.js', 'saju-insight-data.js',
    'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js', 'myeongri-sipsung.js', 'myeongri-janggan.js',
    'myeongri-hapChung.js', 'myeongri-sinsal.js', 'myeongri-daewunSeun.js',
    'myeongri-myeongri-insight.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
        vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
    });
const V = ctx.SajuV12;
const idxSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const voiceSrc = fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8');
const v12Src = fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8');
const engineSrc = fs.readFileSync(path.join(root, 'saju-engine.js'), 'utf8');

let pass = 0, fail = 0; const fails = [];
const ok = (c, label) => { if (c) pass++; else { fail++; fails.push(label); } };
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* ── 표본 28명식 (기존 감사와 같은 집합 + 2) ── */
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

/* ══════════════ ① 만세력·전 화면 글자 겹침/넘침 0 (브라우저 실측 결과) ══════════════ */
const auditPath = path.join(root, '_audit-overlap-v129.json');
let audit = null;
try { audit = JSON.parse(fs.readFileSync(auditPath, 'utf8')); } catch (e) { audit = null; }
ok(!!audit, '① 겹침 실측 결과 파일(_audit-overlap-v129.json) 있음');
if (audit) {
    const keys = Object.keys(audit);
    ok(keys.length >= 12, `① 실측 화면 조합 12개 이상 (${keys.length})`);
    let nPairs = 0, nSpill = 0, nClipped = 0, nScroll = 0;
    const samples = [];
    keys.forEach(k => {
        ['preview', 'result'].forEach(mode => {
            const m = audit[k] && audit[k][mode];
            if (!m) { ok(false, `① ${k}/${mode} 측정값 없음`); return; }
            nPairs += (m.pairs || []).length;
            nSpill += (m.spill || []).length;
            nClipped += (m.clipped || []).length;
            if ((m.docOverflow || 0) > 0) nScroll++;
            if ((m.pairs || []).length && samples.length < 3) samples.push(k + ': ' + JSON.stringify(m.pairs[0]));
        });
    });
    ok(nPairs === 0, `① 글자끼리 겹친 곳 0 (${nPairs}) ${samples.join(' | ')}`);
    ok(nSpill === 0, `① 표 칸 밖으로 넘친 글자 0 (${nSpill})`);
    ok(nClipped === 0, `① 잘려 보이는 글자 0 (${nClipped})`);
    ok(nScroll === 0, `① 가로 스크롤 생긴 화면 0 (${nScroll})`);
    ok(keys.some(k => k.indexOf('320px') === 0) && keys.some(k => k.indexOf('360px') === 0)
        && keys.some(k => k.indexOf('390px') === 0) && keys.some(k => k.indexOf('1000px') === 0),
        '① 320·360·390·1000px 모두 실측');
    ok(keys.some(k => k.indexOf('160%') > 0), '① 글자 160% 확대 상태 실측');
}

/* 만세력 표 구조 — 이름표가 행 전체 폭을 쓰고 4주 열이 4등분인지 */
const manseA = ctx.buildManseHTML(calc([1978, 10, 30, '10:30', 'female', 'solar']), {});
const manseC = ctx.buildManseHTML(calc([1995, 8, 12, '', 'male', 'solar']), { hourKnown: false });
const rowHeads = (manseA.match(/<tr class="manse-rowhead"><th class="manse-rl" colspan="4"/g) || []).length;
ok(rowHeads === 5, `① 만세력 이름표 줄 5개(전체 폭) — ${rowHeads}`);
ok(!/manse-hl/.test(manseA) && !/manse-hl/.test(cssSrc), '① 좁은 이름표 열(.manse-hl) 제거됨');
ok((manseA.match(/<td class="manse-c[^"]*">/g) || []).length === 20, '① 만세력 4주 × 5행 = 20칸');
ok((manseC.match(/<td class="manse-c[^"]*">/g) || []).length === 20, '① 시간 모름도 4주 틀 유지(시주 —)');
ok(/\.manse-hc \{ width: 25%; \}/.test(cssSrc), '① 4주 열 25%씩 4등분');
const rlRule = (cssSrc.match(/\.manse-rowhead th, \.manse-rl \{[\s\S]*?\}/) || [''])[0];
ok(/white-space: normal/.test(rlRule) && !/white-space: nowrap/.test(rlRule), '① 이름표 줄바꿈 허용(넘침 없음)');

/* ══════════════ ② 28명식 전 화면 모호·부정확 표현 0 ══════════════ */
const BAN = [
    ['경우에 따라', /경우에 따라/], ['상황에 맞게', /상황에 맞게/], ['상황에 따라', /상황에 따라/],
    ['어느 정도', /어느 정도/], ['적당히', /적당히/], ['무리하지', /무리하지/],
    ['신경 쓰면', /신경 쓰면/], ['흐름을 타면', /흐름을 타면/],
    ['수도 있고', /수도 있고/], ['수도 있어요', /수도 있어요/], ['경향이', /경향이/],
    ['기대할 수', /기대할 수/], ['것 같', /것 같/], ['듯해', /듯해/],
    ['괜찮아요', /괜찮아요/], ['어느 쪽도', /어느 쪽도/], ['밀어 주는 면', /밀어 주는 면/],
    ['미리예요(치환 오류)', /미리예요/], ['우선예요(치환 오류)', /우선예요/],
    ['운 판정에 성격', /[^가-힣]성격은 (흉|길|평)/], ['다소', /다소/], ['대체로·보통은', /대체로|보통은/]
];
function corpus(r) {
    const Y = 2026; const out = [];
    const add = (label, fn) => { try { const v = fn(); if (v) out.push({ label, text: plain(v) }); } catch (e) { out.push({ label, text: 'ERR ' + e.message }); } };
    add('master', () => ctx.buildMasterReading(r, { year: Y }));
    add('profile', () => (ctx.buildCharacterProfile(r) || {}).html);
    add('sipseong', () => ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'].map(k => {
        const s = ctx.buildSipseongReading(r, k); return s && s.items ? s.items.map(i => i.text).join(' ') : '';
    }).join(' '));
    add('deep', () => { const d = ctx.buildMyeongriDeepReading(r); return typeof d === 'string' ? d : d && d.html; });
    add('cross', () => V.crossHTML(r, Y));
    add('yong', () => V.yongshinHTML(r));
    add('gs', () => V.gongmangSinsalHTML(r));
    add('struct', () => V.structureHTML(r));
    add('iljin', () => V.iljinHTML(r, '2026-12-11') + V.iljinHTML(r, '2027-03-05'));
    add('detail', () => V.detailBodyHTML(r, Y));
    add('monthly', () => (ctx.getMonthlyFortunes(r, Y) || []).map(m => typeof m === 'string' ? m : (m.html || m.text || '')).join(' '));
    add('year', () => {
        let s = '';
        for (let y = Y; y < Y + 15; y++) {
            const yp = ctx.getIpchunYearPillar(y);
            const f = ctx.generateYearFortune(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, y, yp.ganIdx, yp.jiIdx, false, r.hourKnown !== false, null);
            if (f) s += ' ' + [f.total, f.wealth, f.love, f.health, f.career, f.academic, f.money, f.luck, f.advice].join(' ');
        }
        return s;
    });
    add('dw', () => (r.daewoon.daewoons || []).filter(d => d.endYear >= Y).slice(0, 3).map(d => ctx.generateDaewoonDescV2(d, r)).join(' '));
    add('manse', () => ctx.buildManseHTML(r, {}));
    return out;
}

const hits = {}; let sentences = 0, renderErr = [];
let factBad = [];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const hourKnown = r.hourKnown !== false;
    const blocks = corpus(r);
    blocks.forEach(b => {
        if (b.text.indexOf('ERR ') === 0) { renderErr.push(c.id + '/' + b.label); return; }
        b.text.split(/(?<=[.!?])\s+/).forEach(s0 => {
            const s = s0.trim(); if (s.length < 4) return;
            sentences++;
            BAN.forEach(([name, re]) => { if (re.test(s)) (hits[name] = hits[name] || []).push(`${c.id}/${b.label}: ${s.slice(0, 80)}`); });
        });
    });
    /* ── 정확성: 문장 ↔ 계산값 ── */
    const body = plain(ctx.buildMasterReading(r, { year: 2026 }));
    const deep = plain((() => { const d = ctx.buildMyeongriDeepReading(r); return typeof d === 'string' ? d : d && d.html; })());
    const iljiSip = ctx.calcSipseong(r.dayGanIdx, ctx.JI_BONGI[r.dayPillar.jiIdx]);
    const m1 = body.match(/여기 앉은 성향은 ([^,.]+?)이에요/);
    if (m1 && ctx.sipType && m1[1].indexOf(ctx.sipType(iljiSip)) < 0) factBad.push(`${c.id} 본문 일지 성향`);
    const yk = (r.yukchinDetails || []).find(d => d.pillar === 2);
    if (yk && yk.sipseong !== iljiSip) factBad.push(`${c.id} 육친 일주 십성`);
    const seg = (deep.match(/본인·배우자궁\(일주\) — ([^/]{0,80})/) || [])[1] || '';
    if (seg.indexOf('내 이름과 내 몫을 스스로 챙기려는') >= 0 && iljiSip !== '비견') factBad.push(`${c.id} 심화 일주(비견 고정)`);
    if (seg.indexOf('같은 ') === 0 && ctx.sipType && seg.indexOf(ctx.sipType(iljiSip)) < 0) factBad.push(`${c.id} 심화 일주 중복문구`);
    const ohM = body.match(/오행 분포를 세어 보면 ([^.]+)이고 총 (\d+)자/);
    if (ohM) {
        const total = hourKnown ? 8 : 6;
        if (Number(ohM[2]) !== total) factBad.push(`${c.id} 총 자수 ${ohM[2]}≠${total}`);
        const nums = [...ohM[1].matchAll(/(목|화|토|금|수) (\d)/g)].map(m => m[2]).join('');
        const want = ['wood', 'fire', 'earth', 'metal', 'water'].map(o => String(r.ohaengCount[o] || 0)).join('');
        if (nums !== want) factBad.push(`${c.id} 오행 수치`);
    }
    const domM = body.match(/가장 두꺼운 축은 (목|화|토|금|수) (\d)자/);
    if (domM) {
        const kor = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' }[domM[1]];
        if ((r.ohaengCount[kor] || 0) !== Math.max(...Object.values(r.ohaengCount))) factBad.push(`${c.id} 가장 두꺼운 축`);
    }
    if (!hourKnown && /여덟 글자 안에서|태어난 여덟 글자|원국 8자/.test(body)) factBad.push(`${c.id} 시간모름 여덟 글자`);
    if (!hourKnown && /시주|자녀궁|말년/.test(body)) factBad.push(`${c.id} 시간모름 시주 서술`);
    const cur = (r.daewoon.daewoons || []).find(d => d.isCurrent);
    if (cur && body.indexOf(`${cur.startYear}~${cur.endYear}년`) < 0) factBad.push(`${c.id} 현재 대운 기간`);
    const yp = ctx.getIpchunYearPillar(2026);
    const info = ctx.yearGradeInfo(r.pillars, r.dayGanIdx, 2026, yp.ganIdx, yp.jiIdx, hourKnown, cur || null);
    if (body.indexOf(info.meta.label) < 0) factBad.push(`${c.id} 2026 등급 표기`);
    const gb = V.ohaengGuide ? V.ohaengGuide(r.yongshinData.yongshinOhaeng) : null;
    if (gb) {
        if (body.indexOf(gb.dir) < 0) factBad.push(`${c.id} 용신 방위`);
        if (body.indexOf(String(gb.num)) < 0) factBad.push(`${c.id} 용신 숫자`);
    }
    if (/undefined|NaN/.test(body) || /undefined|NaN/.test(deep)) factBad.push(`${c.id} undefined/NaN`);
    if (/습니다|합니다|하십시오/.test(body)) factBad.push(`${c.id} 단정형 문체`);
});
const banTotal = Object.values(hits).reduce((n, a) => n + a.length, 0);
ok(renderErr.length === 0, `② 렌더 오류 0 (${renderErr.slice(0, 3).join(',')})`);
ok(sentences > 20000, `② 검사 문장 수 (${sentences})`);
ok(banTotal === 0, `② 모호·양다리 표현 0 (${banTotal}) ${Object.entries(hits).map(([k, v]) => k + ':' + v.length + ' ' + v[0]).slice(0, 2).join(' | ')}`);
ok(factBad.length === 0, `② 문장↔계산값 불일치 0 (${factBad.length}) ${factBad.slice(0, 3).join(' | ')}`);

/* ── 조사 불일치: 한글(한자) 뒤 '가/이' ── */
let josaBad = [];
CHARTS.slice(0, 10).forEach(c => {
    const r = calc(c.a);
    const t = plain(ctx.buildMasterReading(r, { year: 2026 }));
    const re = /([가-힣]+)\(([^)]{1,16})\)\s*(이|가)(?=[\s.,;:!?)]|$)/g;
    let m;
    while ((m = re.exec(t)) !== null) {
        const inner = m[2];
        const ch = inner[inner.length - 1];
        const code = ch.charCodeAt(0);
        if (code < 0xAC00 || code > 0xD7A3) continue;
        const jong = (code - 0xAC00) % 28;
        if (jong > 0 && m[3] === '가') josaBad.push(`${c.id}: ${m[0]}`);
    }
});
ok(josaBad.length === 0, `② 한글(한자) 뒤 조사 불일치 0 (${josaBad.slice(0, 3).join(' | ')})`);

/* ══════════════ ③ 기존 품질 기준 유지 ══════════════ */
ok(/\.mo-wood\s*\{[^}]*#009944/.test(cssSrc) && /\.mo-fire\s*\{[^}]*#dc2626/.test(cssSrc)
    && /\.mo-earth\s*\{[^}]*#facc15/.test(cssSrc) && /\.mo-metal\s*\{[^}]*#ffffff/.test(cssSrc)
    && /\.mo-water\s*\{[^}]*#18181b/.test(cssSrc), '③ 오행 5색(전통 원색) 유지');
ok(!/원광만세력/.test(idxSrc + voiceSrc + v12Src + engineSrc), '③ 타사 앱명 0');
ok(!/이성효|1983-06-12/.test(idxSrc + voiceSrc + v12Src + engineSrc), '③ 개인정보 0');
let gilBad = 0;
CHARTS.slice(0, 6).forEach(c => {
    const r = calc(c.a);
    corpus(r).forEach(b => { if (/(^|[^가-힣])(길을|길은|길로|길이에요|길이다)(?=[^가-힣]|$)/.test(b.text)) gilBad++; });
});
ok(gilBad === 0, `③ 추상적 '길' 비유 0 (${gilBad})`);

/* ══════════════ ④ 배포 표기 ══════════════ */
ok(idxSrc.indexOf('v13.0 Pro') >= 0, '④ 배지·제목 v13.0 Pro');
ok(idxSrc.indexOf('?v=13.0.0') >= 0 && idxSrc.indexOf('?v=12.8.0') < 0, '④ 자산 쿼리 ?v=13.0.0');
ok(swSrc.indexOf('saju-pwa-20261211-v25') >= 0 && swSrc.indexOf('saju-pwa-20261211-v23') < 0, '④ 캐시 v25');
ok(voiceSrc.indexOf("SAJU_VOICE_VERSION = 'v13.0'") >= 0, '④ 통변 레이어 v12.9');
ok(v12Src.indexOf("VERSION = 'v13.0'") >= 0, '④ v12 모듈 v12.9');

/* ── 결과 ── */
console.log('─'.repeat(66));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`표본 ${CHARTS.length}명식 · 검사 문장 ${sentences}개 · 겹침 실측 ${audit ? Object.keys(audit).length : 0}화면`);
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
