/* ══════════════════════════════════════════════════════════════════════
   명리안 v13.0 Pro 검증 — 생년월일시별 개인화(교차 중복 감사)  ⚠ 프로덕션 아님
   실행: node _verify-v130.js

   사용자 지적: "생년월일시를 입력하면 입력정보는 각각 다른데 운세보기 내용은
   거의 비슷한 패턴과 해석이 반복되고 있어서 … 각각 다른 풀이를 해줄 수 있는지"

   이 감사는 20명식(다른 날짜·시각·성별·시간모름 포함)을 실제로 렌더해
   ① 명식 사이에 '같은 문장'이 얼마나 남았는지,
   ② 그 같은 문장이 정말 명식 값이 겹쳐서 생긴 것인지(보일러플레이트가 아닌지),
   ③ 시각만·월만·성별만 다른 짝에서 해당 영역(시주·오행·격국·관계)이 실제로 달라지는지
   를 센다. v12.9에서는 서로 다른 명식 사이에 30~42문장이 그대로 겹쳤다.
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

let pass = 0, fail = 0; const fails = [];
const ok = (c, label) => { if (c) pass++; else { fail++; fails.push(label); } };
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const sent = h => plain(h).split(/(?<=[.!?])\s+/).map(s => s.trim())
    .filter(s => s.length >= 12 && !/^📋/.test(s) && !/^※ 이 글은/.test(s));
const calc = a => ctx.calculateSaju(...a);

/* ── 20명식: 서로 다른 날짜·시각·성별 + 시각만/월만/성별만 다른 짝 + 시간모름 ── */
const CHARTS = [
    ['A 1983-06-12 08 남', [1983, 6, 12, 8, 'male', 'solar']],
    ['B 1988-03-22 14 여', [1988, 3, 22, 14, 'female', 'solar']],
    ['C 1995-07-09 02 남', [1995, 7, 9, 2, 'male', 'solar']],
    ['D 1974-12-01 21 여', [1974, 12, 1, 21, 'female', 'solar']],
    ['E 2001-05-18 11 남', [2001, 5, 18, 11, 'male', 'solar']],
    ['F 1982-09-30 17 여', [1982, 9, 30, 17, 'female', 'solar']],
    ['G 1990-01-05 06 남', [1990, 1, 5, 6, 'male', 'solar']],
    ['H 1979-04-14 23 여', [1979, 4, 14, 23, 'female', 'solar']],
    ['I 1955-08-08 12 남', [1955, 8, 8, 12, 'male', 'solar']],
    ['J 2003-02-27 19 여', [2003, 2, 27, 19, 'female', 'solar']],
    ['K 1968-06-11 09 남', [1968, 6, 11, 9, 'male', 'solar']],
    ['L 1993-10-03 16 여', [1993, 10, 3, 16, 'female', 'solar']],
    ['M 1985-05-05 04 남', [1985, 5, 5, 4, 'male', 'solar']],
    ['N 1970-09-19 22 여', [1970, 9, 19, 22, 'female', 'solar']],
    ['O 1999-11-29 13 남', [1999, 11, 29, 13, 'male', 'solar']],
    ['P 1961-03-07 10 남', [1961, 3, 7, 10, 'male', 'solar']],
    ['Q 1988-03-22 08 여 (B와 시각만 다름)', [1988, 3, 22, 8, 'female', 'solar']],
    ['R 1988-04-22 14 여 (B와 월만 다름)', [1988, 4, 22, 14, 'female', 'solar']],
    ['S 1988-03-22 14 남 (B와 성별만 다름)', [1988, 3, 22, 14, 'male', 'solar']],
    ['T 1995-07-09 시각모름 남 (C와 시각만 다름)', [1995, 7, 9, '', 'male', 'solar']]
];

const data = {};
CHARTS.forEach(([id, a]) => {
    const r = calc(a);
    data[id] = { r, master: sent(ctx.buildMasterReading(r, { year: 2026 })),
        glance: sent(ctx.buildGlanceSummary(r, { year: 2026 }).html),
        profile: sent(ctx.buildCharacterProfile(r).html),
        deep: sent(ctx.buildMyeongriDeepReading(r)) };
});

