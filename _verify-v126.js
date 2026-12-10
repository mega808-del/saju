/* ══════════════════════════════════════════════════════════════════════
   명리안 v12.6 Pro 반복 감사 — 프로덕션 코드 아님
   ----------------------------------------------------------------------
   실행: node _verify-v126.js

   사용자 지적(#5042·#5056):
     "타고난 결"이 3줄 총평·인트로·소제목에 그대로 반복되고,
     전체 상담에 같은 낱말(글자·자리·기운·먼저·올해 …)과 같은 문형이
     기계적으로 되풀이된다.

   이 감사는 26명식의 '한 번의 상담 전체'(3줄 총평 + 인트로 + 6개 주제 +
   행동 지침 + v12 카드 + 월운·세운 15개년 + 대운 카드)를 실제로 렌더해
   낱말 빈도와 3~4어절 반복, 문장 반복을 전수 측정한다.

   ① 대표 반복 표현 — 한 상담 안에서 1회 이하
   ② 상담 본문 3~4어절 반복 상한 (아주 엄격)
   ③ 세운 카드 15개년 3~4어절 반복 상한
   ④ 낱말 빈도 상한 (1,000어절당) — 사용자가 지목한 낱말 전수
   ⑤ 같은 문장이 여러 번 나오지 않는지
   ⑥ 문체·무결성 (해요체·금지어·용어 첫머리)
   ⑦ 배포 표기 v12.6 Pro · 캐시 v21 · 자산 12.6.0
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js',
    'myeongri-sipsung.js', 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js',
    'myeongri-daewunSeun.js', 'myeongri-myeongri-insight.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
        vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
    });
const V = ctx.SajuV12;

let pass = 0, fail = 0;
const fails = [];
const ok = (c, label) => { if (c) pass++; else { fail++; fails.push(label); } };
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* ── 표본: v12.2 감사에서 쓴 26명식 + 균형 명식 2개 = 28명식 ── */
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

const Y0 = 2026;
function bodyCorpus(r) {
    const out = [];
    const add = fn => { try { const v = fn(); if (v) out.push(plain(v)); } catch (e) { } };
    add(() => ctx.buildMasterReading(r, { year: Y0 }));
    add(() => (ctx.buildCharacterProfile(r) || {}).html);
    const sp = ctx.buildSipseongReading(r, '식신');
    add(() => sp && sp.items ? sp.items.map(i => i.text).join(' ') : '');
    add(() => ctx.buildMyeongriDeepReading(r));
    add(() => V.crossHTML(r, Y0));
    add(() => V.yongshinHTML(r));
    add(() => V.gongmangSinsalHTML(r));
    add(() => V.structureHTML(V.structures(r)));
    add(() => V.iljinHTML(V.iljin(r, '2026-12-11')));
    add(() => (ctx.getMonthlyFortunes(r, Y0) || []).map(m => m.text || '').join(' '));
    add(() => (r.daewoon.daewoons || []).filter(d => d.endYear >= Y0).slice(0, 4).map(d => ctx.generateDaewoonDescV2(d, r)).join(' '));
    return out.join(' ');
}
function yearCorpus(r) {
    let s = '';
    for (let y = Y0; y < Y0 + 15; y++) {
        const yp = ctx.getIpchunYearPillar(y);
        const f = ctx.generateYearFortune(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, y, yp.ganIdx, yp.jiIdx, false, r.hourKnown !== false, null);
        s += ' ' + [f.total, f.wealth, f.love, f.health, f.career, f.academic, f.money, f.luck, f.advice, f.elementNote].join(' ');
    }
    return plain(s);
}

/* 구조 라벨(궁위·간지 이름)만으로 된 n-gram은 반복으로 세지 않는다 */
const STRUCT = new Set(['년지', '월지', '일지', '시지', '년간', '월간', '일간', '시간', '천간', '지지', '원국', '대운', '세운', '일주', '월주', '년주', '시주']);
const isStruct = k => k.split(' ').every(w => STRUCT.has(w));
function grams(text, lo, hi) {
    const m = new Map();
    text.split(/(?<=[.!?])\s+/).forEach(sent => {
        const w = sent.split(/\s+/).filter(x => /[가-힣]/.test(x));
        for (let n = lo; n <= hi; n++) for (let i = 0; i + n <= w.length; i++) {
            const k = w.slice(i, i + n).join(' ');
            m.set(k, (m.get(k) || 0) + 1);
        }
    });
    return m;
}

