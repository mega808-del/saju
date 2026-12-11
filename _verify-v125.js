/* ══════════════════════════════════════════════════════════════════════
   명리안 v12.5 문장 명확화 감사 — 프로덕션 코드 아님
   ----------------------------------------------------------------------
   실행: node _verify-v125.js

   사용자 지적(#4982)의 문장
     "일과 돈은 … 쪽으로 잡으세요. … 쪽이 먼저 열리고, 돈은 …부터 챙기면 남아요."
   를 없애고, 3줄 핵심 총평의 모든 조합이
     누가 / 무엇을 / 어떻게 하는지 드러나는 문장인지 전수 확인한다.

   ① 지적받은 세 명식의 3줄 총평 — 새 문장 구조
   ② 400명식 × 7개년 전수 스윕 — 모호 표현 0 · 필수 구조 · 해요체
   ③ 격국 11 · 일간 10 · 십성군 5 전 조합 커버리지
   ④ 소스 레벨 — 격국 역할 11개 · 모호 표현 0
   ⑤ 26명식 통변 본문 — 모호 표현 0
   ⑥ 배포 표기 · 캐시 v20 · 자산 12.5.0
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;

const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js',
    'myeongri-sipsung.js', 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js',
    'myeongri-daewunSeun.js', 'myeongri-myeongri-insight.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});

let pass = 0, fail = 0;
const fails = [];
function ok(c, label) { if (c) pass++; else { fail++; fails.push(label); } }
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* 3줄 총평에서 쓰면 안 되는 모호 표현 — 주어·목적어가 드러나지 않는 말들 */
const VAGUE_GLANCE = ['잡으세요', '남아요', '열려요', '굴러가요', '이기는 때', '자기 판',
    '쪽이 남', '판을 키우', '챙기면 남', '먼저 열리고', '일과 돈은'];
/* 모듈 전체(통변·카드)에서 쓰면 안 되는 같은 결의 표현 */
const VAGUE_PROSE = ['판을 키우', '자기 판', '쪽이 남', '일이 열려', '일이 굴러가',
    '이기는 때', '챙기면 남', '일과 돈은', '먼저 열리고', '형태가 바뀌어 남아요'];

const glance = (a, year) => ctx.buildGlanceSummary(calc(a), { year }).lines;

/* ── ① 지적받은 명식 ── */
const CASES = [
    { id: '1978-10-30 10:30', a: [1978, 10, 30, 10.5, 'male', 'solar'] },
    { id: '1990-06-15 09:30', a: [1990, 6, 15, 9.5, 'male', 'solar'] },
    { id: '1983-06-12 08:25', a: [1983, 6, 12, 8.42, 'male', 'solar'] }
];
CASES.forEach(c => {
    const lines = glance(c.a, 2026);
    const [l1, l2, l3] = lines;
    /* ★ v13.0: 세 줄 모두 명식 값(일간·월지·격국·분야·자수·대운 간지)을 넣어 다시 쓴다.
       구조는 '강점 → 일·돈 → 시기' 세 축을 지키는지만 보고, 문장 틀은 고정하지 않는다. */
    const g = ctx.buildGlanceSummary(calc(c.a), { year: 2026 }).data;
    ok(lines.length === 3, `①${c.id} 총평 3줄`);
    ok(l2.includes(g.frame.role) || l2.includes(g.frame.short), `①${c.id} 직업·사업 방향을 명시`);
    ok(g.fields.length === 0 || g.fields.some(f => l2.includes(f)), `①${c.id} 분야를 문장에 밝힘`);
    ok(/통장|자격증|계약서|결과물|월급|수입|재성|돈/.test(l2), `①${c.id} 돈의 행방을 구체어로 명시`);
    ok(/(하세요|두세요|바꾸세요|만드세요|쓰세요|정하세요|옮기세요|묶으세요|생겨요|챙기세요|남기세요|돌아와요|끊으세요|줄이세요|내세요|잡으세요|넣으세요)\.$/.test(l2), `①${c.id} 돈 관리 행동을 동사로 맺음`);
    ok(l3.includes(`${2026}년`) && l3.includes(g.cdw ? g.cdw.ganjiKor : '세운'), `①${c.id} 시기 문장에 연도·대운 명시`);
    ok(/요\.$/.test(l3), `①${c.id} 시기 문장 맺음`);
    ok(/요\.$/.test(l1), `①${c.id} 강점 문장 맺음`);
    VAGUE_GLANCE.forEach(w => ok(!lines.join(' ').includes(w), `①${c.id} 모호 표현 없음(${w})`));
});

/* ── ② 400명식 × 7개년 전수 스윕 ── */
const YEARS = [2024, 2025, 2026, 2027, 2028, 2030, 2032];
const stems = new Set(), groups = new Set(), gyeoks = new Set(), verdicts = new Set(), roles = new Set();
let n = 0, bad = 0, badSample = '';
const badNote = (c, y, why) => { bad++; if (!badSample) badSample = `${c} ${y} ${why}`; };