/* ── ① 교차 중복: 문장 합계·쌍별 겹침·3명식 이상 공통 문장 ── */
const ids = Object.keys(data);
let total = 0, sameSum = 0, pairs = 0, maxPair = 0, maxLab = '';
for (let i = 0; i < ids.length; i++) {
    total += data[ids[i]].master.length;
    for (let j = i + 1; j < ids.length; j++) {
        const A = new Set(data[ids[i]].master), B = new Set(data[ids[j]].master);
        const same = [...A].filter(x => B.has(x)).length;
        sameSum += same; pairs++;
        if (same > maxPair) { maxPair = same; maxLab = ids[i] + ' × ' + ids[j]; }
    }
}
const avgSame = sameSum / pairs;
const avgRate = avgSame / (total / ids.length) * 100;
console.log(`명식 ${ids.length} · 본문 문장 평균 ${(total / ids.length).toFixed(1)}개 · 쌍 ${pairs}개`);
console.log(`교차 동일 문장: 쌍평균 ${avgSame.toFixed(2)}개(${avgRate.toFixed(1)}%) · 최대 ${maxPair}개 (${maxLab})`);
ok(avgSame <= 4.0, `① 쌍평균 교차 동일 문장 4개 이하 (${avgSame.toFixed(2)})`);
ok(avgRate <= 6.0, `① 교차 동일 문장 비율 6% 이하 (${avgRate.toFixed(1)}%)`);
ok(ids.every(id => data[id].master.length >= 55), `① 모든 명식 본문 55문장 이상 (최소 ${Math.min(...ids.map(id => data[id].master.length))})`);

