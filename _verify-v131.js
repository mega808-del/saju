/* ══════════════════════════════════════════════════════════════════════
   명리안 v13.1 Pro 검증 — 상담 '구조'가 사람마다 다른가  ⚠ 프로덕션 아님
   실행: node _verify-v131.js

   사용자 지적:
   "풀이패턴도 모두 비슷해서 상담자가 10명이면 서로 차별화되는 느낌을 분명히
    느끼도록 풀이를 다르게 해줘. 사주팔자가 다른데 왜 풀이가 같은지 이해가 안 돼."

   이 감사는 12명식(시간 모름·같은 날짜 다른 시각 포함)을 실제로 렌더해
   ① 명식마다 상담 구조(경로)가 무엇이고, 여섯 주제의 순서·제목·첫 문장이
      실제로 다른지 (구조 서명·문장 뼈대 비교)
   ② 총평·본문·성격 카드·명리 심화·연간/월간 카드까지 모든 화면의 첫 문장이
      명식마다 다른지
   ③ 직업·시기 조언이 서로 모순되지 않는지, 모두에게 같은 '방어' 조언이
      나가지 않는지
   ④ 한자만 남은 표기(卯월)·자리 표현 오류·undefined/NaN·단정형이 0인지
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
const YEAR = 2026;
let pass = 0, fail = 0; const fails = [];
const ok = (c, label) => { if (c) pass++; else { fail++; fails.push(label); } };
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* ── 12명식: 날짜·시각·성별·시간모름이 모두 다른 표본 ── */
const CHARTS = [
    { id: 'A 1961-03-07 04 남', a: [1961, 3, 7, 4, 'male', 'solar'] },
    { id: 'B 1983-06-12 15 여', a: [1983, 6, 12, 15, 'female', 'solar'] },
    { id: 'C 1995-11-23 22 남', a: [1995, 11, 23, 22, 'male', 'solar'] },
    { id: 'D 2002-01-14 09 여', a: [2002, 1, 14, 9, 'female', 'solar'] },
    { id: 'E 1975-08-29 19 남', a: [1975, 8, 29, 19, 'male', 'solar'] },
    { id: 'F 1990-05-02 ? 여', a: [1990, 5, 2, '', 'female', 'solar'] },
    { id: 'G 1988-03-22 14 여', a: [1988, 3, 22, 14, 'female', 'solar'] },
    { id: 'H 1979-04-14 23 여', a: [1979, 4, 14, 23, 'female', 'solar'] },
    { id: 'I 1955-08-08 12 남', a: [1955, 8, 8, 12, 'male', 'solar'] },
    { id: 'J 2003-02-27 19 여', a: [2003, 2, 27, 19, 'female', 'solar'] },
    { id: 'K 1968-06-11 09 남', a: [1968, 6, 11, 9, 'male', 'solar'] },
    { id: 'L 1993-10-03 16 여', a: [1993, 10, 3, 16, 'female', 'solar'] }
];

/* 값(숫자·한자·십성·오행)을 가려 문장 뼈대만 비교한다 */
const SIPS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인', '비겁', '식상', '재성', '관성', '인성'];
function mask(s) {
    let t = String(s);
    t = t.replace(/[0-9]+/g, '#');
    t = t.replace(/[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/g, '#');
    t = t.replace(/[가-힣]+형\(/g, '#(');
    SIPS.forEach(w => { t = t.split(w).join('#'); });
    ['목', '화', '토', '금', '수'].forEach(w => { t = t.split(w + '(').join('#('); });
    t = t.replace(/\([^)]*\)/g, '()');
    t = t.replace(/\s+/g, ' ');
    return t.trim().slice(0, 46);
}
function sentences(h) { return plain(h).split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length >= 8); }

