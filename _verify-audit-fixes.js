/* v11.6 검증 — 감사 확정 오류 A1~A9 · 해석 모순 B1~B14 직접 검사
   사용: node _verify-audit-fixes.js
   전제: 개인정보 0건(모든 표본은 임의 날짜) */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['vendor-kor-lunar.min.js', 'vendor-lunar-adapter.js', 'saju-engine.js', 'saju-insight-data.js',
 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js', 'myeongri-sipsung.js', 'myeongri-janggan.js',
 'myeongri-hapChung.js', 'myeongri-sinsal.js', 'myeongri-daewunSeun.js',
 'myeongri-myeongri-insight.js', 'saju-voice.js'].forEach(f =>
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));

const X = expr => vm.runInContext(expr, ctx);
const calc = (...a) => ctx.calculateSaju(...a);
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const scriptSrc = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const indexSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const engineSrc = fs.readFileSync(path.join(root, 'saju-engine.js'), 'utf8');

let pass = 0, fail = 0;
const logs = [];
function ok(c, label) { c ? (pass++, logs.push('PASS ' + label)) : (fail++, logs.push('FAIL ' + label)); }

/* ══════════ A1. 85세 이상 현재 대운 ══════════ */
const r87 = calc(1940, 5, 5, 10, 'male');
ok(r87.daewoon.daewoons.length === 10, `A1 대운 10구간(100년) 생성 (${r87.daewoon.daewoons.length})`);
ok(r87.daewoon.daewoons.some(d => d.isCurrent), 'A1 87세 명식에 현재 대운 존재');
const t87 = plain(ctx.buildMasterReading(r87, { year: 2026 }));
ok(!t87.includes('아직 첫 대운이 시작되기'), 'A1 87세에 "아직 첫 대운" 문장 없음');
ok(t87.includes('이 10년은') || t87.includes('이 대운은'), 'A1 87세 현재 대운 문장 표시');
const r127 = calc(1900, 1, 1, 12, 'male');
ok(!r127.daewoon.daewoons.some(d => d.isCurrent), 'A1 100세 초과는 현재 대운 없음');
const t127 = plain(ctx.buildMasterReading(r127, { year: 2026 }));
ok(t127.includes('주요 대운 흐름은 지나갔고'), 'A1 100세 초과는 "대운 흐름을 지나" 안내');
ok(!t127.includes('아직 첫 대운이 시작되기'), 'A1 100세 초과에 "아직 첫 대운" 없음');
const tFut = plain(ctx.buildMasterReading(calc(2040, 5, 5, 12, 'male'), { year: 2026 }));
ok(tFut.includes('아직 태어나기 전 해'), 'A1 미래 출생일은 출생 전 안내');

/* ══════════ A2. 대운 연도 · isCurrent 일치 ══════════ */
const my = X('getMyeongriYear()');
const rA2 = calc(1969, 5, 2, 8, 'female');
ok(rA2.daewoon.daewoons.every(d => d.isCurrent === (my >= d.startYear && my <= d.endYear)), 'A2 isCurrent = 표의 시작~끝 연도');
ok(rA2.daewoon.daewoons.every(d => d.startDate.getFullYear() === d.startYear && d.endDate.getFullYear() === d.endYear + 1), 'A2 시작일·종료일이 표 연도와 일치');
ok(rA2.daewoon.daewoons.filter(d => d.isCurrent).length === 1, 'A2 현재 대운은 정확히 1개');
ctx.__a2 = rA2;
const cdwIdx = X(`currentDaewoonForYear(__a2.daewoon.daewoons, ${my}).index`);
const curA2 = rA2.daewoon.daewoons.find(d => d.isCurrent);
ok(curA2 && cdwIdx === curA2.index, 'A2 currentDaewoonForYear = 표 강조 카드');
const manseA2 = ctx.buildManseHTML(rA2, { hourKnown: true });
ok(curA2 && manseA2.includes(`지금은 ${curA2.ganjiKor} 10년 흐름(대운)`), 'A2 만세력 표의 현재 대운 표기 일치');
ok(curA2 && curA2.desc.includes(`${curA2.startYear}~${curA2.endYear}년`), 'A2 통변 대운 카드 연도 일치');

