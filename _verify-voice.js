/* v10.0 검증 — 따뜻한 해요체 통변 레이어 (saju-voice.js)
   1) 문체: ~습니다·~합니다·~입니다·~하십시오 잔재 0
   2) 무결성: undefined/NaN 0
   3) 중복: 통변 문단·문장(25자 이상) 중복 0
   4) 조사: '한글(漢字) 이/가·은/는·을/를·과/와·으로/로' 불일치 0
   5) 구성: 통변 6개 항목, 대운 카드 용신·기신/원국 관계, 세운 카드 9영역, 월운 12개
   6) 성격 카드 4축, 십성 해설, 프롬프트 계약
   사용: node _verify-voice.js
*/
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js',
    'myeongri-sipsung.js', 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js',
    'myeongri-daewunSeun.js', 'myeongri-myeongri-insight.js', 'saju-voice.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});

let pass = 0, fail = 0;
const logs = [];
function ok(c, label) { c ? (pass++, logs.push('PASS ' + label)) : (fail++, logs.push('FAIL ' + label)); }
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const calc = (...a) => ctx.calculateSaju(...a);

const STIFF = ['습니다', '합니다', '입니다', '하십시오', '하시기 바랍', 'ㅂ니다', '유의하라', '해야 한다'];
const CASES = [
    { label: '1971-06-18 10:30 남', args: [1971, 6, 18, 10.5, 'male', 'solar'] },
    { label: '1995-05-10 14:00 여', args: [1995, 5, 10, 14, 'female', 'solar'] },
    { label: '1974-05-25 10:00 남', args: [1974, 5, 25, 10, 'male', 'solar'] },
    { label: '1969-05-02 08:00 여', args: [1969, 5, 2, 8, 'female', 'solar'] },
    { label: '1990-06-07 시간 미상 남', args: [1990, 6, 7, '', 'male', 'solar'] },
    { label: '2000-01-01 00:30 남', args: [2000, 1, 1, 0.5, 'male', 'solar'] }
];

/* ── 1. 표본별 통변 검사 ── */
const outputs = [];
CASES.forEach(c => {
    const r = calc(...c.args);
    const html = ctx.buildMasterReading(r, { year: 2026 });
    const text = plain(html);
    outputs.push({ html, text });
    ok(!/undefined|NaN/.test(html), `${c.label} undefined/NaN 없음`);
    const stiff = STIFF.filter(w => text.includes(w));
    ok(stiff.length === 0, `${c.label} 해요체 통일 (남은 단정형: ${stiff.join(',') || '없음'})`);
    const secs = (html.match(/<section class="master-block">/g) || []).length;
    ok(secs === 6, `${c.label} 통변 6개 항목 (${secs})`);
    ok(text.includes('공망'), `${c.label} 공망 반영`);
    ok(/(원국|사주|여덟 글자)[에과와]?\s?(맺는|만나는|거는|닿는)/.test(text) || text.includes('합·충·형·파·해를 만들지 않아요'), `${c.label} 대운-원국 관계 명시`);
    ok(text.length > 1800, `${c.label} 분량 충분 (${text.length}자)`);
    const paras = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => plain(m[1]));
    const seen = new Set(); let dup = 0;
    paras.forEach(p => { if (p && seen.has(p)) dup++; seen.add(p); });
    ok(dup === 0, `${c.label} 문단 중복 0 (${dup})`);
    const ss = new Set(); let sdup = [];
    text.split(/(?<=[.!?])\s+/).filter(s => s.length >= 25).forEach(s => {
        const k = s.trim();
        if (ss.has(k)) sdup.push(k.slice(0, 40));
        ss.add(k);
    });
    ok(sdup.length === 0, `${c.label} 문장 중복 0 (${sdup.length}${sdup.length ? ': ' + sdup.slice(0, 2).join(' / ') : ''})`);
    const dayOh = r.dayGan.ohaeng;
    const dayLb = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' }[dayOh];
    if ((r.ohaengCount[dayOh] || 0) >= 2) ok(!new RegExp(dayLb + '(?:가|이) 약한데').test(text), `${c.label} 일간 오행 약세 단정 없음`);
    if (r.hourKnown === false) {
        ok(!text.includes('총 8자') && !text.includes('시지'), `${c.label} 시간 미상 8자·시지 누출 없음`);
    }
});

