/* 명리 정통 데이터 모듈 · 통합 렌더러 검증 (Node)
   실행: node _verify-myeongri.js */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN };
ctx.window = ctx;
ctx.global = ctx;
vm.createContext(ctx);

const files = [
    'saju-engine.js', 'saju-insight-data.js',
    'myeongri-cheonganJiji.js',
    'myeongri-ohaeng.js',
    'myeongri-sipsung.js',
    'myeongri-janggan.js',
    'myeongri-hapChung.js',
    'myeongri-sinsal.js',
    'myeongri-daewunSeun.js',
    'myeongri-myeongri-insight.js'
];
files.forEach(f => {
    const code = fs.readFileSync(path.join(root, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
});

let pass = 0, fail = 0;
const results = [];
function ok(cond, label) {
    if (cond) { pass++; results.push('PASS ' + label); }
    else { fail++; results.push('FAIL ' + label); }
}

/* 1) 데이터 모듈 기본 구조 */
const M = ctx.MYEONGRI;
ok(!!M, 'MYEONGRI 네임스페이스');
ok(Object.keys(M.cheonganJiji.cheongan).length === 10, '천간 10종');
ok(Object.keys(M.cheonganJiji.jiji).length === 12, '지지 12종');
ok(M.ohaeng.sangsaeng.length === 5 && M.ohaeng.sanggeuk.length === 5, '오행 상생 5 · 상극 5');
ok(Object.keys(M.ohaeng.momeol).length === 5, '모멸 5종');
ok(Object.keys(M.sipsung.tenGods).length === 10, '십성 10종');
ok(Object.keys(M.janggan.byBranch).length === 12, '지장간 12지지');
ok(Object.keys(M.daewunSeun.bySipseong).length === 10, '대운 십성 10종');

/* 2) 지장간 배속 일수 합계 = 30 */
const jjBad = Object.keys(M.janggan.byBranch).filter(ji =>
    M.janggan.byBranch[ji].reduce((s, h) => s + h.days, 0) !== 30);
ok(jjBad.length === 0, '지장간 12지지 일수 합계 30' + (jjBad.length ? ' (' + jjBad.join(',') + ')' : ''));

/* 3) 십성 판별 매트릭스 (甲 일간 기준) */
ok(M.sipsung.getSipseong('wood', 'yang', 'wood', 'yang') === '비견', '甲 vs 甲 = 비견');
ok(M.sipsung.getSipseong('wood', 'yang', 'wood', 'yin') === '겁재', '甲 vs 乙 = 겁재');
ok(M.sipsung.getSipseong('wood', 'yang', 'fire', 'yang') === '식신', '甲 vs 丙 = 식신');
ok(M.sipsung.getSipseong('wood', 'yang', 'fire', 'yin') === '상관', '甲 vs 丁 = 상관');
ok(M.sipsung.getSipseong('wood', 'yang', 'earth', 'yang') === '편재', '甲 vs 戊 = 편재');
ok(M.sipsung.getSipseong('wood', 'yang', 'earth', 'yin') === '정재', '甲 vs 己 = 정재');
ok(M.sipsung.getSipseong('wood', 'yang', 'metal', 'yang') === '편관', '甲 vs 庚 = 편관');
ok(M.sipsung.getSipseong('wood', 'yang', 'metal', 'yin') === '정관', '甲 vs 辛 = 정관');
ok(M.sipsung.getSipseong('wood', 'yang', 'water', 'yang') === '편인', '甲 vs 壬 = 편인');
ok(M.sipsung.getSipseong('wood', 'yang', 'water', 'yin') === '정인', '甲 vs 癸 = 정인');

/* 4) 12운성 앵커 (甲亥 장생, 丙寅 장생, 壬申 장생) */
ok(M.sinsal.stageOf('甲', '亥') === '장생', '甲 亥 = 장생');
ok(M.sinsal.stageOf('丙', '寅') === '장생', '丙 寅 = 장생');
ok(M.sinsal.stageOf('壬', '申') === '장생', '壬 申 = 장생');
ok(M.sinsal.stageOf('甲', '午') === '사', '甲 午 = 사');

/* 5) 공망 앵커 (甲子순 戌亥, 甲戌순 申酉) */
ok(M.sinsal.gongmangOf('甲', '子').join('') === '戌亥', '甲子 공망 戌亥');
ok(M.sinsal.gongmangOf('甲', '戌').join('') === '申酉', '甲戌 공망 申酉');

/* 6) 합충 데이터 */
ok(!!M.hapChung.cheonganHap.find(t => t.pair.includes('甲') && t.pair.includes('己') && t.huaKey === 'earth'), '갑기합화토');
ok(!!M.hapChung.yukChung.find(t => t.pair.includes('子') && t.pair.includes('午')), '자오충');
ok(!!M.hapChung.samHap.find(t => t.branches.join('') === '亥卯未' && t.huaKey === 'wood'), '해묘미 삼합 목');
ok(!!M.hapChung.samHyeong.find(t => t.branches.join('') === '寅巳申'), '인사신 삼형');

/* 7) 실제 명식 3건 통합 렌더 */
const cases = [
    { label: '1995-05-20 14시 남', args: [1995, 5, 20, 14, 'male', 'solar', false, 'yajasi'] },
    { label: '1988-06-01 23:30 남(야자시)', args: [1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi'] },
    { label: '1971-06-18 시간 모름 여', args: [1971, 6, 18, '', 'female', 'solar', false, 'yajasi'] }
];
cases.forEach(c => {
    const r = ctx.calculateSaju.apply(null, c.args);
    const html = ctx.buildMyeongriDeepReading(r);
    ok(html.length > 1500, `${c.label} 심화 풀이 생성 (${html.length}자)`);
    ok(html.indexOf('타고난 원국 '+(r.hourKnown===false?6:8)+'자의 모습') >= 0 || html.indexOf('원국 '+(r.hourKnown===false?6:8)+'자의 물상') >= 0, `${c.label} 원국 물상 블록`);
    ok(html.indexOf('오행 생극제화') >= 0, `${c.label} 오행 블록`);
    ok(html.indexOf('성향 열 가지(십성) 심화') >= 0 || html.indexOf('십성(十星) 심화') >= 0, `${c.label} 십성 블록`);
    ok(html.indexOf('합·충·형·해·파') >= 0, `${c.label} 합충 블록`);
    ok(html.indexOf('12운성 · 신살') >= 0, `${c.label} 신살 블록`);
    ok(html.indexOf('대운 — 10년의 앞 5년과 뒤 5년') >= 0, `${c.label} 대운 블록`);
    ok(html.indexOf('세운 — 올해의 단기 변화') >= 0, `${c.label} 세운 블록`);
    ok(html.indexOf('undefined') < 0, `${c.label} undefined 없음`);
    ok(html.indexOf('NaN') < 0, `${c.label} NaN 없음`);
    ok((html.match(/<div class="sipseong-detail-item">/g) || []).length >= 8, `${c.label} 해석 항목 8개 이상`);
});

/* 8) 서로 다른 명식은 다른 문장을 낸다 */
const htmlA = ctx.buildMyeongriDeepReading(ctx.calculateSaju(1995, 5, 20, 14, 'male'));
const htmlB = ctx.buildMyeongriDeepReading(ctx.calculateSaju(1988, 6, 1, 23.5, 'male'));
ok(htmlA !== htmlB, '명식별 출력 상이');

/* 9) index.html · script.js 연결 확인 */
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
files.slice(1).forEach(f => {
    ok(indexHtml.indexOf(`src="${f}"`) >= 0, `index.html 로드: ${f}`);
});
ok(indexHtml.indexOf('id="myeongriDeepSection"') >= 0, 'index.html 심화 섹션 존재');
const scriptJs = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
ok(scriptJs.indexOf('renderMyeongriDeep(result)') >= 0, 'script.js 렌더 호출');
ok(scriptJs.indexOf('window.buildMyeongriDeepReading') >= 0, 'script.js 렌더러 참조');

console.log(results.join('\n'));
console.log(`\nPASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