/* ── ① 대표 반복 표현 ── */
const SIGNATURE = ['타고난 결', '가장 큰 무기', '지금 흐르는', '잘 풀릴 때는', '반대로 힘들 때는', '구체적으로는', '같은 방향으로'];
const sigHit = [];
let sigMax = {};
CHARTS.forEach(c => {
    const r = calc(c.a);
    const full = plain(ctx.buildMasterReading(r, { year: Y0 }));
    SIGNATURE.forEach(w => {
        const n = (full.match(new RegExp(w, 'g')) || []).length;
        if (n > 1) sigHit.push(`${c.id}:${w}×${n}`);
        sigMax[w] = Math.max(sigMax[w] || 0, n);
    });
    ok(nOf(full, '타고난 결') <= 1, `①${c.id} '타고난 결' 1회 이하 (${nOf(full, '타고난 결')})`);
});
function nOf(t, w) { return (String(t).match(new RegExp(w, 'g')) || []).length; }
ok(sigHit.length === 0, `① 대표 반복 표현 2회 이상 없음 (${sigHit.slice(0, 3).join(', ') || '없음'})`);

/* ── ② 상담 본문 3~4어절 ── */
let b3 = 0, b4 = 0, b3s = '', b4s = '';
let wTotal = 0;
const wordAgg = new Map();
const wordMaxRate = {};
const WORD_LIST = ['글자', '자리', '기운', '사주', '올해', '먼저', '사람', '관계', '흐름', '월지', '일지', '문서', '책임', '계약', '조건', '지금', '원국', '쪽', '결정'];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const body = bodyCorpus(r);
    const g = grams(body, 3, 4);
    g.forEach((v, k) => {
        if (isStruct(k)) return;
        const n = k.split(' ').length;
        if (n === 3 && v > b3) { b3 = v; b3s = c.id + ' ' + k; }
        if (n === 4 && v > b4) { b4 = v; b4s = c.id + ' ' + k; }
    });
    const toks = (body.match(/[가-힣]+/g) || []).length;
    wTotal += toks;
    WORD_LIST.forEach(w => {
        const n = nOf(body, w);
        wordAgg.set(w, (wordAgg.get(w) || 0) + n);
        const rate = n / toks * 1000;
        wordMaxRate[w] = Math.max(wordMaxRate[w] || 0, rate);
    });
});
ok(b3 <= 5, `② 본문 3어절 반복 5회 이하 (최대 ${b3}${b3s ? ' · ' + b3s : ''})`);
ok(b4 <= 4, `② 본문 4어절 반복 4회 이하 (최대 ${b4}${b4s ? ' · ' + b4s : ''})`);

/* ── ③ 세운 15개년 ── */
let y3 = 0, y4 = 0, y3s = '', y4s = '';
CHARTS.forEach(c => {
    const r = calc(c.a);
    const g = grams(yearCorpus(r), 3, 4);
    g.forEach((v, k) => {
        if (isStruct(k)) return;
        const n = k.split(' ').length;
        if (n === 3 && v > y3) { y3 = v; y3s = c.id + ' ' + k; }
        if (n === 4 && v > y4) { y4 = v; y4s = c.id + ' ' + k; }
    });
});
ok(y3 <= 12, `③ 세운 카드 3어절 반복 12회 이하 (최대 ${y3}${y3s ? ' · ' + y3s : ''})`);
ok(y4 <= 10, `④ 세운 카드 4어절 반복 10회 이하 (최대 ${y4}${y4s ? ' · ' + y4s : ''})`);

/* ── ④ 낱말 빈도 상한 (상담 본문, 1,000어절당) ──
   v12.5 실측 대비 상한 — 글자 22.9→4.0, 올해 14.0→4.2, 먼저 12.2→6.0 등 */