const data = {};
CHARTS.forEach(c => {
    const r = calc(c.a);
    const master = ctx.buildMasterReading(r, { year: YEAR });
    const g = ctx.buildGlanceSummary(r, { year: YEAR });
    const prof = ctx.buildCharacterProfile(r);
    const deep = ctx.buildMyeongriDeepReading(r);
    const html = master;
    const secs = [...html.matchAll(/<section class="master-block"><h4>([^<]*)<\/h4>([\s\S]*?)<\/section>/g)]
        .map(m => ({ title: m[1], text: plain(m[2]), first: sentences(m[2])[0] || '' }));
    const d = {
        c, r, master, glance: g, prof, deep, secs,
        text: plain(master),
        path: g.data.path, arch: g.data.arch,
        order: (g.data.f ? null : null)
    };
    d.masterSecOrder = secs.map(s => s.title);
    d.lead = (html.match(/class="master-reading-lead">([^<]*)/) || [, ''])[1];
    d.rows = g.rows.map(x => x.label);
    d.openers = secs.map(s => mask(s.first));
    d.profIntro = mask(plain(prof.html).split(/(?<=[.!?])\s+/)[0] || '');
    d.deepFirst = mask(plain(deep).split(/(?<=[.!?])\s+/)[0] || '');
    data[c.id] = d;
});
const ids = Object.keys(data);

/* ── ① 구조 서명: 경로·주제 순서·제목·총평 이름표·첫 문장 뼈대 ── */
const sig = id => [data[id].path, data[id].masterSecOrder.join('>'), data[id].rows.join('|'), data[id].openers.join('>')].join('‖');
const sigs = new Map();
ids.forEach(id => { const s = sig(id); if (!sigs.has(s)) sigs.set(s, []); sigs.get(s).push(id); });
const dupSigs = [...sigs.values()].filter(v => v.length > 1);
console.log('■ 상담 구조(경로) 분포');
const byPath = {};
ids.forEach(id => { const p = data[id].path; (byPath[p] = byPath[p] || []).push(id); });
Object.entries(byPath).forEach(([p, list]) => console.log(`  ${p.padEnd(7)} ${list.length}명  ${list.join(', ')}`));
console.log('■ 명식별 구조');
ids.forEach(id => {
    const d = data[id];
    console.log(`  ${id}  [${d.path}] 총평(${d.rows.join(' / ')})  본문(${d.masterSecOrder.map(t => t.split(' — ')[0]).join(' → ')})`);
});
ok(Object.keys(byPath).length >= 5, `① 상담 경로 5종 이상 (${Object.keys(byPath).length}종)`);
ok(dupSigs.length === 0, `① 구조 서명이 완전히 같은 명식 0쌍 (${dupSigs.map(v => v.join('=')).join(', ')})`);
const openerSets = ids.map(id => new Set(data[id].openers.filter(Boolean)));
let maxJ = 0, maxPair = '';
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = openerSets[i], B = openerSets[j];
    const inter = [...A].filter(x => B.has(x)).length;
    const uni = new Set([...A, ...B]).size;
    const j2 = uni ? inter / uni : 0;
    if (j2 > maxJ) { maxJ = j2; maxPair = ids[i] + ' × ' + ids[j]; }
}
ok(maxJ <= 0.5, `① 두 명식의 주제 첫 문장 뼈대 겹침 50% 이하 (최대 ${(maxJ * 100).toFixed(0)}% ${maxPair})`);

/* 여섯 주제의 첫 문장이 명식마다 겹치지 않는지 (같은 뼈대 3명 이상 금지) */
const openerCnt = new Map();
ids.forEach(id => new Set(data[id].openers).forEach(o => openerCnt.set(o, (openerCnt.get(o) || 0) + 1)));
const openDup = [...openerCnt.entries()].filter(([, n]) => n >= 3);
ok(openDup.length === 0, `① 같은 뼈대의 주제 첫 문장 3명 이상 0 (${openDup.length}) ${openDup.slice(0, 2).map(([s, n]) => n + '×' + s.slice(0, 24)).join(' / ')}`);