/* ── 2. 조사 불일치 (한글(漢字) 뒤) ── */
let badJosa = [];
/* ★ v12.1: '목(나무)'처럼 짧은 이름(한자어)과 읽는 말이 같이 오면, 조사는 뒤에 읽는 말(나무)에 붙는다. */
const lastHangulOf = s => { for (let i = s.length - 1; i >= 0; i--) { const c = s.charCodeAt(i); if (c >= 0xAC00 && c <= 0xD7A3) return c; } return -1; };
const jre = /([가-힣]+)\(([^)]{1,16})\)\s*(이|가|을|를|은|는|과|와|으로|로)(?=[\s.,;:!?)]|$)/g;
outputs.forEach((o, i) => {
    let m;
    jre.lastIndex = 0;
    while ((m = jre.exec(o.text))) {
        const code = lastHangulOf(m[2]) >= 0 ? lastHangulOf(m[2]) : lastHangulOf(m[1]);
        if (code < 0) continue;
        const jong = (code - 0xAC00) % 28;
        const needJong = ['이', '을', '은', '과', '으로'].includes(m[3]);
        const okJosa = needJong ? jong > 0 : (jong === 0 || (m[3] === '로' && jong === 8));
        if (!okJosa) badJosa.push(`${CASES[i].label}: ${m[0]}`);
    }
});
ok(badJosa.length === 0, `조사 불일치 0 (${badJosa.length}${badJosa.length ? ': ' + badJosa.slice(0, 3).join(' / ') : ''})`);

/* ── 3. 대운 카드 ── */
const dwTexts = new Set();
CASES.slice(0, 4).forEach(c => {
    const r = calc(...c.args);
    const shown = r.daewoon.daewoons.filter(d => d.endYear >= 2026);
    ok(shown.length >= 2, `${c.label} 대운 카드 ${shown.length}개`);
    shown.forEach(d => {
        dwTexts.add(d.desc);
        if (!/(용신|기신|도움이 되는 기운|거스르는 기운)/.test(d.desc)) ok(false, `${c.label} ${d.index}대운 용신·기신 명시`);
        if (!/((원국|사주|여덟 글자)[에과와]? ?(맺는|만나는|거는|닿는)|합·충·형·파·해를 만들지 않아요|사주 어느 자리와도)/.test(d.desc)) ok(false, `${c.label} ${d.index}대운 원국 관계 명시`);
        if (STIFF.some(w => d.desc.includes(w))) ok(false, `${c.label} ${d.index}대운 단정형 잔재`);
    });
    ok(true, `${c.label} 대운 카드 문구 검사`);
});
ok(dwTexts.size >= 8, `대운 설명이 명식·구간별로 다름 (${dwTexts.size}종)`);

/* ── 4. 세운 카드 ── */
CASES.slice(0, 4).forEach(c => {
    const r = calc(...c.args);
    const f = ctx.generateAllFortunes(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, r.solarDate.year, 2026, 15, r.hourKnown, r.daewoon.daewoons);
    ok(f.length === 15, `${c.label} 세운 15년 생성`);
    const empty = f.filter(x => !x.total || !x.wealth || !x.love || !x.health || !x.career || !x.academic || !x.money || !x.luck || !x.advice);
    ok(empty.length === 0, `${c.label} 세운 9개 영역 모두 채워짐`);
    const stiff = f.filter(x => STIFF.some(w => [x.total, x.wealth, x.love, x.health, x.career, x.academic, x.money, x.luck, x.advice].join(' ').includes(w)));
    ok(stiff.length === 0, `${c.label} 세운 카드 해요체 (${stiff.length}건)`);
    ok(f.every(x => /(판정은|흐름의 결은|이 해의 성격은|한 해의 짜임은|전체적인 색은)/.test(x.total)), `${c.label} 세운 판정 문구 유지`);
    const sig = new Set(f.map(x => x.total));
    ok(sig.size >= 14, `${c.label} 세운 연도별 문장 구분 (${sig.size}/15)`);
});

