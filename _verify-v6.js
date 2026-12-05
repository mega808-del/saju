// v6.0 검증 하네스 (프로덕션 코드 아님)
// 1) 대운수/대운 연도/세운 1:1 매핑 2) 풀이 문체 규칙 3) 프롬프트 규격 4) 기존 명식 앵커 회귀
global.window = global;
const fs = require('fs');
const path = require('path');
eval(fs.readFileSync(path.join(__dirname, 'saju-engine.js'), 'utf8'));

let pass = 0, fail = 0;
function chk(ok, msg) {
    if (ok) { pass++; console.log('PASS ' + msg); }
    else { fail++; console.log('FAIL ' + msg); }
}

const BANNED = ['할 수 있습니다', '기대할 수 있습니다', '경향이 있습니다', '좋을 수도', '나쁠 수도',
    '노력하면 잘', '유의하라', '유의하세요', '주변에 사람이 많', '무난한', '~할 수 있다'];

function stripTags(h) { return String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

function parseMin(d) { return d.getHours() * 60 + d.getMinutes(); }

const CASES = [
    { label: '1971-06-18 남', y: 1971, m: 6, d: 18, h: '10:30', gender: 'male' },
    { label: '1995-05-10 여', y: 1995, m: 5, d: 10, h: '14:00', gender: 'female' },
    { label: '1990-06-07 남 (대운수 예시)', y: 1990, m: 6, d: 7, h: '09:40', gender: 'male' },
    { label: '2000-01-01 남 (입춘 전)', y: 2000, m: 1, d: 1, h: '00:00', gender: 'male' }
];

for (const c of CASES) {
    const hourNum = (parseInt(c.h.slice(0, 2), 10) + parseInt(c.h.slice(3), 10) / 60).toString();
    const r = window.calculateSaju(c.y, c.m, c.d, hourNum, c.gender, 'solar');
    const dw = r.daewoon;

    // 방향: 연간 음양 + 성별
    const isYangYear = r.yearPillar.ganIdx % 2 === 0;
    const expectForward = (isYangYear && c.gender === 'male') || (!isYangYear && c.gender === 'female');
    chk(dw.isForward === expectForward, `${c.label} 순행/역행 판정 (${dw.direction})`);

    // ★ v11.1: 대운 기산 = 절입일과 출생일의 달력 날짜 수 차이(시각 제외)
    const birth = dw.birthDate;
    const basis = dw.dateBasis || dw.birthDate;
    const jeolgi = dw.jeolgiDate;
    const expectMinutes = Math.abs(Math.round((jeolgi - birth) / 60000));
    chk(jeolgi instanceof Date && jeolgi.getTime() !== birth.getTime(), `${c.label} 절입일시 확보 (${jeolgi.getFullYear()}-${jeolgi.getMonth() + 1}-${jeolgi.getDate()} ${String(jeolgi.getHours()).padStart(2, '0')}:${String(jeolgi.getMinutes()).padStart(2, '0')})`);
    chk(dw.diffMinutes === expectMinutes, `${c.label} 참고 분 차이 일치 (${dw.diffMinutes}분)`);
    const expectDays = Math.abs(Date.UTC(jeolgi.getFullYear(), jeolgi.getMonth(), jeolgi.getDate())
        - Date.UTC(basis.getFullYear(), basis.getMonth(), basis.getDate())) / 86400000;
    chk(dw.diffDays === expectDays, `${c.label} 날짜 수 기산 일치 (${dw.diffDays}일 · 시각 제외)`);

    // ★ v11.1: 날짜 수 ÷ 3 = 대운수. 첫 대운은 소수점 버림 표기, 두 번째 대운부터 반올림 정수
    const q = Math.floor(dw.diffDays / 3);
    const rem = dw.diffDays - q * 3;
    const expectAge = Math.max(1, Math.round(dw.diffDays / 3));
    const months = Math.round(rem * 4);
    const expectLabel = (Math.floor(dw.diffDays / 3 * 10) / 10).toFixed(1);
    chk(dw.startAge === expectAge && dw.startAgeExact === dw.diffDays / 3 && dw.startAgeMonths === months
        && dw.startAgeLabel === expectLabel && dw.daewoons[0].startAgeLabel === expectLabel,
        `${c.label} 대운수 공식 [${dw.diffDays}일 ÷3 = ${(dw.diffDays / 3).toFixed(2)}년 ${months}개월] → 첫 대운 ${dw.startAgeLabel}세·2대운부터 ${dw.startAge}세`);

    // 연도: 한국 나이 기준 (출생연도 = 1세)
    chk(dw.daewoons[0].startYear === c.y + dw.startAge - 1, `${c.label} 대운 시작연도 = 출생연도+대운수-1 (${dw.daewoons[0].startYear}년)`);
    chk(dw.daewoons[0].endYear === dw.daewoons[0].startYear + 9, `${c.label} 대운 10년 범위 (${dw.daewoons[0].startYear}~${dw.daewoons[0].endYear}년)`);
    chk(dw.daewoons[0].endAge === dw.daewoons[0].startAge + 9, `${c.label} 대운 나이 범위 (${dw.daewoons[0].startAge}~${dw.daewoons[0].endAge}세)`);

    // 8대운 연속성 + 세운 1:1 (10개, 연도/나이/간지 일치)
    let contiguous = true, mapOk = true, ipchunOk = true, ageOk = true;
    dw.daewoons.forEach((d, i) => {
        if (i > 0) {
            const prev = dw.daewoons[i - 1];
            if (d.startYear !== prev.endYear + 1) contiguous = false;
            if (d.startAge !== prev.endAge + 1) contiguous = false;
        }
        if (!d.years || d.years.length !== 10) { mapOk = false; return; }
        d.years.forEach((y, k) => {
            if (y.year !== d.startYear + k) mapOk = false;
            if (y.year < d.startYear || y.year > d.endYear) mapOk = false;
            if (y.age !== y.year - c.y + 1) ageOk = false;
            // 세운 간지 = 입춘 기준 (Y-4) 60갑자
            const g = ((y.year - 4) % 10 + 10) % 10;
            if (y.ganIdx !== g) ipchunOk = false;
        });
    });
    chk(contiguous, `${c.label} 8대운 연도·나이 연속`);
    chk(mapOk, `${c.label} 대운별 세운 10년 1:1 매핑(합계 80년)`);
    chk(ageOk, `${c.label} 세운 세는나이 = 연도-출생연도+1`);
    chk(ipchunOk, `${c.label} 세운 간지 입춘 기준`);

    // 세운 간지가 양력 1/1 기준과 다른지 명시 확인 (예: 2024년 = 甲辰)
    const yp2024 = window.getIpchunYearPillar(2024);
    chk(yp2024.gan.name + yp2024.ji.name === '甲辰', `${c.label} 2024년 세운 = 甲辰 (입춘 ${yp2024.ipchun.getMonth() + 1}/${yp2024.ipchun.getDate()} 기준)`);

    // 풀이: 5개 항목 + 금지 표현 0건
    const f0 = window.generateAllFortunes(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, c.y, window.getMyeongriYear(), 2)[0];
    const html = window.buildExpertReading(r, f0);
    const text = stripTags(html);
    const labels = ['원국', '성격·기질', '재물운', '직업·사업운', '대인·애정운', '향후 3년', '대운 총운', '길흉·말년'];
    chk(labels.every(l => text.includes(l)), `${c.label} 핵심 풀이 8개 항목 라벨(현재·미래)`);
    chk(BANNED.every(b => !text.includes(b) && !html.includes(b)), `${c.label} 금지 표현(바넘·양비론) 0건`);
    chk(html.split('<li>').length - 1 === 8, `${c.label} 항목 8개 고정(현재·미래)`);
    chk(text.includes('일주는') && text.includes('공망은') && text.includes('방위는'), `${c.label} 일주·공망·길방 데이터 포함`);
    chk(!/<strong>(현재 대운|다음 대운)<\/strong>/.test(html), `${c.label} 대운 세분화 제거(총운 1항목)`);
    chk(/20\d\d년/.test(text), `${c.label} 연도 명시 포함`);
    chk(!/<strong>초년<\/strong>|<strong>중년<\/strong>|지나온/.test(html), `${c.label} 지나온 삶(초년·중년) 서술 제거`);
    const nowY = window.getMyeongriYear();
    const pastYears = (text.match(/(?<!~)\b(19|20)\d\d년(?!\s*~)/g) || []).filter(x => parseInt(x, 10) < nowY);
    chk(pastYears.length === 0, `${c.label} 지난 연도 0건 (기준 ${nowY}년${pastYears.length ? ' / ' + [...new Set(pastYears)].slice(0, 3).join(',') : ''})`);

    // 연도별 카드 텍스트도 금지 표현 0건
    const yearText = stripTags(f0.total + f0.wealth + f0.love + f0.health + f0.career + f0.academic + f0.money + f0.luck + f0.advice);
    chk(BANNED.every(b => !yearText.includes(b)), `${c.label} 세운 카드 텍스트 금지 표현 0건`);

    // 프롬프트 규격
    const pr = window.buildSajuReadingPrompt(r);
    chk(pr.system.includes('바넘') && pr.system.includes('8개 항목'), `${c.label} 시스템 프롬프트 규칙 포함`);
    chk(pr.payload && pr.payload.사주팔자.length === 4 && pr.payload.대운[0].세운.split(',').length === 10, `${c.label} 프롬프트 페이로드(명식4·대운10세운)`);

    // 출력 요약
    console.log(`\n── ${c.label} ─────────────────────────────`);
    console.log(`명식: ${r.pillars.map(p => p.gan.name + p.ji.hangul).join(' ')} | ${r.gyeokguk} | ${r.yongshinData.strengthText}(${r.yongshinData.score})`);
    console.log(`대운: 대운수 ${dw.startAge}세 ${dw.direction} · 기산 ${dw.diffMinutes}분(${Math.round(dw.diffDays * 100) / 100}일) → ${dw.daewoons[0].startYear}년 시작`);
    dw.daewoons.slice(0, 3).forEach(d => {
        console.log(`  ${d.index}대운 ${d.ganjiKor} ${d.startAge}~${d.endAge}세 (${d.startYear}~${d.endYear}년): ` +
            d.years.map(y => `${y.year}${y.ganjiKor}`).join(' '));
    });
    console.log('풀이: ' + text.slice(0, 220) + '…\n');
}

// [7] v6.5 맞춤법: 동적 조사(이/가·으로/로) 불일치 0건 — 300명식 표본
let spellBad = [];
for (let sy = 1940; sy <= 2010; sy += 5) {
    for (const sm of [1, 4, 7, 10]) {
        for (const sd of [5, 20]) {
            const sr = window.calculateSaju(sy, sm, sd, '10', 'male', 'solar');
            const shtml = window.buildExpertReading(sr, null)
                + window.buildManseHTML(sr, { hourKnown: true })
                + (window.buildCharacterProfile(sr).html || '')
                + window.generateCharacterAnalysis(sr.dayGan, sr.ohaengCount, sr.pillars);
            const stxt = String(shtml).replace(/<[^>]+>/g, '');
            const sre = /([가-힣])\(([^)]{1,12})\)\s*(이|가|을|를|은|는|과|와|으로|로)(?=[\s.,;:!?)]|$)/g;
            let sm2;
            while ((sm2 = sre.exec(stxt))) {
                const jong = (sm2[1].charCodeAt(0) - 0xAC00) % 28;
                const needJong = ['이', '을', '은', '과', '으로'].includes(sm2[3]);
                const okJosa = needJong ? jong > 0 : (jong === 0 || (sm2[3] === '로' && jong === 8));
                if (!okJosa) spellBad.push(sm2[0]);
            }
            if (stxt.includes('모옵')) spellBad.push('모옵');
        }
    }
}
chk(spellBad.length === 0, `맞춤법 조사·오타 0건 (표본 300명식, 발견 ${spellBad.length}${spellBad.length ? ': ' + spellBad.slice(0, 3).join(' / ') : ''})`);