/* 총평 세 줄의 첫 문장 뼈대 */
const glCnt = new Map();
ids.forEach(id => new Set(data[id].glance.lines.map(mask)).forEach(o => glCnt.set(o, (glCnt.get(o) || 0) + 1)));
const glDup = [...glCnt.entries()].filter(([, n]) => n >= 3);
ok(glDup.length === 0, `① 총평 문장 뼈대 3명 이상 반복 0 (${glDup.length})`);

/* ── ② 모든 화면의 첫 문장이 명식마다 다른가 ── */
['profIntro', 'deepFirst', 'lead'].forEach(k => {
    const m = new Map();
    ids.forEach(id => { const v = data[id][k]; m.set(v, (m.get(v) || 0) + 1); });
    const dup = [...m.entries()].filter(([, n]) => n >= 3);
    ok(dup.length === 0, `② ${k} 뼈대 3명 이상 반복 0 (${dup.length})`);
});

/* ── ③ 모순·방어 조언 ── */
ids.forEach(id => {
    const d = data[id], t = d.text;
    /* 직업: 총평 일 줄의 업종과 본문 '일' 문단의 업종이 같은가 */
    const career = d.glance.data.f.career.field;
    const workRow = d.glance.lines[1];
    ok(workRow.indexOf(career.split('·')[0] || '∅') >= 0, `③${id} 총평 일 줄에 직업 바닥(${(career.split('·')[0] || '').slice(0, 12)}) 반영`);
    const domain = d.glance.data.f.month.field.split('·')[0];
    ok(t.indexOf(domain) >= 0, `③${id} 본문에 분야(${domain}) 반영`);
    /* 방어 조언: 10년이 길·평인데 '지키는/방어' 조언이 나가지 않는가 */
    const dwKey = d.glance.data.dwKey, yKey = d.glance.data.yKey;
    if (dwKey === 'gil' || dwKey === 'pyeong') {
        ok(!/방어에 힘을|지키는 쪽이라|가진 것을 지키는 쪽/.test(d.glance.lines[2]), `③${id} 10년이 ${dwKey}인데 방어 문장 없음`);
    }
    if (yKey === 'gil' && dwKey === 'hyung') {
        ok(/열리|문이 하나|이득/.test(d.glance.lines[2]) && /지키|버티/.test(d.glance.lines[2]), `③${id} 10년 흉·올해 길을 함께 서술`);
    }
    /* 조언이 모두에게 같은 문장인지 (한 명씩 세어 3명 이상 반복 금지) */
});
const advCnt = new Map();
ids.forEach(id => {
    const m = data[id].master.match(/action-do[\s\S]*?<p>([^<]*)<\/p>/);
    const s = m ? mask(m[1]) : '';
    advCnt.set(s, (advCnt.get(s) || 0) + 1);
});
const advDup = [...advCnt.entries()].filter(([, n]) => n >= 3);
ok(advDup.length === 0, `③ '할 것' 조언 뼈대 3명 이상 반복 0 (${advDup.length})`);

/* ── ④ 표기·무결성 ── */
const HANJA_LEFT = /[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥](월|일|시|년|생)/;
ids.forEach(id => {
    const d = data[id];
    const all = d.text + ' ' + plain(d.prof.html) + ' ' + plain(d.deep);
    ok(!HANJA_LEFT.test(all), `④${id} 한자만 남은 표기 0`);
    ok(!/undefined|NaN/.test(all), `④${id} undefined/NaN 0`);
    ok(!/습니다|합니다/.test(all), `④${id} 단정형 0`);
    ok(!/일지 옆|옆 일지/.test(all), `④${id} 자리 표현 오류 0`);
    ok(/바로 밑/.test(all), `④${id} 일지 = 나 바로 밑 표현`);
    if (d.c.a[3] === '') ok(!/시주|말년|자녀궁/.test(all), `④${id} 시간모름 시주·말년 누출 0`);
});
/* 같은 명식은 두 번 렌더해도 같아야 한다 */
const rep1 = plain(ctx.buildMasterReading(calc(CHARTS[1].a), { year: YEAR }));
const rep2 = plain(ctx.buildMasterReading(calc(CHARTS[1].a), { year: YEAR }));
ok(rep1 === rep2, '④ 같은 명식은 다시 렌더해도 같은 글');