/* ══════════ A3. 시간 모름 시 12운성·12신살 시주 카드 제거 (UI) ══════════ */
const a3guards = (scriptSrc.match(/if \(i === 3 && !hourKnown\) return;/g) || []).length;
ok(a3guards >= 2, `A3 12운성·12신살 카드 시주 제외 가드 (${a3guards}곳)`);
ok(scriptSrc.includes('i === 3 && !hourKnown) ? txt'), 'A4 withTail 시주 꼬리 가드');

/* ══════════ A4. 시간 모름 가짜 子시 제거 (엔진) ══════════ */
const rU = calc(1990, 1, 1, '', 'male');
ctx.__u = rU;
ok(rU.hourKnown === false && rU.pillars[3].ji.name === '子', 'A4 기준: 시간 모름이면 내부 시주는 子시(가짜)');
ok(X('getRootInfo(__u).hits.every(h => h.pos !== "시지")'), 'A4 getRootInfo 시지 제외');
ok(X('analyzeSinsal(__u).all.every(s => !s.where.some(w => w.startsWith("시")))'), 'A4 analyzeSinsal 시지 제외');
const joU = JSON.parse(X('JSON.stringify(getJohu(__u))'));
if (joU.need) {
    const expGan = rU.pillars.slice(0, 3).filter(p => p.gan.ohaeng === joU.need).length;
    const expJi = rU.pillars.slice(0, 3).filter(p => p.ji.ohaeng === joU.need).length;
    ok(joU.ganCnt === expGan && joU.jiCnt === expJi, 'A4 getJohu 3주만 계산');
} else {
    ok(true, 'A4 getJohu 3주만 계산 (조후 불필요 월)');
}
const rK = calc(1990, 1, 1, 12, 'male');
ctx.__p1 = rU.pillars.slice(0, 3); ctx.__p2 = rK.pillars;
ok(ctx.calculateCompatibility(rU, rK).jiRelationScore === X('calculateJiCompat(__p1, __p2)'), 'A4 궁합 지지 관계에서 가짜 시주 제외');
const promptU = ctx.buildMasterReadingPrompt(rU, { year: 2026 }).payload;
ok(!promptU.사주팔자.includes('시주') && !promptU.십이운성.시지, 'A4 복사 프롬프트에 가짜 시주 없음');

/* ══════════ A5. 미래 대운 카드 ══════════ */
const rF = calc(2010, 4, 5, 14, 'female');
const fut = rF.daewoon.daewoons.find(d => d.startYear > my);
ok(fut && fut.desc.includes('년 뒤에 시작해요'), `A5 미래 대운 "N년 뒤에 시작" (${fut ? fut.startYear - my + '년' : '없음'})`);
ok(fut && !fut.desc.includes('년 남았어요'), 'A5 미래 대운에 "N년 남았어요" 없음');

/* ══════════ A6. 시간 입력 도중 TypeError ══════════ */
ok(scriptSrc.includes('if (d1) selectedHour = String((parseInt(d1[1]'), 'A6 본인 시간 미완성 입력 가드');
ok(scriptSrc.includes('if (d2) selectedHour2 = String((parseInt(d2[1]'), 'A6 상대방 시간 미완성 입력 가드');

/* ══════════ A7. 절입일 diffDays === 0 ══════════ */
const zero = calc(2024, 2, 4, 20, 'female');
ok(zero.daewoon.diffDays === 0 && zero.daewoon.startAge === 1, 'A7 절입 당일 0일 · 최소 1세');
ok(ctx.buildManseHTML(zero, { hourKnown: true }).includes('0일을 3으로 나눠'), 'A7 만세력 표에 0일 ÷ 3 표기');
ok(engineSrc.includes("typeof dw.diffDays === 'number'"), 'A7 엔진 0을 유효값으로 처리');
ok(scriptSrc.includes("typeof daewoon.diffDays === 'number'"), 'A7 결과 대운 설명 0을 유효값으로 처리');

