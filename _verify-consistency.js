/* v8.2 — 3개 표본 × 3회 + 천을귀인 대조·대운/세운 모순 자체 테스트
   1차: 앞뒤 모순 / 2차: 비유·중복·상투어 / 3차: 차별성·경계값·출력 무결성 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js', 'myeongri-sipsung.js',
 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js', 'myeongri-daewunSeun.js',
 'myeongri-myeongri-insight.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));

let pass = 0, fail = 0;
const log = [];
function ok(c, label) { c ? (pass++, log.push('PASS ' + label)) : (fail++, log.push('FAIL ' + label)); }
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sections = h => {
    const out = {};
    String(h).split(/<section class="master-block">/).slice(1).forEach(b => {
        const title = (b.match(/<h4>(.*?)<\/h4>/) || [])[1] || '';
        out[title] = plain(b);
    });
    return out;
};
const yearsIn = (txt, needle) => {
    const out = [];
    String(txt).split(/(?<=[.!?])\s+/).forEach(s => {
        if (s.includes(needle)) (s.match(/(\d{4})년/g) || []).forEach(y => out.push(y));
    });
    return out;
};

const samples = [
    { id: 'A 균형·재물', args: [1970, 6, 5, 10, 'male', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'seoul_gg' }] },
    { id: 'B 충형·편중', args: [1974, 5, 25, 10, 'male', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'seoul_gg' }] },
    { id: 'C 한습·조후', args: [1969, 1, 15, 10, 'female', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'seoul_gg' }] }
];

const built = samples.map(s => {
    const r = ctx.calculateSaju(...s.args);
    const html = ctx.buildMasterReading(r, { year: 2026 });
    const deep = ctx.buildMyeongriDeepReading(r);
    return { ...s, r, html, deep, text: plain(html), sec: sections(html) };
});

/* ── 1차: 앞뒤 모순 ── */
built.forEach(b => {
    const t = b.text;
    ok(!t.includes('undefined') && !t.includes('NaN'), `1차 ${b.id} undefined/NaN 없음`);

    const wealth = Object.entries(b.sec).find(([k]) => k.includes('주요 영역별'))?.[1] || '';
    const up = yearsIn(wealth, '돈이 실제로 남는 해');
    const inc = yearsIn(wealth, '돈이 들어오는 해');
    const loss = yearsIn(wealth, '목돈이 깨지는 해');
    const mixed = yearsIn(wealth, '들어오고 동시에 새는 해');
    const pos = new Set([...up, ...inc]);
    ok(!loss.some(y => pos.has(y)), `1차 ${b.id} 같은 해 이익/손실 동시 분류 없음`);
    ok(!mixed.some(y => loss.includes(y) || up.includes(y) || inc.includes(y)), `1차 ${b.id} 혼합 해 중복 없음`);
    const bothWealth = wealth.includes('재산으로 남는 구조') && wealth.includes('돈이 샙니다');
    ok(!bothWealth, `1차 ${b.id} 재산 남음/샘 무조건 병기 없음`);
    if (wealth.includes('원국에 0자입니다')) {
        ok(!wealth.includes('목돈이 깨지는') && !wealth.includes('큰돈이 들어오는'), `1차 ${b.id} 재성 0자에 목돈/큰돈 전제 없음`);
    }

    const hasOrg = t.includes('조직형');
    const hasIndep = t.includes('전문·독립형');
    ok(!(hasOrg && hasIndep), `1차 ${b.id} 조직형/독립형 동시 단정 없음`);
    if (hasIndep) ok(!t.includes('이직·이동이 강제로 오는'), `1차 ${b.id} 독립형에 이직 강제 문구 없음`);

    const strong = t.includes('신강(身強)') && t.includes('신약(身弱)');
    ok(!strong, `1차 ${b.id} 신강/신약 동시 표기 없음`);
});

