/* _verify-diff.js — 명식 변별력 검증 (v6.2)
   기준: ① 성격 전문 완전 중복 0건 ② 동일 문장 패턴 최대 묶음 8건(2%) 이하
        ③ 단일 십성 해설 분기 12종 이상 ④ 원국 미보유 십성 오출력 0건 */
global.window = global;
const fs = require('fs');
eval(fs.readFileSync('saju-engine.js', 'utf8'));

let pass = 0, fail = 0;
const ok = (no, cond, msg) => {
    if (cond) { pass++; console.log(`PASS ${no}. ${msg}`); }
    else { fail++; console.log(`FAIL ${no}. ${msg}`); }
};

/* 결정론적 난수 (재현 가능) */
let seed = 20261120;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

const N = 400;
const charts = [];
for (let i = 0; i < N; i++) {
    const y = 1940 + Math.floor(rnd() * 80);
    const m = 1 + Math.floor(rnd() * 12);
    const d = 1 + Math.floor(rnd() * 28);
    const h = Math.floor(rnd() * 24);
    const g = rnd() < 0.5 ? 'male' : 'female';
    const r = window.calculateSaju(y, m, d, String(h), g, 'solar');
    charts.push({ r, profile: window.buildCharacterProfile(r) });
}

const norm = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/* ① 성격 전문 완전 중복 */
const exact = new Map();
charts.forEach(c => {
    const t = norm(c.profile.html);
    exact.set(t, (exact.get(t) || 0) + 1);
});
const dupCharts = [...exact.values()].filter(v => v > 1).reduce((a, v) => a + v, 0);
ok(1, dupCharts === 0, `성격 전문 완전 중복: ${dupCharts}건 (고유 ${exact.size}종 / 표본 ${N})`);

/* ② 문장 패턴(축 시그니처) 최대 묶음 */
const pat = new Map();
charts.forEach(c => pat.set(c.profile.signature, (pat.get(c.profile.signature) || 0) + 1));
const maxGroup = Math.max(...pat.values());
ok(2, maxGroup <= 8, `동일 문장 패턴 최대 묶음: ${maxGroup}건 (${(maxGroup / N * 100).toFixed(1)}%, 허용 8건)`);

/* ③ 단일 십성(비견) 해설 분기 종류 */
const bigyeon = new Set();
let bigyeonCharts = 0;
charts.forEach(c => {
    const rd = window.buildSipseongReading(c.r, '비견');
    if (rd) { bigyeonCharts++; bigyeon.add(rd.signature); }
});
ok(3, bigyeon.size >= 12, `비견 해설 분기 종류: ${bigyeon.size}종 (보유 명식 ${bigyeonCharts}개)`);

/* ④ 원국 미보유 십성 오출력 */
const allSip = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
let absentCharts = 0, absentOut = 0;
charts.forEach(c => {
    const counts = window.getSipseongCounts(c.r).counts;
    allSip.forEach(s => {
        if (!(counts[s] > 0)) {
            absentCharts++;
            if (window.buildSipseongReading(c.r, s) !== null) absentOut++;
        }
    });
});
ok(4, absentOut === 0, `원국 미보유 십성 오출력: ${absentOut}건 (부재 조합 ${absentCharts}개 검사)`);

/* ⑤ 핵심 풀이 전문 중복 — 명식마다 문장이 달라지는지 */
const expert = new Map();
charts.forEach(c => {
    const t = norm(window.buildExpertReading(c.r, null));
    expert.set(t, (expert.get(t) || 0) + 1);
});
const dupExpert = [...expert.values()].filter(v => v > 1).reduce((a, v) => a + v, 0);
ok(5, dupExpert === 0, `핵심 풀이 완전 중복: ${dupExpert}건 (고유 ${expert.size}종 / 표본 ${N})`);

/* 참고: 일간/계절/격국 분포 */
const seasonSet = new Set(charts.map(c => c.profile.axis.season));
const surfaceSet = new Set(charts.map(c => c.profile.axis.surface));
const innerSet = new Set(charts.map(c => c.profile.axis.inner));
const patHit = charts.filter(c => c.profile.axis.patterns.length).length;
console.log(`\n[참고] 계절 축 ${seasonSet.size}종 / 겉 십성 ${surfaceSet.size}종 / 속 십성 ${innerSet.size}종 / 생극 패턴 검출 ${patHit}건(${Math.round(patHit / N * 100)}%)`);
console.log(`[참고] 일간 분포 ${new Set(charts.map(c => c.r.dayGan.name)).size}종 · 성격 전문 평균 ${Math.round(charts.reduce((a, c) => a + norm(c.profile.html).length, 0) / N)}자`);

console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