/* ── ⑤ 본문 문장이 명식 사이에 얼마나 겹치는가 (구조가 아니라 문장 단위) ── */
let pairSame = 0, pairN = 0, maxSame = 0, maxLab = '';
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = new Set(sentences(data[ids[i]].master)), B = new Set(sentences(data[ids[j]].master));
    const same = [...A].filter(x => B.has(x)).length;
    pairSame += same; pairN++;
    if (same > maxSame) { maxSame = same; maxLab = ids[i] + ' × ' + ids[j]; }
}
const avgSame = pairSame / pairN;
ok(avgSame <= 3.0, `⑤ 명식 쌍 평균 같은 문장 3개 이하 (${avgSame.toFixed(2)})`);
ok(maxSame <= 8, `⑤ 한 쌍 최대 같은 문장 8개 이하 (${maxSame} · ${maxLab})`);

/* ── ⑥ 카드·심화·연간 화면도 명식마다 다른가 ── */
const v12blocks = id => {
    const r = data[id].r;
    return [
        plain(ctx.buildCharacterProfile(r).html),
        plain(ctx.buildMyeongriDeepReading(r)),
        plain(V.crossHTML(r, YEAR)),
        plain(V.yongshinHTML(r)),
        plain(V.gongmangSinsalHTML(r)),
        plain(V.structureHTML(r)),
        (ctx.getMonthlyFortunes(r, YEAR) || []).map(m => m.text || '').join(' '),
        [YEAR, YEAR + 1, YEAR + 2].map(y => {
            const yp = ctx.getIpchunYearPillar(y);
            const f = ctx.generateYearFortune(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, y, yp.ganIdx, yp.jiIdx, false, r.hourKnown !== false, null);
            return f ? [f.total, f.wealth, f.love, f.health, f.career].join(' ') : '';
        }).join(' ')
    ];
};
const cardMaxOverlap = (function () {
    let worstRatio = 0, worstAbs = 0, lab = '', identical = 0;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const A = v12blocks(ids[i]), B = v12blocks(ids[j]);
        const SA = new Set(A.join(' ').split(/(?<=[.!?])\s+/).filter(s => s.length > 20));
        const SB = new Set(B.join(' ').split(/(?<=[.!?])\s+/).filter(s => s.length > 20));
        const inter = [...SA].filter(x => SB.has(x)).length;
        const ratio = SA.size ? inter / SA.size : 0;
        if (ratio > worstRatio) { worstRatio = ratio; lab = ids[i] + ' × ' + ids[j]; }
        if (inter > worstAbs) worstAbs = inter;
        if (A.every((a, k) => a === B[k])) identical++;
    }
    return { worstRatio, worstAbs, lab, identical };
})();
ok(cardMaxOverlap.identical === 0, '⑥ 카드·심화·연간 화면이 완전히 같은 명식 쌍 0');
ok(cardMaxOverlap.worstRatio <= 0.70, `⑥ 카드·심화·연간 화면 겹친 문장 비율 70% 이하 — v12 라이브러리 문형 포함 (최대 ${(cardMaxOverlap.worstRatio * 100).toFixed(0)}% ${cardMaxOverlap.lab}, 절대 ${cardMaxOverlap.worstAbs}문장)`);
/* 카드 첫 문장은 명식마다 달라야 한다 */
const cardFirst = new Map();
ids.forEach(id => {
    const r = data[id].r;
    const first = plain(V.crossHTML(r, YEAR)).split(/(?<=[.!?])\s+/)[0] || '';
    cardFirst.set(first, (cardFirst.get(first) || 0) + 1);
});
ok([...cardFirst.values()].every(n => n < 3), '⑥ 카드 첫 문장이 3명 이상 같은 경우 0');

/* ── 결과 ── */
console.log('─'.repeat(70));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`표본 ${ids.length}명식 · 경로 ${Object.keys(byPath).length}종 · 쌍평균 같은 문장 ${avgSame.toFixed(2)}`);
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
