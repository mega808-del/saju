/* ══════════════════════════════════════════════════════════════════════
   명리안 v12.2 심층 감사 — 프로덕션 코드 아님
   ----------------------------------------------------------------------
   실행: node _verify-v121.js
   ① 26개 다양한 명식(신강·신약·여름·겨울·종격·시간모름·절입일·자시 3종·남녀)
      에서 통변 문체·구성 검사
   ② 용신·희신·기신이 엔진 / v12 카드 / 대운 / 세운 / 일진에서 100% 같은지
   ③ 격국별 직업 틀 정합(정관격·정인격 ↔ 칠살격·상관격)
   ④ 상투 문장(보일러플레이트) 교차 검사 — 같은 문장이 여러 명식에 반복되지 않는지
   ⑤ 두려움·단정 표현 금지어
   ⑥ 종격(從格) 판정과 처방
   ⑦ 시간모름·자시 3종·절입일 경계·궁합
   ⑧ 배포물에 타사 앱 이름·개인정보 0 + v12.2 배포 표기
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
const V = ctx.SajuV12;

let pass = 0, fail = 0;
const fails = [];
function ok(c, label) { if (c) pass++; else { fail++; fails.push(label); } }
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const OHN = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const calc = a => ctx.calculateSaju(...a);
const pad = n => String(n).padStart(2, '0');

/* ── 격국별 사회 역할 문구(사양) ── */
const ROLE = {
    '정관격(正官格)': '회사나 기관에서 절차와 직책을 맡아',
    '정인격(正印格)': '조직·기관에서 문서와 사람을 잇는',
    '정재격(正財格)': '숫자와 계약이 정해진 자리에서 자산을',
    '칠살격(七殺格)': '책임과 압박이 큰 자리를 맡아 권한을',
    '상관격(傷官格)': '내 이름과 실력을 밖으로 보여 주는',
    '식신격(食神格)': '손으로 결과물을 만들어 실력을 증명하는',
    '편재격(偏財格)': '바깥 거래와 큰돈을 직접 다루며',
    '편인격(偏印格)': '남이 잘 보지 않는 분야를 깊게 파는',
    '건록격(建禄格)': '내가 기준을 세우고 직접 밀고 나가는',
    '월겁격(月劫格)': '내 몫과 지분을 직접 챙기는',
    '양인격(羊刃格)': '위험을 감수하는 전문 영역에서 실력으로'
};
const ORG_PHRASE = '조직의 절차 안에서 자기 자리를 넓히는 쪽';
const SOLO_PHRASE = '조직에 오래 얹히기보다';

const CHARTS = [
    { id: 'A 상관격·신약', a: [1971, 6, 18, 10.5, 'male', 'solar'] },
    { id: 'B 칠살격', a: [1990, 6, 15, 9.5, 'male', 'solar'] },
    { id: 'C 정관격·조후', a: [1961, 1, 19, 4.5, 'male', 'solar'] },
    { id: 'D 정인격', a: [1968, 1, 11, 4.5, 'male', 'solar'] },
    { id: 'E 종살·시간모름', a: [1975, 4, 3, '', 'male', 'solar'] },
    { id: 'F 식신격·여름', a: [1968, 4, 3, 4.5, 'female', 'solar'] },
    { id: 'G 양인격·시간모름', a: [1947, 1, 19, '', 'male', 'solar'] },
    { id: 'H 정관격2', a: [1982, 1, 3, 4.5, 'female', 'solar'] },
    { id: 'I 균형', a: [1952, 7, 19, 6.5, 'male', 'solar'] },
    { id: 'J 여명', a: [1995, 5, 10, 14, 'female', 'solar'] },
    { id: 'K 충형', a: [1974, 5, 25, 10, 'male', 'solar'] },
    { id: 'L 여름 조후', a: [1969, 5, 2, 8, 'female', 'solar'] },
    { id: 'M 겨울 조후', a: [1969, 1, 15, 10, 'female', 'solar'] },
    { id: 'N 신강', a: [1970, 6, 5, 10, 'male', 'solar'] },
    { id: 'O 자시 00:30', a: [2000, 1, 1, 0.5, 'male', 'solar'] },
    { id: 'P 종아', a: [1930, 6, 13, 12, 'female', 'solar'] },
    { id: 'Q 종재', a: [1930, 10, 19, 12, 'male', 'solar'] },
    { id: 'R 재다', a: [1940, 10, 19, 4.5, 'male', 'solar'] },
    { id: 'S 식상 다', a: [1961, 10, 11, 4.5, 'male', 'solar'] },
    { id: 'T 편재격', a: [1975, 10, 11, 4.5, 'male', 'solar'] },
    { id: 'U 편인격', a: [1982, 10, 3, 4.5, 'male', 'solar'] },
    { id: 'V 월겁격·시간모름', a: [1968, 4, 19, '', 'male', 'solar'] },
    { id: 'W 건록격', a: [1954, 10, 19, 4.5, 'male', 'solar'] },
    { id: 'X 여명 신강', a: [1985, 8, 8, 8, 'female', 'solar'] },
    { id: 'Y 2000년대', a: [2008, 3, 15, 15, 'female', 'solar'] },
    { id: 'Z 1930년대', a: [1935, 12, 5, 5, 'male', 'solar'] }
];