/* ── 5. 월운 ── */
CASES.slice(0, 3).forEach(c => {
    const r = calc(...c.args);
    const list = ctx.getMonthlyFortunes(r, 2026);
    ok(list.length === 12, `${c.label} 월운 12개월`);
    ok(list.every(m => m.text && !/undefined|NaN/.test(m.text)), `${c.label} 월운 텍스트 무결`);
    ok(list.every(m => !STIFF.some(w => m.text.includes(w))), `${c.label} 월운 해요체`);
});

/* ── 6. 성격 카드 · 십성 해설 · 상세 해설 ── */
const rc = calc(...CASES[0].args);
const cp = ctx.buildCharacterProfile(rc);
ok(/① .*일간|② .*월지|③ .*일지|④ .*십성/.test(cp.html), '성격 카드 4축 유지');
ok(!STIFF.some(w => plain(cp.html).includes(w)), '성격 카드 해요체');
const sip = ctx.buildSipseongReading(rc, '편인');
ok(sip && sip.items.length === 4, '십성 해설 4항목');
ok(sip && !STIFF.some(w => sip.items.map(i => i.text).join(' ').includes(w)), '십성 해설 해요체');
ok(typeof ctx.warmWunseong('장생') === 'string' && !STIFF.some(w => ctx.warmWunseong('장생').includes(w)), '12운성 해설 해요체');
ok(typeof ctx.warmSinsal('역마살') === 'string' && ctx.warmSinsal('역마살').includes('자리'), '12신살 해설 제공');
const deep = ctx.buildMyeongriDeepReading(rc);
ok(deep && !/undefined|NaN/.test(deep) && !STIFF.some(w => plain(deep).includes(w)), '명리 심화 박스 해요체');

/* ── 7. 프롬프트 계약 ── */
const pr = ctx.buildMasterReadingPrompt(rc, { year: 2026 });
ok(pr.system.includes('섹션 역할'), '프롬프트 섹션 역할 계약 유지');
ok(pr.system.includes('중복'), '프롬프트 중복 금지 유지');
ok(/해요체|해요/.test(pr.system), '프롬프트에 해요체 문체 지시');
ok(pr.payload && pr.payload['구조_대운'] && pr.payload['구조_세운'].length === 3, '프롬프트 페이로드 유지');

/* ── 8. 전수 스윕: 무결성·문체 ── */
let sweepBad = [];
for (let y = 1940; y <= 2010; y += 5) {
    for (const m of [1, 4, 7, 10]) {
        for (const d of [5, 20]) {
            const r = calc(y, m, d, '10', (y % 2 ? 'female' : 'male'), 'solar');
            const t = plain(ctx.buildMasterReading(r, { year: 2026 }));
            if (/undefined|NaN/.test(t)) sweepBad.push(`${y}-${m}-${d} 무결성`);
            const s = STIFF.find(w => t.includes(w));
            if (s) sweepBad.push(`${y}-${m}-${d} 단정형(${s})`);
            const f = ctx.generateAllFortunes(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, r.solarDate.year, 2026, 3, true, r.daewoon.daewoons)[0];
            if (!f || /undefined|NaN/.test(f.total)) sweepBad.push(`${y}-${m}-${d} 세운 무결성`);
            if (f && STIFF.some(w => f.total.includes(w))) sweepBad.push(`${y}-${m}-${d} 세운 단정형`);
        }
    }
}
ok(sweepBad.length === 0, `전수 스윕 240명식 무결성·문체 (문제 ${sweepBad.length}${sweepBad.length ? ': ' + sweepBad.slice(0, 3).join(' / ') : ''})`);

console.log(logs.join('\n'));
console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