/* ══════════ A8. 자정분일 안내 문구 ══════════ */
ok(indexSrc.includes('자정분일: 보정 시각(진태양시) 자정에 일주가 바뀝니다'), 'A8 자정분일 안내 = 보정 시각 자정');

/* ══════════ A9. 저장 기록 시간 모름 복원 ══════════ */
ok(scriptSrc.includes('if (ucb) ucb.checked = true;') && scriptSrc.includes("if (ti) { ti.value = ''; ti.disabled = true; }"), 'A9 본인 시간 모름 복원');
ok(scriptSrc.includes('if (ucb2) ucb2.checked = true;') && scriptSrc.includes("if (ti2) { ti2.value = ''; ti2.disabled = true; }"), 'A9 상대방 시간 모름 복원');

/* ══════════ B1/B2. 신약·희신 최다 오행 서술 ══════════ */
const tSupport = plain(ctx.buildMasterReading(rU, { year: 2026 }));      // 火 3자 = 희신, 신약
ok(rU.yongshinData.isStrong === false && rU.yongshinData.dominantOhaeng === rU.yongshinData.heeshinOhaeng, 'B1 기준: 신약 · 최다 오행 = 희신');
ok(!tSupport.includes('넘치는'), 'B1 신약·희신 최다에 "넘치는" 배출 조언 없음');
ok(tSupport.includes('받쳐 주는 기운'), 'B1 받쳐 주는 기운으로 서술');
const tThin = plain(ctx.buildMasterReading(calc(1952, 7, 19, 6.5, 'male'), { year: 2026 }));  // 木 2자 = 용신, 신약
ok(!tThin.includes('넘치는') && tThin.includes('받쳐 주는 기운'), 'B2 2자 최다 오행에 배출 조언 없음');
const tExcess = plain(ctx.buildMasterReading(rF, { year: 2026 }));      // 金 3자 = 기신, 신약
ok(rF.yongshinData.dominantOhaeng === 'metal' && !rF.yongshinData.isStrong, 'B2 기준: 3자 최다 = 기신');
ok(tExcess.includes('넘치는'), 'B2 실제 과다(3자·기신)는 배출 조언 유지');

/* ══════════ B3. 십성 카드 건강 문구 복붙 ══════════ */
const sipCard = ctx.buildSipseongReading(rF, '정관');
const warn = sipCard && sipCard.items.find(i => i.label.includes('주의'));
ok(warn && !/간과 담|심장과 혈관|위와 비장|폐와 기관지|신장과 방광/.test(warn.text), 'B3 십성 카드에 일간 장부 경고 복붙 없음');
ok(warn && warn.text.endsWith('가장 큰 걸림돌이에요.'), 'B3 주의 문장은 십성 고유 caution만');

/* ══════════ B4. 대운 관계 문장 주어 ══════════ */
const curA4 = rA2.daewoon.daewoons.find(d => d.endYear >= my);
ok(curA4 && /(원국|사주)[에과와]? ?(맺는|만나는|거는|닿는)/.test(curA4.desc), 'B4 대운 설명 = "10년 글자와 사주 글자의 관계"');
ok(curA4 && !curA4.desc.includes('세운과 원국의 관계는'), 'B4 대운 설명에 세운 주어 없음');

/* ══════════ B5. 같은 십성 두 궁위 반복 ══════════ */
const deepF = ctx.buildMyeongriDeepReading(rF);
ok(deepF.includes('같은 직책·절차형(정관)') || deepF.includes('같은 정관 기운이'), 'B5 같은 십성 두 궁위는 다른 문장으로 설명');
const deepU = ctx.buildMyeongriDeepReading(rU);
ok(!/undefined|NaN/.test(deepU), 'B5 명리 심화 무결성');