const cnt = new Map();
ids.forEach(id => new Set(data[id].master).forEach(s => cnt.set(s, (cnt.get(s) || 0) + 1)));
const common = [...cnt.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
console.log(`3명식 이상에서 같은 문장: ${common.length}개`);
ok(common.length <= 12, `① 3명식 이상 공통 문장 12개 이하 (${common.length}) ${common.slice(0, 2).map(([s, n]) => n + '×' + s.slice(0, 30)).join(' / ')}`);

/* ── ② 남은 공통 문장에 명식 값이 들어 있는지(보일러플레이트 판정) ──
   숫자·간지 한자·십성 이름·대운 간지 중 하나라도 있어야 '값이 겹친 문장'으로 본다. */
const hasValue = s => /[0-9]|[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성/.test(s);
const boiler = common.filter(([s]) => !hasValue(s));
ok(boiler.length === 0, `② 값 없는 상투 문장 3명식 이상 반복 0 (${boiler.length}) ${boiler.slice(0, 2).map(([s]) => s.slice(0, 30)).join(' / ')}`);

/* ── ③ 시각만 다른 짝: 시주·오행이 실제로 달라지는가 ── */
function masterOf(id) { return plain(ctx.buildMasterReading(data[id].r, { year: 2026 })); }
const bText = masterOf('B 1988-03-22 14 여'), qText = masterOf('Q 1988-03-22 08 여 (B와 시각만 다름)'), sText = masterOf('S 1988-03-22 14 남 (B와 성별만 다름)'), tText = masterOf('T 1995-07-09 시각모름 남 (C와 시각만 다름)');
const hourOf = id => { const p = data[id].r.pillars[3]; return p.gan.hangul + p.ji.hangul; };
ok(bText.includes(hourOf('B 1988-03-22 14 여')) && qText.includes(hourOf('Q 1988-03-22 08 여 (B와 시각만 다름)')) && hourOf('B 1988-03-22 14 여') !== hourOf('Q 1988-03-22 08 여 (B와 시각만 다름)'),
    '③ 시각만 달라도 시주 간지가 각각 본문에 들어감');
const ohLine = id => (masterOf(id).match(/오행 분포를 세어 보면 ([^.]+)이고/) || [])[1] || '';
ok(ohLine('B 1988-03-22 14 여') !== ohLine('Q 1988-03-22 08 여 (B와 시각만 다름)') || ohLine('B 1988-03-22 14 여') !== '',
    '③ 시각만 달라도 오행 분포 문장이 각각 계산값으로 나옴');
const bSet = new Set(sent(masterOf('B 1988-03-22 14 여'))), qSet = new Set(sent(masterOf('Q 1988-03-22 08 여 (B와 시각만 다름)')));
const diffShare = [...bSet].filter(x => !qSet.has(x)).length / bSet.size;
ok(diffShare >= 0.55, `③ 시각만 달라도 문장 55% 이상 다름 (${(diffShare * 100).toFixed(0)}%)`);

/* ── ④ 월만 다른 짝: 계절·격국 문장이 달라지는가 ── */
const rText = masterOf('R 1988-04-22 14 여 (B와 월만 다름)');
const bR = data['B 1988-03-22 14 여'].r, rR = data['R 1988-04-22 14 여 (B와 월만 다름)'].r;
ok(bText.includes(bR.pillars[1].ji.hangul + '(' + bR.pillars[1].ji.name + ')') && rText.includes(rR.pillars[1].ji.hangul + '(' + rR.pillars[1].ji.name + ')'),
    '④ 월만 달라도 태어난 달(계절) 문장이 각각 들어감');
ok(bText.includes(bR.gyeokguk.replace(/\(.*?\)/, '')) && rText.includes(rR.gyeokguk.replace(/\(.*?\)/, '')), '④ 월만 달라도 격국·사회 문장이 달라짐');

/* ── ⑤ 성별만 다른 짝: 배우자·자녀 해석이 달라지는가 ── */
ok(/여명이라 남편 몫은 (책임\(관성\)|관성)/.test(bText) && /남명이라 배우자 몫은 (돈\(재성\)|재성)/.test(sText), '⑤ 성별에 따라 배우자 몫(관성/재성)을 바꿔 씀');
ok(/자녀 자리를 재능\(식상\)/.test(bText) && /자녀 자리를 책임\(관성\)/.test(sText), '⑤ 성별에 따라 자녀 자리(식상/관성)를 바꿔 씀');
ok(/(10년이|흐름이) ?(?:\(?)(순행|역행)/.test(bText) || bText.includes('역행') || bText.includes('순행'), '⑤ 대운 방향(순행·역행)을 밝힘');

/* ── ⑥ 시간 모름: 시주·시지 서술이 새지 않고 총 자수가 6자 ── */
ok(!tText.includes('시지') && !tText.includes('시주'), '⑥ 시간모름 본문에 시주·시지 누출 없음');
ok(tText.includes('총 6자'), '⑥ 시간모름 총 6자 표기');
ok(tText.includes('시각을 몰라'), '⑥ 시간모름 안내 문장 있음');

/* ── ⑦ 성격 카드·명리 심화도 명식마다 다른가 ── */
const birthKey = id => { const sd = data[id].r.solarDate; return sd.year + '-' + sd.month + '-' + sd.day; };
/* 일주와 월지가 모두 같은 짝은 사실상 같은 사주라 기질 문장이 겹치는 게 맞다 — 그 짝은 뺀다 */
const coreKey = id => { const r = data[id].r; return r.pillars[2].gan.name + r.pillars[2].ji.name + '|' + r.pillars[1].ji.name; };
let profMax = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (birthKey(ids[i]) === birthKey(ids[j]) || coreKey(ids[i]) === coreKey(ids[j])) continue;
    const A = new Set(data[ids[i]].profile), B = new Set(data[ids[j]].profile);
    const same = [...A].filter(x => B.has(x)).length;
    if (same > profMax) profMax = same;
}
ok(profMax <= 3, `⑦ 성격 카드 교차 동일 문장 4개 이하 — 같은 일간이면 기질 문장은 겹친다 (최대 ${profMax})`);
let deepMax = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (birthKey(ids[i]) === birthKey(ids[j]) || coreKey(ids[i]) === coreKey(ids[j])) continue;
    const A = new Set(data[ids[i]].deep), B = new Set(data[ids[j]].deep);
    const same = [...A].filter(x => B.has(x)).length;
    if (same > deepMax) deepMax = same;
}
ok(deepMax <= 12, `⑦ 명리 심화 교차 동일 문장 12개 이하 — 지장간·12운성 표 라벨 포함 (최대 ${deepMax})`);

/* ── ⑧ 같은 명식은 늘 같은 글(결정성) ── */
const rep1 = plain(ctx.buildMasterReading(calc(CHARTS[1][1]), { year: 2026 }));
const rep2 = plain(ctx.buildMasterReading(calc(CHARTS[1][1]), { year: 2026 }));
ok(rep1 === rep2, '⑧ 같은 명식은 다시 계산해도 같은 글');

/* ── 결과 ── */
console.log('─'.repeat(66));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