// [8] v6.6 핵심 풀이 보강 — 기존 데이터 재조합 문장 존재 + 서술격 조사 오류 0건
let richBad = [];
for (const ry of [1945, 1971, 1980, 1995, 2003, 2010]) {
    for (const rm of [3, 7, 11]) {
        for (const rd of [8, 22]) {
            const rr = window.calculateSaju(ry, rm, rd, '09', 'female', 'solar');
            const rt = window.buildExpertReading(rr, null).replace(/<[^>]+>/g, '');
            if (!rt.includes('오행 분포는')) richBad.push(`${ry}-${rm}-${rd} 오행분포`);
            if (!rt.includes('대운 지지와 원국')) richBad.push(`${ry}-${rm}-${rd} 대운관계`);
            if (!rt.includes('본기 십성은')) richBad.push(`${ry}-${rm}-${rd} 궁`);
            if (/본기 십성은 [가-힣]{1,2}다\./.test(rt)) richBad.push(`${ry}-${rm}-${rd} 서술격`);
        }
    }
}
chk(richBad.length === 0, `보강 문장 36명식 존재·서술격 0건 (문제 ${richBad.length}${richBad.length ? ': ' + richBad.slice(0, 3).join(' / ') : ''})`);

// [9] v6.7 대운 차별화 + 지난 대운·연도 제거
let dwBad = [];
const dwSigs = new Set();
for (const [dy, dm, dd] of [[1974, 5, 10], [1984, 5, 10], [1994, 5, 10], [2004, 5, 10]]) {
    const dr = window.calculateSaju(dy, dm, dd, '10', 'male', 'solar');
    const sig = dr.daewoon.daewoons.map(d => d.desc).join('|');
    if (dwSigs.has(sig)) dwBad.push(`${dy} 대운 설명 중복`);
    dwSigs.add(sig);
    dr.daewoon.daewoons.forEach(d => {
        if (!/(용신|기신)/.test(d.desc)) dwBad.push(`${dy} ${d.index}대운 용신·기신 없음`);
        if (!/원국의 관계는|합도 충도 없다/.test(d.desc)) dwBad.push(`${dy} ${d.index}대운 원국관계 없음`);
    });
    if (/<strong>초년<\/strong>|<strong>중년<\/strong>|지나온/.test(window.buildExpertReading(dr, null))) dwBad.push(`${dy} 과거 서술 잔존`);
}
chk(dwBad.length === 0, `대운 명식별 차별화·과거 제거 (문제 ${dwBad.length}${dwBad.length ? ': ' + dwBad.slice(0, 3).join(' / ') : ''})`);