/* ══════════ B6. 나이 기준 통일 ══════════ */
const rB6 = calc(1970, 3, 3, 12, 'male');
const calYear = new Date().getFullYear();
const tB6 = plain(ctx.buildMasterReading(rB6, { year: 2026 }));
ok(tB6.includes(`지금은 ${calYear - 1970 + 1}세(${calYear}년 기준)`), 'B6 통변 나이 = 프로필 카드와 같은 달력연도 세는나이');

/* ══════════ B7/B8. 복사 프롬프트 데이터 ══════════ */
const rB7 = calc(2026, 3, 3, 10, 'male');
const prB7 = ctx.buildMasterReadingPrompt(rB7, { year: 2026 }).payload;
const dwB7 = rB7.daewoon.daewoons[0];
ok(dwB7.startAgeLabel.includes('.') && prB7.대운[0].기간.includes(`한국나이 ${dwB7.startAgeLabel}~${dwB7.endAge}세`), `B7 첫 대운 소수 나이 복사 (${prB7.대운[0].기간})`);
ok(prB7.자시규칙 && prB7.자시규칙.includes('조자시'), 'B8 복사 데이터에 자시규칙(조자시)');
const prY = ctx.buildMasterReadingPrompt(calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi'), { year: 2026 }).payload;
ok(prY.자시규칙.includes('야자시'), 'B8 야자시 선택이 복사 데이터에 반영');

/* ══════════ B9. 양인격은 양간만 ══════════ */
const rYang = calc(1980, 12, 15, 12, 'male');
ok(rYang.gyeokguk === '양인격(羊刃格)', `B9 양간(壬) 겁재 월령 = 양인격 (${rYang.gyeokguk})`);
ok(rYang.gyeokgukDesc.length > 0, 'B9 양인격 해설 유지');
const rYin = calc(1980, 9, 5, 12, 'male');
ok(rYin.gyeokguk === '월겁격(月劫格)', `B9 음간(辛) 겁재 월령 = 월겁격 (${rYin.gyeokguk})`);
ok(rYin.gyeokgukDesc.includes('겁재'), 'B9 월겁격 해설 제공');
ok((ctx.warmGyeokgukDesc(rYin.gyeokguk) || rYin.gyeokgukDesc).length > 0, 'B9 월겁격 해설(통변 레이어)');

/* ══════════ B12/B13. 음력 범위 · 미래 날짜 안내 ══════════ */
ok(scriptSrc.includes("reason: 'lunar-range'") && scriptSrc.includes('2050년생까지'), 'B12 음력 2051년 이후 안내');
ok(scriptSrc.includes("reason: 'future-date'") && scriptSrc.includes('아직 오지 않은 날짜'), 'B13 미래 생년월일 안내');

/* ══════════ B14. 문서·주석 오타 ══════════ */
const workSrc = fs.readFileSync(path.join(root, 'work.md'), 'utf8');
ok(workSrc.includes('시간 미상 癸卯일') && !workSrc.includes('시간 미상 1990-06-07'), 'B14 work.md 날짜 표기 = 癸卯일');
ok(engineSrc.includes('2024 입춘=2/4 17:27 KST'), 'B14 엔진 주석 2024 입춘 17:27');

/* ══════════ 회귀: v11.1 만세력 배열 · v11.5 표 레이아웃 ══════════ */
const anchor = calc(1990, 5, 20, 10, 'male');
ok(anchor.daewoon.daewoons[0].startYear === 1990 + anchor.daewoon.startAge - 1, 'v11.1 대운 시작연도 = 출생연도+대운수-1');
const oldManse = ctx.buildManseHTML(anchor, { hourKnown: true });
ok((oldManse.match(/class="wun-line"/g) || []).length === 8, 'v11.5 12운성 봉·거 두 줄 8줄 유지');

console.log(logs.join('\n'));
console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