for (let y = 1950; y <= 2005 && n < 400; y++) {
    for (let m = 1; m <= 12 && n < 400; m++) {
        for (const d of [3, 11, 19, 27]) {
            for (const h of [4.5, 10.5, 16.5]) {
                if (n >= 400) break;
                const r = calc([y, m, d, h, 'male', 'solar']);
                n++;
                stems.add(r.dayGan.name);
                gyeoks.add(r.gyeokguk);
                YEARS.forEach(yr => {
                    const g = ctx.buildGlanceSummary(r, { year: yr });
                    const tx = g.lines.join(' ');
                    groups.add(g.data.topGroup);
                    verdicts.add(`${g.data.dwKey}/${g.data.yKey}`);
                    roles.add(g.data.frame.role);
                    if (g.lines.length !== 3) badNote(r.solarDate, yr, '3줄 아님');
                    if (/undefined|NaN|null/.test(tx)) badNote(r.solarDate, yr, '무결성');
                    if (/습니다|합니다|입니다/.test(tx)) badNote(r.solarDate, yr, '해요체');
                    if (!g.data.frame || (!g.lines[1].includes(g.data.frame.role) && !g.lines[1].includes(g.data.frame.short))) badNote(r.solarDate, yr, '직업 방향');
                    if (!/통장|자격증|계약서|결과물|월급|수입|재성|돈/.test(g.lines[1])) badNote(r.solarDate, yr, '돈 행방');
                    if (!/(하세요|두세요|바꾸세요|만드세요|쓰세요|정하세요|옮기세요|묶으세요|생겨요|챙기세요|남기세요|돌아와요|끊으세요|줄이세요|내세요|잡으세요|넣으세요)\.$/.test(g.lines[1])) badNote(r.solarDate, yr, '돈 행동');
                    if (!/요\.$/.test(g.lines[0])) badNote(r.solarDate, yr, '강점 맺음');
                    if (!g.lines[2].includes(`${yr}년`)) badNote(r.solarDate, yr, '연도 표기');
                    if (!/요\.$/.test(g.lines[2])) badNote(r.solarDate, yr, '시기 맺음');
                    VAGUE_GLANCE.forEach(w => { if (tx.includes(w)) badNote(r.solarDate, yr, '모호:' + w); });
                });
            }
        }
    }
}
ok(n >= 400, `② 전수 스윕 표본 (${n}명식 × ${YEARS.length}개년)`);
ok(bad === 0, `② 모호 표현·구조 이탈 0 (${bad}${badSample ? ' · ' + badSample : ''})`);
ok(groups.size === 5, `② 십성군 5종 전부 (${[...groups].join('·')})`);
ok(stems.size === 10, `② 일간 10종 전부 (${stems.size})`);
ok(gyeoks.size === 11, `② 격국 11종 전부 (${gyeoks.size})`);
ok(roles.size === 11, `② 격국 역할 문장 11종 (${roles.size})`);
ok(verdicts.size >= 6, `② 시기 결론 6종 이상 (${verdicts.size})`);

/* 화면에 나오는 역할 문장이 모두 '무엇을 하는 일'로 끝나는지 */
[...roles].forEach(role => ok(/일$/.test(role), `② 역할 명사형(${role})`));

/* ── ③ 26명식 통변 본문 모호 표현 ── */
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const chartBlock = v121.match(/const CHARTS = \[([\s\S]*?)\n\];/);
const CHARTS = chartBlock ? eval('[' + chartBlock[1] + ']') : [];
ok(CHARTS.length >= 26, `③ 26명식 표본 (${CHARTS.length})`);
const proseHits = [];
CHARTS.forEach(c => {
    const text = plain(ctx.buildMasterReading(calc(c.a), { year: 2026 }));
    VAGUE_PROSE.forEach(w => { if (text.includes(w)) proseHits.push(`${c.id}:${w}`); });
});
ok(proseHits.length === 0, `③ 통변 본문 모호 표현 0 (${proseHits.slice(0, 3).join(', ') || '없음'})`);

/* ── ④ 소스 레벨 ── */
const voiceSrc = fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8');
const v12Src = fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8');
const careerBlock = voiceSrc.match(/const V_GYEOK_CAREER = \{([\s\S]*?)\n\};/);
ok(!!careerBlock, '④ 격국 역할 표 존재');
if (careerBlock) {
    const roleLines = careerBlock[1].split('\n').filter(l => /role:/.test(l));
    ok(roleLines.length === 11, `④ 격국 역할 11개 (${roleLines.length})`);
    roleLines.forEach(l => {
        const m = /role: '([^']+)'/.exec(l);
        if (!m) { ok(false, '④ 역할 문장 형식'); return; }
        ok(/일$/.test(m[1]) && !/판을|쪽$/.test(m[1]), `④ 역할이 일로 맺음(${m[1].slice(0, 18)}…)`);
    });
}
[['saju-voice.js', voiceSrc], ['saju-v12.js', v12Src]].forEach(([name, src]) => {
    const hits = VAGUE_PROSE.filter(w => src.includes(w));
    /* 금칙 문자열은 이 감사 파일과 주석에는 있어도 된다 — 배포 코드 본문만 본다 */
    ok(hits.length === 0, `④ ${name} 모호 표현 0 (${hits.join(',') || '없음'})`);
});
ok(!voiceSrc.includes('${frame.role}${J(frame.role, \'으로\')} 잡으세요'), '④ 옛 총평 템플릿 제거');

/* ── ⑤ 버전·캐시 ── */
const indexSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(indexSrc.includes('v13.1 Pro'), '⑤ 배지·제목 v12.8 Pro');
ok(indexSrc.includes('?v=13.1.0'), '⑤ 자산 쿼리 ?v=13.1.0');
ok(swSrc.includes("saju-pwa-20261211-v28"), '⑤ sw 캐시 saju-pwa-20261211-v28');
ok(voiceSrc.includes("SAJU_VOICE_VERSION = 'v13.1'"), '⑤ 통변 레이어 v13.0');
ok(v12Src.includes("VERSION = 'v13.1'"), '⑤ v12 모듈 v13.0');

/* ── 결과 ── */
console.log('─'.repeat(60));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`FINAL: PASS ${pass} / FAIL ${fail}   (표본 ${n}명식 × ${YEARS.length}개년 + 26명식 본문)`);
process.exit(fail ? 1 : 0);