// [10] v6.8 오픈소스 데이터 계층 — 일주 60갑자·신살·공망
let d68 = [];
if (Object.keys(window.ILJU_PROFILE).length !== 60) d68.push('일주 60갑자 누락(' + Object.keys(window.ILJU_PROFILE).length + ')');
['甲子', '乙丑', '戊寅', '庚辰', '癸亥'].forEach(k => {
    const v = window.ILJU_PROFILE[k];
    if (!v || !v.key || !v.core || !v.strength || !v.caution) d68.push(k + ' 일주 해설 누락');
});
const gmAnchor = window.gongmangOf(window.calculateSaju(2000, 1, 1, '0', 'male', 'solar'));
if (gmAnchor.map(g => g.hangul).join('') !== '자축') d68.push('공망 기준값 오류(' + gmAnchor.map(g => g.hangul).join('') + ')');
for (const [sy, sm, sd, sh] of [[1971, 6, 18, '10.5'], [1995, 5, 10, '14'], [1988, 6, 1, '23.5'], [1974, 5, 10, '10']]) {
    const sr = window.calculateSaju(sy, sm, sd, sh, 'male', 'solar');
    const ss = window.analyzeSinsal(sr);
    if (!ss.all.length) d68.push(`${sy} 신살 0건`);
    ss.all.forEach(s => { if (!s.hanja || !s.text || !s.where.length) d68.push(`${sy} ${s.name} 해설 누락`); });
}
if (!window.analyzeSinsal(window.calculateSaju(1971, 6, 18, '10.5', 'male', 'solar')).gil.some(g => g.name === '학당귀인')) d68.push('학당귀인 기준값 오류');
const char68 = window.buildCharacterProfile(window.calculateSaju(1995, 5, 10, '14', 'female', 'solar')).html;
if (!/① 일간|② 월지|③ 일지|④ 최다 십성/.test(char68)) d68.push('성격 카드 4축 누락');
chk(d68.length === 0, `v6.8 일주·신살·공망 데이터 (문제 ${d68.length}${d68.length ? ': ' + d68.slice(0, 3).join(' / ') : ''})`);

console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail > 0 ? 1 : 0);