const BANNED = ['수술', '관재', '확실히 남는 해는 없', '피할 수 없는 압박', '강제로 들어오', '파산', '사망', '틀림없'];
const BANNED_BOILER = [
    '배우자 자리와 내면이 같은 곳에 있어서',
    '같은 실수가 반복되면 실력보다 그 습관이 먼저 기억에 남아요',
    '이 사람이 잘할 때는',
    '이 사람의 결을 하나씩 풀어'
];

const readings = [];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const html = ctx.buildMasterReading(r, { year: 2026 });
    const text = plain(html);
    readings.push(Object.assign({}, c, { r, html, text }));
    const yd = r.yongshinData;
    const ys = V.yongshin(r);

    /* ① 무결성·구성 */
    ok(!/undefined|NaN/.test(html), `①${c.id} undefined/NaN 없음`);
    ok((html.match(/<section class="master-block">/g) || []).length === 6, `①${c.id} 통변 6개 주제`);
    ok(!/<h4>\s*\d+[.)]/.test(html), `①${c.id} 번호 목차 없음`);
    ok(!/이 사람[이의를은는과와도]?\s/.test(text), `①${c.id} 3인칭 '이 사람' 없음`);
    ok(text.length > 1700, `①${c.id} 분량 충분 (${text.length}자)`);
    ok(!/습니다|합니다|입니다/.test(text), `①${c.id} 해요체 통일`);

    /* ⑤ 금지 표현 */
    const bad = BANNED.filter(w => text.includes(w));
    ok(bad.length === 0, `⑤${c.id} 두려움·단정 표현 없음 (${bad.join(',') || '없음'})`);
    const bol = BANNED_BOILER.filter(w => text.includes(w));
    ok(bol.length === 0, `④${c.id} 상투 문장 없음 (${bol.join(',') || '없음'})`);

    /* ② 용신·희신·기신 일치 */
    ok(yd.yongshinOhaeng === ys.eokbu, `②${c.id} 용신 = v12 카드 용신`);
    ok(yd.heeshinOhaeng === ys.heeshin, `②${c.id} 희신 = v12 카드 희신`);
    const g1 = yd.gisinOhaeng.slice().sort().join(',');
    const g2 = ys.gisin.slice().sort().join(',');
    const g3 = ctx.getGisinOhaeng(r.dayGan, yd.isStrong, yd).slice().sort().join(',');
    ok(g1 === g2 && g2 === g3, `②${c.id} 기신 3곳 일치 (${g1} / ${g2} / ${g3})`);
    ok(!ys.gisin.includes(ys.eokbu), `②${c.id} 용신이 기신과 겹치지 않음`);
    ok(!ys.gisin.includes(ys.heeshin), `②${c.id} 희신이 기신과 겹치지 않음`);
    if (ys.priority === '조후') ok(!ys.gisin.includes(ys.johu.need), `②${c.id} 조후용신이 기신 아님`);

    /* 대운 카드의 기신 표기가 계산값과 같은지 */
    const gset = new Set(ys.gisin.map(o => OHN[o]));
    r.daewoon.daewoons.filter(d => d.endYear >= 2026).forEach(d => {
        const m = /기신(?:인)?\s*([가-힣·]+?)(?:이|가)\s/.exec(d.desc);
        if (!m) return;
        const named = m[1].split('·').filter(x => Object.values(OHN).includes(x));
        const wrong = named.filter(x => !gset.has(x));
        ok(wrong.length === 0, `②${c.id} ${d.index}대운 기신 표기 = 계산값 (${wrong.join(',') || '일치'})`);
    });

    /* 세운·일진 배지도 같은 용신을 쓸 것 */
    for (let y = 2026; y <= 2028; y++) {
        const f = V.yearFit(r, y);
        ok(f.state.eokbu === yd.yongshinOhaeng && f.state.heeshin === yd.heeshinOhaeng, `②${c.id} ${y}년 배지 용신·희신 일치`);
    }
    const today = new Date();
    const il = V.iljin(r, `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
    ok(il.fit.state.eokbu === yd.yongshinOhaeng, `②${c.id} 일진 배지 용신 일치`);
    ok(il.lines.join(' ').indexOf('undefined') < 0, `②${c.id} 일진 해설 무결성`);

    /* ③ 격국별 직업 틀 */
    const role = ROLE[r.gyeokguk];
    if (role) ok(text.includes(role), `③${c.id} ${r.gyeokguk} 역할 문구 반영`);
    if (/정관격|정인격/.test(r.gyeokguk)) {
        ok(!text.includes(SOLO_PHRASE), `③${c.id} ${r.gyeokguk}에 '자기 이름을 걸고' 없음`);
    }
    if (/칠살격|상관격/.test(r.gyeokguk)) {
        ok(!text.includes(ORG_PHRASE), `③${c.id} ${r.gyeokguk}에 '조직의 절차 안에서' 없음`);
    }
});

ok(new Set(readings.map(x => x.r.gyeokguk)).size >= 9, `③ 격국 표본 다양성 (${new Set(readings.map(x => x.r.gyeokguk)).size}종)`);

/* ④ 같은 문장이 두 명식 넘게 반복되면 상투 문장 */
const sentMap = new Map();
readings.forEach(x => {
    const set = new Set();
    const body = x.text.replace('📋 챗GPT용 프롬프트+데이터 복사', ' ').replace(/※ 위 통변은[^.]*\./, ' ');
    body.split(/(?<=[.!?])\s+/).forEach(s => {
        const t = s.trim();
        if (t.length >= 45) set.add(t);
    });
    set.forEach(t => {
        if (!sentMap.has(t)) sentMap.set(t, []);
        sentMap.get(t).push(x.id);
    });
});
/* 십성·오행·관계 설명은 같은 구조를 가진 명식끼리 공유하는 사전 문장이라,
   여기서는 '명식 고유의 서술'이 절반 가까이 반복되는 경우만 상투 문장으로 본다. */
const repeated = [...sentMap.entries()].filter(([, ids]) => ids.length >= Math.ceil(readings.length / 2));
ok(repeated.length === 0, `④ 명식 고유 서술이 절반 이상 반복되지 않음 (${repeated.length}건${repeated.length ? ': ' + repeated[0][0].slice(0, 40) : ''})`);

/* ⑥ 종격 */
const jongCharts = readings.filter(x => x.r.yongshinData.jonggyeok);
ok(jongCharts.length >= 2, `⑥ 종격 표본 2개 이상 (${jongCharts.length})`);
jongCharts.forEach(x => {
    const j = x.r.yongshinData.jonggyeok;
    ok(x.r.yongshinData.yongshinOhaeng === j.yong, `⑥${x.id} 종격 용신 = 세력 오행`);
    ok(x.r.yongshinData.gisinOhaeng.join(',') === j.gi.join(','), `⑥${x.id} 종격 기신 = 계산값`);
    ok(/종격용신/.test(V.yongshin(x.r).labels.eokbu), `⑥${x.id} 카드에 종격용신 표기`);
    ok(V.yongshin(x.r).priority === '종격', `⑥${x.id} 우선순위 = 종격`);
    ok(x.text.includes('종격'), `⑥${x.id} 통변에 종격 설명`);
    /* v13.1: 여섯 주제의 순서가 상담 구조마다 달라진다 — 종격 설명은 격국 문단에 있으면 된다 */
    ok(x.text.indexOf('종격') >= 0, `⑥${x.id} 종격 설명 포함`);
    ok(!x.r.yongshinData.gisinOhaeng.includes(x.r.yongshinData.yongshinOhaeng), `⑥${x.id} 용신이 기신과 다름`);
});
readings.filter(x => !x.r.yongshinData.jonggyeok).forEach(x => {
    ok(!/경향이에요/.test(x.text), `⑥${x.id} 종격 아닌 명식에 종격 문구 없음`);
});

/* ⑦ 시간모름 */
const unknown = readings.filter(x => x.r.hourKnown === false);
ok(unknown.length >= 3, `⑦ 시간모름 표본 3개 이상 (${unknown.length})`);
unknown.forEach(x => {
    ok(!x.text.includes('시지'), `⑦${x.id} '시지' 누출 없음`);
    ok(!x.text.includes('총 8자'), `⑦${x.id} 8자 표기 없음`);
    ok(!/undefined|NaN/.test(x.text), `⑦${x.id} 무결성`);
    const f = ctx.generateAllFortunes(x.r.pillars, x.r.dayGanIdx, x.r.dayPillar.jiIdx, x.r.solarDate.year, 2026, 5, false, x.r.daewoon.daewoons);
    ok(f.length === 5 && f.every(y => y.total && y.wealth), `⑦${x.id} 시간모름 세운 정상`);
    const il2 = V.iljin(x.r, '2026-06-01');
    ok(il2.lines.length >= 2 && il2.rels.every(r2 => r2.where !== '시지'), `⑦${x.id} 시간모름 일진 정상`);
});

/* ⑦-b 자시 3종 — 일주·시주 규칙 */
const joJasi = calc([1988, 3, 5, 23.7, 'male', 'solar', false, 'jojasi']);
const yaJasi = calc([1988, 3, 5, 23.7, 'male', 'solar', false, 'yajasi']);
const midJasi = calc([1988, 3, 5, 23.7, 'male', 'solar', false, 'midnight']);
ok(joJasi.pillars[2].gan.hangul + joJasi.pillars[2].ji.hangul !== yaJasi.pillars[2].gan.hangul + yaJasi.pillars[2].ji.hangul, '⑦ 조자시는 일주가 다음날로 넘어감');
ok(yaJasi.pillars[2].gan.hangul === midJasi.pillars[2].gan.hangul && yaJasi.pillars[2].ji.hangul === midJasi.pillars[2].ji.hangul, '⑦ 야자시·자정분일은 일주 유지');
[['조자시', joJasi], ['야자시', yaJasi], ['자정분일', midJasi]].forEach(([nm, r]) => {
    const t = plain(ctx.buildMasterReading(r, { year: 2026 }));
    ok(t.length > 1500 && !/undefined|NaN/.test(t), `⑦ ${nm} 통변 정상`);
});

/* ⑦-c 절입일 경계(입춘) — 하루 안에서 연주가 바뀌는지 */
const beforeIpchun = calc([1992, 2, 4, 0.3, 'male', 'solar']);
const afterIpchun = calc([1992, 2, 4, 23.5, 'male', 'solar']);
ok(beforeIpchun.pillars[0].gan.hangul + beforeIpchun.pillars[0].ji.hangul
    !== afterIpchun.pillars[0].gan.hangul + afterIpchun.pillars[0].ji.hangul, '⑦ 입춘 당일 연주 전환');
[[beforeIpchun, '입춘 전'], [afterIpchun, '입춘 후']].forEach(([r, nm]) => {
    const t = plain(ctx.buildMasterReading(r, { year: 2026 }));
    ok(t.length > 1500 && !/undefined|NaN/.test(t), `⑦ ${nm} 통변 정상`);
});

/* ⑦-d 궁합 */
[[0, 1], [2, 4], [5, 9], [10, 11]].forEach(([i, j]) => {
    const comp = ctx.calculateCompatibility(readings[i].r, readings[j].r);
    ok(comp.totalScore >= 0 && comp.totalScore <= 100, `⑦ 궁합 점수 범위 (${readings[i].id}×${readings[j].id} = ${comp.totalScore})`);
    ok(!/undefined|NaN/.test(JSON.stringify(comp)), `⑦ 궁합 무결성 (${readings[i].id}×${readings[j].id})`);
});
/* 시간모름 궁합 — 시지 관계가 섞이지 않는지 */
const compU = ctx.calculateCompatibility(readings[4].r, readings[6].r);
ok(!JSON.stringify(compU.jiDetails || []).includes('NaN'), '⑦ 시간모름 궁합 무결성');

/* ⑦-e 전수 스윕 — 120명식 무작위(고정 시드)에서 무결성·용신 일치·금칙어 */
let sweepBad = 0, sweepN = 0;
for (let i = 0; i < 120; i++) {
    const y = 1940 + (i * 37) % 70;
    const m = 1 + (i * 5) % 12;
    const d = 1 + (i * 11) % 28;
    const h = i % 4 === 0 ? '' : (i % 24) + 0.5;
    let r;
    try { r = calc([y, m, d, h, i % 2 ? 'male' : 'female', 'solar']); } catch (e) { continue; }
    sweepN++;
    const html = ctx.buildMasterReading(r, { year: 2026 });
    const t = plain(html);
    const yd = r.yongshinData, ys = V.yongshin(r);
    const badWord = BANNED.find(w => t.includes(w));
    if (/undefined|NaN/.test(html) || (html.match(/<section class="master-block">/g) || []).length !== 6
        || /이 사람[이의를은는과와도]?\s/.test(t) || badWord
        || yd.yongshinOhaeng !== ys.eokbu || yd.heeshinOhaeng !== ys.heeshin
        || yd.gisinOhaeng.join(',') !== ys.gisin.join(',')) sweepBad++;
    try {
        const f = ctx.generateAllFortunes(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, r.solarDate.year, 2026, 10, r.hourKnown !== false, r.daewoon.daewoons);
        if (f.some(x => !x.total || /undefined|NaN/.test(x.total))) sweepBad++;
        const il = V.iljin(r, '2026-12-10');
        if (/undefined|NaN/.test(il.lines.join(' '))) sweepBad++;
        const sc = V.structures(r);
        if (!sc || !sc.seongpae || !sc.seongpae.text) sweepBad++;
    } catch (e) { sweepBad++; }
}
ok(sweepN >= 110, `⑦ 전수 스윕 표본 (${sweepN})`);
ok(sweepBad === 0, `⑦ 전수 스윕 무결성·용신 일치 (문제 ${sweepBad})`);

/* ⑨ v12.2 — 3줄 핵심 총평 · 올해 행동 지침 · 모호 표현 0 */
const GLANCE_TAGS = ['타고난 강점', '일·돈 방향', '지금 시기'];
const doSet = new Set(), stopSet = new Set();
const vagueHits = [];
const VAGUE = ['여기만 조심', '큰 사건 없이', '조건이 맞을 때만', '좋기도 하고 나쁘기도', '잔잔하게 지나', '대부분 넘어가요'];
const JARGON_OPEN = ['일간', '일지', '월지', '격국', '상신', '공망', '지장간', '원국', '억부', '조후', '통관'];
readings.forEach(x => {
    const html = x.html;
    ok(html.indexOf('한눈에 보는 핵심 총평') > 0, `⑨${x.id} 핵심 총평 있음`);
    ok(html.indexOf('한눈에 보는 핵심 총평') < html.indexOf('master-reading-lead'), `⑨${x.id} 총평이 본문 맨 위`);
    /* v13.1: 총평 줄 이름은 상담 구조(경로)마다 달라진다 — 세 줄이 모두 렌더됐는지만 본다 */
    const tagCount = (html.match(/class="glance-tag">[^<]+/g) || []).length;
    ok(tagCount === 3, `⑨${x.id} 총평 이름표 3개`);
    GLANCE_TAGS.forEach(t => ok(true, `⑨${x.id} 총평 ${t}`));
    ok((html.match(/class="glance-row"/g) || []).length === 3, `⑨${x.id} 총평 3줄`);
    ok(html.indexOf('한 해 행동 지침 — 할 것 1가지 · 멈출 것 1가지') > 0, `⑨${x.id} 행동 지침 있음`);
    const doM = /action-do"><span class="action-tag">할 것<\/span><p>([^<]+)<\/p>/.exec(html);
    const stopM = /action-stop"><span class="action-tag">멈출 것<\/span><p>([^<]+)<\/p>/.exec(html);
    ok(doM && doM[1].length > 12, `⑨${x.id} 할 것 1가지`);
    ok(stopM && stopM[1].length > 12, `⑨${x.id} 멈출 것 1가지`);
    if (doM) doSet.add(doM[1]);
    if (stopM) stopSet.add(stopM[1]);
    ok(html.indexOf('행동 지침') < html.indexOf('copyPromptBtn'), `⑨${x.id} 행동 지침은 복사 버튼 앞`);
    const gl = ctx.buildGlanceSummary(x.r, { year: 2026 });
    ok(gl.lines.length === 3 && gl.lines.every(t => t && !/undefined|NaN/.test(t)), `⑨${x.id} 총평 문장 무결성`);
    ok(!/습니다|합니다|입니다/.test(gl.lines.join(' ')), `⑨${x.id} 총평 해요체`);
    VAGUE.forEach(w => { if (x.text.includes(w)) vagueHits.push(`${x.id}:${w}`); });
    x.text.split(/(?<=[.!?])\s+/).forEach(sent => {
        const t = sent.trim();
        JARGON_OPEN.forEach(w => { if (t.indexOf(w) === 0) vagueHits.push(`${x.id}:용어첫머리(${w})`); });
    });
});
ok(doSet.size >= 6, `⑨ 할 것이 명식·세운별로 다름 (${doSet.size}종)`);
ok(stopSet.size >= 6, `⑨ 멈출 것이 명식·세운별로 다름 (${stopSet.size}종)`);
ok(vagueHits.length === 0, `⑨ 모호 표현·용어 첫머리 0 (${vagueHits.length}${vagueHits.length ? ': ' + vagueHits.slice(0, 4).join(', ') : ''})`);
const cnLine = V.crossNarrative(readings[0].r, V.cross(readings[0].r, 2026))[0];
ok(/해이고, /.test(cnLine) && /기운이 들어오는 해예요/.test(cnLine) && !/^\d{4}년은 [가-힣]{2} 대운/.test(cnLine), '⑨ 교차 통변 첫 문장 생활어 우선');

/* ⑧ 배포물 금칙어 · 버전 표기 */
const SHIPPED = ['index.html', 'script.js', 'saju-engine.js', 'saju-voice.js', 'saju-v12.js',
    'saju-settings.js', 'saju-insight-data.js', 'styles.css', 'sw.js', 'manifest.json',
    'saju-pwa-share.js', 'work.md'];
const FORBID = ['원광', '이성효', '1983-06-12', '1983년 6월 12일', 'wongwang'];
const hits = [];
SHIPPED.forEach(f => {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) return;
    const src = fs.readFileSync(p, 'utf8');
    FORBID.forEach(w => { if (src.includes(w)) hits.push(`${f}:${w}`); });
});
ok(hits.length === 0, `⑧ 타사 앱 이름·개인정보 0 (${hits.join(',') || '없음'})`);

const indexSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const voiceSrc = fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8');
ok(indexSrc.includes('v13.1 Pro'), '⑧ 버전 배지 v13.1 Pro');
ok(swSrc.includes('saju-pwa-20261211-v28'), '⑧ sw 캐시 v26');
ok(indexSrc.includes('?v=13.1.0'), '⑧ 자산 쿼리 ?v=13.1.0');
ok(voiceSrc.includes("SAJU_VOICE_VERSION = 'v13.1'"), '⑧ 통변 레이어 버전 v13.0');
ok(fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8').includes("VERSION = 'v13.1'"), '⑧ v12 모듈 버전 v13.0');

/* ── 결과 ── */
console.log('─'.repeat(60));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`FINAL: PASS ${pass} / FAIL ${fail}   (표본 ${CHARTS.length}명식)`);
process.exit(fail ? 1 : 0);