/* ── 2차: 비유·중복·상투어 ── */
const banned = ['복이 많', '훌륭한 기운', '긍정적으로 생각', '무엇이든 잘', '좋을 수도 있고 나쁠 수도'];
built.forEach(b => {
    const t = b.text;
    banned.forEach(w => ok(!t.includes(w), `2차 ${b.id} 상투어 금지: ${w}`));
    const wit = (t.match(/비유하자면/g) || []).length;
    ok(wit === 0 && !t.includes('비유'), `2차 ${b.id} 추상 비유 0회 (${wit})`);
    const paras = [...b.html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => plain(m[1]));
    const seen = new Set(); let dup = 0;
    paras.forEach(p => { if (seen.has(p)) dup++; seen.add(p); });
    ok(dup === 0, `2차 ${b.id} 문단 중복 0 (${dup})`);
    const sentSeen = new Set(); let sdup = 0;
    t.split(/(?<=[.!?])\s+/).filter(s => s.length >= 25).forEach(s => {
        if (sentSeen.has(s)) sdup++;
        sentSeen.add(s);
    });
    ok(sdup === 0, `2차 ${b.id} 섹션 내 문장 중복 0 (${sdup})`);
    ok(!t.includes('피붑니다') && !t.includes('귑니다'), `2차 ${b.id} 건강 문장 조사 오류 없음`);

});

/* ── 3차: 차별성·경계값·무결성 ── */
ok(new Set(built.map(b => b.text)).size === 3, '3차 3개 사주 출력 서로 다름');
const sigOf = b => {
    const r = b.r;
    const ganji = r.pillars.map(p => p.gan.name + p.ji.name).join(' ');
    const dw = r.daewoon && r.daewoon.daewoons && r.daewoon.daewoons[0] ? r.daewoon.daewoons[0].startYear : '';
    return `${ganji}|${r.yongshinData.score}|${r.gyeokguk}|${dw}`;
};
ok(new Set(built.map(sigOf)).size === 3, '3차 명식·강약·격국·대운 기산 서로 다름');
const sentSet = b => new Set(b.text.split(/(?<=[.!?])\s+/).filter(s => s.length >= 25 && !s.startsWith('※') && !s.includes('사람의 선택과 환경')));
const sharedAB = [...sentSet(built[0])].filter(s => sentSet(built[1]).has(s));
const sharedTime = sharedAB.filter(s => /2026년|2027년|현재 대운|다음 대운/.test(s));
ok(sharedTime.length === 0, `3차 동일 일간·월지 A-B 현재·세운 문장 공유 없음 (${sharedTime.length})`);
built.forEach(b => {
    ok(b.text.includes('공망은'), `3차 ${b.id} 공망 반영`);
    ok(b.text.includes('원국의 관계는'), `3차 ${b.id} 대운-원국 관계 명시`);
    ok(b.text.length > 2500, `3차 ${b.id} 분량 충분 (${b.text.length})`);
});
built.forEach(b => {
    const dayOh = b.r.dayGan.ohaeng;
    const dayLabel = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' }[dayOh];
    if ((b.r.ohaengCount[dayOh] || 0) >= 2) {
        ok(!new RegExp(dayLabel + '(?:가|이) 약한데').test(b.deep), `3차 ${b.id} 일간 오행 2자 이상인데 약세 단정 없음`);
    }
});

const rSame = ctx.calculateSaju(1960, 7, 11, 10, 'male', 'solar');
ok(ctx.pickSurfaceSipseong(rSame) === ctx.pickInnerSipseong(rSame), '3차 동일 겉/속 샘플 고정');
const sameMaster = plain(ctx.buildMasterReading(rSame, { year: 2026 }));
const sameExpert = plain(ctx.buildExpertReading(rSame));
const sameProfile = plain(ctx.buildCharacterProfile(rSame).html);
ok(sameMaster.includes('천간과 지지 본기 모두 상관') && !sameMaster.includes('속내는 상관 기운'), '3차 동일 겉/속 상세 풀이 대비 문형 제거');
ok(sameMaster.includes('태도와 판단 기준이 한 방향'), '3차 동일 겉/속 일관성 문장');
ok(sameExpert.includes('천간과 지지 본기 모두 상관') && !sameExpert.includes('속에는 상관'), '3차 동일 겉/속 전문 풀이 대비 문형 제거');
ok(sameProfile.includes('천간과 지지 본기 모두 상관') && !sameProfile.includes('그런데 지지에 깔린 것은 상관'), '3차 동일 겉/속 성격 프로필 대비 문형 제거');
const sameLabels = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
ok(sameLabels.every(s => {
    const t = ctx.surfaceInnerText(s, s);
    return t.includes(`모두 ${s} 기운`) && !t.includes('겉으로');
}), '3차 10개 십성 동일값 대비 문형 없음');
ok(built[0].text.includes('겉으로 드러나는 천간의 흐름은') && built[0].text.includes('지지에 깔린 속내는'), '3차 겉/속이 다른 명식은 대비 문형 유지');