const CEIL = {
    글자: 6.5, 자리: 11.0, 기운: 9.6, 사주: 8.6, 올해: 3.2, 먼저: 3.7, 사람: 7.0, 관계: 4.1,
    흐름: 4.9, 월지: 5.9, 일지: 4.4, 문서: 4.5, 책임: 2.9, 계약: 5.0, 조건: 2.8, 지금: 3.1,
    원국: 5.4, 쪽: 6.6, 결정: 3.6
};
const over = [];
WORD_LIST.forEach(w => {
    const rate = (wordAgg.get(w) || 0) / wTotal * 1000;
    if (rate > CEIL[w]) over.push(`${w} ${rate.toFixed(1)}>${CEIL[w]}`);
});
ok(over.length === 0, `④ 낱말 빈도 상한 (${over.slice(0, 4).join(', ') || '전부 통과'})`);

/* ── ⑤ 같은 문장 반복 ── */
let sentMax = 0, sentSample = '';
CHARTS.forEach(c => {
    const r = calc(c.a);
    const all = bodyCorpus(r) + ' ' + yearCorpus(r);
    const m = new Map();
    all.split(/(?<=[.!?])\s+/).forEach(s => { const q = s.trim(); if (q.length >= 40) m.set(q, (m.get(q) || 0) + 1); });
    m.forEach((v, k) => { if (v > sentMax) { sentMax = v; sentSample = c.id + ' ' + k.slice(0, 50); } });
});
ok(sentMax <= 6, `⑤ 40자 이상 같은 문장 6회 이하 (최대 ${sentMax}${sentSample ? ' · ' + sentSample : ''})`);

/* ── ⑥ 문체·무결성 ── */
const BANNED = ['수술', '관재', '확실히 남는 해는 없', '피할 수 없는 압박', '강제로 들어오', '파산', '사망', '틀림없', '습니다', '합니다'];
const JARGON_OPEN = ['일간', '일지', '월지', '격국', '상신', '공망', '지장간', '원국', '억부', '조후', '통관'];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const body = bodyCorpus(r);
    ok(!/undefined|NaN/.test(body), `⑥${c.id} undefined/NaN 없음`);
    const bad = BANNED.filter(w => body.includes(w));
    ok(bad.length === 0, `⑥${c.id} 금지어·단정형 없음 (${bad.join(',') || '없음'})`);
    const mt = plain(ctx.buildMasterReading(r, { year: Y0 }));
    const jarg = [];
    mt.split(/(?<=[.!?])\s+/).forEach(s => { const t = s.trim(); JARGON_OPEN.forEach(w => { if (t.indexOf(w) === 0) jarg.push(w); }); });
    ok(jarg.length === 0, `⑥${c.id} 용어 첫머리 없음 (${jarg.slice(0, 3).join(',') || '없음'})`);
    ok(body.length > 4000, `⑥${c.id} 상담 분량 (${body.length}자)`);
});

/* ── ⑦ 배포 표기 ── */
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const voice = fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8');
const v12 = fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8');
ok(idx.includes('v12.6 Pro'), '⑦ 배지·제목 v12.6 Pro');
ok(idx.includes('?v=12.6.0'), '⑦ 자산 쿼리 ?v=12.6.0');
ok(sw.includes('saju-pwa-20261211-v21'), '⑦ 캐시 saju-pwa-20261211-v21');
ok(voice.includes("SAJU_VOICE_VERSION = 'v12.6'"), '⑦ 통변 레이어 v12.6');
ok(v12.includes("VERSION = 'v12.6'"), '⑦ v12 모듈 v12.6');

/* ── 결과 ── */
console.log('─'.repeat(64));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`표본 ${CHARTS.length}명식 · 상담 본문 평균 ${Math.round(wTotal / CHARTS.length)}어절`);
console.log('상위 낱말(1,000어절당): ' + WORD_LIST.map(w => `${w} ${((wordAgg.get(w) || 0) / wTotal * 1000).toFixed(1)}`).join(' · '));
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