const rIp = ctx.calculateSaju(2024, 2, 4, 17 + 35 / 60, 'male', 'solar');
ok(rIp.yearPillar.gan.name === '甲' && rIp.monthPillar.ji.name === '寅', '3차 절입 17:35 甲辰年 丙寅月');
const rUnknown = ctx.calculateSaju(1990, 6, 7, '', 'male', 'solar');
ok(Object.values(rUnknown.ohaengCount).reduce((a, c) => a + c, 0) === 6, '3차 시간 미상 6자');
const unknownText = plain(ctx.buildMasterReading(rUnknown, { year: 2026 }));
ok(!unknownText.includes('총 8자') && !unknownText.includes('원국 8자'), '3차 시간 미상 8자 표기 없음');
ok(unknownText.includes('총 6자'), '3차 시간 미상 총 6자 표기');
const uMasterPrompt = ctx.buildMasterReadingPrompt(rUnknown, { year: 2026 }).payload;
const uSajuPrompt = ctx.buildSajuReadingPrompt(rUnknown, { currentYear: 2026 }).payload;
const uJson = ctx.buildFortuneJSON(rUnknown, {});
ok(!uMasterPrompt.사주팔자.includes('시주') && uMasterPrompt.십성.시간 === '미상' && !uMasterPrompt.십이운성.시지, '3차 시간 미상 상세 프롬프트 가짜 시주 제거');
ok(uMasterPrompt.구조_지장간.length === 3 && !uMasterPrompt.신살.some(s => s.includes('시지')), '3차 시간 미상 지장간·신살 시주 제거');
ok(uSajuPrompt.사주팔자.length === 3 && uSajuPrompt.사주팔자.every(x => x.기둥 !== '시주'), '3차 시간 미상 기본 프롬프트 시주 제거');
ok(uJson.saju.pillars8[3] === '—' && !uJson.saju.pillarsDetail.hour && uJson.sipseong.byPillar.length === 3, '3차 시간 미상 JSON 가짜 시주 제거');
ok(!unknownText.includes('원국 시지') && !unknownText.includes('시지와 충'), '3차 시간 미상 상세 풀이 시지 관계 제거');
ok(unknownText.split(/(?<=[.!?])\s+/).every(s => !s.includes('시지')), '3차 시간 미상 문장 시지 누출 없음');
ok(ctx.buildPromptStructure(rUnknown, 2026).구조_세운.every(f => !f.원국관계.join(' ').includes('시지')), '3차 시간 미상 세운 프롬프트 시지 제거');
const bPrompt = ctx.buildPromptStructure(ctx.calculateSaju(1974, 5, 25, 10, 'male', 'solar'), 2026);
const bText = plain(ctx.buildMasterReading(ctx.calculateSaju(1974, 5, 25, 10, 'male', 'solar'), { year: 2026 }));
ok(bPrompt.구조_세운[0].대운관계.includes('반합'), '3차 세운-현재 대운 반합 반영');
ok(bText.includes('현재 대운') && bText.includes('반합'), '3차 상세 풀이 세운-대운 관계 출력');
const rDst = ctx.calculateSaju(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'seoul_gg' });
ok(rDst.timeMeta.dstApplied && rDst.hourPillar.ji.name === '亥', '3차 1988 DST 亥時 보정');

const prompt = ctx.buildMasterReadingPrompt(built[0].r, { year: 2026 });
ok(prompt.system.includes('재물 판정은') && prompt.system.includes('유머·비유'), '3차 프롬프트 일관성·유머 계약');
ok(prompt.system.includes('공망') && prompt.payload['공망'], '3차 프롬프트 공망 계약');
ok(prompt.payload['구조_지장간'] && prompt.payload['구조_대운'].현재, '3차 프롬프트 구조 페이로드');

/* ── 4차: 천을귀인만세력 대조 + 대운·세운 앞뒤 모순 ── */
const rT = ctx.calculateSaju(1990, 6, 7, 10.5, 'male', 'solar');
ok(rT.wunseongsGeo.length === 4 && rT.wunseongsGeo.join('|') === '목욕|태|장생|제왕', '4차 12운성 거법(각 주 천간 기준)');
ok(rT.naeums.map(x => x.ko).join('|') === '노방토|양류목|금박금|사중토', '4차 60갑자 납음오행');
ok(ctx.naeumOf(0, 0).ko === '해중금' && ctx.naeumOf(2, 6).ko === '천하수', '4차 납음오행 기준 앵커');
ok(rT.daewoon.daewoons.every(d => d.wunseong && d.sinsal && d.naeum), '4차 대운 12운성·12신살·납음');
ok(rT.daewoon.daewoons.every(d => d.years.every(y => y.wunseong && y.sinsal && y.naeum)), '4차 대운 내 세운 12운성·12신살·납음');
const jT = ctx.buildFortuneJSON(rT, {});
ok(jT.daewoon.daewoons[0].wunseong && jT.wunseongGeo.year && jT.naeum.year, '4차 JSON에 거법·납음·대운 운성');
const mhT = ctx.buildManseHTML(rT, { hourKnown: true });
ok(mhT.includes('납음') && mhT.includes('봉 ') && mhT.includes('거 '), '4차 만세력 표에 납음·봉법·거법');
const pT = ctx.buildPromptStructure(rT, 2026);
ok(pT.구조_대운.현재.운성 && pT.구조_세운[0].운성 && pT.구조_세운[0].신살 && pT.구조_세운[0].납음, '4차 프롬프트에 대운·세운 운성·신살·납음');
const f26 = ctx.generateAllFortunes(rT.pillars, rT.dayGanIdx, rT.dayPillar.jiIdx, 1990, 2026, 1, true)[0];
ok(f26.grade === 'hyung' && f26.gradeLabel === '흉(凶)' && f26.wunseong === '절' && f26.sinsal === '장성살' && f26.naeum === '천하수', '4차 2026 세운 운성·신살·납음·판정');
ok(f26.total.includes('판정은 흉(凶)') && !f26.total.includes('이익이 손실보다 큰'), '4차 2026 흉 판정 일관성');
ok(!f26.wealth.includes('혼인') && f26.wealth.includes('손실을 막는'), '4차 2026 세운 재물운 흉 조건');
const f28 = ctx.generateAllFortunes(rT.pillars, rT.dayGanIdx, rT.dayPillar.jiIdx, 1990, 2028, 1, true)[0];
ok(f28.total.includes('申(신)') && f28.total.includes('巳(사)와'), '4차 세운 지지 조사(은/와)');
const dw29 = rT.daewoon.daewoons.find(d => d.startYear <= 2029 && d.endYear >= 2029);
ok(dw29 && !dw29.desc.includes('재산이 쌓이는') && !(dw29.desc.includes('재산이 쌓') && dw29.desc.includes('돈이 새')), '4차 대운 길흉 반대 문장 제거');
ok(rT.daewoon.daewoons.every(d => !(d.desc.includes('수입이 늘고 몸도 편해') && d.desc.includes('손실'))), '4차 대운 긍정·부정 무조건 병기 제거');

/* ── 5차: 사용자 고정 사례 1969-05-02 08:00 여명 — 甲戌/乙亥/丙子 대운 ── */
const rUser = ctx.calculateSaju(1969, 5, 2, 8, 'female', 'solar');
const dwUser = rUser.daewoon.daewoons;
const dwGap = dwUser.find(d => d.ganjiKor === '갑술');
const dwEul = dwUser.find(d => d.ganjiKor === '을해');
const dwByeong = dwUser.find(d => d.ganjiKor === '병자');
ok(dwGap && dwGap.startAge === 51 && dwGap.endAge === 60 && dwGap.startYear === 2019 && dwGap.endYear === 2028, '5차 사용자 사례 甲戌 51~60세 2019~2028');
ok(dwGap && dwGap.desc.includes('이 10년의 판정은 흉(凶)') && !dwGap.desc.includes('성과가 나고'), '5차 甲戌 흉 판정 하나로 확정');
ok(dwEul && dwEul.desc.includes('이 10년의 판정은 평(平)') && !dwEul.desc.includes('좋은 해와 나쁜 해'), '5차 乙亥 평 판정·교차 표현 제거');
ok(dwByeong && dwByeong.desc.includes('이 10년의 판정은 흉(凶)') && !dwByeong.desc.includes('성과가 나고'), '5차 丙子 흉 판정 하나로 확정');
const userMaster = plain(ctx.buildMasterReading(rUser, { year: 2026 }));
ok(!userMaster.includes('좋은 해와 나쁜 해') && !userMaster.includes('용신 목(木)가'), '5차 상세 풀이 교차 표현·조사 오류 제거');

console.log(log.join('\n'));
console.log(`\nPASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
